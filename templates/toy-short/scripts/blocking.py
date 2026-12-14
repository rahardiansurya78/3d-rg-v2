"""Blocking concept as DATA (step 6b, before the shot plan): where every actor stands, walks and faces, the 180-degree
axis of each scene, checked against real-world staging rules and drawn as a top-down floor plan to approve.

usage:
  python scripts/blocking.py episode/<PART>.blocking.json                       floor plan + resolved blocking
  python scripts/blocking.py episode/<PART>.blocking.json --plan episode/<PART>.plan.json
                                                                                 + one panel per shot (camera 9:16 solid,
                                                                                   16:9 dashed) + 180-degree / talk checks
  python scripts/blocking.py --selftest
plan_part.py runs the --plan checks by itself when <PART>.blocking.json sits next to the part file.

<PART>.blocking.json (written by Claude from the script, approved by the user before any camera is placed):
{
  "id": "TES-V01-E01-P1", "fps": 30, "dur": 5.0,
  "words": "../out/audio/TES-V01-E01-P1/words.json",          # optional: only needed for line:/after:/word: anchors
  "props": [{"name": "COUNTER", "at": [0, -1.0], "size": [1.8, 0.3]},       # top view rectangle (x, z centre; w, d)
            {"name": "PAPAN", "at": [-0.62, -1.99]}],                        # a point (something to look at / point at)
  "actors": {
    "SUMI":  [{"at": 0,  "pos": [-0.15, 0.06, -1.45], "face": -0.85, "note": "sibuk dengan toples"},
              {"at": 58, "go": 34, "face": {"to": "TEGAR", "cheat": -0.1}, "note": "dengar, kepala duluan"}],
    "TEGAR": [{"at": 0,  "pos": [2.15, -0.5]},
              {"at": 46, "go": 4, "pos": [0.45, -0.5], "face": {"to": "SUMI", "cheat": 0.8}}]
  },
  "axis": [{"at": 0, "pair": ["TEGAR", "SUMI"], "side": [0, 3]}]
}
Coordinates = three.js world: x right, z toward the default camera, metres; pos [x, z] or [x, y, z] (y = floor step).
Yaw convention = motion.ts: facing = (sin yaw, 0, cos yaw), radians. A mark is where an actor IS at frame "at":
  pos     a new position -> walk there from "go" (default: the previous mark's at) to "at" (motion.walk), then turn to
          "face" over at-8 .. at+8.   Without pos: stand still and turn from "go" to "at".
  face    yaw number | "walk" (keep the walking direction) | {"to": ACTOR or PROP, "cheat": rad}: face it, opened by
          cheat toward the camera side of the active axis (+ = toward the camera, the speaker's "V": 0.4, up to 0.8)
  lead    frames the head leads the body in the turn (motion.turn; default 8), "note" = what the actor does (free text)
  talks   true = this walk may carry dialogue (greeting while walking in); otherwise speaking on the move is a WARN
Anchors ("at", "go"): frame number | "line:N[+-kf]" | "after:N" | "word:K" as in plan_part.py (needs "words").
axis: from frame "at" the cameras stay on the side of the line through "pair" that holds the point "side" [x, z].
room (optional): [x0, x1, z0, z1] floor area inside the walls; automatic cameras (part.json "frame", frame_cam) stay in it.
Props may carry "h" (height, m): a camera above it may stand over it.

Writes <PART>.blocking.plan.json (read by src/toy/blocking.ts stage()) and <PART>.blocking.png (the floor plan; with
--plan a contact sheet with one panel per shot). Checks (WARN lines): walking speed 0.4-1.6 m/s, actors closer than
0.45 m, an actor inside a prop, talking distance 0.7-1.3 m and both roughly facing each other when one of the pair
speaks, a speaker still walking when the line starts, every camera (both formats) on the axis side of its scene
(inserts "INS" and shots with "free": true in the part are exempt), a camera inside a prop.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from plan_part import anchor  # noqa: E402  (same anchors as the shot plan)

TURN_HALF, MIN_GAP = 8, 0.45
SPEED = (0.4, 1.6)
TALK = (0.7, 1.3)
FACE_TOL = 1.2   # rad: |facing - direction to partner| above this while talking = not facing each other
COLORS = ["#d9534f", "#2a7ab8", "#3c9d4e", "#e08a1e", "#8e5bb5", "#16a3a3", "#c2457a", "#6d6d2a"]


def smootherstep(x, a, b):
    if b <= a:
        return 1.0 if x >= b else 0.0
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * t * (t * (t * 6 - 15) + 10)


def v3(p):
    return [float(p[0]), 0.0, float(p[1])] if len(p) == 2 else [float(p[0]), float(p[1]), float(p[2])]


def yaw_to(a, b):
    return math.atan2(b[0] - a[0], b[2] - a[2])


def wrap(a):
    return math.atan2(math.sin(a), math.cos(a))


def resolve(bk, base):
    fps = bk.get("fps", 30)
    N = round(bk["dur"] * fps)
    words, lines = [], {}
    if bk.get("words"):
        words = json.load(open(os.path.join(base, bk["words"]), encoding="utf-8"))["words"]
        for w in words:
            lines.setdefault(w["line"], []).append(w)
    at = lambda v: anchor(v, words, lines, fps)
    props = {p["name"]: p for p in bk.get("props", [])}
    warn = []
    # ---- positions first (they never depend on where anyone looks)
    acts = {}
    for who, marks in bk["actors"].items():
        if "pos" not in marks[0]:
            raise SystemExit(f"{who}: the first mark needs pos")
        ms, pos, prev = [], v3(marks[0]["pos"]), None
        for i, m in enumerate(marks):
            f = at(m.get("at", 0))
            g = at(m["go"]) if "go" in m else (prev if prev is not None else f)
            if prev is not None and f < prev:
                raise SystemExit(f"{who} mark {i + 1}: at {f} is before the previous mark ({prev})")
            if g > f:
                raise SystemExit(f"{who} mark {i + 1}: go {g} is after at {f}")
            new = v3(m["pos"]) if "pos" in m and i > 0 else None
            ms.append({"i": i + 1, "f": f, "go": g, "from": pos, "to": new or pos, "walk": bool(new and math.dist(new, pos) > 1e-6),
                       "face": m.get("face"), "lead": m.get("lead", 8), "note": m.get("note", ""), "talks": bool(m.get("talks")),
                       "hold": m.get("hold")})
            pos, prev = new or pos, f
        acts[who] = ms

    def pos_at(who, f):
        p = acts[who][0]["from"]
        for m in acts[who]:
            if m["walk"] and f >= m["go"]:
                k = smootherstep(f, m["go"], m["f"])
                p = [a + (b - a) * k for a, b in zip(m["from"], m["to"])]
        return p

    axes = sorted(({"f": at(a.get("at", 0)), "pair": a["pair"], "side": a["side"]} for a in bk.get("axis", [])), key=lambda a: a["f"])

    def axis_at(f):
        cur = None
        for a in axes:
            if a["f"] <= f:
                cur = a
        return cur

    def side_sign(a, f, pt):
        p, q = pos_at(a["pair"][0], f), pos_at(a["pair"][1], f)
        return (q[0] - p[0]) * (pt[1] - p[2]) - (q[2] - p[2]) * (pt[0] - p[0])

    # ---- then yaws and segments for stage()
    out = {}
    for who, ms in acts.items():
        segs, yaw = [], None
        for m in ms:
            face = m["face"]
            if m["walk"]:
                wy = yaw_to(m["from"], m["to"])
                if yaw is None:
                    yaw = wy
                segs.append({"kind": "walk", "f0": m["go"], "f1": m["f"], "from": m["from"], "to": m["to"], "yaw": wy, "talks": m["talks"]})
                d = math.dist(m["from"], m["to"])
                t = (m["f"] - m["go"]) / fps
                sp = d / t if t > 0 else float("inf")
                if not SPEED[0] <= sp <= SPEED[1]:
                    warn.append(f"{who} mark {m['i']}: walks {d:.2f} m in {t:.2f} s = {sp:.2f} m/s (natural {SPEED[0]}-{SPEED[1]})")
                yaw = wy
                t0, t1 = m["f"] - TURN_HALF, m["f"] + TURN_HALF
            else:
                t0, t1 = m["go"], m["f"]
            if face is None or face == "walk":
                if yaw is None:
                    yaw = 0.0
                continue
            if isinstance(face, (int, float)):
                target = float(face)
            else:
                name = face["to"]
                tf = m["f"]
                me = m["to"]
                if name in acts:
                    tp = pos_at(name, tf)
                elif name in props:
                    tp = v3(props[name]["at"])
                else:
                    raise SystemExit(f"{who} mark {m['i']}: face.to {name!r} is no actor or prop")
                target = yaw_to(me, tp)
                cheat = float(face.get("cheat", 0))
                ax = axis_at(tf)
                if cheat and ax:
                    sgn = 1 if side_sign(ax, tf, ax["side"]) > 0 else -1
                    cands = [target + cheat, target - cheat]
                    # the one whose facing points more to the camera side
                    def score(y):
                        tip = [me[0] + math.sin(y), me[2] + math.cos(y)]
                        return sgn * side_sign(ax, tf, tip)
                    target = max(cands, key=score) if cheat > 0 else min(cands, key=score)
            if yaw is None:
                yaw = target
                segs.append({"kind": "init", "f0": 0, "f1": 0, "yaw": yaw})
                continue
            if abs(wrap(target - yaw)) > 1e-4:
                segs.append({"kind": "turn", "f0": t0, "f1": max(t1, t0 + 1), "from": yaw, "to": target, "lead": m["lead"]})
            yaw = target
        init_yaw = next((s["yaw"] for s in segs if s["kind"] in ("init", "walk")), yaw or 0.0)
        out[who] = {"pos": ms[0]["from"], "yaw": init_yaw, "segs": [s for s in segs if s["kind"] != "init"],
                    "marks": [{"i": m["i"], "f": m["f"], "pos": m["to"], "note": m["note"]} | ({"hold": m["hold"]} if m["hold"] else {}) for m in ms]}

    def yaw_at(who, f):
        y = out[who]["yaw"]
        for s in out[who]["segs"]:
            if f < s["f0"]:
                break
            if s["kind"] == "walk":
                y = s["yaw"]
            else:
                y = s["from"] + wrap(s["to"] - s["from"]) * smootherstep(f, s["f0"], s["f1"])
        return y

    # ---- static checks over the whole part (every 3rd frame)
    names = list(acts)
    seen = set()
    for f in range(0, N, 3):
        for i, a in enumerate(names):
            pa = pos_at(a, f)
            for b in names[i + 1:]:
                d = math.dist(pa, pos_at(b, f))
                if d < MIN_GAP and (a, b) not in seen:
                    seen.add((a, b)); warn.append(f"{a} and {b} only {d:.2f} m apart at frame {f} (bodies touch < {MIN_GAP} m)")
            for p in props.values():
                if "size" in p and (a, p["name"]) not in seen:
                    cx, cz = p["at"]; w, dd = p["size"]
                    if abs(pa[0] - cx) < w / 2 and abs(pa[2] - cz) < dd / 2:
                        seen.add((a, p["name"])); warn.append(f"{a} stands inside {p['name']} at frame {f}")
    # ---- props in hand: {"HP": "R"} on a mark = from that mark on the right hand holds HP; {"HP": null} = put down
    held = {}                                      # prop -> list of (frame, who, hand)
    for who, ms in acts.items():
        hands = {}
        for m in ms:
            for prop, hand in (m["hold"] or {}).items():
                if hand not in (None, "L", "R"):
                    raise SystemExit(f"{who} mark {m['i']}: hold {prop}: hand must be \"L\", \"R\" or null")
                was = hands.get(prop)
                if was and hand and was != hand and "tangan" not in m["note"].lower():
                    warn.append(f"{who} mark {m['i']}: {prop} jumps from the {was} hand to the {hand} hand "
                                f"(show it in the note, e.g. 'pindah tangan', or keep the same hand)")
                hands[prop] = hand
                held.setdefault(prop, []).append((m["f"], who, hand))
    for prop, ev in held.items():
        ev.sort()
        owner = {}
        for f, who, hand in ev:
            if hand:
                others = [w for w, h in owner.items() if h and w != who]
                if others:
                    warn.append(f"{prop} in the hands of {who} and {others[0]} at once (frame {f}): "
                                f"{others[0]} must put it down or hand it over first")
            owner[who] = hand
    return {"id": bk["id"], "fps": fps, "frames": N, "actors": out,
            "axis": [{"f": a["f"], "pair": a["pair"], "side": a["side"]} for a in axes],
            "props": list(props.values()), "room": bk.get("room"), "warn": warn,
            "_fn": {"pos": pos_at, "yaw": yaw_at, "axis": axis_at, "side": side_sign}}


def check_plan(r, plan, part=None):
    """180-degree rule and talking checks against a resolved shot plan (plan_part.py output)"""
    fn = r["_fn"]
    warn = []
    free = {s["id"] for s in (part or {}).get("shots", []) if s.get("free")}
    for s in plan["shots"]:
        if s.get("size", "").upper().startswith("INS") or s["id"] in free:
            continue
        for fmt, nm in (("v", "9:16"), ("w", "16:9")):
            c = s["cam"].get(fmt)
            if not c:
                continue
            for f in (s["a"], (s["a"] + s["b"] - 1) // 2):
                ax = fn["axis"](f)
                if not ax:
                    continue
                want = fn["side"](ax, f, ax["side"])
                got = fn["side"](ax, f, [c["pos"][0], c["pos"][2]])
                if want * got < 0:
                    warn.append(f"shot {s['id']} {nm}: camera crosses the 180-degree line {ax['pair'][0]}-{ax['pair'][1]} (frame {f})")
                    break
            for p in r["props"]:
                if "size" in p:
                    cx, cz = p["at"]; w, d = p["size"]
                    if abs(c["pos"][0] - cx) < w / 2 and abs(c["pos"][2] - cz) < d / 2 and c["pos"][1] < p.get("h", 9):
                        warn.append(f"shot {s['id']} {nm}: camera inside {p['name']}")
    # eyeline across cuts: an actor seen in two consecutive shots keeps looking the same way on screen, and in a
    # shot / reverse shot of two singles the two look in opposite screen directions (they look at each other)
    def gaze(c, who, f):
        """screen direction of who's facing in camera c: -1 left, +1 right, 0 not in frame / facing the lens"""
        p, y = fn["pos"](who, f), fn["yaw"](who, f)
        vx, vz = c["look"][0] - c["pos"][0], c["look"][2] - c["pos"][2]
        L = math.hypot(vx, vz) or 1
        vx, vz = vx / L, vz / L
        dx, dz = p[0] - c["pos"][0], p[2] - c["pos"][2]
        depth = dx * vx + dz * vz
        if depth <= 0.1:
            return 0
        rx, rz = -vz, vx                               # screen right (three.js: camera looks along -z, x right)
        if abs(dx * rx + dz * rz) / depth > math.tan(math.radians(c["fov"]) / 2) * 9 / 16 * 1.1:
            return 0                                   # outside the (narrow 9:16) frame
        s_ = math.sin(y) * rx + math.cos(y) * rz
        return 0 if abs(s_) < 0.25 else (1 if s_ > 0 else -1)

    singles = [s for s in plan["shots"] if not s.get("size", "").upper().startswith("INS") and s["id"] not in free]
    for A, B in zip(singles, singles[1:]):
        if A["b"] != B["a"]:
            continue                                   # an insert sits between them: the eye resets
        for fmt, nm in (("v", "9:16"), ("w", "16:9")):
            ca, cb = A["cam"].get(fmt), B["cam"].get(fmt)
            if not ca or not cb:
                continue
            fa, fb = A["b"] - 1, B["a"]
            seen_a = {w: gaze(ca, w, fa) for w in r["actors"]}
            seen_b = {w: gaze(cb, w, fb) for w in r["actors"]}
            for w in r["actors"]:
                if seen_a[w] and seen_b[w] and seen_a[w] != seen_b[w] and abs(wrap(fn["yaw"](w, fa) - fn["yaw"](w, fb))) < 0.5:
                    warn.append(f"shot {A['id']}->{B['id']} {nm}: {w} looks {'right' if seen_a[w] > 0 else 'left'} then "
                                f"{'right' if seen_b[w] > 0 else 'left'} on screen without turning (eyeline flip)")
            va = [w for w in r["actors"] if seen_a[w]]
            vb = [w for w in r["actors"] if seen_b[w]]
            if len(va) == 1 and len(vb) == 1 and va != vb and seen_a[va[0]] == seen_b[vb[0]]:
                x, y = va[0], vb[0]
                px, py = fn["pos"](x, fa), fn["pos"](y, fb)
                if abs(wrap(fn["yaw"](x, fa) - yaw_to(px, py))) < 0.9 and abs(wrap(fn["yaw"](y, fb) - yaw_to(py, px))) < 0.9:
                    warn.append(f"shot {A['id']}->{B['id']} {nm}: {x} and {y} both look {'right' if seen_a[x] > 0 else 'left'} "
                                f"on screen; facing each other they must look opposite ways (eyeline mismatch)")
    # talking: first subtitle of each line of a speaker who is on an axis
    last = None
    for sub in plan.get("subs", []):
        who, f = sub["who"], sub["a"]
        if who == last or who not in r["actors"]:
            last = who
            continue
        last = who
        walking = [sg for sg in r["actors"][who]["segs"] if sg["kind"] == "walk" and sg["f0"] <= f < sg["f1"] - 2]
        if walking and not walking[0].get("talks"):
            warn.append(f"{who} still walking when the line '{sub['text']}' starts (frame {f}): stop, then speak "
                        f"(or \"talks\": true on that mark when speaking on the move is meant)")
        ax = fn["axis"](f)
        if ax and who in ax["pair"] and not walking:
            other = ax["pair"][1] if ax["pair"][0] == who else ax["pair"][0]
            pa, pb = fn["pos"](who, f), fn["pos"](other, f)
            d = math.dist([pa[0], pa[2]], [pb[0], pb[2]])
            if not TALK[0] <= d <= TALK[1]:
                warn.append(f"{who}-{other}: {d:.2f} m apart at line '{sub['text']}' (talking {TALK[0]}-{TALK[1]} m)")
            for x, y in ((who, other), (other, who)):
                px, py = fn["pos"](x, f), fn["pos"](y, f)
                off = abs(wrap(fn["yaw"](x, f) - yaw_to(px, py)))
                if off > FACE_TOL:
                    warn.append(f"{x} faces {math.degrees(off):.0f} deg away from {y} at line '{sub['text']}' (frame {f})")
    return warn


# ------------------------------------------------------------------------------------------------- automatic camera
# Shot sizes exactly as ShotSizes.tsx (toy anatomy: eyes .99, hair top 1.22): span = visible height at the FACE plane
# (0.21 m in front of the body centre), cy = camera and aim height, per format; one lens (fov 35) for both formats.
SIZES = {"WS": (2.6, 0.75, 3.2, 1.0, 0), "FS": (1.62, 0.72, 2.1, 0.85, 2), "MLS": (1.36, 0.83, 1.85, 0.86, 4),
         "MS": (1.1, 0.94, 1.65, 0.92, 8), "MCU": (0.86, 1.04, 1.45, 0.98, 10), "CU": (0.6, 1.02, 1.25, 1.02, 11),
         "ECU": (0.3, 1.0, 0.62, 1.0, 12)}          # (span 16:9, cy 16:9, span 9:16, cy 9:16, cInf)
SIZE_FOV, FACE = 35.0, 0.21
CLEAR = 0.24   # m: a sightline passing closer than this to another actor's centre is blocked


def frame_cam(r, spec, f, size):
    """Camera from the blocking instead of hand-written numbers (shot "frame" in part.json):
      {"who": "SUMI" | ["TEGAR", "SUMI"], "over": "TEGAR", "az": 20, "el": 4, "eye": 1.0, "fov": 40}
    who   subject (a list = group / two-shot: aimed at the middle, wide enough for all, from the axis camera side)
    over  shoot from this listener's side (over his shoulder when he stands between): the subject faces 3/4 to camera
    az    degrees off the base direction (default: 25 with "over", 20 without); the sign that keeps the camera on the
          180-degree side is chosen automatically. el = tilt down onto the subject, eye = eye height (child ±0.8 m).
    Framing = ShotSizes.tsx (SIZES): per format its own distance (span at the face plane, fov 35) and a level camera at
    the size's centre height; el tilts it. eye = eye height (default .99; a child ±0.8 scales spans and heights).
    A "room" too small for the size at fov 35 widens the lens step by step (45, 55, 65); "fov" in the spec fixes it.
    Tries az offsets up to 60 degrees until the camera is outside every prop box, inside "room" [x0, x1, z0, z1] (if the
    blocking has one), on the axis side, and no other actor blocks the sightline. Returns ({"v", "w"}, note)."""
    fn = r["_fn"]
    size = size.upper()
    if size not in SIZES:
        raise SystemExit(f"frame: shot size {size!r} has no automatic framing ({', '.join(SIZES)}); INS stays hand-written")
    whos = spec["who"] if isinstance(spec["who"], list) else [spec["who"]]
    for w in whos + ([spec["over"]] if spec.get("over") else []):
        if w not in r["actors"]:
            raise SystemExit(f"frame: no actor {w!r} in the blocking")
    ps = [fn["pos"](w, f) for w in whos]
    tgt = [sum(p[0] for p in ps) / len(ps), sum(p[1] for p in ps) / len(ps), sum(p[2] for p in ps) / len(ps)]
    k = float(spec.get("eye", 0.99)) / 0.99           # child / small figure: every span and height scales with it
    for fov in ([float(spec["fov"])] if "fov" in spec else [SIZE_FOV, 45.0, 55.0, 65.0]):
        res = _frame_try(r, spec, f, size, whos, ps, tgt, k, fov)
        if "room" not in res[1]:
            break
    return res


def _frame_try(r, spec, f, size, whos, ps, tgt, k, fov):
    fn = r["_fn"]
    tan = math.tan(math.radians(fov) / 2)
    sw, cw, sv, cv, cinf = SIZES[size]
    spread = max((math.dist([a[0], a[2]], [b[0], b[2]]) for a in ps for b in ps), default=0)
    fmts = {}
    for fmt, span, cy, aspect in (("v", sv * k, cv * k, 9 / 16), ("w", sw * k, cw * k, 16 / 9)):
        if spread:                                    # group: the frame width must hold everyone
            span = max(span, (spread + 0.8) / aspect)
        fmts[fmt] = (span / 2 / tan + FACE, cy + tgt[1])
    d = fmts["v"][0]                                  # obstacle tests use the farther (9:16) position
    el = math.radians(float(spec.get("el", 0)))
    if spec.get("over"):
        o = fn["pos"](spec["over"], f)
        base = yaw_to(tgt, o)
        off0 = float(spec.get("az", 25))
    elif len(whos) > 1:                               # group: from the camera side of the axis (else from +z, the set's open side)
        ax0 = fn["axis"](f)
        base = yaw_to(tgt, [ax0["side"][0], 0, ax0["side"][1]]) if ax0 else 0.0
        off0 = float(spec.get("az", 0))
    else:
        base = fn["yaw"](whos[0], f)
        off0 = float(spec.get("az", 20))
    ax = fn["axis"](f)
    room = r.get("room")
    others = [w for w in r["actors"] if w not in whos and w != spec.get("over")]

    def place(az, dist=None):
        dist = d if dist is None else dist
        return [tgt[0] + dist * math.sin(az) * math.cos(el), 0.0, tgt[2] + dist * math.cos(az) * math.cos(el)]

    def problems(c):
        bad = []
        if ax and size not in ("INS",) and fn["side"](ax, f, ax["side"]) * fn["side"](ax, f, [c[0], c[2]]) < 0:
            bad.append("180")
        if room and not (room[0] < c[0] < room[1] and room[2] < c[2] < room[3]):
            bad.append("room")
        for p in r["props"]:
            if "size" in p:
                cx, cz = p["at"]; w, dd = p["size"]
                if abs(c[0] - cx) < w / 2 + 0.1 and abs(c[2] - cz) < dd / 2 + 0.1:
                    bad.append(p["name"])
        for w in others:                                # someone between camera and subject, near the sightline
            q = fn["pos"](w, f)
            vx, vz = tgt[0] - c[0], tgt[2] - c[2]
            L2 = vx * vx + vz * vz
            t = ((q[0] - c[0]) * vx + (q[2] - c[2]) * vz) / L2 if L2 else 0
            if 0.05 < t < 0.95 and math.hypot(c[0] + vx * t - q[0], c[2] + vz * t - q[2]) < CLEAR:
                bad.append(w)
        return bad

    tries = []
    for k in [0, 10, -10, 20, -20, 30, -30, 45, -45, 60, -60]:
        for sgn in (1, -1):
            az = base + math.radians(sgn * off0 + k)
            c = place(az)
            tries.append((problems(c), abs(k), az, c))
    tries.sort(key=lambda t: (len(t[0]) > 0, t[1]))
    bad, _, az, c = tries[0]
    note = f"az {math.degrees(wrap(az)):.0f} deg, {d:.2f} m, fov {fov:g}" + (f"  WARN no clean position ({', '.join(bad)})" if bad else "")
    out = {}
    for fmt, (dist, cy) in fmts.items():
        c = place(az, dist)
        out[fmt] = {"pos": [round(c[0], 3), round(cy + dist * math.sin(el), 3), round(c[2], 3)],
                    "look": [round(tgt[0], 3), round(cy, 3), round(tgt[2], 3)], "fov": fov,
                    "focus": round(dist - FACE, 2), "cInf": cinf}
    return out, note


# ---------------------------------------------------------------------------------------------------------- drawing
def _font(sz):
    from PIL import ImageFont
    for p in ("C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "DejaVuSans.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(p, sz)
        except OSError:
            pass
    return ImageFont.load_default()


def draw(r, plan=None, out_png="blocking.png", cols=3, panel=560):
    from PIL import Image, ImageDraw
    fn = r["_fn"]
    pts = []
    for a in r["actors"].values():
        pts += [[m["pos"][0], m["pos"][2]] for m in a["marks"]]
    for p in r["props"]:
        cx, cz = p["at"]; w, d = p.get("size", [0.1, 0.1]); pts += [[cx - w / 2, cz - d / 2], [cx + w / 2, cz + d / 2]]
    for a in r["axis"]:
        pts.append(a["side"])
    if plan:
        for s in plan["shots"]:
            for fmt in ("v", "w"):
                c = s["cam"].get(fmt)
                if c:
                    pts.append([c["pos"][0], c["pos"][2]])
    x0 = min(p[0] for p in pts) - 0.6; x1 = max(p[0] for p in pts) + 0.6
    z0 = min(p[1] for p in pts) - 0.6; z1 = max(p[1] for p in pts) + 0.6
    head = 54
    sc = min(panel / (x1 - x0), (panel - head) / (z1 - z0))
    color = {w: COLORS[i % len(COLORS)] for i, w in enumerate(r["actors"])}
    f_s, f_m, f_l = _font(13), _font(15), _font(19)

    def P(ox, oy, x, z):
        return (ox + (x - x0) * sc, oy + head + (z - z0) * sc)

    def grid(d, ox, oy):
        d.rectangle([ox, oy, ox + panel - 1, oy + panel - 1], fill="#fbfaf6", outline="#999")
        m = math.floor(x0)
        while m <= x1:
            d.line([P(ox, oy, m, z0), P(ox, oy, m, z1)], fill="#ebe7dd"); m += 0.5
        m = math.floor(z0)
        while m <= z1:
            d.line([P(ox, oy, x0, m), P(ox, oy, x1, m)], fill="#ebe7dd"); m += 0.5
        for p in r["props"]:
            cx, cz = p["at"]
            if "size" in p:
                w, dd = p["size"]
                d.rectangle([P(ox, oy, cx - w / 2, cz - dd / 2), P(ox, oy, cx + w / 2, cz + dd / 2)], fill="#e3d3b5", outline="#8a7350")
            else:
                q = P(ox, oy, cx, cz); d.rectangle([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill="#8a7350")
            q = P(ox, oy, cx, cz); d.text((q[0] + 6, q[1] - 7), p["name"], fill="#6b5838", font=f_s)

    def axis_line(d, ox, oy, f):
        ax = fn["axis"](f)
        if not ax:
            return
        p, q = fn["pos"](ax["pair"][0], f), fn["pos"](ax["pair"][1], f)
        dx, dz = q[0] - p[0], q[2] - p[2]; L = math.hypot(dx, dz) or 1
        a, b = [p[0] - dx / L * 9, p[2] - dz / L * 9], [p[0] + dx / L * 9, p[2] + dz / L * 9]
        A, B = P(ox, oy, *a), P(ox, oy, *b)
        n = 40
        for k in range(0, n, 2):
            d.line([(A[0] + (B[0] - A[0]) * k / n, A[1] + (B[1] - A[1]) * k / n), (A[0] + (B[0] - A[0]) * (k + 1) / n, A[1] + (B[1] - A[1]) * (k + 1) / n)], fill="#c33", width=2)
        sp = P(ox, oy, *ax["side"]); d.text((sp[0] - 18, sp[1] - 8), "KAMERA", fill="#c33", font=f_s)

    def actor(d, ox, oy, who, f, label=True):
        p = fn["pos"](who, f); y = fn["yaw"](who, f); c = P(ox, oy, p[0], p[2]); rr = 0.17 * sc
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=color[who], outline="#222", width=2)
        tip = (c[0] + math.sin(y) * rr * 2.3, c[1] + math.cos(y) * rr * 2.3)
        d.line([c, tip], fill="#222", width=3)
        if label:
            d.text((c[0] + rr + 3, c[1] - rr - 14), who, fill="#222", font=f_m)

    def cam(d, ox, oy, c, aspect, dashed, ok):
        p = P(ox, oy, c["pos"][0], c["pos"][2]); yaw = math.atan2(c["look"][0] - c["pos"][0], c["look"][2] - c["pos"][2])
        hf = 2 * math.atan(math.tan(math.radians(c["fov"]) / 2) * aspect)
        col = "#2b8a3e" if ok else "#d6336c"
        L = 1.3 * sc
        for e in (yaw - hf / 2, yaw + hf / 2):
            q = (p[0] + math.sin(e) * L, p[1] + math.cos(e) * L)
            if dashed:
                for k in range(0, 10, 2):
                    d.line([(p[0] + (q[0] - p[0]) * k / 10, p[1] + (q[1] - p[1]) * k / 10), (p[0] + (q[0] - p[0]) * (k + 1) / 10, p[1] + (q[1] - p[1]) * (k + 1) / 10)], fill=col, width=2)
            else:
                d.line([p, q], fill=col, width=2)
        d.rectangle([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6], fill=col if not dashed else "white", outline=col, width=2)

    if not plan:
        W, H = panel, panel
        img = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(img)
        grid(d, 0, 0); axis_line(d, 0, 0, 0)
        for who, a in r["actors"].items():
            ps = [P(0, 0, m["pos"][0], m["pos"][2]) for m in a["marks"]]
            for u, v in zip(ps, ps[1:]):
                if math.dist(u, v) > 1:
                    d.line([u, v], fill=color[who], width=3)
                    ang = math.atan2(v[1] - u[1], v[0] - u[0])
                    for s in (2.6, -2.6):
                        d.line([v, (v[0] + 12 * math.cos(ang + s), v[1] + 12 * math.sin(ang + s))], fill=color[who], width=3)
            for m, q in zip(a["marks"], ps):
                d.ellipse([q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9], outline=color[who], width=2, fill="white")
                d.text((q[0] - 4, q[1] - 8), str(m["i"]), fill=color[who], font=f_s)
            actor(d, 0, 0, who, r["frames"] - 1)
        d.rectangle([0, 0, panel - 1, head - 2], fill="white")
        d.text((10, 8), f"{r['id']}  denah, 1 kotak = 0,5 m", fill="#222", font=f_l)
        d.text((10, 32), "angka = tanda posisi, merah putus = garis 180, kamera hijau (16:9 putus)", fill="#555", font=f_s)
        d.rectangle([0, 0, panel - 1, panel - 1], outline="#999")
        img.save(out_png)
        return out_png
    shots = plan["shots"]
    rows = math.ceil((len(shots) + 1) / cols)
    img = Image.new("RGB", (cols * panel, rows * panel), "white"); d = ImageDraw.Draw(img)
    # panel 0: overview
    draw(r, None, out_png + ".tmp.png", cols, panel)
    img.paste(Image.open(out_png + ".tmp.png"), (0, 0)); os.remove(out_png + ".tmp.png")
    bad = {}
    for w in check_plan(r, plan):
        if w.startswith("shot "):
            bad.setdefault(int(w.split()[1].split("->")[-1]), []).append(w)   # an eyeline warning marks the shot after the cut
    for k, s in enumerate(shots, 1):
        pim = Image.new("RGB", (panel, panel), "white"); pd = ImageDraw.Draw(pim)   # own canvas: lines clip at the edge
        grid(pd, 0, 0); axis_line(pd, 0, 0, s["a"])
        for who in r["actors"]:
            p0, p1 = fn["pos"](who, s["a"]), fn["pos"](who, s["b"] - 1)
            if math.dist(p0, p1) > 0.05:
                pd.line([P(0, 0, p0[0], p0[2]), P(0, 0, p1[0], p1[2])], fill=color[who], width=2)
            actor(pd, 0, 0, who, s["a"])
        ok = s["id"] not in bad
        if s["cam"].get("w"):
            cam(pd, 0, 0, s["cam"]["w"], 16 / 9, True, ok)
        if s["cam"].get("v"):
            cam(pd, 0, 0, s["cam"]["v"], 9 / 16, False, ok)
        pd.rectangle([0, 0, panel - 1, head - 2], fill="white")
        pd.text((10, 8), f"shot {s['id']}  {s.get('size', '')}  f{s['a']}-{s['b'] - 1}" + ("" if ok else "  SALAH SISI"), fill="#222" if ok else "#d6336c", font=f_l)
        pd.text((10, 32), (s.get("what") or "")[:70], fill="#555", font=f_s)
        pd.rectangle([0, 0, panel - 1, panel - 1], outline="#999")
        img.paste(pim, ((k % cols) * panel, (k // cols) * panel))
    img.save(out_png)
    return out_png


def strip(r):
    return {k: v for k, v in r.items() if not k.startswith("_")}


def selftest():
    import tempfile
    bk = {"id": "X", "fps": 30, "dur": 4.0,
          "props": [{"name": "MEJA", "at": [0, -1.0], "size": [1.6, 0.3]}, {"name": "PAPAN", "at": [-0.6, -2.0]}],
          "actors": {"A": [{"at": 0, "pos": [-0.2, -1.5], "face": -0.8},
                           {"at": 50, "go": 30, "face": {"to": "B", "cheat": 0.1}}],
                     "B": [{"at": 0, "pos": [2.0, -0.5]}, {"at": 45, "go": 5, "pos": [0.45, -0.5], "face": {"to": "A", "cheat": 0.8}}]},
          "axis": [{"at": 0, "pair": ["B", "A"], "side": [0, 3]}]}
    r = resolve(bk, ".")
    fn = r["_fn"]
    assert fn["pos"]("B", 0) == [2.0, 0.0, -0.5] and abs(fn["pos"]("B", 60)[0] - 0.45) < 1e-9
    assert abs(fn["yaw"]("B", 20) - yaw_to([2, 0, -0.5], [0.45, 0, -0.5])) < 1e-9          # walking direction
    face_b = fn["yaw"]("B", 60)
    to_a = yaw_to([0.45, 0, -0.5], [-0.2, 0, -1.5])
    assert abs(abs(wrap(face_b - to_a)) - 0.8) < 1e-6, (face_b, to_a)
    assert math.cos(face_b) > math.cos(to_a)                                              # opened toward the camera (+z)
    assert abs(fn["yaw"]("A", 10) + 0.8) < 1e-9 and not r["warn"], r["warn"]
    cam_ok = {"pos": [-0.5, 1.2, 2.5], "look": [0, 1, -1], "fov": 50}
    cam_bad = {"pos": [0.5, 1.2, -2.6], "look": [0, 1, -1], "fov": 50}
    plan = {"shots": [{"id": 1, "a": 0, "b": 60, "size": "WS", "cam": {"v": cam_ok, "w": cam_ok}},
                      {"id": 2, "a": 60, "b": 90, "size": "MCU", "cam": {"v": cam_bad, "w": cam_ok}},
                      {"id": 3, "a": 90, "b": 120, "size": "INS", "cam": {"v": cam_bad, "w": cam_bad}}],
            "subs": [{"a": 20, "b": 40, "text": "HALO", "who": "B"}, {"a": 70, "b": 90, "text": "YA", "who": "A"}]}
    w = check_plan(r, plan)
    assert any(x.startswith("shot 2 9:16: camera crosses") for x in w), w
    assert not any(x.startswith("shot 1 ") or x.startswith("shot 3 ") for x in w), w
    assert any("1->2 9:16: A looks right then left" in x for x in w), w        # crossing the line flips the eyeline
    # props in hand: same hand kept, a jump to the other hand and two holders at once are warned
    bk2 = json.loads(json.dumps(bk))
    bk2["actors"]["A"][0]["hold"] = {"HP": "R"}
    bk2["actors"]["A"][1]["hold"] = {"HP": "L"}
    bk2["actors"]["B"][1]["hold"] = {"HP": "R"}
    w2 = resolve(bk2, ".")["warn"]
    assert any("HP jumps from the R hand to the L hand" in x for x in w2) and any("HP in the hands of B and A" in x for x in w2), w2
    bk2["actors"]["A"][1]["hold"] = {"HP": None}; bk2["actors"]["A"][1]["at"] = 44   # A puts it down before B takes it
    assert not [x for x in resolve(bk2, ".")["warn"] if "HP" in x], resolve(bk2, ".")["warn"]
    # automatic camera: MCU of A from B's side lands on the camera side, at the ShotSizes distance
    fc, note = frame_cam(r, {"who": "A", "over": "B"}, 60, "MCU")
    assert abs(math.dist([fc["v"]["pos"][0], fc["v"]["pos"][2]], [-0.2, -1.5]) - (1.45 / 2 / math.tan(math.radians(17.5)) + 0.21)) < 1e-2, fc
    assert fc["v"]["look"][1] == 0.98 and fc["w"]["fov"] == 35 and "WARN" not in note, (fc, note)
    assert any("still walking" in x for x in w), w
    bk["actors"]["B"][1]["at"] = 10
    assert any("m/s" in x for x in resolve(bk, ".")["warn"])
    d = tempfile.mkdtemp()
    try:
        draw(r, plan, os.path.join(d, "x.png"))
        draw(r, None, os.path.join(d, "y.png"))
    except ImportError:
        print("(Pillow missing: drawing not tested)")
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    src = sys.argv[1]
    base = os.path.dirname(os.path.abspath(src))
    bk = json.load(open(src, encoding="utf-8"))
    r = resolve(bk, base)
    stem = src[: -len(".blocking.json")] if src.endswith(".blocking.json") else os.path.splitext(src)[0]
    plan = part = None
    if "--plan" in sys.argv:
        pp = sys.argv[sys.argv.index("--plan") + 1]
        plan = json.load(open(pp, encoding="utf-8"))
        partp = pp.replace(".plan.json", ".part.json")
        part = json.load(open(partp, encoding="utf-8")) if os.path.exists(partp) else None
    json.dump(strip(r), open(stem + ".blocking.plan.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    png = draw(r, plan, stem + ".blocking.png")
    warns = r["warn"] + (check_plan(r, plan, part) if plan else [])
    print(f"{r['id']}: {len(r['actors'])} actors, {sum(len(a['marks']) for a in r['actors'].values())} marks, "
          f"{len(r['axis'])} axis -> {stem}.blocking.plan.json, {png}")
    for who, a in r["actors"].items():
        for m in a["marks"]:
            print(f"  {who:<8} mark {m['i']} f{m['f']:<4} ({m['pos'][0]:.2f}, {m['pos'][2]:.2f})  {m['note']}")
    for w in warns:
        print("WARN", w)
