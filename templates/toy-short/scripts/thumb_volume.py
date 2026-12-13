"""Volume (compilation) thumbnail, 1280x720, in the reference layout (references/reports/youtube.md §Thumbnail):
purple background, big "VOL. X", label "KOMPILASI CERITA PLOT TWIST", the lead character in the right corner, a strip
of the story thumbnails numbered 1..n, and "n CERITA · m MENIT".

usage: python scripts/thumb_volume.py spec.json          (python scripts/thumb_volume.py --selftest)
spec.json: {"out": "out/V01/KK-V01.thumb.jpg", "vol": 1, "menit": 31, "label": "KOMPILASI CERITA PLOT TWIST",
            "hero": "out/V01/E03.jpg",                # optional: the big frame on the right when there is no "lead"
            "stories": ["out/V01/E01.jpg", ...],      # one still per story (any size; cropped to 16:9)
            "lead": "out/V01/bagas_cutout.png"}       # optional: the lead character, PNG with transparency
The font is the subtitle font (public/fonts/LuckiestGuy-Regular.ttf).
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1280, 720
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "fonts", "LuckiestGuy-Regular.ttf")


def text(d, xy, s, size, fill, stroke=8, anchor="la"):
    f = ImageFont.truetype(FONT, size)
    d.text((xy[0], xy[1] + stroke * 0.8), s, font=f, fill="#111", anchor=anchor, stroke_width=stroke, stroke_fill="#111")
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill="#111")


def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def make(spec):
    img = Image.new("RGB", (W, H), "#1e1640")
    g = Image.new("L", (W, H), 0)
    ImageDraw.Draw(g).ellipse((-200, -260, 900, 700), fill=255)
    img.paste(Image.new("RGB", (W, H), "#4a3590"), (0, 0), g.filter(ImageFilter.GaussianBlur(160)))
    d = ImageDraw.Draw(img)
    # label + VOL. X
    lab = spec.get("label", "KOMPILASI CERITA PLOT TWIST")
    f = ImageFont.truetype(FONT, 34)
    tw = d.textlength(lab, font=f)
    d.rounded_rectangle((52, 52, 52 + tw + 44, 112), 12, fill="#f7d23a", outline="#111", width=5)
    d.text((74, 64), lab, font=f, fill="#1a1330")
    text(d, (48, 120), f"VOL. {spec['vol']}", 210, "#ffffff", stroke=12)
    n = len(spec["stories"])
    text(d, (56, 360), f"{n} CERITA · {spec['menit']} MENIT", 52, "#f7d23a", stroke=7)
    # strip of numbered story thumbnails along the bottom
    gap, y0 = 12, 500
    tw = (W - 2 * 40 - gap * (n - 1)) // n
    th = round(tw * 9 / 16)
    for i, p in enumerate(spec["stories"]):
        x = 40 + i * (tw + gap)
        t = cover(Image.open(p).convert("RGB"), tw, th)
        d.rounded_rectangle((x - 5, y0 - 5, x + tw + 5, y0 + th + 5), 10, fill="#111")
        img.paste(t, (x, y0))
        d.ellipse((x - 14, y0 - 16, x + 34, y0 + 32), fill="#f7d23a", outline="#111", width=4)
        d.text((x + 10, y0 + 8), str(i + 1), font=ImageFont.truetype(FONT, 30), fill="#1a1330", anchor="mm")
    if not (spec.get("lead") and os.path.exists(spec["lead"])):
        # no cut-out of the lead yet: a big tilted frame of the first story fills the right side instead
        hero = cover(Image.open(spec.get("hero", spec["stories"][0])).convert("RGB"), 560, 315)
        fr = Image.new("RGBA", (580, 335), "#111"); fr.paste(hero, (10, 10))
        fr = fr.rotate(3, expand=True, resample=Image.BICUBIC)
        img.paste(fr, (W - fr.width - 24, 60), fr)
    else:
        lead = Image.open(spec["lead"]).convert("RGBA")
        r = 440 / lead.height
        lead = lead.resize((round(lead.width * r), 440), Image.LANCZOS)
        img.paste(lead, (W - lead.width - 30, 20), lead)
    os.makedirs(os.path.dirname(spec["out"]) or ".", exist_ok=True)
    img.save(spec["out"], quality=92)
    return img


def selftest():
    import tempfile
    d = tempfile.mkdtemp()
    ps = []
    for i in range(7):
        p = os.path.join(d, f"s{i}.jpg"); Image.new("RGB", (1920, 1080), (40 * i, 120, 200)).save(p); ps.append(p)
    im = make({"out": os.path.join(d, "t.jpg"), "vol": 3, "menit": 31, "stories": ps})
    assert im.size == (W, H) and os.path.getsize(os.path.join(d, "t.jpg")) > 10000
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        make(json.load(open(sys.argv[1], encoding="utf-8")))
