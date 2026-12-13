# Measure a vertical short frame by frame (every frame at its own fps): per-frame luma / contrast / saturation,
# hard cuts, frozen spans, and the camera move between frames (pan px/f, zoom %/f, roll deg/f) from dense optical
# flow fitted to a similarity transform. Writes <out>/<name>.csv (per frame), <name>.json (per shot + summary) and
# optional contact sheets (60 frames = 2 s per sheet at 30 fps, frame numbers burned in).
# Usage: python measure.py <video.mp4> <outdir> [--sheets]
import sys, os, json, csv
import cv2
import numpy as np

W, H = 180, 320  # analysis size (9:16)


def frame_stats(bgr):
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    s = hsv[..., 1].astype(np.float32) / 255
    hist = cv2.calcHist([hsv], [0, 1], None, [16, 8], [0, 180, 0, 256])
    cv2.normalize(hist, hist)
    return gray, float(gray.mean()), float(gray.std()), float(s.mean()), float(np.percentile(gray, 5)), float(np.percentile(gray, 95)), hist


def cam_move(g0, g1):
    flow = cv2.calcOpticalFlowFarneback(g0, g1, None, 0.5, 3, 15, 3, 5, 1.2, 0)
    ys, xs = np.mgrid[8:H - 8:8, 8:W - 8:8]
    p0 = np.stack([xs.ravel(), ys.ravel()], 1).astype(np.float32)
    p1 = p0 + flow[ys.ravel(), xs.ravel()]
    M, inl = cv2.estimateAffinePartial2D(p0, p1, method=cv2.RANSAC, ransacReprojThreshold=1.0)
    if M is None:
        return 0.0, 0.0, 0.0, 0.0, 0.0
    sc = float(np.hypot(M[0, 0], M[1, 0]))
    rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
    k = 1080 / W  # report pan in px at 1080 wide
    return float(M[0, 2]) * k, float(M[1, 2]) * k, (sc - 1) * 100, rot, float(inl.mean()) if inl is not None else 0.0


def sheet(frames, idx0, path):
    tw, th = 108, 192
    canvas = np.zeros((th * 6, tw * 10, 3), np.uint8)
    for i, f in enumerate(frames):
        t = cv2.resize(f, (tw, th))
        cv2.putText(t, str(idx0 + i), (3, 12), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 255, 255), 1)
        canvas[(i // 10) * th:(i // 10 + 1) * th, (i % 10) * tw:(i % 10 + 1) * tw] = t
    cv2.imwrite(path, canvas, [cv2.IMWRITE_JPEG_QUALITY, 80])


def main(video, out, sheets):
    os.makedirs(out, exist_ok=True)
    name = os.path.splitext(os.path.basename(video))[0][-11:]
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    rows, prev, prevhist, buf, n = [], None, None, [], 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        small = cv2.resize(bgr, (W, H), interpolation=cv2.INTER_AREA)
        gray, luma, con, sat, p5, p95, hist = frame_stats(small)
        cut, diff = 0, 0.0  # cut is decided after the pass
        tx = ty = zoom = rot = inl = 0.0
        if prev is not None:
            diff = float(np.abs(gray - prev).mean())
            tx, ty, zoom, rot, inl = cam_move((prev * 255).astype(np.uint8), (gray * 255).astype(np.uint8))
        rows.append(dict(f=n, t=round(n / fps, 3), luma=round(luma, 4), contrast=round(con, 4), sat=round(sat, 4),
                         p5=round(p5, 4), p95=round(p95, 4), diff=round(diff, 5), cut=cut, tx=round(tx, 3),
                         ty=round(ty, 3), zoom=round(zoom, 4), roll=round(rot, 4), inl=round(inl, 3)))
        if sheets:
            buf.append(small)
            if len(buf) == 60:
                sheet(buf, n - 59, os.path.join(out, f"{name}_sheet_{(n - 59):05d}.jpg"))
                buf = []
        prev, prevhist, n = gray, hist, n + 1
    # a cut is a one-frame spike of change: far above the frames on both sides (fast camera moves stay high for
    # several frames, so they are not cuts). The camera fit across a cut is meaningless, so it is zeroed.
    d = np.array([r["diff"] for r in rows])
    for i in range(1, n):
        before, after = d[max(1, i - 6):i], d[i + 1:i + 7]
        ref = max(np.median(before) if len(before) else 0, np.median(after) if len(after) else 0)
        if d[i] > 0.07 and d[i] > 4 * ref + 0.01:
            rows[i].update(cut=1, tx=0.0, ty=0.0, zoom=0.0, roll=0.0)
    if sheets and buf:
        sheet(buf, n - len(buf), os.path.join(out, f"{name}_sheet_{(n - len(buf)):05d}.jpg"))
    with open(os.path.join(out, f"{name}.csv"), "w", newline="") as fh:
        w = csv.DictWriter(fh, rows[0].keys())
        w.writeheader()
        w.writerows(rows)

    # shots
    cuts = [0] + [r["f"] for r in rows if r["cut"]] + [n]
    shots = []
    for a, b in zip(cuts[:-1], cuts[1:]):
        seg = rows[a + 1:b] if b - a > 1 else rows[a:b]
        z = np.array([r["zoom"] for r in seg]); px = np.array([np.hypot(r["tx"], r["ty"]) for r in seg])
        rl = np.array([r["roll"] for r in seg])
        still = (np.abs(z) < 0.03) & (px < 0.3)
        shots.append(dict(a=a, b=b, dur_s=round((b - a) / fps, 2),
                          luma=round(float(np.mean([r["luma"] for r in rows[a:b]])), 3),
                          sat=round(float(np.mean([r["sat"] for r in rows[a:b]])), 3),
                          zoom_pct_per_f=round(float(z.mean()), 4) if len(z) else 0,
                          pan_px_per_f=round(float(px.mean()), 2) if len(px) else 0,
                          pan_peak=round(float(px.max()), 1) if len(px) else 0,
                          roll_total_deg=round(float(rl.sum()), 2) if len(rl) else 0,
                          still_frac=round(float(still.mean()), 2) if len(still) else 1))
    moving = [r for r in rows if not r["cut"]]
    zz = np.array([r["zoom"] for r in moving]); pp = np.array([np.hypot(r["tx"], r["ty"]) for r in moving])
    frozen, run = 0, 0
    for r in rows:
        run = run + 1 if r["diff"] < 0.0015 else 0
        frozen = max(frozen, run)
    summ = dict(video=os.path.basename(video), fps=fps, frames=n, dur_s=round(n / fps, 2), shots=len(shots),
                cuts_per_min=round((len(shots) - 1) / (n / fps / 60), 1),
                mean_shot_s=round(n / fps / len(shots), 2),
                luma_median=round(float(np.median([r["luma"] for r in rows])), 3),
                contrast_median=round(float(np.median([r["contrast"] for r in rows])), 3),
                sat_median=round(float(np.median([r["sat"] for r in rows])), 3),
                p5_median=round(float(np.median([r["p5"] for r in rows])), 3),
                p95_median=round(float(np.median([r["p95"] for r in rows])), 3),
                frac_pushin=round(float((zz > 0.03).mean()), 3), frac_pullout=round(float((zz < -0.03).mean()), 3),
                frac_pan=round(float((pp > 0.3).mean()), 3),
                frac_still=round(float(((np.abs(zz) <= 0.03) & (pp <= 0.3)).mean()), 3),
                zoom_when_pushing=round(float(zz[zz > 0.03].mean()), 3) if (zz > 0.03).any() else 0,
                pan_when_panning=round(float(pp[pp > 0.3].mean()), 2) if (pp > 0.3).any() else 0,
                longest_frozen_f=frozen)
    json.dump(dict(summary=summ, shots=shots), open(os.path.join(out, f"{name}.json"), "w"), indent=1)
    print(json.dumps(summ))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], "--sheets" in sys.argv)
