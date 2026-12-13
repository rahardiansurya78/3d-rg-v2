"""Overlay the 9:16 safe-zone guide on rendered frames and lay them side by side.

usage: python zona_cek.py out.jpg frame1.jpg frame2.jpg ...   (frames: 9:16 stills at any scale)
The guide (references/zona_aman_9x16.png, 1080x1920) is blended at 38 %: red = keep empty of anything that carries
the message, green = safe, purple = the key message. Look at the sheet: faces, text props and subtitles must sit in
green/purple; the key visual or text of the shot belongs in purple.
"""
import sys
from pathlib import Path
from PIL import Image

GUIDE = Path(__file__).resolve().parent.parent / "references" / "zona_aman_9x16.png"


def main(out: str, frames: list[str]) -> None:
    if not frames:
        raise SystemExit(__doc__)
    first = Image.open(frames[0])
    w, h = first.size
    if abs(w / h - 9 / 16) > 0.01:
        raise SystemExit(f"{frames[0]} is {w}x{h}, not 9:16")
    guide = Image.open(GUIDE).convert("RGB").resize((w, h))
    sheet = Image.new("RGB", (w * len(frames), h))
    for i, f in enumerate(frames):
        im = Image.open(f).convert("RGB").resize((w, h))
        sheet.paste(Image.blend(im, guide, 0.38), (w * i, 0))
    sheet.save(out, quality=88)
    print(f"{out}: {len(frames)} frames")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
