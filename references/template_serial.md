# Template file serial (dipakai di langkah 1–4)

Setiap serial punya folder sendiri, mis. `D:\Belajar\<serial>\`, berisi tiga file di bawah + `assets/` (gambar
referensi kalau ada). Contoh nyata yang sudah ada: `D:\Belajar\kos-kotak\BIBLE.md`.

---

## A. `BIBLE.md` — dunia, tokoh, set, gaya (langkah 1–3)
```markdown
# <NAMA SERIAL> — Bible
> Tagline satu kalimat.
Kode seri: <SERI, 2–3 huruf>. Logo: "<KATA1>" putih + "<KATA2>" kuning. Handle: @<handle>. (Logo dan handle untuk
akun, thumbnail, dan deskripsi; tidak tampil di dalam video.)

## 1. Dunia dan mesin premis
- Latar: ...
- Narator "gue": siapa, kenapa selalu punya taruhan pribadi.
- Mesin premis (sumber anomali harian): ...
- Jenis twist yang dipakai + yang dihindari (jangan selalu "diam-diam baik").

## 2. Tokoh (per tokoh)
### <NAMA> — <peran> (<umur>)
- Sifat, kata khas, logat.
- Visual: kulit `#xxxxxx`, rambut, atas, bawah, alas kaki, aksesori, properti tetap.
- Referensi gambar: `assets/karakter/<file>` (kalau ada).
- Spesifikasi kode (diisi Claude di langkah 2): `{ skin, hair, hairColor, top, ... }` → `src/toy/cast.ts`.
- Suara ElevenLabs: `voice_id` (diisi di langkah suara).

## 3. Set (per set)
| Kode | Lokasi | Ciri wajib | Tulisan di properti | Siang/malam, sumber cahaya | Fungsi kode |
|---|---|---|---|---|---|
| SET-01 | ... | ... | ... | ... | `makeXxx()` di `src/toy/sets/` |

## 4. Gaya (hasil langkah 2) dan palet (hasil langkah 3)
- Gaya tokoh dipilih: <opsi / "dari referensi">; catatan proporsi, wajah, detail.
- Palet dipilih: A kacaurus / B jenuh-cerah / C khusus / "diukur dari referensi".
- Preset kode: `GRADE_<SERI>` + preset cahaya siang/malam.
- **Target angka cek tampilan** (menggantikan angka kacaurus kalau palet bukan A): luma, kontras, saturasi, p5, p95.
```

---

## B. `RENCANA.md` — rencana cerita N bulan (langkah 1, bisa dikembangkan)
```markdown
# Rencana <NAMA SERIAL> — <N> bulan (dibuat <tanggal>, revisi <n>)

## Bulan 1: <arc besar>
### Volume 1 (pekan 1): <tema>
| Ep | Judul kerja | Anomali (hook) | Twist | Tokoh | Set | Aset baru? |
|---|---|---|---|---|---|---|
| E01 | ... | ... | ... | Bagas, Bu Ratmi | SET-02 | — |
| E02 | ... | ... | ... | + Ucok | SET-01, SET-02 | Ucok |
...
### Volume 2 (pekan 2): ...

## Daftar aset per pekan (dihitung dari kolom Tokoh/Set)
| Aset | Pertama muncul | Jumlah episode | Kelompok |
|---|---|---|---|
| Bagas | V01-E01 | 28 | inti |
| Pos parkir | V02-E04 | 1 | per pekan |
```
Tingkat detail: arc per bulan + tema per volume + **logline per episode**. Naskah penuh baru ditulis di langkah 5,
per batch pekan. Untuk "tambah bulan" atau "ubah arc", Claude merevisi file ini setelah membaca `STORY_LEDGER.md`.

---

## C. `STORY_LEDGER.md` — buku catatan kesinambungan (diperbarui tiap episode selesai)
```markdown
# Story ledger <NAMA SERIAL>
## Benih yang ditanam (belum dibayar)
| Benih | Ditanam di | Rencana bayar |
## Benih yang sudah dibayar
| Benih | Ditanam | Dibayar di |
## Running gag
| Gag | Dipakai di | Catatan (jangan dipakai > 1 dari 4 episode) |
## Hubungan dan perubahan tokoh
| Tokoh | Keadaan sekarang | Berubah di |
## Fakta dunia yang sudah tetap
(nama tempat, harga, jam, aturan kos, dsb. — jangan bertentangan)
## Frasa yang sudah dipakai (hindari diulang persis)
```
