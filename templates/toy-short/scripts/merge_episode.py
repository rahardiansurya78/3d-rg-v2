# Merge Part 1-3 into the YouTube episode (9:16), cutting the [BUANG DI EPISODE] spans
# (references/produksi_distribusi.md §2: BERSAMBUNG card at the end of Part 1-2, re-hook at the start of Part 2-3).
# Spec JSON (written during production from words.json / the shot list; drops should sit on whole-shot boundaries):
#   { "out": "out/V01/KK-V01-E02.mp4",
#     "parts": [ { "file": "out/V01/KK-V01-E02-P1.mp4", "drop": [[76.0, 80.0]] },
#                { "file": "out/V01/KK-V01-E02-P2.mp4", "drop": [[0, 7.2], [81.0, 85.0]] },
#                { "file": "out/V01/KK-V01-E02-P3.mp4", "drop": [[0, 6.1]] } ],
#     "fade": 0.04 }                       # optional: audio fade in/out (s) at every join, avoids clicks
# Times are seconds inside each part file; "end" may be written as null for "until the end of the part".
# Usage: python scripts/merge_episode.py <spec.json>   -> writes "out", prints kept seconds and the episode length.
import json, subprocess, sys

FPS = 30


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def keep_ranges(dur, drops):
    """Complement of the drop spans inside [0, dur], snapped to whole frames. Raises on bad specs."""
    spans = []
    for a, b in drops:
        b = dur if b is None else b
        if not (0 <= a < b <= dur + 1e-3):
            raise ValueError(f"rentang buang {a}-{b} di luar durasi part ({dur:.2f} dtk)")
        spans.append((round(a * FPS) / FPS, min(dur, round(b * FPS) / FPS)))
    spans.sort()
    for (a0, b0), (a1, b1) in zip(spans, spans[1:]):
        if a1 < b0:
            raise ValueError(f"rentang buang tumpang tindih: {a0}-{b0} dan {a1}-{b1}")
    keep, t = [], 0.0
    for a, b in spans:
        if a - t > 1 / FPS:
            keep.append((t, a))
        t = b
    if dur - t > 1 / FPS:
        keep.append((t, dur))
    return keep


def main(spec_path):
    spec = json.load(open(spec_path, encoding="utf8"))
    fade = float(spec.get("fade", 0.04))
    args, chains, labels, total, i = ["ffmpeg", "-v", "error", "-y"], [], [], 0.0, 0
    for k, part in enumerate(spec["parts"]):
        args += ["-i", part["file"]]
        dur = duration(part["file"])
        for a, b in keep_ranges(dur, part.get("drop", [])):
            d = b - a
            fo = max(0.0, d - fade)
            chains.append(f"[{k}:v]trim=start={a:.4f}:end={b:.4f},setpts=PTS-STARTPTS[v{i}]")
            chains.append(f"[{k}:a]atrim=start={a:.4f}:end={b:.4f},asetpts=PTS-STARTPTS,"
                          f"afade=t=in:d={fade}:st=0,afade=t=out:d={fade}:st={fo:.4f}[a{i}]")
            labels.append(f"[v{i}][a{i}]")
            total += d
            print(f"part {k + 1}: pakai {a:.2f}-{b:.2f} ({d:.2f} dtk)")
            i += 1
    chains.append("".join(labels) + f"concat=n={i}:v=1:a=1[v][a]")
    args += ["-filter_complex", ";".join(chains), "-map", "[v]", "-map", "[a]", "-r", str(FPS),
             "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
             "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", spec["out"]]
    subprocess.run(args, check=True)
    real = duration(spec["out"])
    m, s = divmod(real, 60)
    note = " (di atas 3 menit: YouTube menganggapnya video panjang, sesuai keputusan pengguna)" if real > 180 else ""
    print(f"episode {spec['out']}: {int(m)}:{s:05.2f} (rencana {total:.2f} dtk){note}")
    if abs(real - total) > 0.2:
        sys.exit(f"durasi hasil {real:.2f} beda dari rencana {total:.2f} dtk")


def selftest():
    assert keep_ranges(80, [[76, 80]]) == [(0.0, 76.0)]
    assert keep_ranges(85, [[0, 7.2], [81, None]]) == [(7.2, 81.0)]
    assert keep_ranges(75, []) == [(0.0, 75.0)]
    for bad in ([[70, 90]], [[5, 3]], [[0, 10], [5, 12]]):
        try:
            keep_ranges(80, bad)
        except ValueError:
            continue
        raise AssertionError(f"spesifikasi salah lolos: {bad}")
    print("selftest ok")


if __name__ == "__main__":
    selftest() if sys.argv[1] == "--selftest" else main(sys.argv[1])
