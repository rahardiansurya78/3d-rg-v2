---
name: 3d-rg-v2
description: Rencanakan dan produksi serial komedi-misteri animasi 3D bergaya figur mainan blok (gaya kacaurus) — tokoh 3D kotak membulat berwajah 2D, set Indonesia, tinta tipis, subtitle kapital 2–3 kata Luckiest Guy, zona aman 9:16, narasi "gue", dirender three.js di Remotion tanpa AI video generator. Mencakup rencana cerita berbulan-bulan, gaya tokoh/set dan palet, jadwal aset, naskah 3 part per hari (TikTok 9:16), Episode (YouTube 9:16), Volume mingguan 16:9, antrean render malam, dan penamaan file. Gunakan saat pengguna minta animasi kotak/blok/mainan 3D, serial toy 3D, rencana Part/Episode/Volume, cerita bersambung, jadwal render malam, atau "pakai skill toy 3d". Untuk kartun 2D di dunia 3D bertinta tebal pakai cartoon-3d-short.
---

# Toy 3D story short (gaya kacaurus, three.js + Remotion)

Dibuat dengan metode skill `cartoon-3d-short` (video "How to Make Viral Animated Shorts Using Claude"): **ukur
referensi per frame, jangan beropini**, tulis aturan dari angka, bangun dengan kode, bandingkan berdampingan dengan
referensi sampai angkanya cocok. Alur dan sistem distribusi dirancang bersama pengguna (8 Des 2026).

## Aturan tetap
- **Referensi hanya bahan studi pribadi.** Video kacaurus di `D:\Video\Animasi\kacaurus\` dan `references/` tidak boleh
  diunggah, dikirim, atau dipakai sebagai potongan video.
- **Semua milik pengguna sendiri:** cerita, dunia, tokoh, nama, desain, suara, logo, handle. Jangan pernah memakai
  tokoh/nama kacaurus (Raka, Kak Sari, Abah, Mamah, Dimas, Nadia, Bu Eis, Mang Ujang, Nek Iyah, Seblak Raja/Sultan,
  dst.), logo "KACAURUS", atau @kacaurus, dan jangan menyebut nama channel itu di video, judul, atau deskripsi.
- Ambil **gaya dan formula** (ukuran, ritme, struktur), bukan isi. Premis atau dunia yang mirip kacaurus → ganti.
- Bahasa Indonesia gaul Jakarta untuk narasi ("gue/lo"), logat daerah untuk tokoh tua/daerah.
- Claude **tidak mengunggah atau mempublikasikan** video. Unggah dan jam tayang dijadwalkan pengguna.
- Mengubah pengaturan sistem (Task Scheduler, daya, Windows Update) dan menghapus file render lama: hanya dengan
  persetujuan pengguna.
- Simpan setiap selesai satu langkah. Path skill berisi spasi (`C:\Users\R a h a r d i a n\...`): selalu dikutip.

## Sistem konten (detail: `references/produksi_distribusi.md`)
**Part** (TikTok, 9:16, 65–95 dtk) ×3 per hari → **Episode** (YouTube, 9:16, Part 1+2+3 tanpa 4 bagian berulang,
±3–4,5 menit) → 7 episode → **Volume** (YouTube, 16:9 dirender ulang horizontal, ±25 menit) per pekan. Sebulan =
84 part + 28 episode + 4 volume. Nama file `<SERI>-V01-E02-P1` (episode mulai ulang tiap volume). Produksi satu hari
di depan, render setiap malam 23.00 lewat antrean otomatis.

## Titik masuk
| Pengguna datang dengan | Mulai dari |
|---|---|
| Belum punya dunia cerita | Langkah 1 |
| Bible sendiri (mis. `D:\Belajar\kos-kotak\BIBLE.md`) | Langkah 2 |
| Bible + gambar referensi tokoh dan set | Langkah 3 (referensi diterjemahkan ke kode di langkah 8 dan dicek di langkah 9) |
| Bible + gambar referensi, palet juga diambil dari referensi | Langkah 4 (palet = angka yang diukur dari gambar referensi) |
| Serial sudah berjalan, minta episode/pekan berikutnya | Langkah 5 |
| Minta tambah bulan atau ubah arc | Langkah 1 (revisi `RENCANA.md` setelah membaca `STORY_LEDGER.md`) |

## Bahan riset (baca sebelum menulis atau membangun)
| File | Isi |
|---|---|
| `references/STYLE_BIBLE.md` | Ringkasan satu halaman: formula naskah + target visual + target audio |
| `references/produksi_distribusi.md` | Part/Episode/Volume, bagian yang dibuang, 16:9, nama file, jadwal, otomasi |
| `references/template_serial.md` | Template `BIBLE.md`, `RENCANA.md`, `STORY_LEDGER.md` |
| `references/reports/naskah_cerita.md` | Formula cerita 8 beat, teknik humor, universe/arc, peta cerita vs views |
| `references/reports/naskah_per_video.md` | Hook dan ending tiap video |
| `references/reports/motion_grade.md` | ANGKA terukur dari 20 Shorts teratas (66.177 frame): cut, shot, kamera, warna |
| `references/reports/visual_style.md` | Karakter, set, tinta, cahaya, UI, teks overlay (pengamatan) |
| `references/reports/audio_visual_tiktok.md` | Loudness, backsound, ducking, SFX |
| `references/reports/youtube.md` | Batas 3 menit Shorts, durasi, jadwal unggah |
| `references/frames/`, `references/sheets/` | 80 frame (540×960) dan 40 contact sheet untuk side-by-side |

## Alur kerja

### 0. Perbarui referensi (kalau diminta, atau sudah > 2 minggu)
1. Daftar video: `yt-dlp --flat-playlist --print "%(id)s|%(title)s" https://www.youtube.com/@kacaurus/shorts` (juga
   `/videos`) dan `https://www.tiktok.com/@kacaurus`.
2. Bandingkan ID dengan `D:\Video\Animasi\kacaurus\YouTube\video\` (`*_<id11>.mp4`) dan `TikTok\video\` (`*_<id19>.mp4`).
   Download yang belum ada (di background, `--no-overwrites --ignore-errors`):
   - YouTube: `-o "D:/Video/Animasi/kacaurus/YouTube/video/%(upload_date)s_%(title)s_%(id)s.%(ext)s"` + `--write-info-json`
     ke `data_mentah/info/%(id)s` + thumbnail ke `thumbnail/%(upload_date)s_%(id)s`.
   - TikTok: `-o "D:/Video/Animasi/kacaurus/TikTok/video/%(upload_date)s_%(title).70s_%(id)s.%(ext)s"`.
3. Ukur video baru yang masuk 20 teratas: `python scripts/measure.py <video> D:/Video/Animasi/kacaurus/ukur --sheets`, lalu
   `python scripts/aggregate.py D:/Video/Animasi/kacaurus/ukur references/reports/motion_grade.md`.

### 1. Rencana cerita N bulan (sekali per serial, bisa dikembangkan)
- Tanya berapa bulan. Kalau belum ada dunia cerita: beri **3–5 pilihan dunia** (tabel: narator, mesin premis, set
  inti, contoh hook) + saran. Kriteria: mesin premis yang tidak habis untuk 28 episode/bulan, 3–5 set inti yang dipakai
  ulang, narator dengan taruhan pribadi, orisinal (bukan keluarga+sekolah+kampung ala kacaurus).
- Tulis di folder serial (template `references/template_serial.md`): `BIBLE.md` (dunia, tokoh, set, brand, kode
  seri), `RENCANA.md` (arc per bulan, tema per volume, **logline per episode dengan tokoh dan set**), dan
  `STORY_LEDGER.md` kosong. Naskah penuh belum ditulis di sini.
- Pengguna membaca dan menyetujui. Revisi/tambah bulan kapan pun: baca `STORY_LEDGER.md` dulu supaya tetap nyambung.

### 2. Gaya karakter dan set
- **Claude memberi opsi:** render gambar diam lineup tokoh + satu set dalam 2–3 variasi (mis. blok gempal ±2,3
  kepala seperti kacaurus · lebih ramping ±3 kepala · lebih bulat ala vinyl; mata lukis vs mata titik; set sederhana
  vs penuh properti), **atau pengguna memberi gambar referensi** → Claude menerjemahkan ke kode, merender berdampingan
  dengan referensi, lalu mendiskusikan bagian yang belum cocok.
- Batasan jujur: mesin ini membuat bentuk dari balok dan primitif membulat; kain berlipat, rambut helai, atau wajah
  realistis tidak bisa ditiru persis — hasilnya selalu versi "mainan" dari referensi.
- Simpan pilihan dan spesifikasi kode tiap tokoh di `BIBLE.md`.
- **Lembar tokoh (wajib sebelum tokoh dipakai di part):** `python scripts/char_sheet.py <NAMA_CAST>` (atau
  `--spec spec.json NAMA` untuk tokoh yang masih diuji) → `out/tokoh/<NAMA>.sheet.jpg`: tampak depan, 3/4, samping,
  belakang + 12 ekspresi, ±35 dtk. Tunjukkan ke pengguna; tokoh baru masuk `cast.ts` setelah disetujui.

### 3. Palet warna dan cahaya
- Render 3 gambar diam **dengan tokoh dan set dari langkah 2**: A seperti kacaurus (hangat krem, hitam terangkat) ·
  B jenuh dan cerah (langit biru kuat, sore keemasan ungu-biru) · C palet khusus dunia itu. Pengguna memilih.
- Kalau palet diambil dari gambar referensi pengguna: ukur luma, kontras, saturasi, p5, p95, dan nada dari gambar itu.
- Simpan preset `GRADE_<SERI>` + cahaya siang/malam dan **target angka** di `BIBLE.md`. Target ini menggantikan angka
  warna kacaurus di langkah 9; ritme cut dan gerak kamera tetap memakai angka kacaurus.

### 4. Jadwal pembuatan aset
- Hitung dari `RENCANA.md` aset mana yang muncul di banyak episode (inti) dan mana yang sekali-dua kali.
- Tampilkan pembagiannya, lalu tanya: **per hari** · **per pekan (= per volume)** · **per bulan** · **semua sekaligus**.
  Saran default: **inti di awal** (tokoh utama + set yang sering muncul), **sisanya per pekan** dari 7 logline pekan itu.
- Aset tersimpan sebagai kode dan dipakai ulang identik di semua episode (tokoh di `src/toy/cast.ts`, set di
  `src/toy/sets/`). Kunci desain sebelum serial diunggah; perbaikan desain di tengah jalan sebaiknya di pergantian musim.

### 5. Naskah (per batch pekan)
- Mulai pekan: tampilkan 7 logline dari `RENCANA.md`, pengguna boleh menukar, lalu tulis naskah penuh
  `naskah/V01/<SERI>-V01-E01.md` … `E07.md`. Pengguna menyetujui sekali untuk sepekan; setelah itu kerjakan sampai
  selesai.
- Isi tiap naskah: premis, tersangka, petunjuk yang ditanam, twist; naskah **Part 1/2/3 (65–95 dtk masing-masing)**;
  penanda `[BUANG DI EPISODE]` pada kartu BERSAMBUNG akhir Part 1–2 dan hook ulang awal Part 2–3; judul tiap part,
  judul episode (YouTube), caption, dan **komentar sematan Part 1**. Tidak ada kartu judul/hook text di layar
  (keputusan pengguna 9 Des 2026); hook disampaikan lewat gambar dan narasi.
- **Rumus judul Part** (diukur di referensi, `youtube.md`): `[premis singkat dari sudut pandang "gue"] [1 emoji]
  (Bagian x/3)`, **≤ 55 karakter**. Memuat "gue": median 526 rb vs 303 rb; ≤ 55 karakter: 530 rb vs 337 rb. Contoh
  terbaik: *Utang 187 Ribu Atas Nama Gue 🍚 (Bagian 1/3)*. Judul panjang deskriptif tanpa "gue" lemah (73 rb). Cek
  semua judul sekali jalan: `python scripts/judul.py "judul 1" "judul 2" ...` (keluar 1 kalau ada yang melanggar).
- **Pancing perdebatan di komentar:** Part 1 diunggah bersama komentar yang disematkan, berupa pertanyaan tersangka
  dengan pilihan nama dari cerita: "Menurut lo siapa yang ngabisin mi? Dimas, Sari, atau Abah? 👇". Part 2 boleh
  menyematkan "Tebakan lo bener nggak?". Jangan membocorkan twist di komentar.
- ±123 kata/menit, kalimat median ±5 kata, 1/3 fragmen ≤3 kata, dialog ±10% kalimat. Beat (`naskah_cerita.md`): cold
  open di tengah anomali → bukti + angka/jam → alibi lucu → taruhan + tenggat → tersangka dicoret satu-satu → reveal
  palsu satu kata di akhir Part 1 → twist asli di Part 2–3 → haru + tag komedi (+ benih berikutnya).
- Lucu dari kalimat narasi yang menempel di alur (tag deadpan, logika absurd, harga untuk segalanya, rule of three,
  jam presisi), jadi tetap utuh di Episode. Part 2–3 lanjut dengan **anomali baru** setelah hook ulang, bukan rekap;
  kalimat sesudah hook ulang harus nyambung langsung dengan akhir part sebelumnya.
- Setelah episode selesai, perbarui `STORY_LEDGER.md` (benih, gag, perubahan tokoh, frasa yang sudah dipakai).

### 5b. Pemeriksa naskah (script doctor; 14 Des 2026, wajib sebelum naskah ditunjukkan ke pengguna)
Penulis yang menilai naskahnya sendiri tidak melihat kekurangannya. Dua bagian (rincian `references/script_doctor.md`):
1. **Ukur:** `python scripts/naskah_cek.py naskah/V01/<SERI>-V01-E0N.md` → durasi bicara (123 kata/menit), kalimat
   median, fragmen, porsi dialog, 3 detik pertama (ada angka/jam/uang?), baris > 14 kata, kolom Gambar kosong, kartu
   `[BUANG DI EPISODE]`, rumus judul, dan kata yang hanya ada di twist (bukan di premis/petunjuk/aturan) tapi muncul
   di Part 1, judul, caption, atau komentar sematan. `SALAH` dibetulkan dulu (keluar 1).
2. **Juri:** satu subagen **baru** (`general-purpose`, bukan fork) per episode dengan prompt dan daftar cek 9 butir
   di `script_doctor.md`: hook 3 detik, taruhan + tenggat, lucu (≥4 per Part), logika dan petunjuk, twist bocor,
   akhir Part, enak diucapkan suara AI, bisa difilmkan dengan skill ini, kesinambungan + keaslian. Nilai 1–5 dengan
   kutipan dan baris pengganti siap pakai; verdik LOLOS/REVISI.
3. Terapkan perbaikan, ukur lagi, paling banyak satu putaran juri lagi; tunjukkan verdik + nilai + naskah revisi ke
   pengguna. Pengguna yang memutuskan; saran yang ditolak dicatat di `STORY_LEDGER.md`. Baru setelah disetujui: suara.

### 6. Suara (ElevenLabs lewat connector claude.ai; diuji 10 Des 2026)
**Keputusan pengguna (10 Des 2026): pola B = gabungan.** ElevenLabs membuat bahan (suara, musik, SFX nyata);
kode meramu (`mix_toy.py` + `dsp.py`). Bukan `cartoon-3d-short` saja (tidak ada suara, musik/SFX ditulis ulang tiap
kali) dan bukan ElevenLabs saja (tidak ada mix otomatis: ducking, −14 LUFS, limiter).
**Hemat kredit (paket Creator ±125.000 kredit/bulan; suara ±1 kredit per karakter termasuk tag):** satu part 80 dtk
±1.000 karakter → 2 take = ±2.000 kredit, ×84 part = ±168.000 (melebihi kuota). Jadi: `generations_count: 1` per baris
(ulang hanya baris yang jelek); `eleven_flash_v2_5`/`eleven_turbo_v2_5` untuk narasi panjang, `eleven_v4` hanya untuk
baris beremosi kuat; musik sekali per suasana; SFX dari pustaka (`audio/lib/`, `real-sfx`) dipakai ulang. Cek
`account_get_usage` sebelum batch harian dan `estimate_only` sebelum musik.
- **Pakai tool connector `creative_*`, bukan `mcp__elevenlabs__*` lokal** (API key lokal tidak punya izin
  `text_to_speech`/`voices_read`). Urutan: `account_get_usage` (sisa kredit) → `creative_create_flow` (satu flow per
  part) → `creative_list_voices` dengan `languages: ["id"]` → `creative_generate_speech` per **baris dialog** (bukan
  satu file panjang), model `eleven_v4`, tag emosi di depan (`[shocked] Lima ribu?!`). Default 2 take per baris.
- Pilih suara tiap tokoh sekali, simpan `voice_id` + nama di `BIBLE.md` dan `cast.ts`, pakai ulang di semua episode.
  Contoh uji: Tegar (anak) = "Hary - Young, Expressive", Bu Sumi (50-an) = "KAK RIMA" (logat Jawa).
- Ambil file: `creative_get_generations` → unduh `preview_url` dengan `curl` ke `voice/<tokoh>_<n><take>.mp3`.
- Panjang bicara asli (tanpa hening di awal/akhir) diukur `mix_toy.py`; tulis jadwal tiap baris (`at` detik) di
  `audio/<part>.audio.json`. Mix menghasilkan `speak.json` (rentang bicara per baris, detik dan frame). **Cut, subtitle
  (`CUES`), dan gerak mulut (`SPEAK`) mengikuti `speak.json`**, bukan tebakan dari teks.
- Narasi "gue" (narator) dibuat dengan cara yang sama sebagai baris `who: "NARATOR"`; narasi mulai di detik 0 dan
  mengisi ±80% durasi part.

### 6b. Konsep blocking (sebelum rencana shot; ditambahkan 14 Des 2026 atas permintaan pengguna)
Naskah diterjemahkan dulu jadi **rencana panggung per adegan**, disetujui pengguna sebagai gambar, baru kamera
ditempatkan. Kamera menyesuaikan blocking, bukan sebaliknya (aturan "Blocking dulu, baru kamera" di bawah).

**Aturan: langkah blocking per adegan (wajib sebelum kamera; keputusan pengguna 14 Des 2026).**
Blocking = rancangan posisi dan gerak SEMUA aktor di satu adegan: dari mana masuk, berdiri di mana (marks), kapan
jalan, duduk, menoleh, mengambil/menaruh properti, lalu keluar. Kamera diatur SETELAH blocking disetujui.
Istilah: staging (cara adegan dipentaskan, termasuk hubungan aktor–ruang), mise-en-scène (semua yang tampak di
frame: aktor, set, properti, cahaya, komposisi), marks (titik berhenti aktor di lantai), blocking rehearsal (latihan
blocking sebelum syuting/render), action (deskripsi tindakan tokoh di naskah).
- **Isi wajib tiap adegan** (dicatat di `blocking.json`, langkah 1 di bawah; satu blok per adegan, bukan per shot):
  - `set`, `waktu`, `cahaya` (kunci tingkat atas; diabaikan skrip, untuk dibaca); **marks bernama** (contoh
    `PAPAN_SETRIKA_BLK`, `KURSI_MBAH`, `PINTU`) = properti titik di `props`, dengan arah hadap di `face` tanda aktor.
  - Tiap tokoh: `masuk` (dari mana, kapan) = tanda pertama di luar bingkai/pintu; urutan beat = tanda posisi
    (`at` = jangkar waktu seperti di part.json: `line:3`, `word:5`, `line:3+12f`, atau frame), `pos` = koordinat mark
    tujuan, aksi di `note`: jalan|duduk|berdiri|menoleh:<tokoh/benda> (= `face: {"to": ...}`)|ambil:<properti>|
    taruh:<properti>|aktivitas:<setrika|menyapu|minum_teh|main_hp|...>; `keluar` = tanda terakhir ke luar bingkai/pintu.
  - **Aktivitas latar:** tiap tokoh yang terlihat tapi tidak bicara HARUS sedang melakukan sesuatu yang masuk akal
    untuk tokoh dan waktunya (tidak ada yang berdiri diam menghadap kamera = "orang presentasi").
  - **Properti:** tiap properti yang dipegang/dipakai dicatat: pemilik, letak awal, siapa memindahkan, kapan (di
    `note` tanda yang bersangkutan). Properti yang penting untuk cerita (HP Bapak, buku kas kedua) **diperkenalkan dulu
    di frame sebelum dipakai**.
- **Aturan staging** (satu rumusan; yang bertanda ✓ dicek otomatis oleh `scripts/blocking.py`, sisanya dicek Claude
  di denah dan still):
  - Lawan bicara saling hadap, dibuka ke kamera seperti huruf V (cheat ±0,4 rad; pembicara boleh ≤0,8 ke kamera).
    ✓ skrip memberi WARN bila tidak saling hadap saat bicara.
  - Jarak ngobrol **target 0,8–1 m**. ✓ skrip baru memberi WARN di luar 0,7–1,3 m, jadi 0,7–0,8 atau 1–1,3 m tetap
    harus dibetulkan manual.
  - Tidak ada tokoh/properti menembus dinding/perabot: dinding dan perabot dimasukkan sebagai persegi di `props`
    (kotak batas set). ✓ tokoh di dalam properti dan tokoh bertabrakan (< 0,45 m).
  - Tinggi kerja wajar (papan setrika, meja, kursi sesuai pinggul/duduk tokoh): dicek manual di still.
  - Posisi akhir shot = posisi awal shot berikutnya: otomatis terpenuhi karena semua shot membaca satu blocking
    (`stage()`), selama kode adegan tidak menggeser tokoh di luar data.
  - Aturan 180° per adegan. ✓ `axis` + cek kamera di langkah 3.
- **Blocking rehearsal:** setelah denah (langkah 2) disetujui, render kasar (skala 0,25, tanpa post) 3–4 still per
  adegan dari sudut lebar, plus GIF denah bergerak (belum otomatis: susun dari still). Disetujui pengguna → baru kamera
  per shot dibuat dari blocking (bukan sebaliknya). Kamera per shot memakai marks dan beat itu (target = tokoh/benda
  yang aksi atau bicara), lalu `zona_cek.py`.

**Data dan skrip:**
1. Per part, tulis `episode/<part>.blocking.json` (format lengkap di docstring `scripts/blocking.py`; contoh
   `episode/TES-V01-E01-P1.blocking.json` = adegan Warung):
   - `props`: denah set dari atas (persegi `at` + `size` untuk meja/counter/rak/dinding, titik untuk benda yang
     dilihat/ditunjuk dan untuk marks bernama).
   - `actors`: per tokoh daftar **tanda posisi** (mark): `at` (frame tiba di tanda, boleh jangkar `line:N`/`after:N`
     seperti `part.json`), `pos` [x, z] (ada = jalan dari `go` sampai `at`), `face` (yaw, `"walk"`, atau
     `{"to": TOKOH/BENDA, "cheat": 0,4–0,8}` = hadap lawan bicara dibuka ke arah kamera), `lead` (kepala duluan),
     `talks: true` (boleh bicara sambil jalan, mis. menyapa), `note` (aksi: menunjuk, duduk, ambil HP).
   - `axis`: garis 180° per adegan, `pair` dua tokoh + `side` titik di sisi kamera. Ganti adegan/arah = entri baru.
   - Satuan meter, koordinat dunia three.js (x kanan, z ke arah kamera), sama dengan kode set.
   - `hold` di tanda: `{"HP": "R"}` = mulai tanda itu HP di tangan kanan; `{"HP": null}` = ditaruh. `room` (opsional)
     = lantai di dalam dinding untuk kamera otomatis; properti boleh punya `h` (tinggi).
   - **Cek kesinambungan (script supervisor, 14 Des 2026):** WARN kalau properti pindah tangan tanpa catatan
     ("pindah tangan" di `note`), satu properti dipegang dua tokoh sekaligus, tokoh yang terlihat di dua shot berurutan
     menoleh ke arah layar berlawanan tanpa berputar (eyeline flip), atau dua single yang saling bicara menatap ke
     arah layar yang sama (eyeline mismatch). Insert di antaranya mereset pandangan.
2. `python scripts/blocking.py episode/<part>.blocking.json` → `<part>.blocking.png` (denah tampak atas: tanda bernomor,
   jalur jalan, arah hadap, garis 180°) + `<part>.blocking.plan.json`. Satu denah per adegan. **Tunjukkan denah ke
   pengguna dan minta persetujuan sebelum menulis kamera.** Cek otomatis (WARN): kecepatan jalan 0,4–1,6 m/dtk, tokoh
   bertabrakan (< 0,45 m), tokoh di dalam properti.
3. Setelah `part.json` ditulis, `plan_part.py` otomatis memakai blocking yang ada di sebelahnya: `<part>.blocking.png`
   jadi lembar kontak satu panel per shot (posisi tokoh di awal shot, kamera 9:16 garis penuh, 16:9 putus-putus,
   merah = salah sisi) dan WARN untuk: kamera melewati garis 180° (insert `INS` dan shot `"free": true` dikecualikan),
   jarak ngobrol di luar 0,7–1,3 m, tokoh tidak saling hadap saat bicara, bicara sambil jalan tanpa `talks`, kamera di
   dalam properti. Manual: `python scripts/blocking.py <part>.blocking.json --plan <part>.plan.json`.
4. Kode adegan: `stage(toy, BLOCK, "NAMA", f, { headMax })` dari `src/toy/blocking.ts` dipanggil sesudah `idle()` di
   `pose(f)`; posisi, jalan, dan putar badan datang dari data. Kode adegan hanya menambah gestur (`point`, `sit`,
   `reach`), kepala menunduk, wajah, dan mulut. `stage()` mengembalikan `{ walk, turn }` (progres 0–1) untuk gestur
   yang ikut putaran badan. Terbukti sama persis dengan blocking tulisan tangan `Warung.tsx` (selisih 0 di 150 frame,
   `scripts/blocking_ts_check.mjs`).

### 7. Rencana shot
- Cut median ±2,5 dtk (21 cut/menit, rentang 18–27; hanya 3% shot > 6 dtk). Hook terang dengan wajah; jangan buka
  dengan malam gelap atau benda tanpa wajah. CU untuk reaksi, MS dialog, wide set, insert benda bertulisan, UI HP.
- Kamera hampir selalu push-in pelan (0,08–0,11 %/frame); gerak cepat hanya di momen kaget.
- Setiap shot punya **bingkai 16:9** juga (untuk komposisi `-W`), dan bagian `[BUANG DI EPISODE]` berupa shot utuh.
- Setiap anomali punya properti bertulisan yang terbaca tanpa suara.

**Rencana shot ditulis sebagai DATA (sejak 10 Des 2026; padanan `story.ts` SHOTS/CAMS + `bridge_shots.py`).**
Satu part = puluhan shot; jangan menulis cut, kamera, subtitle, dan gerak mulut sebagai konstanta di kode adegan.
1. Setelah mix (langkah 10) ada `out/audio/<part>/speak.json`. Buat `words.json` (waktu + pembicara + suku kata per
   kata): `python scripts/words.py out/audio/<part>/speak.json`. Waktu per kata masih **perkiraan** dari jumlah suku
   kata; ganti dengan hasil speech-to-text kalau subtitle terlihat meleset dari suara (cara: "Pelajaran Part utuh pertama").
2. Tulis `episode/<part>.part.json` (contoh `episode/CONTOH.part.json`): per shot `id`, `start`, `size`, `what`,
   `cam.v` dan `cam.w` (`pos`, `look`, `fov`, `focus`, `cInf`), opsional `move: "none"`, `to: {...}` (glide), `drop`
   (bagian `[BUANG DI EPISODE]`). **`start` boleh diikat ke dialog:** `"line:1-2f"` (2 frame sebelum baris 1
   terdengar), `"after:1"` (begitu baris 1 selesai), `"word:5"`, atau nomor frame. Kalau suara direkam ulang, cut ikut
   bergeser sendiri.
3. `python scripts/plan_part.py episode/<part>.part.json` → `<part>.plan.json` (frame pasti, subtitle 2–3 kata yang
   tidak melewati cut, gerak mulut per suku kata per tokoh, `drops_s` untuk penggabung episode) + `<part>.shots.json`
   untuk `short_qa.py`. Ia juga mengecek: shot bersambung dari 0 sampai akhir, kamera 9:16 dan 16:9 lengkap, panjang
   shot vs ritme referensi (median ±2,5 dtk, shot > 6 dtk), kata yang terpotong cut, subtitle terlalu pendek.
4. Adegan membaca plan: `import PLAN_JSON from "../../episode/<part>.plan.json"` lalu `camFromPlan()`,
   `mouthFromPlan()`, `PLAN.subs` ke `<Overlay cues>` (`src/toy/part.ts`). Kode adegan hanya berisi dunia (set +
   tokoh) dan blocking (`pose(f)`). Contoh lengkap yang sudah dirender: `D:\Video\Animasi\toy-test5\src\toy\Warung.tsx`.
   `tsconfig.json` template sudah memuat `"resolveJsonModule": true`.
5. **Fitur kamera tambahan per shot** (semua opsional; shot tanpa fitur ini tetap persis seperti dulu). Titik waktu
   pakai jangkar yang sama dengan `start`, plus `"+12f"` = 12 frame setelah cut shot itu:
   - `"keys": [{"at": "+16f", "pos": .., "fov": ..}, {"at": "+34f", "look": ..}]`: beberapa posisi kamera dalam satu
     shot (halus antar-kunci; kunci boleh hanya mengubah sebagian, sisanya dari kunci sebelumnya). Menggantikan push/`to`.
   - `"follow": {"who": "TEGAR", "y": 0.85, "truck": true, "amt": 0.5}`: kamera mengikuti tokoh. Tanpa `truck` hanya
     menoleh (pan), dengan `truck` ikut bergeser. `amt` 0,5 = setengah jalan antara bidikan asli dan tokoh.
   - `"punch": {"at": "word:5", "k": 0.85, "dur": 3}`: hentakan zoom tepat di kata itu (fov × k), bertahan sampai cut.
   - `"rack": {"at": "word:5+6f", "dur": 10, "to": "PAPAN", "y": 0}`: fokus pindah ke tokoh/benda atau jarak (m).
   - `"shake": [{"at": "+0f", "amp": 0.09, "dur": 24, "hz": 8}]`: getar kamera (ledakan, pintu dibanting), meluruh
     dalam `dur` frame, pasti sama di tiap render. Ledakan besar amp 0,08–0,1; benda jatuh 0,015–0,02 (contoh
     `episode/TES-LEDAKAN.part.json`: kilat `PointLight` + asap sprite lembut di layer NOINK + lampu berkedip).
   - `"light": "malam"` atau `{"p": "bohlam", "to": "malam", "at": "word:6", "dur": 8}` di level shot: cahaya per shot
     atau berubah di tengah shot (lampu mati). Shot tanpa `light` meneruskan cahaya akhir shot sebelumnya.
   Adegan memberi nama benda: `camFromPlan(plan, cam, f, wide, { TEGAR: tegar.root, PAPAN: set.priceBoard })` dipanggil
   **setelah** `pose(f)`, lalu `lightFromPlan(plan, f)` → `set.setLight(...)` + `grade.set(gradeFor(...))`.
   Contoh uji: `episode/TES-KAMERA.part.json` (komposisi `TES-KAMERA` / `-W`: adegan Warung yang sama, diambil ulang
   dengan kelima fitur; adegan lama terbukti beda piksel 0). Pelajaran dari uji: `follow` dengan `truck` membuat tokoh
   yang berjalan menutupi lawan bicara; untuk tokoh masuk ke frame pakai pan saja (`amt` ±0,45). `rack` hanya terbaca
   kalau kedua titik fokus terlihat di frame (contoh: rak belakang → wajah, `cInf` ≥ 14).
- **Kamera otomatis dari blocking (14 Des 2026):** shot dengan `"frame": {"who": "SUMI", "over": "TEGAR"}` (tanpa
  angka kamera) ditempatkan oleh `plan_part.py` dari `<part>.blocking.json`: jarak dan tinggi per format persis tabel
  `ShotSizes.tsx` (span di bidang wajah, lensa 35°, kamera datar setinggi pusat ukuran shot), arah = dari sisi `over`
  (tiga-perempat, `az` 25°) atau dari depan tokoh (`az` 20°), atau untuk `who` berupa daftar (two-shot/grup) dari sisi
  kamera garis 180° dan cukup lebar untuk semua. Lalu dicoba geser sampai 60° supaya kamera di luar kotak properti, di
  dalam `room` [x0, x1, z0, z1] (kalau ada; ruangan sempit melebarkan lensa 45→65°), di sisi garis 180°, dan tidak
  ada tokoh lain di garis pandang. Opsi: `az`, `el`, `eye` (anak ±0,8), `fov`, `at` (frame acuan, default awal
  shot). Angka di `cam` tetap boleh ditulis dan menimpa per kolom (mis. hanya `fov`). Insert (`INS`) tetap manual.
  Hasil uji Warung: MCU otomatis = posisi tulisan tangan (selisih ±3 cm); WS otomatis memperlihatkan kedua wajah.
  Contoh: `episode/TES-AUTO.part.json` + `.blocking.json`. Gestur (menunjuk, duduk) masih kode per adegan.

**Blocking dulu, baru kamera (staging realistis, keputusan pengguna 9 Des 2026).** Posisi, jarak, arah hadap, dan
gerak tokoh harus masuk akal di dunia nyata; kamera yang menyesuaikan, bukan tokoh yang disusun demi kamera.
- Tokoh yang ngobrol berdiri di jarak ngobrol wajar (±0,8–1 m untuk figur toy) dan **saling hadap**, dibuka sedikit
  ke arah kamera seperti huruf V (cheat ±0,4 rad; pembicara boleh ±0,8 supaya wajahnya terbaca). Jangan berjajar
  menghadap kamera dengan jarak jauh.
- Gerak termotivasi dan mulus: tokoh berjalan masuk (langkah ±0,3 m, ease in/out, kaki berayun), kepala menoleh dulu
  lalu badan menyusul, tokoh berhenti sebelum bicara. Posisi di akhir shot = posisi di awal shot berikutnya.
- **Aturan 180°:** semua kamera satu adegan di sisi yang sama dari garis antar tokoh, supaya kiri-kanan tidak tertukar.
- Komposisi dua orang cukup **seimbang** (tokoh A di area kiri, B di area kanan); tidak harus pas di garis sepertiga.
  Kamera dari sisi pendengar, dibidik ke arah pembicara, supaya wajah pembicara tiga-perempat dan dominan.
- Contoh di template: `Look.tsx` (`pose()` + `camera()`, Bu Ratmi berjalan masuk, Bagas menoleh lalu berbalik).

**Dua format, bingkai sendiri-sendiri (jangan pernah memotong satu format dari format lain).**
- 9:16 adalah format utama. Bingkainya lebih lebar dari 16:9 untuk ukuran shot yang sama (tinggi area terlihat di
  wajah, 16:9 → 9:16): WS 2,6 → 3,2 m · FS 1,62 → 2,1 · MLS 1,36 → 1,85 · MS 1,1 → 1,65 · MCU 0,86 → 1,45 ·
  CU 0,6 → 1,25 · ECU 0,3 → 0,62 · EWS lensa 62° → 78° · insert 35° → 52°. Kode: `ShotSizes.tsx`.
- Adegan dua orang: 9:16 dipecah 3 shot (MCU pemberi → insert benda/tulisan → CU penerima); 16:9 memakai **"cermin"**:
  potongan yang sama, tiap shot dibingkai ulang dengan lawan bicara di tepi (dirty single). Contoh: `Handover.tsx`
  (setup C1–C3 dan C1W–C3W).
- ECU untuk menangkap ekspresi boleh sangat dekat; geser seperlunya hanya kalau wajah masuk zona merah kanan/bawah.

**Zona aman 9:16 (gambar pengguna: `references/zona_aman_9x16.png`, 1080×1920).**
- **Merah #cc0000** = tidak boleh ada visual/teks pembawa pesan: atas y < 208, bawah y > 1597, kiri x < 108,
  kanan x > 972 (y < 692) dan x > 900 (y ≥ 692, kolom tombol TikTok).
- **Hijau #00bf63** = aman untuk visual/teks pembawa pesan.
- **Ungu #bc3fde** = pesan paling penting (wajah pembicara, tulisan kunci di properti): x 216–863, y 755–1112.
- Di 16:9, visual/teks paling penting di tengah layar.
- **Tulisan di properti selalu di atas garis subtitle**, di kedua format.

### 8. Bangun (three.js + Remotion)
Salin `templates/toy-short/` ke `D:\Video\Animasi\<proyek>\` (atau pakai `D:\Video\Animasi\toy-short\`), salin `node_modules` dari
`D:\Video\Animasi\toy-short\` (atau `npm install`). Font subtitle `public/fonts/LuckiestGuy-Regular.ttf` (Apache 2.0, dari
repo Google Fonts) sudah ikut di template.
| File template | Isi |
|---|---|
| `src/toy/toy.ts` | `makeToy(spec)` figur blok + `face(expr, mouth, blink)`, `idle()`, `blinkAt()`. Sendi: pinggang, leher, bahu, siku, pergelangan tangan, pangkal paha, **lutut** (`t.knees(kiri, kanan)`; lurus = kaki satu potong seperti dulu, jadi adegan lama identik). **12 ekspresi**: `neutral`, `stern`, `smug`, `surprised`, `worried` + `laugh`, `cry`, `suspicious`, `relieved`, `shy`, `sleepy`, `angry`. Rambut `spiky`, `rollers`, `bun`, `bowl`; `apron` |
| `src/toy/set.ts` | `makeKitchen()` — pola set: tekstur Canvas2D, jendela + matahari berbayang, properti bertulisan |
| `src/toy/Look.tsx` | timeline (CUES, SPEAK/lip-flap), `pose()` dengan staging realistis (jalan masuk, menoleh, saling hadap), `camera(cam, f, wide)` per shot dan per format, rantai post, `GRADE_TOY`, `useFont()`; ukuran kanvas dari `useVideoConfig` |
| `src/toy/overlay.tsx` | subtitle saja: Luckiest Guy 72 px, putih, kerangka hitam 7 px, tengah x 540, isi putih y ±1392–1444 (16:9: ×0,7, dekat bawah) |
| `src/toy/ShotSizes.tsx` | 9 ukuran shot dengan bingkai 9:16 dan 16:9 masing-masing (`ShotSizes`, `ShotSizesWide`) |
| `src/toy/Handover.tsx` | contoh adegan dua orang: 9:16 cara C (3 shot) + 16:9 "cermin" (`HandoverC`, `HandoverCWide`) |
| `src/toy/part.ts` | pembaca plan: `camFromPlan` (push-in / glide / kunci / follow / punch / rack per format), `lightFromPlan`, `mouthFromPlan`, `shotAt` |
| `scripts/words.py`, `scripts/plan_part.py`, `episode/CONTOH.part.json` | rencana shot berbasis data (langkah 7); keduanya punya `--selftest` |
| `scripts/blocking.py`, `src/toy/blocking.ts`, `episode/TES-V01-E01-P1.blocking.json` | konsep blocking (langkah 6b): denah tampak atas + cek staging, 180°, eyeline, properti di tangan; `frame_cam` (kamera otomatis); `stage()` untuk `pose(f)`; `--selftest` |
| `scripts/animatic.py` | animatic bersuara dengan label shot (langkah 9.0) |
| `scripts/naskah_cek.py` + `references/script_doctor.md` | pemeriksa naskah (langkah 5b): ukuran otomatis + juri bermata segar dengan daftar cek 9 butir; `--selftest` |
| `scripts/char_sheet.py` + komposisi `CharSheet` (`Preview.tsx`) | lembar tokoh: 4 sudut + 12 ekspresi (langkah 2) |
| `src/toy/lights.ts` | preset cahaya `siang`, `sore`, `malam`, `bohlam`, `neon`: satu rig tetap (matahari/bulan ber-bayangan, langit, pengisi, satu lampu tanpa bayangan); `rig.set(p)` atau `rig.set(a, b, t)` untuk transisi; `override` per set; `gradeFor(p)` memilih grade siang/malam |
| `src/toy/motion.ts` | gerak tokoh sebagai fungsi nomor frame: `walk` (+ `footfalls` untuk SFX langkah; `knees: true` = lutut menekuk saat melangkah), `turn` (kepala duluan), `point`, `sit` (betis menggantung), `squat` (jongkok), `kneel` (berlutut), `bend` (membungkuk), `nod`, `yawTo`, **`reach`** (IK lengan: tangan ke titik dunia **tanpa menembus kepala/badan**; mengembalikan `{ gap, inside }`, gap > 0,02 m = tidak sampai) + **`touchPoint`** (titik target untuk menyentuh permukaan tubuh) |
| `src/toy/props.ts` | `useGlb(path)` (muat `.glb` sekali, render menunggu) + `placeProp(src, {at, rotY, height, recolor})` (klon dengan material sendiri, berdiri di lantai) |
| `references/threejs_catatan.md` | ilmu three.js yang disaring untuk 0.169 + Remotion (dari `cloudai-x/threejs-skills`, MIT); baca sebelum mengubah cahaya, model, tekstur, atau gerak |
| `src/toy/ink.ts`, `lensblur.ts`, `grade.ts` | dari proyek bridge/egg; nilai tinta toy ada di `Look.tsx` |
| `scripts/stills.mjs` | `COMP=<id> REMOTION_TMP=D:/remotion-tmp node scripts/stills.mjs out/x_ 10,60 0.5` (`PROPS='{"post":{"inkDebug":1}}'` = mask tinta) |
| `scripts/render_queue.mjs`, `queue/CONTOH.json` | antrean render malam (langkah 11) |
| `scripts/merge_episode.py`, `queue/CONTOH.episode.json` | gabung Part 1–3 jadi Episode 9:16 (langkah 12) |
- **Pustaka tokoh dan set (prioritas 3, dibuat 10 Des 2026; contoh lengkap di `D:\Video\Animasi\toy-test5\src\toy\`):**
  `cast.ts` (BAGAS, BU_RATMI, TEGAR, SUMI; tokoh baru ditambahkan di sini, tidak di kode adegan), `sets/` (`dapur`,
  `warung`; tiap set memakai rig `lights.ts`), `paint.ts` (tekstur `wood`, `fabric` kotak/garis, `brick`, `roofTile`,
  `asphalt`, semua ber-seed), `Preview.tsx` (lembar uji: `LightPreview`/`LightPreviewWide`, `TexturePreview`,
  `PropPreview`, `ActionPreview`). Ganti suasana adegan = `set.setLight("malam")` + `fx.grade.set(gradeFor("malam"))`.
- Batasan: belum ada sendi pergelangan kaki (sandal ikut miring saat jongkok) dan jari (tangan mitten; menunjuk pakai
  seluruh lengan, belum bisa menggenggam HP dengan jari); mulut 3 tingkat (belum per huruf vokal); siklus jalan untuk
  jalan biasa, belum lari; perabot Kenney belum diunduh (pemuat diuji dengan `.glb` lokal).
- **Tangan ke tubuh/wajah pakai `reach()` + `touchPoint()`, jangan menebak sudut bahu/siku.** `reach()` menjaga tangan,
  lengan bawah, dan siku di luar kepala, rambut, baju, dan celana (kotak membulat sesuai `toy.ts`); lengan boleh
  menempel di sisi badan. Target = titik permukaan didorong keluar setebal tangan (`touchPoint`), bukan titik di kulit.
  Hasil uji (lembar `PhonePreview`, tembus 0 di semua pose): telepon di telinga ✅ (kepala miring ±9° + badan condong
  sedikit = paling natural), HP di depan dada ✅, tangan di dagu ✅, garuk belakang telinga ✅; garuk belakang kepala ❌
  (kurang ±23 cm) dan puncak kepala ❌ (±40 cm): tangan berhenti di samping kepala. Garuk tengkuk tidak bisa tanpa
  menembus kepala (toy tanpa leher): pakai garuk belakang telinga.
  Lengan molor (diuji 30% dan 50%) **tidak** menolong garuk belakang/puncak kepala (masih kurang 15–27 cm, lengan
  terlihat patah atau seperti angkat tangan), jadi sengaja tidak ada di `reach()`.
- **Lutut dan pose dihitung ulang tiap frame:** `idle()` meluruskan lutut di awal setiap frame; pose yang menekuk lutut
  (`sit`, `squat`, `kneel`, `walk` dengan `knees`) dipanggil sesudah `idle()`.
- Komposisi per part (`<SERI>-V01-E02-P1`, 1080×1920) dan satu `-W` per episode (1920×1080, tanpa bagian yang dibuang).
- **Karakter:** grup three.js dari `RoundedBoxGeometry`, ±2,4 kepala, tangan mitten, wajah `CanvasTexture` di layer
  NOINK, kedip 4 frame tiap 2–5 dtk, napas/goyang kecil. **Pustaka kostum (`ToySpec`, 14 Des 2026; semua opsional,
  spesifikasi lama tetap identik):** `hair` spiky/rollers/bun/bowl/**ponytail/long/bald**; `headwear` {kind
  `hijab`|`peci`|`cap`, color} (jilbab menutup rambut, membulat di sekitar wajah, menjuntai di bahu); `glasses`
  {kind `round`|`square`}; `face` {`mustache`, `beard` (warna), `wrinkles`, `mole` [x, y] px kanvas 512} digambar di
  atas semua ekspresi; `pants` (celana panjang warna `bottom`); `skirt: "long"` (rok/sarung sampai mata kaki; kaki
  berayun di dalamnya); `sleeves: "long"`; `collar` (kerah + kancing kemeja/seragam); `build` `slim`|`stout`; `scale`
  (anak ±0,8; mata lalu di ±0,8 m, isi `eye` di kamera otomatis). Diuji di lembar tokoh (ibu berjilbab rok panjang,
  bapak botak berkacamata berkumis berkemeja celana panjang). Belum ada: jaket, sepatu tertutup, hewan.
- **Set:** ruangan dari box, tekstur Canvas2D, perabot primitif atau Kenney CC0 (diwarnai ulang), dibangun **lebih
  lebar dari bingkai 9:16**.
- **Post:** InkPass `{ color "#4d3d2e", strength 0.9, widthNear 3.6, widthFar 2.6, distNear 1, distFar 10, depthLo .004, depthHi
  .015, angleLo 32, angleHi 48 }` (nilai default bridge nyaris tak terlihat pada skala ruangan), karakter ikut
  bergaris (malam: `#1e1a24` kekuatan 1) → DOF (wide cInf 2, CU 11) → bloom → NEUTRAL → grade palet (siang = look v2:
  `GRADE_TOY` di `Look.tsx` = `GRADE_TOY_DAY` di `lights.ts`, ky 0.1/0.19/0.33/0.58/0.78/0.87/0.92, sat 0.9/0.83/0.8;
  ubah keduanya bersama). Cahaya look test: sun 5.2 hangat lewat jendela
  + hemisphere 2.0 + fill dari arah kamera; langit-langit diberi emissive supaya tidak coklat.
- **Overlay:** hanya subtitle 2–3 kata kapital (lihat tabel di atas). **Tanpa watermark (logo, handle) dan tanpa hook
  text/kartu judul**, tanpa label nama pembicara (keputusan pengguna 9 Des 2026). Teks lain yang tetap boleh (kartu
  BERSAMBUNG, UI HP, tulisan di properti) harus di zona hijau/ungu dan di atas garis subtitle.

### 9. Cek tampilan
0. **Animatic (gladi kotor, 14 Des 2026):** setelah rencana shot dan mix ada, sebelum render malam:
   `python scripts/animatic.py <KOMPOSISI> episode/<part>.plan.json out/audio/<part>/mix.wav` →
   `out/animatic/<KOMPOSISI>.animatic.mp4` (540×960, suara asli, subtitle, label "shot 12 MCU f1234" di pojok).
   Hanya tiap frame ke-3 yang dirender lalu ditahan 3 frame (gerak patah-patah, cut dan dialog tetap tepat frame):
   ±2,8× lebih cepat dari render akhir (diukur: 150 frame 73 dtk vs 211 dtk; Part 84 dtk ±20 menit). Resolusi kecil
   TIDAK mempercepat (±1,4 dtk/frame di skala 0,25, 0,5, maupun 1), jadi yang dihemat adalah jumlah frame (`--nth`).
   Kirim ke pengguna untuk menilai ritme, waktu lelucon, dan blocking; catatan per shot memakai nomor di label.
1. Still skala 0.5 (`scripts/stills.mjs`); side-by-side `python scripts/sbs_sheet.py out.jpg --ours a.jpg --ref r.jpg`
   dengan frame referensi (atau gambar referensi pengguna).
2. Ukur dengan `scripts/measure.py`: warna dibandingkan dengan **target palet di `BIBLE.md`**, cut dan gerak kamera
   dengan `motion_grade.md`. Perbaiki sampai masuk rentang.
2b. **Zona aman 9:16:** render 2–4 still per shot (awal, tengah, akhir; shot dengan tokoh bergerak juga di saat
   geraknya), lalu `python scripts/zona_cek.py out/zona.jpg <still...>`. Perbaiki kamera (atau blocking) sampai wajah,
   tulisan, dan properti pembawa pesan ada di hijau/ungu. 16:9: cek tokoh tidak terpotong, komposisi seimbang, tulisan
   kunci di tengah dan tidak tertutup subtitle. Tunjukkan lembar sebelum/sesudah ke pengguna.
3. **Look-match terukur (prioritas 5, 10 Des 2026):** `python scripts/look_match.py --ref <skill>/references/frames
   --day <frame kita...> [--night ...] --jpeg 55` → tabel per aspek (cahaya: luma, kontras, p5/p95, saturasi, warna
   bayangan dan sorotan; tinta: cakupan, lebar px, gelap, warna; tekstur: detail permukaan) dengan median dan p25–p75
   referensi (50 frame terang, 30 gelap) dan status OK/BEDA. `--jpeg 55` wajib untuk render PNG: frame referensi
   lewat kompresi YouTube, dan noise kompresi terbaca sebagai "detail".
4. Perbaikan besar: satu agen per aspek, masing-masing di sandbox sendiri: `python scripts/look_merge.py new
   tinta,cahaya` (salinan `src/toy_<aspek>/`), render lewat `scripts/look_sandbox_index.example.tsx`, ukur, lalu
   `look_merge.py diff|merge <aspek>` (backup dulu; hanya file milik aspek itu yang masuk: tinta `ink.ts`, cahaya
   `lights.ts`/`grade.ts`, tekstur `paint.ts`/`set.ts`/`sets/warung.ts`, karakter `toy.ts`/`cast.ts`, lensa
   `lensblur.ts`/`Look.tsx`). Merge mengubah semua adegan: **minta izin pengguna dulu**.
   Temuan uji pertama (siang, 7 frame vs 50 referensi): lebar tinta sudah sama (3,5–3,9 vs 3,5 px), luma dan warna
   bayangan/sorotan cocok; **kontras +0,04, saturasi +0,07, tinta terlalu gelap (0,32 vs 0,42), tekstur terlalu halus
   (0,89 vs 1,54)**. Sandbox `look2` (grade lebih datar, saturasi 0,9/0,83/0,8, tinta `#4d3d2e` kekuatan 0,9, noise
   tekstur ×1,8) menutup kontras, saturasi, dan tinta (10/13 OK vs 9/13); tekstur tetap kurang karena set referensi
   memang lebih ramai (serat kayu, pola kain, lebih banyak properti), bukan karena noise. **Sudah diterapkan ke template
   11 Des 2026 atas izin pengguna** (semua adegan siang: tinta di tiap `InkPass`, grade, plester `set.ts` 6500 bintik,
   noise `paint.ts` ×1,8/×2); frame dari kode utama identik piksel dengan sandbox, ukur ulang 10/13 OK. Sisa BEDA:
   cakupan tinta, chroma bayangan, detail tekstur (perlu isi set lebih ramai).

### 10. SFX dan musik
- Mix **−14 LUFS**, narasi dominan; backsound ±21 dB di bawah suara saat bicara, +4 dB di jeda, ada ±80% durasi,
  ±117 BPM, marimba/glockenspiel/xylophone/pizzicato, tanpa EDM. SFX diegetik pelan; tanpa whoosh/riser editing.
- **Pola kombinasi:** ElevenLabs membuat bahan, kode yang meramu.
  - **Backsound:** `creative_generate_in_flow` `node_type: "music"`, model `eleven_music_v2_5`, ±15 dtk yang bisa
    di-loop. Mahal (±900 kredit per take, 4 take): buat **sekali per suasana** (siang, malam, tegang) sebagai pustaka
    di `audio/lib/`, pakai ulang di banyak part. Prompt: instrumental, marimba/glockenspiel/pizzicato, ±117 BPM, no
    vocals, no EDM. Cek dulu tidak ada vokal (setelan "Instrumental" connector bisa "Off").
  - **SFX:** `node_type: "sfx"`, model `eleven_text_to_sound_v3` (±17 kredit per take): langkah, benda, ambience.
    Atau skill `real-sfx` (rekaman asli pustaka pengguna). Satu file berisi banyak bunyi → potong per bunyi dengan
    `"src": [mulai, akhir]` dan taruh **tepat di frame gerakannya** (mis. hitung waktu tiap langkah dari kurva jalan).
- **Mix:** `python scripts/audio/mix_toy.py audio/<part>.audio.json` (contoh `audio/CONTOH.audio.json`;
  `--selftest` menguji rantainya). Isi: tiap baris diratakan loudness-nya, backsound −21 dB di bawah suara saat bicara
  dan +4 dB di jeda (ducking dari rentang bicara asli), SFX −6 dB, master −14 LUFS, limiter ≤ −1 dBTP, panjang tepat.
  Hasil di `out/audio/<part>/`: `mix.wav`, stem voice/music/sfx, `speak.json`, `report.txt`. `dsp.py` diambil dari
  `cartoon-3d-short` (MIT).
- Gabung: `ffmpeg -i out/<part>.mp4 -i out/audio/<part>/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k
  -shortest out/<part>.suara.mp4` (Remotion menulis track audio kosong). Mix `-W` (16:9) dibuat dari spec yang sama
  tanpa baris/SFX di bagian `[BUANG DI EPISODE]`.

**Cadangan saat kredit ElevenLabs tidak cukup (keputusan pengguna 10 Des 2026).**
- **Sebelum batch harian:** `account_get_usage`. Hitung kebutuhan suara (karakter naskah × take). **Kredit dipakai
  untuk suara dulu**; musik dan SFX hanya memakai kredit kalau masih tersisa setelah suara.
- **Suara tidak punya cadangan kode** (`vox`/`babble` hanya gumaman). Kalau kredit tidak cukup untuk suara: beri tahu
  pengguna (tunggu reset kuota, tambah kredit, atau rekam sendiri); jangan lanjut membuat part tanpa suara.
- **Musik, urut:** (1) pakai ulang backsound yang sudah ada di `audio/lib/` (ElevenLabs atau kode) → (2) backsound kode
  `python scripts/audio/music_toy.py audio/lib [siang malam tegang]` → `bed_<suasana>_kode.wav` (8 bar 117 BPM =
  16,41 dtk, bisa di-loop, −20 LUFS) → (3) suasana baru: tambah fungsi suasana di `music_toy.py` (daftarkan di `MOODS`).
- **SFX, urut:** (1) pakai ulang file di `audio/lib/` → (2) skill `real-sfx` (rekaman asli) → (3) kode dari
  `sfx_gen.py` langsung di spec: `{"gen": "clink", "args": {...}, "seed": 4, "at": 0.30}`. Fungsi yang cocok untuk toy:
  `clink` (gelas/toples), `stroll_step` (langkah), `bird_chirps`, `breeze`, `babble` (obrolan jauh), `crickets`
  (malam), `push_thump`, `hammer_hit`, `wood_crack`, `whoa`, `oof`. Contoh lengkap: `audio/CONTOH.cadangan.audio.json`.
- **Butuh alat atau bunyi yang belum ada:** Claude menulis fungsi baru di `instruments.py` (alat musik; pola: `modal`
  dari `dsp.py`, contoh `marimba`) atau `sfx_gen.py` (bunyi), lalu memakainya di `music_toy.py` / spec. Wajib:
  (a) minta persetujuan pengguna dulu (makan waktu), (b) cek angka (panjang, −20 LUFS untuk musik, puncak ≤ −1 dBTP,
  `--selftest`), (c) **pengguna mendengar dan menyetujui** sebelum dipakai di part (Claude tidak bisa mendengar),
  (d) simpan ke template skill supaya dipakai ulang.
- Alat yang tersedia di `instruments.py` (dari `cartoon-3d-short`, MIT, + tambahan toy): `marimba` (toy), `glock`,
  `vibes`, `musicbox`, `pluck` (pizzicato), `pad`, `triangle`, `brush`, `snare`, `cymbal`, `timpani`, `brass`, `fife`,
  `whistle`. `music.py`, `sfx.py`, `timeline.py` milik cartoon tidak disalin: khusus cerita jembatan; perannya di toy
  diganti `.audio.json` + `mix_toy.py`.

### 11. Render: antrean malam otomatis ("Cara 2")
- **Siang:** setelah episode besok lolos langkah 9–10, tulis `queue/<YYYY-MM-DD>.json` (tanggal malam render dimulai)
  berisi 5 job: 3 part 9:16 (`qa: true`) → job `episode` (gabung, langkah 12) → `-W` episode itu. Sabtu malam
  tambahkan job `volume` (7 file `-W` + kartu TAMAT dan bumper, lihat langkah 12). Contoh: `templates/toy-short/queue/CONTOH.json`.
- **23.00 (otomatis):** `node scripts/render_queue.mjs` → render → mux audio → QA per job, log di
  `out/queue/<tanggal>.log` + `.status.json`, PC dijaga tetap bangun. Job gagal dicatat, antrean lanjut. Part 80 dtk:
  ±5,8 jam, selesai ±04.47 (95 dtk: ±06.00). Kecepatan terukur: 9:16 ±1,5 dtk/frame, 16:9 ±1,3 dtk/frame.
- **Pagi:** baca log; jalankan ulang file antrean yang sama untuk mengulang hanya yang gagal (yang sudah jadi dilewati).
- **Pasang Task Scheduler sekali**, dengan persetujuan pengguna:
  ```powershell
  $a = New-ScheduledTaskAction -Execute "node" -Argument "scripts\render_queue.mjs" -WorkingDirectory "D:\Video\Animasi\<proyek>"
  $t = New-ScheduledTaskTrigger -Daily -At 23:00
  $s = New-ScheduledTaskSettingsSet -WakeToRun -ExecutionTimeLimit (New-TimeSpan -Hours 10) -StartWhenAvailable
  Register-ScheduledTask -TaskName "Render Malam <proyek>" -Action $a -Trigger $t -Settings $s
  ```
  Cek bersama pengguna: Sleep "Never" saat tercolok, Active hours Windows Update mencakup 23.00–06.00, sisa disk
  `D:\remotion-tmp` (±1 GB per render).
- Render manual (tanpa antrean): `npx remotion render src/index.ts <Comp> out/x.mp4 --codec h264 --crf 18
  --browser-executable "C:/Program Files/Google/Chrome/Application/chrome.exe" --gl angle --timeout 180000
  --concurrency 2` (tanpa `--timeout`/`--concurrency 2` gagal timeout 30 dtk). Set `TEMP`/`TMP`/`REMOTION_TMP` ke
  `D:/remotion-tmp`.

### 12. Gabung dan serahkan
- **Episode 9:16:** `python scripts/merge_episode.py out/V01/<SERI>-V01-E02.episode.json` (atau job `episode` di
  antrean). Spesifikasinya ditulis siang hari dari `words.json`/daftar shot: per part, rentang detik yang dibuang
  (4 bagian `[BUANG DI EPISODE]`, `null` = sampai akhir part), sebaiknya tepat di batas shot. Skrip menolak rentang
  di luar durasi atau tumpang tindih, membulatkan ke frame, memberi fade audio 40 ms di tiap sambungan, dan
  memeriksa durasi hasil. Contoh: `templates/toy-short/queue/CONTOH.episode.json`. Uji cepat: `--selftest`.
- **Volume:** job `volume` Sabtu malam (`python scripts/merge_volume.py out/V01/<SERI>-V01.volume.json`): tiap cerita
  ditutup kartu **TAMAT** (2 dtk), cerita berikutnya dibuka **bumper** 4 dtk (label kuning "CERITA KEDUA", judul 2
  baris putih + kuning, "<SERIAL> · VOL. N"; komposisi `Tamat`/`Bumper` di `src/toy/Volume.tsx`), lalu skrip menulis
  `<SERI>-V01.chapters.txt` (bab per cerita) dan `.deskripsi.txt` (sinopsis 2–3 kalimat yang bikin penasaran +
  bab + hashtag). Kategori unggah: **Film & Animation**. `--dry` = hanya bab dan deskripsi, tanpa render.
- **Thumbnail Volume:** `python scripts/thumb_volume.py <spec.json>`: latar ungu, "VOL. X" besar, label "KOMPILASI
  CERITA PLOT TWIST", tokoh utama di pojok kanan (PNG transparan), strip thumbnail cerita bernomor, "7 CERITA · 31
  MENIT". Kompilasi di referensi: 570–606 rb views, 10× video panjang satu cerita.
- **Catatan angka (keputusan pengguna tetap):** di referensi, video vertikal > 3 menit (Cerita Lengkap) hanya 21–83 rb
  views, sedangkan kompilasi 16:9 570–606 rb. Pengguna memutuskan tetap mengunggah Episode harian; angka ini dicatat
  supaya bisa ditinjau lagi kalau Episode sepi.
- Serahkan ke pengguna: file per part/episode/volume + judul, caption, bab, dan saran jam tayang (Part 18.00/19.00/
  20.00 TikTok, Episode 21.00, Volume Minggu 12.00 atau 21.30). Thumbnail lewat skill `video-thumbnail` kalau diminta.
- Contoh jadwal bertanggal: `D:\Belajar\jadwal_render_upload_vol1.xlsx`.

## Status dan yang belum dibuat (8 Des 2026, diperbarui 10 Des 2026)
- **14 Des 2026:** animatic (`animatic.py`), kamera otomatis dari blocking (`"frame"`), pustaka kostum + lembar tokoh
  (`char_sheet.py`), cek kesinambungan (eyeline, properti di tangan). Semua selftest lolos, `tsc` lolos; uji render:
  lembar tokoh 2 spesifikasi, kamera otomatis WS + MCU (Warung) dibandingkan dengan manual, animatic 150 frame.
  Belum diuji di part utuh. Temuan: biaya render ±1,4 dtk/frame tidak bergantung resolusi maupun `--concurrency`
  (2/4/6 sama) → hambatannya bukan piksel; belum diselidiki.
- **10–11 Des 2026 (malam):** 5 fitur kamera + getar (`shake`) di `part.ts`/`plan_part.py`, adegan lama beda piksel 0;
  adegan demo `TES-LEDAKAN` (panci presto meledak: getar, kilat, lampu berkedip lalu mati, asap partikel, suara dari
  earshot tanpa kredit ElevenLabs, `mix_toy.py` kini bisa adegan tanpa dialog); kartu `Tamat`/`Bumper` +
  `merge_volume.py` (bab + deskripsi otomatis) + `thumb_volume.py` + `judul.py` (prioritas 4); `look_match.py` +
  `look_merge.py` (prioritas 5); `NightTest` dipindah ke template memakai rig + `setLight` dapur (langit jendela malam),
  dapur siang beda piksel 0 (prioritas 6). Semua di template; salinan template baru lolos `tsc` dan semua `--selftest`.
- **10 Des 2026:** audio (langkah 6 dan 10) diuji di `D:\Video\Animasi\toy-test5\` (adegan warung 5 dtk, tokoh dan
  set baru): 3 baris dialog ElevenLabs, backsound + 7 SFX ElevenLabs, `mix_toy.py` → −14,00 LUFS, −1,20 dBTP,
  suara 20,8 dB di atas musik saat bicara. Kualitas suara/musik belum didengar manusia (earshot belum punya model
  `listen`); word-level `words.json` belum dibuat (yang dipakai rentang per baris). Cadangan kode juga diuji di part
  yang sama (`bed_siang_kode.wav` + 9 SFX `sfx_gen`): −14,00 LUFS, suara 20,4 dB di atas musik; belum didengar.
- **10 Des 2026:** rencana shot berbasis data (prioritas 2) diuji di adegan warung: `Warung.tsx` membaca plan; cut
  sama dengan versi manual (frame 70 dan 114), beda piksel rata-rata < 2/255; subtitle dan gerak mulut dari
  `words.json`. (Tambahan `toy.ts`/`set.ts`/`tsconfig.json` dari uji ini sudah masuk template, lihat bawah.)
- **10 Des 2026, prioritas 3:** preset cahaya (siang .59, sore .42, malam .34, bohlam .42, neon .46 luma), 6 tekstur,
  pemuat `.glb` + pewarna ulang, `walk/turn/point/sit/bend/nod`, `cast.ts`, `sets/`. Warung memakai rig + motion:
  frame sama dengan versi sebelumnya (beda rata-rata ±1/255). **Semua sudah di template** (pengguna mengizinkan membuka
  read-only `toy.ts`, `set.ts`, `tsconfig.json`): `lights.ts`, `motion.ts`, `props.ts`, `cast.ts`, `paint.ts`, `sets/`,
  `Preview.tsx`, contoh part berbasis data `Warung.tsx` + `episode/TES-V01-E01-P1.*` (komposisi `TES-V01-E01-P1`/`-W`),
  rambut `bun`/`bowl` + `apron`, rig cahaya di dapur, `resolveJsonModule`. Salinan template yang baru dirender: Warung
  identik dengan proyek uji (beda 0,0), `LookTest`, `LightPreview`, `ActionPreview` jalan.
- **10 Des 2026:** sendi lutut + 7 ekspresi baru di `toy.ts`; `sit` memakai lutut, baru `squat` dan `kneel`, `walk` bisa
  menekuk lutut (`knees: true`). Adegan lama identik (beda 0 di Warung dan LookTest). Lembar uji `ExprPreview` (12
  ekspresi) dan `ActionPreview` (11 aksi).
- **9 Des 2026:** subtitle Luckiest Guy, watermark/hook text dihapus, zona aman 9:16 + `zona_cek.py`, bingkai 9:16
  per ukuran shot, adegan dua orang (cara C + cermin), staging realistis di `Look.tsx` (gerak jalan pertama kali
  dipakai; baru dicek lewat still, belum sebagai video). Malam di template sekarang lewat preset `lights.ts`
  (`malam`/`bohlam`/`neon`); parameter `night` lama ada di `D:\Video\Animasi\toy-short\src\toy\set.ts`.
- **Lolos:** look test 5 dtk (luma .54, kontras .18, sat .35, p5 .19, push-in .107 %/f), versi 16:9 (`LookTestWide`),
  antrean render (render + mux + QA + job gagal + concat + ulang-jalan), penggabung episode (3 part 5 dtk, buang
  4 dtk → 11,00 dtk, urutan audio tiap part dicek tepat di sambungan) di `D:\Video\Animasi\toy-short\`.
- **Belum dibuat:** render opsi gaya (langkah 2) dan palet (langkah 3) sebagai alat siap pakai; perabot Kenney (perlu
  izin unduh); sendi pergelangan kaki dan jari; bentuk mulut per vokal.
- **Belum diuji:** banyak tokoh (> 2), layar HP, kartu BERSAMBUNG, Task Scheduler sungguhan, render semalam penuh,
  Volume 7 cerita (baru diuji 2 cerita). Gap visual vs referensi: tokoh referensi lebih "dipahat", wajah punya kelopak mata, set lebih
  detail.

## Pelajaran Part utuh pertama (Laundry Kiloan `LK-V01-E01-P1`, 11 Des 2026; 32 shot, ±2 j 40 m)
- **Mata tokoh ±1,0 m dari lantai** (pinggul 0,42, dasar kepala 0,76, tinggi total ±1,3). Arahkan `look` kamera
  CU/MCU ke y ±1,0, bukan 0,85: dengan 0,85 kepala terpotong di banyak shot. Cek tiap shot di lembar still sebelum render.
- **Perabot setinggi badan mainan, bukan manusia:** meja/konter ±0,7 m (atasnya ±0,725). Konter 0,86 m menutupi wajah
  tokoh di belakangnya. Jaga juga kamera tidak berada di dalam perabot/tokoh, dan tokoh di depan tidak menutupi lawan bicara.
- **Shot POV layar HP:** kamera di depan wajah pemegang HP, HP diputar dengan `lookAt` ke kamera, isi layar dari
  `CanvasTexture`. Lebih murah daripada membuat overlay 2D dan tetap kena tinta + grade.
- **Perbaiki sebagian, jangan render ulang semua:** render hanya rentang yang salah (`--frames=a-b`, mulai beberapa
  frame sebelum cacat), lalu sambung ke video lama dengan filter ffmpeg `concat` (trim per frame), baru mux audio.
  Gerak `reach()` yang hilang mendadak (lengan "jatuh") diatasi dengan `f2` (lengan turun pelan), bukan mematikan reach.
- **Waktu kata dari STT:** jalankan faster-whisper (decode audio lewat ffmpeg ke array numpy; `av.open` bisa gagal),
  cocokkan kata ke naskah, lalu **jepit setiap kata ke rentang barisnya** di `speak.json` sebelum menimpa
  `words.json`. Tanpa penjepitan, kata yang salah cocok menggeser subtitle dan cut ke baris lain.

## Jebakan
- Path dengan spasi: perintah shell tanpa kutip membuat folder nyasar. Selalu kutip.
- Proyek ada di `D:\Video\Animasi\` (sejak 10 Des 2026). `mkdir -p D:\Video\<proyek>\...` membuat folder baru di
  lokasi lama tanpa peringatan; selalu pakai path `Animasi`. `node_modules` proyek baru = junction ke
  `D:\Video\Animasi\toy-short\node_modules` (`mklink /J`); kalau folder dipindah, junction harus dibuat ulang.
- Sebagian file template masih read-only (mis. `ink.ts`, `grade.ts`, `lensblur.ts`, `package.json`) dan ikut read-only
  saat disalin: hapus tanda read-only di proyek baru sebelum mengedit; ubah file template hanya dengan izin pengguna.
- Tool `mcp__elevenlabs__*` lokal gagal 401 (izin API key kurang); pakai connector `creative_*`. Generasi connector
  memakai kredit; jangan memanggil ulang untuk mencoba lagi (itu generasi baru yang dibayar lagi).
- ID komposisi Remotion hanya huruf, angka, dan `-` (garis bawah ditolak). Pakai tanda hubung di semua nama.
- Di Windows `npx.cmd` tidak bisa di-spawn tanpa shell; antrean memanggil `node node_modules/@remotion/cli/remotion-cli.js`.
- Ukuran cut: detektor histogram biasa melewatkan cut di ruangan yang sama; `measure.py` memakai lonjakan perbedaan
  satu frame dibanding 6 frame di kiri-kanannya. Optical flow ikut menangkap gerak karakter: pan < 1 px/f belum
  tentu gerak kamera.
- Data naskah/audio kacaurus dibuat 27 Nov 2026 (±110 video per platform); 93 video sesudahnya sudah terdownload tapi
  belum dianalisa.
- `D:\remotion-tmp` sudah ±28 GB dan bertambah ±1 GB per render; tanya pengguna sebelum menghapus bundle lama.
