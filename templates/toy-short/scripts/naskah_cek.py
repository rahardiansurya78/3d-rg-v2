"""Script doctor, measured half (step 5b): everything about a script that can be counted, so the jury (the other half,
references/script_doctor.md) can spend its attention on taste: hook, jokes, twist, logic.

usage:  python scripts/naskah_cek.py naskah/V01/<SERI>-V01-E01.md
        python scripts/naskah_cek.py --selftest
Reads the step-5 script format: "## Part N" sections with a table | # | Siapa | Baris | Gambar |, a "**Twist" bullet,
and the upload lines "**Judul Part N:**", "**Caption:**", "**Komentar sematan:**". Prints per part the numbers vs the
targets (STYLE_BIBLE.md) and WARN lines; exit code 1 when a hard rule breaks (duration, title, BUANG marker).

Targets: ~123 words/min spoken; Part 65-95 s; sentence median ~5 words; ~1/3 fragments <= 3 words; dialogue ~10 %
of sentences; the first 3 seconds (~6 words) carry the anomaly with a number or a time; a line above 14 words is
hard to subtitle in 2-3 word chunks; no content word of the twist in Part 1 or in title / caption / pinned comment.
"""
import os
import re
import statistics
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from judul import check as judul_check  # noqa: E402

WPM = 123
DUR = (65, 95)
LONG_LINE = 14
NUM = re.compile(r"\d|\b(nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu|"
                 r"puluh|ratus|ribu|juta|goceng|ceban|gocap|jam|menit|detik)\b", re.I)
STOP = set("yang dan atau tapi juga udah sudah belum masih nggak tidak gue lo kamu dia mereka kita kami ini itu ada "
           "buat untuk dari pakai sama dengan kayak semua satu dua tiga bukan cuma lagi pagi malam hari".split())


def words(s):
    return re.findall(r"[0-9A-Za-zÀ-ÿ]+(?:[-'][0-9A-Za-zÀ-ÿ]+)*", s)


def sentences(s):
    return [x.strip() for x in re.split(r"(?<=[.!?…])\s+", s.strip()) if words(x)]


def parse(text):
    parts, cur, meta, last = {}, None, {}, None
    for line in text.splitlines():
        m = re.match(r"##\s+Part\s+(\d)", line)
        if m:
            cur = parts.setdefault(int(m.group(1)), [])
            continue
        if line.startswith("## "):
            cur = None
        if cur is not None and line.startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 3 and not set(cells[0]) <= set("-: ") and cells[0] not in ("#",):
                cur.append({"no": cells[0], "who": cells[1], "text": cells[2], "pic": cells[3] if len(cells) > 3 else ""})
        m = re.match(r"\s*-\s+\*\*(Premis|Petunjuk[^*]*|Aturan[^*]*|Twist[^*]*|Judul Part (\d)|Caption|Komentar sematan)[^*]*\*\*\s*(.*)", line)
        if m:
            g = m.group(1)
            key = next((k for k in ("premis", "petunjuk", "aturan", "twist") if g.lower().startswith(k)), None) \
                or (f"judul{m.group(2)}" if m.group(2) else g.lower())
            meta[key] = m.group(3).strip()
            last = key
        elif line.startswith("  ") and not line.lstrip().startswith(("-", "|")) and meta and last:
            meta[last] += " " + line.strip()           # bullet continued on the next line
        elif not line.strip() or line.startswith(("#", "|")):
            last = None
    return parts, meta


def check_part(n, rows):
    """returns (report lines, warns, hard errors)"""
    spoken = [r for r in rows if "BUANG" not in r["who"] and "BUANG" not in r["text"]]
    allw = sum(len(words(r["text"])) for r in spoken)
    dur = allw / WPM * 60
    sents = [(r["who"], s) for r in spoken for s in sentences(r["text"])]
    lens = [len(words(s)) for _, s in sents]
    frag = sum(1 for x in lens if x <= 3) / max(1, len(lens))
    dial = sum(1 for w, _ in sents if w.upper() not in ("NARATOR", "NARRATOR")) / max(1, len(sents))
    rep = [f"Part {n}: {len(spoken)} baris, {allw} kata = ±{dur:.0f} dtk bicara (target {DUR[0]}-{DUR[1]} dtk termasuk "
           f"jeda dan kartu), kalimat median {statistics.median(lens) if lens else 0:g} kata (±5), fragmen <= 3 kata "
           f"{frag:.0%} (±33%), dialog {dial:.0%} kalimat (±10%)"]
    warn, hard = [], []
    if not DUR[0] * 0.75 <= dur <= DUR[1]:
        hard.append(f"Part {n}: ±{dur:.0f} dtk bicara, di luar {DUR[0] * 0.75:.0f}-{DUR[1]} (narasi ±80% dari {DUR[0]}-{DUR[1]} dtk)")
    if lens and not 3.5 <= statistics.median(lens) <= 7:
        warn.append(f"Part {n}: kalimat median {statistics.median(lens):g} kata (referensi ±5)")
    if not 0.2 <= frag <= 0.5:
        warn.append(f"Part {n}: fragmen {frag:.0%} (referensi ±33%: kalimat potong 1-3 kata memberi ritme)")
    if not 0.03 <= dial <= 0.25:
        warn.append(f"Part {n}: dialog {dial:.0%} kalimat (referensi ±10%: narator yang bercerita)")
    first = " ".join(words(spoken[0]["text"])[:7]) if spoken else ""
    rep.append(f"  3 detik pertama: \"{first} …\"")
    if spoken and not NUM.search(first):
        warn.append(f"Part {n}: 3 detik pertama tanpa angka/jam/uang (\"{first}\"): hook terbaik = anomali + angka")
    for r in spoken:
        if len(words(r["text"])) > LONG_LINE:
            warn.append(f"Part {n} baris {r['no']}: {len(words(r['text']))} kata (> {LONG_LINE}: pecah jadi dua baris)")
        if not r["pic"].strip():
            warn.append(f"Part {n} baris {r['no']}: kolom Gambar kosong")
    tail = rows[-1] if rows else None
    if n < 3 and not (tail and ("BUANG" in tail["who"] or "BUANG" in tail["text"])):
        hard.append(f"Part {n}: baris terakhir bukan kartu BERSAMBUNG [BUANG DI EPISODE]")
    if n > 1 and not any("BUANG" in r["who"] or "BUANG" in r["text"] for r in rows[:3]):
        warn.append(f"Part {n}: hook ulang di awal belum ditandai [BUANG DI EPISODE]")
    return rep, warn, hard


def twist_leak(meta, parts):
    same = lambda a, b: a.startswith(b) or b.startswith(a)   # shortcut: prefix match as a stemmer (kaki ~ kakinya)
    # only words that belong to the twist alone: premise, planted clues and rules are meant to be on screen
    known = {w.lower() for k in ("premis", "petunjuk", "aturan") for w in words(meta.get(k, ""))}
    tw = {w.lower() for w in words(meta.get("twist", "")) if len(w) >= 4 and w.lower() not in STOP
          and not any(same(w.lower(), k) for k in known if len(k) >= 4)}
    out = []
    if not tw:
        return out
    places = [("judul Part 1", meta.get("judul1", "")), ("caption", meta.get("caption", "")),
              ("komentar sematan", meta.get("komentar sematan", ""))]
    places += [(f"Part 1 baris {r['no']}", r["text"]) for r in parts.get(1, [])]
    for name, txt in places:
        hit = sorted({t for t in tw for w in words(txt) if len(w) >= 4 and same(t, w.lower())})
        if hit:
            out.append(f"kata twist muncul di {name}: {', '.join(hit)} (juri: bocor atau petunjuk yang memang ditanam?)")
    return out


def run(text):
    parts, meta = parse(text)
    rep, warn, hard = [], [], []
    if not parts:
        hard.append("tidak ada bagian '## Part N' dengan tabel | # | Siapa | Baris | Gambar |")
    for n in sorted(parts):
        a, b, c = check_part(n, parts[n])
        rep += a; warn += b; hard += c
        t = meta.get(f"judul{n}")
        if t is None:
            warn.append(f"Part {n}: tidak ada baris **Judul Part {n}:**")
        else:
            hard += [f"judul Part {n}: {x}" for x in judul_check(t)]
    if 1 in parts and not meta.get("komentar sematan"):
        warn.append("Part 1: tidak ada **Komentar sematan:** (pertanyaan tersangka dengan pilihan nama)")
    warn += twist_leak(meta, parts)
    return rep, warn, hard


def selftest():
    doc = """# X
- **Premis:** tiap pagi ada satu kaus kaki di mesin; Bu Tini memotong gaji.
- **Twist (Part 3):** Bu Tini mencuci kaus kaki almarhum
  suaminya.
## Part 1
| # | Siapa | Baris | Gambar |
|---|---|---|---|
| 1 | NARATOR | Jam tujuh kurang satu, mesin tiga udah ada isinya. | [CU jam] |
| 2 | NARATOR | Satu kaus kaki. Kuning. | [insert] |
| 3 | BU TINI | Potong gaji. Goceng. | |
| — | `[BUANG DI EPISODE]` | kartu BERSAMBUNG | |
## Untuk unggahan
- **Judul Part 1:** Kaus Kaki Misterius di Laundry Gue 🧦 (Bagian 1/3)
- **Komentar sematan:** Kaus kaki almarhum siapa? Mbak Ayu? 👇
"""
    parts, meta = parse(doc)
    assert [r["no"] for r in parts[1]] == ["1", "2", "3", "—"] and meta["judul1"].startswith("Kaus"), (parts, meta)
    rep, warn, hard = run(doc)
    assert any("di luar" in h for h in hard), hard                            # far too short
    assert not any("BERSAMBUNG" in h for h in hard) and not any("judul" in h for h in hard), hard
    assert any("Gambar kosong" in w for w in warn), warn
    assert not any("3 detik pertama tanpa angka" in w for w in warn), warn    # "Jam tujuh" is a time
    assert any("almarhum" in w and "komentar sematan" in w for w in warn), warn   # twist-only word in the pinned comment
    assert not any("kaus" in w.split(": ")[-1] for w in warn if "twist" in w), warn  # premise words are not leaks
    assert parse(doc)[1]["twist"].endswith("suaminya."), parse(doc)[1]               # continued bullet line
    assert sentences("Satu kaus kaki. Kuning.") == ["Satu kaus kaki.", "Kuning."]
    print("selftest ok")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    rep, warn, hard = run(open(sys.argv[1], encoding="utf-8").read())
    print("\n".join(rep))
    for w in warn:
        print("WARN", w)
    for h in hard:
        print("SALAH", h)
    print(f"{len(hard)} salah, {len(warn)} peringatan" + ("" if hard else " — lanjut ke juri (references/script_doctor.md)"))
    sys.exit(1 if hard else 0)
