"""Lembar tokoh (character sheet): turnaround (depan, 3/4, samping, belakang) + all 12 expressions of one toy in one
image, to approve a character before it goes into a part (step 2 / step 8).

usage:  python scripts/char_sheet.py SUMI                       a CAST entry (src/toy/cast.ts)
        python scripts/char_sheet.py --spec spec.json NAME       a spec under test (ToySpec JSON), NAME = label
writes  out/tokoh/<NAME>.sheet.jpg   (renders the CharSheet composition with scripts/stills.mjs, ~1 min)
"""
import json
import os
import subprocess
import sys
import tempfile

VIEWS = ["depan", "3/4", "samping", "belakang"]
EXPRS = ["neutral", "stern", "smug", "surprised", "worried", "laugh", "cry", "suspicious", "relieved", "shy", "sleepy", "angry"]


def tile(paths, name, out):
    from PIL import Image, ImageDraw, ImageFont
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 22)
    except OSError:
        font = ImageFont.load_default()
    vw, vh = 360, 450          # turnaround cell
    ew, eh = 240, 300          # expression cell
    W, top = vw * 4, 50
    H = top + vh + 2 * (eh + 30) + 10
    sheet = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(sheet)
    d.text((12, 12), f"LEMBAR TOKOH  {name}", fill="#222", font=font)
    for i, p in enumerate(paths):
        im = Image.open(p).convert("RGB")
        if i < 4:
            x, y = i * vw, top
            sheet.paste(im.resize((vw, vh)), (x, y))
            d.text((x + 8, y + vh - 28), VIEWS[i], fill="#222", font=font)
        else:
            k = i - 4
            x, y = (k % 6) * ew, top + vh + 10 + (k // 6) * (eh + 30)
            sheet.paste(im.resize((ew, eh)), (x, y))
            d.text((x + 6, y + eh + 2), EXPRS[k], fill="#222", font=font)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out, quality=90)
    return out


def main(argv):
    if argv[:1] == ["--spec"]:
        props, name = {"spec": json.load(open(argv[1], encoding="utf-8"))}, argv[2]
    else:
        props, name = {"who": argv[0]}, argv[0]
    tmp = tempfile.mkdtemp()
    frames = ",".join(str(i) for i in range(len(VIEWS) + len(EXPRS)))
    env = dict(os.environ, COMP="CharSheet", PROPS=json.dumps(props))
    subprocess.run(["node", "scripts/stills.mjs", os.path.join(tmp, "c"), frames, "1"], check=True, env=env)
    paths = [os.path.join(tmp, f"c{i}.jpg") for i in range(len(VIEWS) + len(EXPRS))]
    print(tile(paths, name, f"out/tokoh/{name}.sheet.jpg"))


if __name__ == "__main__":
    if not sys.argv[1:]:
        sys.exit(__doc__)
    main(sys.argv[1:])
