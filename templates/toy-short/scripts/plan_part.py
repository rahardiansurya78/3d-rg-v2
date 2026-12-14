"""Shot list as DATA -> frame-exact plan for Remotion + shots.json for QA (counterpart of cartoon's story.ts SHOTS +
bridge_shots.py). Cuts can be anchored to the dialogue in words.json, so a re-recorded line moves its cuts with it.

usage: python scripts/plan_part.py episode/<PART>.part.json      (python scripts/plan_part.py --selftest)

<PART>.part.json (written by hand / by Claude from the shot plan of step 7):
{
  "id": "TES-V01-E01-P1", "fps": 30, "dur": 5.0,
  "words": "../out/audio/TES-V01-E01-P1/words.json",
  "shots": [
    {"id": 1, "start": 0, "size": "WS", "what": "Tegar walks in, Bu Sumi looks up",
     "cam": {"v": {"pos": [x,y,z], "look": [x,y,z], "fov": 58, "focus": 3.5, "cInf": 2},
             "w": {...same keys...}}},
    {"id": 2, "start": "line:1-2f", ...},      # cut 2 frames before line 1 (0-based) is heard
    {"id": 3, "start": "after:1+1f", "drop": false, ...}
  ]
}
start = frame number | "line:N[+-kf]" (first voiced frame of line N) | "after:N[+-kf]" (last voiced frame of line N)
      | "word:K[+-kf]" (first frame of word K). Shot b = next shot's start; the last shot ends at dur.
cam move per format: default slow push-in (0.1 %/f, STYLE_BIBLE); "move": "none" holds; "to": {pos, look, fov} glides
(smootherstep) from cam to "to" over the shot. "drop": true marks a [BUANG DI EPISODE] shot (listed in drops_s).
Camera extras per format (any anchor below also takes "+Nf" = N frames after the shot's cut):
  "keys":   [{"at": "+20f", "pos": .., "look": .., "fov": .., "focus": .., "cInf": ..}, ...]  more keys inside the shot,
            smootherstep from key to key; a key may leave fields out (kept from the key before). Replaces push / to.
  "follow": {"who": "TEGAR", "y": 1.0, "truck": true, "amt": 1}  look tracks the actor (y = height on him); truck = the
            camera slides along with him (dolly), otherwise it only pans. Names = the actors map the scene passes.
  "punch":  {"at": "word:5", "k": 0.82, "dur": 3}  snap zoom on a word: fov x k, eased in over dur frames, held to the cut
  "rack":   {"at": "word:4-3f", "dur": 10, "to": "SUMI" | 3.2, "y": 1.05}  focus pull to an actor (y = height
            above its origin; default 1.05 = a toy's head) or to a distance (m)
  "shake":  [{"at": "word:3", "amp": 0.05, "dur": 18, "hz": 9}, ...]  camera shake (blast, door slam): amp in metres
            at the start, decays to 0 over dur frames; deterministic (same frame = same picture)
Light per shot (both formats): "light": "malam"  or  {"p": "bohlam", "to": "malam", "at": "word:6", "dur": 8}
  (the switch from p to to over dur frames). A shot without "light" keeps the light the shot before ended on; a part
  with no "light" at all leaves the scene's own light alone (old scenes unchanged).

Writes next to the part file:
  <PART>.plan.json  {id, fps, frames, shots:[{id,a,b,size,cam:{v,w},drop}], subs:[{a,b,text,who}],
                     mouth:{WHO: "0012210..."} (one digit per frame: 0 closed, 1 half, 2 open), drops_s:[[s,e]], report}
  <PART>.shots.json {"shots": [{id,a,b}]}  -> python scripts/short_qa.py <video> <dir> <PART>.shots.json
If <PART>.blocking.json (step 6b, scripts/blocking.py) sits next to the part file, the blocking is resolved again and
every camera is checked against it (180-degree line, talking distance, speaking while walking); per-shot floor plans
go to <PART>.blocking.png.
Checks (printed, also in report): shots contiguous from 0 to the end, both formats have a camera, shot lengths vs the
reference rhythm (median ~2.5 s, 3 % > 6 s), subtitles cut short by a cut, words that fall across a cut.
"""
import json
import math
import os
import re
import statistics
import sys

MAX_WORDS, MAX_CHARS, MERGE_CHARS = 3, 18, 20     # subtitle chunk: 2-3 words caps (STYLE_BIBLE), merge a lone tail
HOLD_S, MIN_SUB_F = 0.3, 10                       # keep a chunk 0.3 s after its last word; shorter than 10 f = warn


def anchor(v, words, lines, fps, shot_a=None):
    if isinstance(v, (int, float)):
        return int(v)
    rel = re.fullmatch(r"\+(\d+)f?", v.strip())
    if rel:
        if shot_a is None:
            raise SystemExit(f"anchor {v!r}: '+Nf' only inside a shot (keys, punch, rack, light)")
        return shot_a + int(rel.group(1))
    m = re.fullmatch(r"(line|after|word):(\d+)([+-]\d+)?f?", v.strip())
    if not m:
        raise SystemExit(f"bad start anchor: {v!r}")
    kind, n, off = m.group(1), int(m.group(2)), int(m.group(3) or 0)
    if kind == "word":
        base = math.floor(words[n]["s"] * fps)
    else:
        ws = lines.get(n)
        if not ws:
            raise SystemExit(f"anchor {v!r}: no line {n} in words.json")
        base = math.floor(ws[0]["s"] * fps) if kind == "line" else math.ceil(ws[-1]["e"] * fps)
    return base + off


def chunks(words):
    """2-3 word caps chunks per line, broken after punctuation; a lone last word joins the chunk before it"""
    out = []
    for i, w in enumerate(words):
        cur = out[-1] if out else None
        if (cur and cur["line"] == w["line"] and not cur["closed"] and len(cur["w"]) < MAX_WORDS
                and len(" ".join(x["w"] + x["punct"] for x in cur["w"] + [w])) <= MAX_CHARS):
            cur["w"].append(w)
        else:
            out.append({"line": w["line"], "who": w["who"], "w": [w], "closed": False})
        if w["punct"][:1] in ",.?!…":
            out[-1]["closed"] = True
    merged = []
    for c in out:
        p = merged[-1] if merged else None
        txt = lambda ws: " ".join(x["w"] + x["punct"] for x in ws)
        if (p and len(c["w"]) == 1 and p["line"] == c["line"] and len(p["w"]) + 1 <= MAX_WORDS + 1
                and len(txt(p["w"] + c["w"])) <= MERGE_CHARS):
            p["w"] += c["w"]
        else:
            merged.append(c)
    return merged


def plan(part, base, blk=None):
    fps = part.get("fps", 30)
    N = round(part["dur"] * fps)
    wpath = part.get("words")
    words = json.load(open(os.path.join(base, wpath), encoding="utf-8"))["words"] if wpath else []
    lines = {}
    for w in words:
        lines.setdefault(w["line"], []).append(w)
    warn = []
    shots = []
    for s in part["shots"]:
        a = anchor(s["start"], words, lines, fps)
        shots.append({"id": s["id"], "a": a, "size": s.get("size", ""), "what": s.get("what", ""), "drop": bool(s.get("drop")),
                      "cam": s.get("cam", {})})
    for i, s in enumerate(shots):
        s["b"] = shots[i + 1]["a"] if i + 1 < len(shots) else N
    # ---- camera extras and light: anchors -> absolute frames
    at = lambda v, s: anchor(v, words, lines, fps, s["a"])
    # ---- automatic cameras ("frame"): placed from the blocking; hand-written cam keys still override field by field
    for src, s in zip(part["shots"], shots):
        if "frame" not in src:
            continue
        if blk is None:
            raise SystemExit(f"shot {s['id']}: \"frame\" needs <PART>.blocking.json next to the part file")
        import blocking
        fr = src["frame"]
        auto, note = blocking.frame_cam(blk, fr, at(fr["at"], s) if "at" in fr else s["a"], fr.get("size", s["size"]))
        s["cam"] = {fmt: {**auto[fmt], **s["cam"].get(fmt, {})} for fmt in ("v", "w")}
        s["auto"] = note
        if "WARN" in note:
            warn.append(f"shot {s['id']}: automatic camera {note.split('WARN ')[1]}")
    last_light = None
    for src, s in zip(part["shots"], shots):
        inside = lambda f, what: warn.append(f"shot {s['id']}: {what} at frame {f} is outside the shot ({s['a']}-{s['b'] - 1})") if not s["a"] <= f < s["b"] else None
        s["cam"] = dict(s["cam"])  # never write into the part data
        for fmt in ("v", "w"):
            c = s["cam"].get(fmt)
            if not c:
                continue
            c = s["cam"][fmt] = dict(c)
            if "keys" in c:
                ks = []
                for k in c["keys"]:
                    k = {x: y for x, y in k.items() if x != "at"} | {"f": at(k["at"], s)}
                    inside(k["f"], "camera key"); ks.append(k)
                if any(b["f"] <= a["f"] for a, b in zip(ks, ks[1:])) or (ks and ks[0]["f"] <= s["a"]):
                    raise SystemExit(f"shot {s['id']}: camera keys must be after the cut and in order")
                c["keys"] = ks
            for name in ("punch", "rack"):
                if name in c:
                    x = {y: z for y, z in c[name].items() if y != "at"} | {"f": at(c[name]["at"], s)}
                    x.setdefault("dur", 3 if name == "punch" else 10)
                    inside(x["f"], name); c[name] = x
            if "shake" in c:
                sh = []
                for q in c["shake"]:
                    q = {y: z for y, z in q.items() if y != "at"} | {"f": at(q["at"], s)}
                    q.setdefault("dur", 18); q.setdefault("amp", 0.04); inside(q["f"], "shake"); sh.append(q)
                c["shake"] = sh
            if "punch" in c and not 0.5 <= c["punch"]["k"] < 1:
                warn.append(f"shot {s['id']}: punch k {c['punch']['k']} (0.5-1 = zoom in)")
        l = src.get("light")
        if isinstance(l, str):
            l = {"p": l}
        if l:
            l = dict(l)
            if "to" in l:
                a = at(l.pop("at", "+0f"), s); inside(a, "light change")
                l["a"], l["b"] = a, a + int(l.pop("dur", 8))
            last_light = l.get("to", l["p"])
            s["light"] = l
        elif last_light:
            s["light"] = {"p": last_light}
    # ---- checks
    if shots[0]["a"] != 0:
        warn.append(f"first shot starts at frame {shots[0]['a']}, not 0")
    for s in shots:
        if s["b"] <= s["a"]:
            raise SystemExit(f"shot {s['id']}: empty or reversed ({s['a']}-{s['b']}); check the start anchors")
        for fmt in ("v", "w"):
            c = s["cam"].get(fmt)
            if not c or not all(k in c for k in ("pos", "look", "fov")):
                warn.append(f"shot {s['id']}: no complete {'9:16' if fmt == 'v' else '16:9'} camera (pos, look, fov)")
        if (s["b"] - s["a"]) / fps > 6:
            warn.append(f"shot {s['id']}: {(s['b'] - s['a']) / fps:.1f} s (reference: only 3 % of shots > 6 s)")
    cuts = [s["a"] for s in shots[1:]]
    for w in words:
        a, b = math.floor(w["s"] * fps), math.ceil(w["e"] * fps)
        for c in cuts:
            if a < c < b - 1:
                warn.append(f"word '{w['w']}' ({a}-{b}) is cut in the middle at frame {c}")
    # ---- subtitles (never across a cut) and mouth
    subs = []
    for c in chunks(words):
        a = math.floor(c["w"][0]["s"] * fps)
        b = math.ceil((c["w"][-1]["e"] + HOLD_S) * fps)
        nxt = [x for x in cuts if a < x < b]
        if nxt:
            b = nxt[0]
        subs.append({"a": a, "b": min(b, N), "text": " ".join(x["w"] + x["punct"] for x in c["w"]), "who": c["who"]})
    for x, y in zip(subs, subs[1:]):
        x["b"] = min(x["b"], y["a"])
    for s in subs:
        if s["b"] - s["a"] < MIN_SUB_F:
            warn.append(f"subtitle '{s['text']}' only {s['b'] - s['a']} frames (cut or next line too close)")
    mouth = {}
    for w in words:
        m = mouth.setdefault(w["who"], [0] * N)
        a, b = math.floor(w["s"] * fps), math.ceil(w["e"] * fps)
        for f in range(max(0, a), min(N, b)):
            x = (f + 0.5 - w["s"] * fps) / max(1e-6, (w["e"] - w["s"]) * fps) * w["syl"]
            v = math.sin(math.pi * (x - math.floor(x)))
            m[f] = 2 if v > 0.66 else 1 if v > 0.25 else 0
    lens = [(s["b"] - s["a"]) / fps for s in shots]
    report = [f"{part['id']}: {len(shots)} shots, {N} frames, median shot {statistics.median(lens):.2f} s "
              f"(reference ~2.5 s), {len(subs)} subtitles"] + [f"WARN {w}" for w in warn]
    return {"id": part["id"], "fps": fps, "frames": N,
            "shots": [{k: s[k] for k in ("id", "a", "b", "size", "what", "drop", "cam", "light", "auto") if k in s} for s in shots],
            "subs": subs, "mouth": {k: "".join(map(str, v)) for k, v in mouth.items()},
            "drops_s": [[s["a"] / fps, s["b"] / fps] for s in shots if s["drop"]], "report": report}


def selftest():
    import tempfile
    d = tempfile.mkdtemp()
    words = {"fps": 30, "words": [
        {"w": "ES", "s": 0.5, "e": 0.7, "who": "T", "line": 0, "syl": 1, "punct": ""},
        {"w": "TEH", "s": 0.7, "e": 0.9, "who": "T", "line": 0, "syl": 1, "punct": ""},
        {"w": "SATU", "s": 0.9, "e": 1.3, "who": "T", "line": 0, "syl": 2, "punct": ","},
        {"w": "BU", "s": 1.4, "e": 1.6, "who": "T", "line": 0, "syl": 1, "punct": ""},
        {"w": "NAIK", "s": 2.2, "e": 2.6, "who": "S", "line": 1, "syl": 2, "punct": ""}]}
    json.dump(words, open(os.path.join(d, "w.json"), "w"))
    cam = {"pos": [0, 1, 2], "look": [0, 1, 0], "fov": 40}
    part = {"id": "X", "dur": 3.0, "words": "w.json", "shots": [
        {"id": 1, "start": 0, "cam": {"v": cam, "w": cam}},
        {"id": 2, "start": "line:1-2f", "cam": {"v": cam, "w": cam}, "drop": True}]}
    p = plan(part, d)
    assert [(s["a"], s["b"]) for s in p["shots"]] == [(0, 64), (64, 90)], p["shots"]
    assert [s["text"] for s in p["subs"]] == ["ES TEH SATU, BU", "NAIK"], p["subs"]
    assert p["subs"][0]["b"] <= 64 and p["drops_s"] == [[64 / 30, 3.0]]
    assert len(p["mouth"]["T"]) == 90 and set(p["mouth"]["T"][:15]) == {"0"} and "2" in p["mouth"]["T"][15:48]
    # camera extras + light
    part["shots"][1]["cam"] = {"v": dict(cam, keys=[{"at": "+10f", "fov": 30}], punch={"at": "word:4", "k": 0.8},
                                         rack={"at": "+2f", "to": "S"}), "w": cam}
    part["shots"][0]["light"] = "siang"
    part["shots"][1]["light"] = {"p": "siang", "to": "malam", "at": "+5f", "dur": 6}
    p = plan(part, d)
    v = p["shots"][1]["cam"]["v"]
    assert v["keys"] == [{"fov": 30, "f": 74}] and v["punch"] == {"k": 0.8, "f": 66, "dur": 3} and v["rack"]["f"] == 66, v
    part["shots"][1]["cam"]["w"] = dict(cam, shake=[{"at": "+3f", "amp": 0.06}])
    assert plan(part, d)["shots"][1]["cam"]["w"]["shake"] == [{"amp": 0.06, "f": 67, "dur": 18}]
    assert p["shots"][0]["light"] == {"p": "siang"} and p["shots"][1]["light"] == {"p": "siang", "to": "malam", "a": 69, "b": 75}
    assert "light" not in plan({**part, "shots": [dict(x, light=None) for x in part["shots"]]}, d)["shots"][0]
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    src = sys.argv[1]
    base = os.path.dirname(os.path.abspath(src))
    stem = src[: -len(".part.json")] if src.endswith(".part.json") else os.path.splitext(src)[0]
    bpath = stem + ".blocking.json"   # step 6b: approved blocking next to the part -> automatic cameras + checks
    blk = None
    if os.path.exists(bpath):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import blocking
        blk = blocking.resolve(json.load(open(bpath, encoding="utf-8")), base)
    p = plan(json.load(open(src, encoding="utf-8")), base, blk)
    json.dump(p, open(stem + ".plan.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    json.dump({"shots": [{k: s[k] for k in ("id", "a", "b")} for s in p["shots"]]}, open(stem + ".shots.json", "w"), indent=1)
    print("\n".join(p["report"]))
    for s in p["shots"]:
        print(f"  shot {s['id']}: {s['a']:4d}-{s['b']:4d}  {s['size']:<4} {s['what']}{'  [BUANG]' if s['drop'] else ''}"
              + (f"  [auto {s['auto']}]" if s.get("auto") else ""))
    for s in p["subs"]:
        print(f"  sub {s['a']:4d}-{s['b']:4d}  {s['who']:<6} {s['text']}")
    if blk:
        r = blk
        json.dump(blocking.strip(r), open(stem + ".blocking.plan.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        png = blocking.draw(r, p, stem + ".blocking.png")
        bw = r["warn"] + blocking.check_plan(r, p, json.load(open(src, encoding="utf-8")))
        print(f"blocking: {bpath} -> {png} ({len(bw)} warnings)")
        for w in bw:
            print("WARN", w)
