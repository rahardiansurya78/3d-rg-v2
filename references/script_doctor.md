# Script doctor (pemeriksa naskah, langkah 5b)

Naskah ditulis dan dinilai oleh orang yang sama = koki yang mencicipi masakannya sendiri. Langkah ini memberi
naskah ke **juri dengan konteks segar** (subagen baru yang tidak melihat percakapan, niat penulis, atau draf lama)
dengan daftar cek di bawah. Dua bagian:

1. **Yang bisa dihitung** (otomatis): `python scripts/naskah_cek.py naskah/V01/<SERI>-V01-E0N.md` → durasi bicara
   (123 kata/menit), panjang kalimat, fragmen, porsi dialog, 3 detik pertama, baris terlalu panjang, kolom Gambar
   kosong, kartu `[BUANG DI EPISODE]`, rumus judul (`judul.py`), dan kata khas twist yang muncul di Part 1 / judul /
   caption / komentar sematan. `SALAH` harus dibetulkan dulu; `WARN` diteruskan ke juri.
2. **Selera** (juri): hook, lucu, logika, twist, akhir part, enak diucapkan, bisa difilmkan.

## Cara menjalankan juri
Panggil satu subagen **baru** (Agent, `general-purpose`), satu per episode, dengan prompt di bawah. Jangan pakai
fork (fork membawa percakapan ini, jadi bukan mata segar). Juri hanya membaca file yang disebut di prompt.

```
Kamu juri naskah (script doctor) untuk serial animasi pendek TikTok berbahasa Indonesia gaul Jakarta, narasi "gue",
komedi-misteri 3 bagian (Part 65–95 detik). Penulisnya tidak ada di sini; tugasmu mencari KELEMAHAN, bukan memuji.
Baca: <naskah>, <BIBLE.md serial>, <STORY_LEDGER.md>, <skill>/references/STYLE_BIBLE.md dan
<skill>/references/script_doctor.md (bagian "Daftar cek"). Hasil ukur otomatis: <tempel keluaran naskah_cek.py>.
Nilai tiap butir daftar cek 1–5 dengan KUTIPAN baris sebagai bukti, dan untuk tiap butir < 4 tulis baris pengganti
yang siap pakai (bukan saran umum). Tutup dengan VERDIK: LOLOS (semua butir ≥ 3 dan rata-rata ≥ 3,8) atau REVISI,
plus 3 perbaikan terpenting berurutan. Jangan menulis ulang seluruh naskah.
```

## Daftar cek (per Part; butir 5 dan 9 per episode)
1. **Hook 3 detik.** Kalimat pertama = anomali pribadi + angka/jam/uang + (tenggat), mulai di detik 0, tanpa
   pembukaan. Penonton yang sedang scroll berhenti? Buktinya: 6–7 kata pertama.
2. **Taruhan dan tenggat.** Apa yang hilang dari narator (uang, pekerjaan, harga diri) dan sampai kapan? Disebut
   sebelum detik ±20.
3. **Lucu.** Daftar setiap baris yang dimaksudkan lucu dan jenisnya (tag deadpan, logika absurd, harga untuk segalanya,
   rule of three, jam presisi, salah paham). Minimal 4 per Part, kira-kira satu tiap 15 detik, dan lucunya menempel
   di alur (tetap utuh saat digabung jadi Episode). Tandai yang garing, yang butuh menjelaskan, atau yang bergantung
   pada gambar saja.
4. **Logika dan petunjuk (fair play).** Petunjuk ditanam sebelum dipakai; tidak ada kontradiksi jam, jumlah, atau
   siapa tahu apa; tulis 2–3 pertanyaan "lho kok…?" yang mungkin muncul di kolom komentar dan apakah naskah
   menjawabnya (atau sengaja menyimpannya).
5. **Twist tidak bocor.** Judul, caption, komentar sematan, dan Part 1–2 tidak membocorkan twist (keluaran
   `naskah_cek.py` menyebut kata khas twist yang muncul: bocor atau memang petunjuk?). Twist mengejutkan tapi adil:
   setelah tahu, penonton bisa menunjuk petunjuknya.
6. **Akhir Part.** Part 1–2 berakhir di reveal palsu / pertanyaan satu kalimat yang membuat orang menunggu bagian
   berikutnya; Part 3 = twist asli + haru + tag komedi (+ benih cerita berikutnya). Part 2–3 dibuka dengan anomali
   baru setelah hook ulang, bukan rekap, dan nyambung langsung dengan akhir part sebelumnya.
7. **Enak diucapkan.** Bacakan dalam hati dengan tempo 123 kata/menit: kalimat yang bikin tersandung, kata yang
   salah dibaca suara AI (singkatan, angka berdigit: tulis "tiga puluh lima ribu", bukan "35rb"), logat tokoh tua
   konsisten, "gue/lo" konsisten.
8. **Bisa difilmkan dengan skill ini.** Tiap baris punya gambar yang jelas di kolom Gambar dan aksinya bisa dibuat
   (berdiri, jalan, menoleh, menunjuk, duduk, memegang/menaruh benda, ekspresi, layar HP, insert bertulisan). Tandai
   yang belum bisa: lari, jatuh, kerumunan, hewan, kendaraan bergerak, air/api besar.
9. **Kesinambungan serial dan keaslian.** Tidak mengulang gag atau frasa yang sudah dipakai (`STORY_LEDGER.md`);
   tokoh bertindak sesuai `BIBLE.md`; tidak ada nama, tokoh, premis, atau frasa khas channel referensi.

## Setelah juri
- Claude menerapkan perbaikan, menjalankan `naskah_cek.py` lagi, dan **paling banyak satu** putaran juri lagi
  (juri baru, naskah baru). Lebih dari itu biasanya mengikis suara penulis.
- Tunjukkan ke pengguna: verdik, nilai per butir, 3 perbaikan terpenting, dan naskah revisi. Pengguna tetap yang
  memutuskan; saran juri yang ditolak pengguna dicatat di `STORY_LEDGER.md` supaya tidak diusulkan lagi.
- Baru setelah naskah disetujui: suara (langkah 6, memakai kredit).
