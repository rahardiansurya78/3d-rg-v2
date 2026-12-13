# Gaya visual referensi — diamati dari frame 1080×1920

Sumber: frame penuh dan contact sheet dari 20 Shorts teratas (lihat `motion_grade.md` untuk angka terukur) plus
sheet TikTok di `D:\Video\kacaurus\TikTok\data_mentah\visual\`. Ini catatan pengamatan; yang bisa diukur ada di
`motion_grade.md`. Saat look test, ukur ulang setiap butir di sini terhadap frame kita (sbs_sheet).

## 1. Karakter (3D sungguhan, bukan kartu 2D)
- **Figur mainan blok** (mirip action figure plastik): semua bagian adalah balok dengan sudut membulat (rounded box,
  bevel kecil), bukan bola. Bisa diputar dan dilihat dari belakang, jadi wajib 3D (beda dengan skill cartoon-3d-short).
- **Proporsi:** total tinggi ±2,3–2,6 kepala (kepala + rambut). Kepala = balok membulat selebar badan atau sedikit lebih
  lebar, sedikit lebih tinggi daripada lebar. Badan balok pendek. Kaki pendek, sepatu besar dan gelap.
- **Rambut:** balok/bongkah terpisah di atas kepala (jambul kotak, poni bertingkat), warna gelap dengan bevel. Jilbab
  = satu cangkang membulat yang menutup kepala sampai bahu.
- **Lengan:** tabung tebal dengan siku, **tangan mitten/kepalan bulat tanpa jari**. Bisa memegang properti.
- **Wajah = tekstur 2D di permukaan depan kepala:** mata oval gelap kecil (kadang titik putih kecil), alis tipis tegas
  (alat ekspresi utama), mulut garis/oval kecil, **pipi blush merah muda**, tanpa hidung. Detail tambahan: kumis,
  kacamata bulat tebal 3D, tetes keringat, tanda kaget.
- **Pakaian:** seragam sekolah Indonesia (kemeja putih, celana abu, papan nama hitam "NAMA", lambang OSIS), kaos
  oblong, sarung kotak-kotak, daster, rompi. Lipatan kain dibuat dengan **garis panel** tipis (bukan geometri).
- **Animasi:** badan bergerak terus (napas, goyang, gestur tangan, menoleh), mulut bergerak saat bicara, kedip.
  Karakter bisa duduk, tiarap, menunduk ke bawah kasur, mengintip.

## 2. Dunia / set
- **Interior dan kampung Indonesia** sederhana tapi spesifik: kantin sekolah (etalase kaca, papan menu kapur, tulisan
  "KANTIN" merah), ruang kelas (bangku kayu, papan mading), kamar (kasur, selimut kotak-kotak, rak buku), dapur malam,
  teras dan pagar besi, gang, pos ronda, warung seblak, makam.
- Geometri **low-poly bersih**, dinding plester dengan noise halus, lantai **keramik putih/krem dengan nat**, kayu
  ochre. Properti khas Indonesia: jam dinding, kalender, galon, termos, rice cooker, motor bebek, kentongan.
- **Properti bertulisan sebagai pembawa cerita** (penting): buku utang, papan nama seragam, spanduk, kertas di pagar,
  label harga, papan "KETUK DULU". Tulisan harus terbaca di frame.

## 3. Garis tinta
- Garis gelap tipis (≈2–3 px di 1080 lebar) pada **siluet dan lipatan** karakter dan dunia, warna abu tua kecoklatan,
  bukan hitam pekat. Lebih tipis dan lebih lembut daripada video jembatan (bridge ±5 px hitam).
- Karakter memakai garis yang sama dengan dunia (beda dengan bridge yang karakternya NOINK).

## 4. Cahaya dan warna
- **Siang:** matahari hangat dari jendela/pintu dengan **petak cahaya tajam di lantai** dan dinding, bayangan lembut,
  isi cahaya (ambient) tinggi: tidak ada hitam pekat. Langit biru bersih dengan awan putih sederhana di luar.
- **Malam:** seluruh frame digrade **biru-ungu** (dinginnya merata), cahaya praktis hangat (lampu bohlam, layar HP,
  senter) memberi rim/aksen oranye. Kontras rendah, tetap terbaca.
- Kontak shadow dan ambient occlusion lembut di bawah karakter dan perabot.
- DOF ringan pada close-up; wide shot tajam. Kadang bloom lembut di jendela/lampu.

## 5. Kamera dan shot
- Shot pendek (±3 dtk), banyak **close-up wajah** untuk reaksi, medium untuk dialog, wide untuk set, **insert benda**
  (buku, jam, HP) dan **extreme close-up tulisan**.
- Kamera hampir selalu bergerak pelan: push-in, sedikit pan, sesekali gerak cepat (whip) di momen kaget.
- Sudut rendah untuk karakter galak, sudut tinggi untuk karakter yang terpojok, POV dari balik jeruji/pintu.

## 6. Sisipan UI 2D (layar penuh)
- Layar kunci HP (tanggal, jam besar "05:00", notifikasi aplikasi), aplikasi pesanan (pembeli, harga, tombol LUNAS),
  peta (pin merah, "Alamat tidak ditemukan"), grafik penjualan, chat. Desain flat bersih, warna aplikasi fiktif.
- Dipakai sebagai shot tersendiri di sela adegan 3D; subtitle tetap tampil di atasnya.

## 7. Teks di layar (overlay)
| Elemen | Detail |
|---|---|
| Subtitle | 2–3 kata, HURUF KAPITAL, condensed bold (Oswald Bold atau sejenis), putih dengan bayangan gelap lembut, rata tengah, baseline ±70% tinggi frame (±y 1340 di 1920). Ganti tiap frasa, tanpa animasi pop. |
| Label pembicara | Pil kecil berwarna (warna khas tokoh) berisi nama tokoh kapital, tepat di atas subtitle. Saat tokoh itu bicara, teks subtitle ikut berwarna sama (mis. oranye, ungu, merah muda). Narator = putih tanpa label. |
| Watermark | Logo teks dua warna (putih + kuning) kecil di kiri atas (±x 44, y 90). Pakai logo channel SENDIRI. |
| Handle sosial | Ikon + @handle putih semi-transparan, berpindah posisi antar shot (anti re-upload). |
| Kartu judul | Hanya Bagian 1: dua baris di sepertiga atas, baris 1 putih, baris 2 kata kunci kuning, condensed bold besar, di atas shot pertama. |
| Kartu penutup | Frame terakhir diblur dan digelapkan biru tua; "BERSAMBUNG..." kuning besar, "Bagian N: <judul>" putih di bawahnya, logo kecil di bawah. |

## 8. Yang TIDAK ada di referensi
- Tidak ada whoosh/transisi editing, tidak ada zoom-punch subtitle, tidak ada emoji/stiker di video, tidak ada
  film grain, tidak ada huruf berwarna-warni selain warna tokoh dan kuning kata kunci.
