"""Join a weekly Volume (16:9) like the reference compilations (references/reports/youtube.md §Kompilasi): every story
ends on a "TAMAT" card, the next opens with a ~4 s bumper ("CERITA KEDUA", 2-line title, "<SERIAL> · VOL. N"), and
the YouTube chapters + description come out with it.

usage: python scripts/merge_volume.py out/V01/KK-V01.volume.json [--dry]     (python scripts/merge_volume.py --selftest)

KK-V01.volume.json
{ "out": "out/V01/KK-V01.mp4", "serial": "KOS KOTAK", "vol": 1,
  "synopsis": "Tujuh cerita kos paling kacau minggu ini ...",          # 2-3 sentences that make people curious
  "hashtags": "#koskotak #animasi #ceritalucu #plotwist",
  "first_bumper": false,                                               # true = story 1 also gets a bumper
  "stories": [ {"file": "out/V01/KK-V01-E01-W.mp4", "title1": "PANCI PRESTO", "title2": "MELEDAK JAM 11",
                "chapter": "Panci Presto Meledak Jam 11"}, ... ] }
Writes: the cards (out/<dir>/cards/), the volume mp4, <out>.chapters.txt and <out>.deskripsi.txt (category to pick on
upload: Film & Animation). Cards are rendered with Remotion (compositions Tamat / Bumper in src/Root.tsx).
"""
import json
import os
import subprocess
import sys

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
TAMAT_S, BUMPER_S = 2.0, 4.0


def stamp(s):
    s = int(round(s))
    h, m, x = s // 3600, s // 60 % 60, s % 60
    return f"{h}:{m:02d}:{x:02d}" if h else f"{m}:{x:02d}"


def sequence(spec, durs):
    """[(kind, story index, seconds)] in play order, and chapters [(start s, title)]; durs = story lengths (s)"""
    seq, chapters, t = [], [], 0.0
    for i, (st, d) in enumerate(zip(spec["stories"], durs)):
        start = t
        if i > 0 or spec.get("first_bumper"):
            seq.append(("bumper", i, BUMPER_S)); t += BUMPER_S
        seq.append(("story", i, d)); t += d
        seq.append(("tamat", i, TAMAT_S)); t += TAMAT_S
        chapters.append((start, st.get("chapter") or f"{st['title1']} {st['title2']}".title()))
    return seq, chapters, t


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def render(comp, out, props=None):
    if os.path.exists(out):
        return
    cmd = ["npx", "remotion", "render", "src/index.ts", comp, out, "--gl=angle", "--timeout=180000", "--concurrency=2",
           f"--browser-executable={CHROME}"]
    if props:  # through a file: inline JSON in the command line makes npx hang on Windows (tested 11 Dec 2026)
        pf = os.path.splitext(out)[0] + ".props.json"
        json.dump(props, open(pf, "w", encoding="utf-8"), ensure_ascii=False)
        cmd.append("--props=" + pf)
    subprocess.run(cmd, check=True, shell=os.name == "nt", stdin=subprocess.DEVNULL)


def main(path, dry=False):
    spec = json.load(open(path, encoding="utf-8"))
    out = spec["out"]
    cards = os.path.join(os.path.dirname(out) or ".", "cards")
    durs = [duration(s["file"]) for s in spec["stories"]]
    seq, chapters, total = sequence(spec, durs)
    files = []
    for kind, i, _ in seq:
        if kind == "story":
            files.append(spec["stories"][i]["file"])
        elif kind == "tamat":
            files.append(os.path.join(cards, "tamat.mp4"))
        else:
            st = spec["stories"][i]
            files.append(os.path.join(cards, f"bumper_{i + 1}.mp4"))
            if not dry:
                os.makedirs(cards, exist_ok=True)
                render("Bumper", files[-1], {"n": i + 1, "title1": st["title1"], "title2": st["title2"],
                                             "serial": spec["serial"], "vol": spec["vol"]})
    if not dry:
        os.makedirs(cards, exist_ok=True)
        render("Tamat", os.path.join(cards, "tamat.mp4"))
        # re-encode join: the cards are silent and encoded apart, so concat demuxer + copy would break the audio
        args = ["ffmpeg", "-v", "error", "-y"]
        for f in files:
            args += ["-i", f]
        flt = ""
        for k, f in enumerate(files):
            has_a = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                                    "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip() != ""
            flt += f"[{k}:v]fps=30,scale=1920:1080,setsar=1,format=yuv420p[v{k}];"
            flt += (f"[{k}:a]aresample=48000,aformat=channel_layouts=stereo[a{k}];" if has_a else
                    f"anullsrc=r=48000:cl=stereo,atrim=duration={duration(f):.3f}[a{k}];")
        flt += "".join(f"[v{k}][a{k}]" for k in range(len(files))) + f"concat=n={len(files)}:v=1:a=1[v][a]"
        args += ["-filter_complex", flt, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
                 "-c:a", "aac", "-b:a", "192k", out]
        subprocess.run(args, check=True)
    stem = os.path.splitext(out)[0]
    chap = "\n".join(f"{stamp(t)} {c}" for t, c in chapters)
    open(stem + ".chapters.txt", "w", encoding="utf-8").write(chap + "\n")
    n = len(spec["stories"])
    desk = (f"{spec.get('synopsis', '').strip()}\n\n{chap}\n\n{spec.get('hashtags', '').strip()}\n").lstrip()
    open(stem + ".deskripsi.txt", "w", encoding="utf-8").write(desk)
    print(f"{out}: {n} cerita, {stamp(total)} ({total / 60:.1f} menit){' [dry]' if dry else ''}")
    print(f"thumbnail: \"{n} CERITA · {round(total / 60)} MENIT\"  ·  kategori YouTube: Film & Animation")
    print(chap)


def selftest():
    spec = {"stories": [{"title1": "A", "title2": "B", "chapter": "Cerita A"}, {"title1": "PANCI", "title2": "MELEDAK"}]}
    seq, ch, t = sequence(spec, [100.0, 200.0])
    assert [k for k, _, _ in seq] == ["story", "tamat", "bumper", "story", "tamat"], seq
    assert ch == [(0.0, "Cerita A"), (102.0, "Panci Meledak")] and t == 308.0, (ch, t)
    seq, ch, _ = sequence(dict(spec, first_bumper=True), [100.0, 200.0])
    assert seq[0][0] == "bumper" and ch[1][0] == 106.0
    assert stamp(102) == "1:42" and stamp(3725) == "1:02:05"
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        main(sys.argv[1], dry="--dry" in sys.argv)
