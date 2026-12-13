# Pool the per-video measure.py outputs (<dir>/*.json + *.csv) into one table of look targets: median and p10-p90
# across videos for cuts, shot length, camera move mix, push-in speed, luma, contrast, saturation, black/white points,
# plus day vs night shot colour. Usage: python aggregate.py <measure_dir> [out.md]
import sys, glob, json, csv, os
import numpy as np

d = sys.argv[1]
S, shots, frames = [], [], []
for j in sorted(glob.glob(os.path.join(d, "*.json"))):
    x = json.load(open(j))
    S.append(x["summary"]); shots += x["shots"]
    frames += list(csv.DictReader(open(j[:-5] + ".csv")))


def q(vals, fmt="{:.3g}"):
    v = np.array(vals, float)
    return f"{fmt.format(np.median(v))} ({fmt.format(np.percentile(v, 10))}–{fmt.format(np.percentile(v, 90))})"


keys = ["dur_s", "cuts_per_min", "mean_shot_s", "luma_median", "contrast_median", "sat_median", "p5_median",
        "p95_median", "frac_pushin", "frac_pullout", "frac_pan", "frac_still", "zoom_when_pushing",
        "pan_when_panning", "longest_frozen_f"]
lines = [f"# Angka terukur dari {len(S)} video referensi ({sum(s['frames'] for s in S)} frame, semua frame)", "",
         "Median (p10–p90) antar video. Pan dalam px/frame pada lebar 1080; zoom dalam % skala per frame.", "",
         "| Ukuran | Nilai |", "|---|---|"]
lines += [f"| {k} | {q([s[k] for s in S])} |" for k in keys]

dur = np.array([s["dur_s"] for s in shots])
lines += ["", "## Panjang shot (semua shot)", "",
          f"- {len(shots)} shot. Median {np.median(dur):.2f} dtk, p10 {np.percentile(dur, 10):.2f}, p90 {np.percentile(dur, 90):.2f}.",
          f"- Shot < 1,5 dtk: {np.mean(dur < 1.5) * 100:.0f}%. Shot > 6 dtk: {np.mean(dur > 6) * 100:.0f}%."]

night = [s for s in shots if s["luma"] < 0.42]
day = [s for s in shots if s["luma"] >= 0.42]
lines += ["", "## Shot terang vs gelap (luma shot < 0,42 = malam/gelap)", "",
          f"- Gelap: {len(night)} shot ({sum(s['dur_s'] for s in night) / dur.sum() * 100:.0f}% durasi), luma {q([s['luma'] for s in night])}, sat {q([s['sat'] for s in night])}.",
          f"- Terang: {len(day)} shot, luma {q([s['luma'] for s in day])}, sat {q([s['sat'] for s in day])}."]

z = np.array([float(f["zoom"]) for f in frames if f["cut"] == "0"])
p = np.array([np.hypot(float(f["tx"]), float(f["ty"])) for f in frames if f["cut"] == "0"])
r = np.array([abs(float(f["roll"])) for f in frames if f["cut"] == "0"])
lines += ["", "## Gerak kamera per frame (semua frame non-cut)", "",
          f"- Push-in (zoom > +0,03%/f): {np.mean(z > 0.03) * 100:.0f}% frame; kecepatan median {np.median(z[z > 0.03]):.3f}%/f, p90 {np.percentile(z[z > 0.03], 90):.3f}.",
          f"- Pull-out (zoom < −0,03%/f): {np.mean(z < -0.03) * 100:.0f}% frame.",
          f"- Pan > 0,3 px/f: {np.mean(p > 0.3) * 100:.0f}% frame; median saat pan {np.median(p[p > 0.3]):.2f} px/f; > 20 px/f (gerak cepat): {np.mean(p > 20) * 100:.1f}% frame.",
          f"- Diam total (|zoom| ≤ 0,03 dan pan ≤ 0,3): {np.mean((np.abs(z) <= 0.03) & (p <= 0.3)) * 100:.0f}% frame.",
          f"- Roll > 0,05°/f: {np.mean(r > 0.05) * 100:.0f}% frame.",
          "", "Catatan: optical flow juga menangkap gerak karakter, jadi 'pan' kecil (< 1 px/f) sebagian adalah gerak tubuh, "
          "bukan kamera. Push-in yang konsisten sepanjang shot = gerak kamera."]
out = "\n".join(lines) + "\n"
print(out)
if len(sys.argv) > 2:
    open(sys.argv[2], "w", encoding="utf8").write(out)
