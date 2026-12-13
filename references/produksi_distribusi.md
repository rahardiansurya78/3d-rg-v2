# Sistem produksi dan distribusi (diputuskan pengguna, 8 Des 2026)

Satu produksi melayani dua platform (*content repurposing*). Part, Episode, dan Volume adalah **satu sistem**, bukan
tiga proyek: Episode dan Volume selalu dibuat dari part yang sudah diproduksi, bukan diproduksi ulang dari awal.

## 1. Tingkatan konten
| Tingkatan | Isi | Platform | Rasio | Durasi |
|---|---|---|---|---|
| **Part** | Satu potongan cerita, tetap bisa ditonton sendiri | TikTok | 9:16 (1080×1920) | **65–95 dtk** |
| **Episode** | Part 1 + 2 + 3 tanpa bagian berulang | YouTube | 9:16 | ±3:00–4:30 (biasanya ±3:40) |
| **Volume** | Episode 1–7 berurutan, dirender ulang horizontal | YouTube | **16:9 (1920×1080)** | ±25 menit |

- Siklus: 1 hari = 3 part + 1 episode · 1 pekan = 21 part + 7 episode + 1 volume · 1 bulan (4 pekan) = 84 part +
  28 episode + 4 volume = **116 publikasi**. Tidak ada penggabungan season untuk saat ini.
- Data pendukung: TikTok kacaurus median views 70–100 dtk 1,8 jt, 60–70 dtk 1,5 jt, ≥180 dtk 2,2 jt (tidak ada
  batas 3 menit di TikTok). YouTube: video 9:16 > 180 dtk dianggap video panjang (kacaurus: 21–83 rb vs Shorts median
  414 rb). Pengguna **menerima** episode > 3 menit di YouTube. Batas 3 menit Shorts = pengetahuan Claude, belum dicek
  ulang di halaman resmi YouTube.

## 2. Yang dibuang saat Part digabung jadi Episode
Ditandai `[BUANG DI EPISODE]` di naskah dan di daftar shot. Selalu empat (± ajakan follow kalau ada):
1. Kartu BERSAMBUNG di akhir Part 1 (±2 dtk)
2. Hook ulang di awal Part 2 (±5–8 dtk) — kalimat pengingat untuk penonton TikTok yang belum menonton Part 1
3. Kartu BERSAMBUNG di akhir Part 2 (±2 dtk)
4. Hook ulang di awal Part 3 (±5–8 dtk)

Tetap dipakai: seluruh cerita (tanpa kartu judul di layar sejak 9 Des 2026), semua lelucon, penutup Part 3. Syarat naskah:
kalimat sesudah hook ulang harus langsung nyambung dengan akhir part sebelumnya. Bagian yang dibuang harus berupa
**shot utuh** supaya potongan tidak patah. Perkiraan: part rata-rata 65 / 80 / 95 dtk → episode ±2:58 / 3:43 / 4:28.

## 3. Volume 16:9 (cara A: render ulang horizontal)
- Setiap episode punya komposisi kedua `<SERI>-V01-E02-W` (1920×1080): shot yang sama **tanpa** bagian yang dibuang,
  kamera dibingkai ulang untuk layar lebar (lihat contoh `D:\Video\Animasi\toy-short\out\contoh_volume_16x9.jpg`), subtitle
  pindah ke bawah dengan ukuran ±0,7×.
- Karena itu **set selalu dibangun lebih lebar dari bingkai 9:16** dan setiap shot di rencana shot punya bingkai 16:9.
- Volume = 7 file `-W` berurutan, **tiap cerita ditutup kartu TAMAT dan cerita berikutnya dibuka bumper 4 dtk**
  (seperti kompilasi referensi), disambung oleh `scripts/merge_volume.py` (hanya kartu yang dirender; cerita tidak
  dirender ulang). Bab YouTube per cerita dan deskripsi ditulis otomatis; thumbnail `scripts/thumb_volume.py`.
- Audio episode 16:9 = mix tanpa bagian yang dibuang (buat dari stem yang sama).

## 4. Nama file dan folder
Pola: `<SERI>-V<volume 2 digit>-E<episode 2 digit>-P<part>`; tanda hubung di semua tempat (ID komposisi Remotion
menolak `_`). SERI = kode 2–3 huruf serial (mis. `KK` Kos Kotak). Volume berlanjut antar bulan (V05 di bulan kedua);
**episode mulai ulang tiap volume** (E01–E07).

| Jenis | Nama | Platform |
|---|---|---|
| Part | `out/V01/KK-V01-E02-P1.mp4` | TikTok |
| Episode 9:16 | `out/V01/KK-V01-E02.mp4` | YouTube |
| Episode 16:9 (bahan volume) | `out/V01/KK-V01-E02-W.mp4` | — |
| Volume | `out/V01/KK-V01.mp4` | YouTube |
| Naskah | `naskah/V01/KK-V01-E02.md` | — |
| Audio | `audio/V01/KK-V01-E02-P1-mix.wav`, `...-W-mix.wav` | — |
| Thumbnail | `out/V01/KK-V01-E02-thumb.jpg` | — |
| Antrean render | `queue/2026-12-14.json` (tanggal malam render dimulai) | — |

ID komposisi = nama file tanpa ekstensi (`KK-V01-E02-P1`). Judul unggahan tetap kalimat menarik, bukan kode.

## 5. Jadwal: produksi satu hari di depan, render malam ("Cara 2")
| Waktu | Kegiatan | Siapa |
|---|---|---|
| 06.00–08.00 | Cek log + QA render semalam, ulang job yang gagal | Claude, pengguna menonton sekilas |
| Siang | Siapkan episode **besok** (suara, pose, kamera, cek gambar diam), tulis antrean | Claude bersama pengguna |
| 18.00 / 19.00 / 20.00 | Part 1 / 2 / 3 tayang di TikTok | dijadwalkan pengguna |
| 21.00 | Episode tayang di YouTube | dijadwalkan pengguna |
| Minggu 12.00 | Volume tayang di YouTube (atau 21.30 supaya tidak mendahului Ep 7) | dijadwalkan pengguna |
| 23.00 → ±04.47 | Render 3 part + versi 16:9 episode besok (±5,8 jam pada part 80 dtk) | otomatis |

- Ada **hari 0** sekali sebelum pekan pertama (produksi Ep 1). Hari 7 = hari 0 pekan berikutnya. Minggu pagi Volume
  tinggal disambung (±15 menit), sehingga hari 7 punya cadangan waktu seharian.
- Jam unggah = pola kacaurus; sesuaikan nanti dengan analytics channel sendiri.
- Contoh lengkap dengan tanggal: `D:\Belajar\jadwal_render_upload_vol1.xlsx` (sheet Asumsi bisa diubah).
- Kecepatan render terukur 8 Des 2026: 9:16 ±1,5 dtk/frame, 16:9 ±1,3 dtk/frame (30 fps). Sepekan ±41 jam render.

## 6. Otomasi
| Bagian | Otomatis? | Cara |
|---|---|---|
| Render malam + mux audio + QA | Penuh | Task Scheduler Windows → `scripts/render_queue.mjs` (lihat SKILL.md langkah 11) |
| Gabung Episode 9:16 | Penuh | job `episode` → `scripts/merge_episode.py` (spesifikasi potongan ditulis siang) |
| Sambung Volume | Penuh | job `concat` di antrean Sabtu malam |
| Produksi siang | Dibantu Claude | sesi harian; naskah sepekan disetujui sekaligus |
| Unggah dan jam tayang | Oleh pengguna | fitur jadwal YouTube Studio dan TikTok Studio. Claude **tidak** mengunggah atau mempublikasikan sendiri. |

Unggah otomatis lewat API (YouTube Data API, TikTok Content Posting API) sengaja tidak dipakai: memberi skrip akses
akun dan mempublikasikan tanpa tangan pengguna.
