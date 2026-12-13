"""speak.json (voiced span per line, from mix_toy.py) -> words.json (time + speaker + syllables per word).

usage: python scripts/words.py out/audio/<part>/speak.json [words.json]     (default: next to speak.json)
       python scripts/words.py --selftest

Word times are ESTIMATED: each line's voiced span is shared out by syllable count (Indonesian: one syllable per vowel
group, ai/au/oi/ei counted once) with a short gap after a comma or full stop. Good enough for 2-3-word subtitles and
lip flap. shortcut: estimate, not forced alignment; upgrade by replacing "s"/"e" with speech-to-text word times
(ElevenLabs Scribe) when a line's subtitles visibly drift from the voice.
words.json: {"fps": 30, "words": [{"w": "HARGANYA", "s": 2.43, "e": 2.98, "who": "SUMI", "line": 1, "syl": 3,
             "punct": ""}, ...]}
"""
import json
import os
import re
import sys

PAUSE = {",": 0.6, ".": 1.0, "?": 1.0, "!": 1.0, "…": 1.2}   # gap after the word, in syllable units


def syllables(word):
    w = re.sub(r"[^a-z]", "", word.lower())
    # every vowel is a syllable (na-ik, la-in); ai/au/oi/ei only merge at the end of a word (pa-kai, ka-lau, am-boi)
    return max(1, len(re.findall(r"[aiueo]", w)) - (1 if re.search(r"(ai|au|oi|ei)$", w) else 0))


def split_line(line):
    words = []
    for tok in line["text"].split():
        core = tok.rstrip(",.?!…")
        words.append({"w": core.upper(), "punct": tok[len(core):], "syl": syllables(core)})
    units = [x["syl"] + (PAUSE.get(x["punct"][:1], 0.0) if i < len(words) - 1 else 0.0) for i, x in enumerate(words)]
    span, total, t = line["e"] - line["s"], sum(units), line["s"]
    for x, u in zip(words, units):
        x["s"] = round(t, 3)
        x["e"] = round(t + span * x["syl"] / total, 3)
        t += span * u / total
    return words


def build(speak):
    out = []
    for i, ln in enumerate(speak["lines"]):
        for x in split_line(ln):
            out.append({"w": x["w"], "s": x["s"], "e": x["e"], "who": ln["who"], "line": i, "syl": x["syl"], "punct": x["punct"]})
    return {"fps": speak.get("fps", 30), "words": out}


def selftest():
    d = build({"fps": 30, "lines": [{"who": "A", "text": "Es teh satu, Bu!", "s": 1.0, "e": 2.0}]})
    w = d["words"]
    assert [x["w"] for x in w] == ["ES", "TEH", "SATU", "BU"] and w[2]["syl"] == 2 and w[3]["punct"] == "!"
    assert abs(w[0]["s"] - 1.0) < 1e-6 and abs(w[-1]["e"] - 2.0) < 1e-3, w
    assert all(a["e"] <= b["s"] + 1e-6 for a, b in zip(w, w[1:]))
    assert w[3]["s"] - w[2]["e"] > 0.05  # comma pause
    assert [syllables(x) for x in ("naik", "kalau", "pakai", "harganya", "lain")] == [2, 2, 2, 3, 2]
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(src), "words.json")
    data = build(json.load(open(src, encoding="utf-8")))
    json.dump(data, open(dst, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    for x in data["words"]:
        print(f"{x['s']:6.2f}-{x['e']:5.2f}  {x['who']:<6} {x['w']}{x['punct']}")
