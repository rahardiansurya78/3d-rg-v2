# Angka terukur dari 20 video referensi (66177 frame, semua frame)

Median (p10–p90) antar video. Pan dalam px/frame pada lebar 1080; zoom dalam % skala per frame.

| Ukuran | Nilai |
|---|---|
| dur_s | 105 (86.3–143) |
| cuts_per_min | 21.1 (18.3–27.2) |
| mean_shot_s | 2.77 (2.15–3.17) |
| luma_median | 0.5 (0.403–0.588) |
| contrast_median | 0.157 (0.126–0.192) |
| sat_median | 0.373 (0.277–0.487) |
| p5_median | 0.226 (0.19–0.272) |
| p95_median | 0.757 (0.612–0.861) |
| frac_pushin | 0.438 (0.303–0.554) |
| frac_pullout | 0.053 (0.0258–0.0763) |
| frac_pan | 0.593 (0.48–0.704) |
| frac_still | 0.375 (0.275–0.476) |
| zoom_when_pushing | 0.114 (0.0968–0.192) |
| pan_when_panning | 1.56 (1.16–2.62) |
| longest_frozen_f | 63.5 (58.7–67) |

## Panjang shot (semua shot)

- 841 shot. Median 2.47 dtk, p10 1.07, p90 4.30.
- Shot < 1,5 dtk: 18%. Shot > 6 dtk: 3%.

## Shot terang vs gelap (luma shot < 0,42 = malam/gelap)

- Gelap: 208 shot (25% durasi), luma 0.366 (0.253–0.409), sat 0.487 (0.284–0.702).
- Terang: 633 shot, luma 0.535 (0.448–0.666), sat 0.363 (0.186–0.532).

## Gerak kamera per frame (semua frame non-cut)

- Push-in (zoom > +0,03%/f): 43% frame; kecepatan median 0.080%/f, p90 0.221.
- Pull-out (zoom < −0,03%/f): 5% frame.
- Pan > 0,3 px/f: 59% frame; median saat pan 0.81 px/f; > 20 px/f (gerak cepat): 0.6% frame.
- Diam total (|zoom| ≤ 0,03 dan pan ≤ 0,3): 38% frame.
- Roll > 0,05°/f: 4% frame.

Catatan: optical flow juga menangkap gerak karakter, jadi 'pan' kecil (< 1 px/f) sebagian adalah gerak tubuh, bukan kamera. Push-in yang konsisten sepanjang shot = gerak kamera.
