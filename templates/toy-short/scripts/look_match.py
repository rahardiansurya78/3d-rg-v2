"""Look-match, deeper (priority 5): measure OUR frames against the REFERENCE frames per aspect, the toy counterpart of
cartoon-3d-short's 7 look reports. Numbers per aspect, each with the reference median and a verdict:
  light    luma, contrast, black point p5, white point p95, saturation, shadow tint and highlight tint (hue, chroma)
  ink      line coverage (% of pixels), line width (px at 1080 wide), line darkness, line colour
  texture  fine detail on flat surfaces (mean |Laplacian| away from edges), surface noise; codec noise counts as
           detail, so compare clean renders with --jpeg (re-compress ours like the reference frames were)
Day and night are compared apart (reference frames split by luma at .40; ours by the name given).

usage: python scripts/look_match.py --ref <dir of reference jpgs> --day a.png b.png ... [--night c.png ...]
                                    [--out out/look/look_match.md]          (python scripts/look_match.py --selftest)
Reference frames: references/frames/*.jpg of the skill (80 frames from 20 videos).
The character (proportions, face) is not measured automatically: look at the side-by-side sheet sbs_sheet.py makes.
"""
import argparse
import glob
import os
import statistics
import sys

import cv2
import numpy as np

W = 1080
NIGHT_LUMA = 0.40


def load(p, jpeg=0):
    im = cv2.imread(p, cv2.IMREAD_COLOR)
    if im is None:
        raise SystemExit(f"cannot read {p}")
    h = round(im.shape[0] * W / im.shape[1])
    im = cv2.resize(im, (W, h), interpolation=cv2.INTER_AREA)
    if jpeg:  # the reference frames went through YouTube's codec + JPEG: compression adds "detail" a clean PNG lacks
        im = cv2.imdecode(cv2.imencode(".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, jpeg])[1], cv2.IMREAD_COLOR)
    return im


def tint(ycc, mask):
    """mean chroma of the masked pixels as (hue deg, chroma) in YCrCb units / 255"""
    if mask.sum() < 50:
        return 0.0, 0.0
    cr = ycc[..., 1][mask].mean() / 255 - 0.5
    cb = ycc[..., 2][mask].mean() / 255 - 0.5
    return float(np.degrees(np.arctan2(cr, cb)) % 360), float(np.hypot(cr, cb))


def measure(bgr):
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb).astype(np.float32)
    p5, p20, p80, p95 = np.percentile(g, [5, 20, 80, 95])
    sh_h, sh_c = tint(ycc, g <= p20)
    hi_h, hi_c = tint(ycc, g >= p80)
    # ink: thin dark structures = black-hat (closing - image) above a threshold, cleaned of specks
    u8 = (g * 255).astype(np.uint8)
    bh = cv2.morphologyEx(u8, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    line = (bh > 28).astype(np.uint8)
    line = cv2.morphologyEx(line, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(line, 8)
    keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] >= 25
    line = keep[lab].astype(np.uint8)
    area = int(line.sum())
    cnts, _ = cv2.findContours(line, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    per = sum(len(c) for c in cnts)
    width = 2 * area / per if per else 0.0            # a strip of width w and length L: area wL, perimeter ~2L
    lm = line.astype(bool)
    col = bgr[lm].mean(0)[::-1] if area else np.zeros(3)
    # texture: |Laplacian| on flat surfaces (away from any edge, so it is surface detail, not outlines)
    edges = cv2.dilate(cv2.Canny(u8, 40, 120), np.ones((7, 7), np.uint8)) > 0
    lap = np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3))
    flat = ~edges
    return {"luma": float(g.mean()), "kontras": float(g.std()), "p5": float(p5), "p95": float(p95),
            "sat": float(hsv[..., 1].mean() / 255),
            "bayangan_hue": sh_h, "bayangan_chroma": sh_c, "terang_hue": hi_h, "terang_chroma": hi_c,
            "tinta_cakupan_%": 100 * area / line.size, "tinta_lebar_px": float(width),
            "tinta_gelap": float(g[lm].mean()) if area else 0.0,
            "tinta_warna": "#%02x%02x%02x" % tuple(int(x) for x in col),
            "tekstur_detail": float(lap[flat].mean() * 100) if flat.any() else 0.0}


KEYS = ["luma", "kontras", "p5", "p95", "sat", "bayangan_hue", "bayangan_chroma", "terang_hue", "terang_chroma",
        "tinta_cakupan_%", "tinta_lebar_px", "tinta_gelap", "tekstur_detail"]
TOL = {"luma": 0.05, "kontras": 0.03, "p5": 0.05, "p95": 0.05, "sat": 0.05, "bayangan_hue": 35, "bayangan_chroma": 0.015,
       "terang_hue": 35, "terang_chroma": 0.015, "tinta_cakupan_%": 1.0, "tinta_lebar_px": 0.8, "tinta_gelap": 0.06,
       "tekstur_detail": 0.4}
ASPECT = {"luma": "cahaya", "kontras": "cahaya", "p5": "cahaya", "p95": "cahaya", "sat": "cahaya",
          "bayangan_hue": "cahaya", "bayangan_chroma": "cahaya", "terang_hue": "cahaya", "terang_chroma": "cahaya",
          "tinta_cakupan_%": "tinta", "tinta_lebar_px": "tinta", "tinta_gelap": "tinta", "tekstur_detail": "tekstur"}


def med(rows, k):
    return statistics.median(r[k] for r in rows)


def huediff(a, b):
    return abs((a - b + 180) % 360 - 180)


def table(ours, ref, title):
    out = [f"### {title} (kita {len(ours)} frame, referensi {len(ref)} frame)", "",
           "| Aspek | Ukuran | Kita | Referensi (median, p25–p75) | Selisih | Status |", "|---|---|---|---|---|---|"]
    verdict = {}
    for k in KEYS:
        o, r = med(ours, k), med(ref, k)
        q1, q3 = np.percentile([x[k] for x in ref], [25, 75])
        d = huediff(o, r) if k.endswith("_hue") else o - r
        ok = abs(d) <= TOL[k]
        verdict[k] = (o, r, d, ok)
        out.append(f"| {ASPECT[k]} | {k} | {o:.3f} | {r:.3f} ({q1:.3f}–{q3:.3f}) | {d:+.3f} | {'OK' if ok else 'BEDA'} |")
    oc = statistics.mode(x["tinta_warna"] for x in ours) if ours else "-"
    out += ["", f"Warna tinta kita (paling sering): {oc}; referensi: {statistics.mode(x['tinta_warna'] for x in ref)}", ""]
    return out, verdict


def main(a):
    ref = [measure(load(p)) for p in sorted(glob.glob(os.path.join(a.ref, "*.jpg")))]
    if not ref:
        raise SystemExit(f"no reference jpgs in {a.ref}")
    day_ref = [r for r in ref if r["luma"] >= NIGHT_LUMA]
    night_ref = [r for r in ref if r["luma"] < NIGHT_LUMA]
    lines = ["# Look-match: kita vs referensi", "",
             f"Referensi: {len(ref)} frame ({len(day_ref)} siang/terang, {len(night_ref)} malam/gelap, batas luma {NIGHT_LUMA}).", ""]
    res = {}
    for name, files, rr in (("Siang", a.day, day_ref), ("Malam", a.night or [], night_ref)):
        if not files:
            continue
        ours = [measure(load(p, a.jpeg)) for p in files]
        t, v = table(ours, rr, name)
        lines += t
        res[name] = v
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    open(a.out, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines))
    return res


def selftest():
    img = np.full((1920, 1080, 3), 200, np.uint8)
    cv2.line(img, (100, 100), (900, 100), (30, 30, 30), 3)            # cv2 draws thickness 3 as a ~5 px strip
    true_w = (img[:, :, 0] < 200).sum() / 800
    m = measure(img)
    assert abs(m["tinta_lebar_px"] - true_w) < 0.6 and m["tinta_cakupan_%"] > 0, (m, true_w)
    assert abs(m["luma"] - 200 / 255) < 0.01
    noisy = img.copy(); noisy += np.random.default_rng(1).integers(0, 12, img.shape, dtype=np.uint8)
    assert measure(noisy)["tekstur_detail"] > m["tekstur_detail"]
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True)
    ap.add_argument("--day", nargs="+", required=True)
    ap.add_argument("--night", nargs="*")
    ap.add_argument("--out", default="out/look/look_match.md")
    ap.add_argument("--jpeg", type=int, default=0, help="re-compress OUR frames at this JPEG quality first (e.g. 60) "
                    "for a fair texture comparison with codec-compressed reference frames")
    sys.stdout.reconfigure(encoding="utf-8")
    main(ap.parse_args())
