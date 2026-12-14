# 3d-rg-v2

Skill Claude **toy-3d-story-short** untuk serial komedi-misteri animasi 3D bergaya **figur mainan blok**. Tokohnya
3D kotak membulat dengan wajah 2D, di set Indonesia, bergaris tinta tipis, dan dinarasikan "gue" orang pertama.
Subtitle kapital 2–3 kata (Luckiest Guy putih berkerangka hitam), tanpa watermark atau hook text. Semua dirender
dengan **three.js di dalam Remotion** di PC sendiri, tanpa AI video generator.

Versi kedua dari [3d-animation-rg](https://github.com/rahardiansurya78/3d-animation-rg).

| Hasil look test (9:16) | |
|---|---|
| ![shot lebar](templates/toy-short/look_shotA.jpg) | ![close-up](templates/toy-short/look_shotB.jpg) |

## Baru di v2 (Des 2026)
- **Look v2**: tinta coklat `#4d3d2e`, kurva grade baru, plester dinding bertekstur.
- **Rencana shot sebagai data** (`part.json` → `plan_part.py`). Cut bisa diikat ke dialog (`line:N`, `word:K`,
  `after:N`), dan kamera mendukung follow, punch, glide, serta shake.
- **Konsep blocking** (`blocking.json` → `blocking.py`): denah tampak atas per adegan untuk disetujui sebelum kamera
  ditempatkan, cek garis 180°, jarak ngobrol, dan arah hadap; `stage()` memakai data itu di kode adegan.
- **Kamera otomatis** dari blocking: tulis `"frame": {"who": "SUMI", "over": "TEGAR"}`, posisi kamera dihitung dari
  ukuran shot, garis 180°, dinding, perabot, dan tokoh lain yang menghalangi.
- **Cek kesinambungan**: arah pandang antar cut (eyeline) dan barang di tangan (kiri/kanan, satu pemegang).
- **Pemeriksa naskah (script doctor)**: `naskah_cek.py` mengukur durasi, ritme kalimat, hook 3 detik, judul, dan
  kata twist yang bocor; lalu juri bermata segar menilai 9 butir (hook, lucu, logika, twist, akhir part, dan lain-lain)
  dengan baris pengganti siap pakai.
- **Animatic**: video kasar bersuara dengan label shot, ±2,8× lebih cepat dari render akhir, untuk menilai ritme sebelum
  render malam.
- **Pustaka kostum + lembar tokoh**: jilbab, peci, topi, kacamata, kumis/jenggot, kerut, tahi lalat, botak, kuncir,
  rambut panjang, celana panjang, rok panjang, lengan panjang, kerah kemeja, badan ramping/gemuk, anak-anak;
  `char_sheet.py` membuat lembar 4 sudut + 12 ekspresi.
- **Tangan ke wajah/benda** (`reach()` IK), adegan malam, ledakan, dan serah-terima barang.
- **Audio**: suara ElevenLabs, SFX, musik, mix −14 LUFS dengan ducking, dan subtitle per kata.
- **Diuji pada Part utuh**: 84 detik, 32 shot. Pelajarannya dicatat di `SKILL.md` ("Pelajaran Part utuh pertama").

## Alur singkat
1. Rencana cerita N bulan: dunia, `BIBLE.md`, `RENCANA.md`, `STORY_LEDGER.md`
2. Gaya tokoh dan set, lalu palet warna, lalu jadwal aset
3. Naskah per pekan, pemeriksa naskah, suara, konsep blocking (denah disetujui), rencana shot (kamera otomatis), build, animatic, cek
   tampilan, SFX dan musik
4. Render malam otomatis, lalu gabung ke **Part** (TikTok 9:16) → **Episode** (YouTube 9:16) → **Volume** mingguan
   (16:9)

## Isi repo
| Path | Isi |
|---|---|
| `SKILL.md` | Alur lengkap 0–12, titik masuk, aturan, pelajaran, dan jebakan |
| `references/` | Style bible, produksi dan distribusi, template serial, rubrik pemeriksa naskah, catatan three.js, zona aman 9:16, angka terukur |
| `scripts/` | Alat ukur per frame, lembar berdampingan, QA, cek zona aman |
| `templates/toy-short/` | Proyek Remotion siap salin: tokoh, set dapur, tinta, blur, grade, subtitle, 9:16 + 16:9, antrean render, penggabung Episode dan Volume |

Video, frame, transkrip, dan analisa cerita channel referensi **tidak** disertakan. Beberapa file yang disebut
`SKILL.md` di `references/` (`naskah_cerita.md`, `naskah_per_video.md`, `frames/`, `sheets/`) dibuat sendiri dengan
langkah 0, lalu disimpan di luar repo.

## Instalasi
1. Clone ke folder skill Claude:
   ```bash
   git clone https://github.com/rahardiansurya78/3d-rg-v2.git ~/.claude/skills/toy-3d-story-short
   ```
2. Yang dibutuhkan:
   - Node.js
   - Google Chrome
   - ffmpeg
   - Python 3 dengan `numpy` dan `opencv-python`
   - `npm install` di `templates/toy-short/` (Remotion 4.0.242, three 0.169)
   - Font Luckiest Guy sudah ikut di `templates/toy-short/public/fonts/` (Apache 2.0, Astigmatic)
3. Di Claude Code, minta: *"bikin serial animasi figur mainan 3D"*.

## Catatan
- Kecepatan render di PC uji: ±1,5 detik per frame (9:16).
- Set `REMOTION_TMP` ke disk yang besar.
- Cerita, tokoh, suara, dan logo selalu milik Anda sendiri. Referensi hanya dipakai untuk gaya dan formula.

## Lisensi
Kode dan dokumen: MIT (lihat `LICENSE`). `ink.ts`, `lensblur.ts`, `grade.ts`, `sbs_sheet.py`, dan `short_qa.py`
berasal dari [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) © 2026 Mr omi (MIT).
