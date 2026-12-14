"""Animatic (story reel): a quick low-resolution render of the whole part WITH the real mix and a shot label burned in,
to judge rhythm, comedy timing and blocking in minutes, before the night render (step 9b, after the still sheets).

usage:  python scripts/animatic.py <COMP> episode/<PART>.plan.json [audio/mix.wav] [--scale 0.5|0.25] [--nth 3]
writes  out/animatic/<COMP>.animatic.mp4   (label top-left: "shot 12 MCU  f1234", from the plan)

Same composition and plan as the final render, so what is approved here is what the night queue renders. Only every
nth frame is rendered (default 3, held for 3 frames: motion steps like stop-motion, cuts and lines stay frame-exact)
at half size; scenes that read the "post" input props (Look.tsx pattern) also skip ink and lens blur. A frame costs
about the same at any resolution, so --nth is what buys the speed (nth 3: ~2.8x faster than the final render).
"""
import json
import os
import subprocess
import sys
import tempfile
import time

CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
FONT = "C\\:/Windows/Fonts/arial.ttf"   # escaped for the ffmpeg filter (-vf)


def labels(plan):
    """ffmpeg filter: one drawtext per shot, shown only inside the shot's frames (passed with -vf: newer ffmpeg builds
    dropped -filter_script; ~250 chars per shot stays far below the Windows command-line limit)"""
    parts = []
    for s in plan["shots"]:
        txt = f"shot {s['id']} {s.get('size', '')}".replace(":", "\\:").replace("'", "")
        parts.append(f"drawtext=fontfile='{FONT}':text='{txt}  f%{{frame_num}}':start_number=0:x=12:y=12:fontsize=h/34:"
                     f"fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6:enable='between(n,{s['a']},{s['b'] - 1})'")
    return ",".join(parts)


def opt(argv, name, default):
    if name in argv:
        i = argv.index(name)
        return argv[i + 1], argv[:i] + argv[i + 2:]
    return default, argv


def main(argv):
    scale, argv = opt(argv, "--scale", "0.5")
    nth, argv = opt(argv, "--nth", "3")
    scale, nth = float(scale), int(nth)
    if scale not in (0.25, 0.5):
        sys.exit("--scale 0.25 or 0.5 (H.264 needs even pixel sizes: 1080 x 0.25 = 270, x 0.5 = 540)")
    comp, plan_path = argv[0], argv[1]
    audio = argv[2] if len(argv) > 2 else None
    plan = json.load(open(plan_path, encoding="utf-8"))
    tmp = tempfile.mkdtemp()
    props = os.path.join(tmp, "props.json")
    json.dump({"post": {"ink": False, "lens": False}}, open(props, "w"))
    seq = os.path.join(tmp, "seq")
    env = dict(os.environ)
    rt = env.get("REMOTION_TMP", "D:/remotion-tmp")
    env.update(TEMP=rt, TMP=rt, REMOTION_TMP=rt)
    t0 = time.time()
    # every nth frame as a JPEG sequence (measured 14 Dec 2026: a frame costs ~1.4 s whatever the resolution, so only
    # skipping frames saves time; nth 3 = 2.8x faster), each held nth frames on the 30 fps timeline
    subprocess.run(["node", "node_modules/@remotion/cli/remotion-cli.js", "render", "src/index.ts", comp, seq,
                    "--sequence", f"--every-nth-frame={nth}", "--image-format=jpeg", f"--scale={scale}", f"--props={props}",
                    "--browser-executable", CHROME, "--gl", "angle", "--timeout", "180000", "--concurrency", "2"],
                   check=True, env=env, stdin=subprocess.DEVNULL)
    t1 = time.time()
    files = sorted(os.listdir(seq), key=lambda x: int("".join(ch for ch in x if ch.isdigit()) or 0))
    for i, fn in enumerate(files):
        os.replace(os.path.join(seq, fn), os.path.join(seq, f"f{i:05d}.jpg"))
    out = f"out/animatic/{comp}.animatic.mp4"
    os.makedirs(os.path.dirname(out), exist_ok=True)
    fps = plan.get("fps", 30)
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", f"{fps}/{nth}", "-i", os.path.join(seq, "f%05d.jpg")]
    if audio:
        cmd += ["-i", audio, "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "128k", "-shortest"]
    cmd += ["-vf", f"fps={fps}," + labels(plan), "-c:v", "libx264", "-crf", "26", "-preset", "veryfast",
            "-pix_fmt", "yuv420p", out]
    subprocess.run(cmd, check=True)
    n = plan["frames"]
    print(f"{out}: {len(files)} of {n} frames rendered in {t1 - t0:.0f} s ({(t1 - t0) / n:.2f} s per timeline frame, "
          f"scale {scale}, nth {nth}) + {time.time() - t1:.0f} s labels/audio")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1:])
