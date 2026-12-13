"""Check Shorts titles against the formula measured on the reference channel (references/reports/youtube.md §Judul):
  "gue" in the title (526 rb vs 303 rb median views), <= 55 characters (530 rb vs 337 rb), exactly 1 emoji,
  format "(Bagian x/3)" for parts. Shape: [premis singkat dari sudut pandang "gue"] [1 emoji] (Bagian x/3)
  Example of the best: "Utang 187 Ribu Atas Nama Gue 🍚 (Bagian 1/3)" (5,05 jt).

usage: python scripts/judul.py "Panci Presto Gue Meledak Jam 11 💥 (Bagian 1/3)" ["judul 2" ...]
       python scripts/judul.py --selftest
Prints OK / the rules a title breaks; exit code 1 if any title breaks a rule.
"""
import re
import sys
import unicodedata

MAX = 55
PART = re.compile(r"\(Bagian [1-3]/3\)$")


def emojis(s):
    # shortcut: counts So-category symbols outside ASCII (covers the emoji the channel uses), not ZWJ sequences
    return [c for c in s if ord(c) > 0x2000 and unicodedata.category(c) == "So"]


def check(title, part=True):
    bad = []
    if not re.search(r"\b(gue|gw)\b", title, re.I):
        bad.append('tidak memuat "gue" (judul dengan "gue": median 526 rb vs 303 rb)')
    if len(title) > MAX:
        bad.append(f"{len(title)} karakter, > {MAX} (judul pendek: median 530 rb vs 337 rb)")
    n = len(emojis(title))
    if n != 1:
        bad.append(f"{n} emoji, harus tepat 1")
    if part and not PART.search(title):
        bad.append('tidak diakhiri "(Bagian x/3)"')
    return bad


def selftest():
    assert check("Utang 187 Ribu Atas Nama Gue 🍚 (Bagian 1/3)") == []
    assert len(check("Ada yang Manjat Pohon Mangga Pak RT Jam Satu Malem 🥭 (Bagian 1/3)")) == 2  # no gue, too long
    assert check("Gue 🍚🍜 (Bagian 2/3)") == ["2 emoji, harus tepat 1"]
    assert check("Panci Gue Meledak 💥", part=False) == [] and check("Panci Gue Meledak 💥") == ['tidak diakhiri "(Bagian x/3)"']
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    sys.stdout.reconfigure(encoding="utf-8")
    fail = False
    for t in sys.argv[1:]:
        b = check(t)
        fail |= bool(b)
        print(f"{'OK  ' if not b else 'GAGAL'} {t}  ({len(t)} karakter)" + "".join(f"\n      - {x}" for x in b))
    sys.exit(1 if fail else 0)
