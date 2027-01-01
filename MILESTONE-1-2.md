# Jelajah PTI UMS · Milestone 1 dan 2

## Cara meninjau

Jalankan `npm run dev`, lalu buka `/jelajah/`. Setelah memulai, tahan W atau tombol maju untuk mengikuti jalan di depan gerbang. Lewati jembatan dan terus lurus di jalan Kampus 1 sampai Pasar Gede. Teruskan perjalanan melewati Loji Gandrung untuk kembali dari sisi lain. Kendaraan bergerak dan dapat menghalangi pemain. Gunakan trotoar bila perlu.

Tekan ikon globe untuk menghentikan gerak dan melihat seluruh planet. Seret untuk memutar, gulir atau cubit untuk mengubah jarak. Tombol **Kembali ke karakter** mengembalikan pandangan. Peta M masih menampilkan area kampus. Empat lokasi Solo berupa model awal tanpa kartu kunjungan. Tur UMS tetap memerlukan 15 kunjungan.

Buka `/jelajah/?scale=1` untuk memutar dan memperbesar adegan pembanding. Tiap kotak pada lantai berukuran 1 × 1 meter.

## Audit awal

Cabang lokal `feature/globe-ums-solo` melanjutkan perubahan yang ada, termasuk model dan karakter lokal. Enam worker Vitest gagal dimulai pada instalasi lama. Setelah instalasi terpisah memakai package-lock.json dari Git, 44 tes awal lulus. Dependensi lama disimpan di `.cache/pti-original/node_modules`. Tidak ada perubahan versi di package.json.

### Referensi foto

Seluruh 50 JPG ditinjau sebagai lembar kontak. Pemetaan lengkap berada di properti photos dalam src/data/locations.ts. Foto merupakan rujukan bentuk awal. Ukuran bangunan, izin pemakaian lanjutan, dan detail arsitektur memerlukan verifikasi pada fase 4–6.

| ID | Lokasi | JPG | Referensi yang perlu dilengkapi |
|---|---|---:|---|
| L01 | Bookstore | 3 | Tampak penuh dan sisi bangunan |
| L02 | Gedung B | 4 | Fasad utuh dan pintu masuk lab |
| L03 | Gedung C | 3 | Denah akses FKIP |
| L04 | Gedung E | 3 | Eksterior, foto berupa interior kelas |
| L05 | Auditorium | 4 | Fasad tanpa halangan |
| L06 | Masjid Fadhlurrahman | 3 | Siluet atap dan tampak depan |
| L07 | Perpustakaan | 3 | Eksterior dan pintu masuk |
| L08 | Danau dan kantin | 4 | Garis tepi dan posisi dermaga |
| L09 | Masjid Sudalmiyah Rais | 4 | Denah dan tinggi menara |
| L10 | Siti Walidah | 3 | Tinggi dan proporsi sayap |
| L11 | Edutorium | 3 | Ukuran tapak |
| L12 | RS UMS | 3 | Tampak setinggi mata |
| L13 | Kantor PTI | 5 | Konfirmasi gedung induk dan akses |
| L14 | MMC | 3 | Sisi bangunan |
| L15 | Griya Mahasiswa | 2 | Proporsi fasad |
| Solo | Pasar Gede, Keraton, Masjid Agung, Loji Gandrung | 0 | Foto depan, samping, tiga perempat dan ukuran |

### Skala

Katalog src/data/assetMetrics.ts menetapkan satu dimensi acuan per GLB. Faktor seragam mempertahankan perbandingan antar sisi. Misalnya, mobil asli dalam berkas memiliki panjang 5 m. Faktor 0,88 menghasilkan 4,4 × 1,74 × 1,32 m (panjang, lebar, tinggi). Angka ini hasil skala aset, bukan data pengukuran kendaraan di lapangan. Dermaga bertumpu pada dek agar tiangnya tetap masuk ke air.

Aset procedural mencakup karakter, NPC, gedung, gerbang, jalan, sungai, jembatan, lapangan, becak dan latar. Tinggi pemain 1,70 m tanpa topi, kapsul berdiameter 0,68 m. Kecepatan masukan penuh 4,8 m/detik. Bangunan menggunakan tapak perkiraan. Properti dekoratif dan anatomi karakter masih bergaya low-poly.

### Pemilihan radius sementara

Perbandingan geometris menggunakan jalan pada x = −19 dan kecepatan nominal 4,8 m/detik tanpa hambatan. Hanya radius terpilih yang diuji dalam render.

| Radius | Panjang satu penghubung | Waktu ideal satu putaran |
|---|---:|---:|
| 180 m | 493 m | 3 menit 54 detik |
| 250 m | 714 m | 5 menit 26 detik |
| 350 m | 1.029 m | 7 menit 37 detik |

Radius 180 m memuat tapak saat ini dan memberi waktu tempuh terpendek. Evaluasi ulang saat dimensi gedung pilot tersedia. Jarak pada globe merupakan ilustrasi.

### Pengujian

- `npm test` menjalankan 51 tes dalam 10 berkas. Pengukuran GLB memeriksa semua target utama, posisi dasar, serta tinggi karakter.
- Pengujian Rapier menggerakkan karakter mengelilingi globe pada 60 langkah per detik. Pengujian geometri terpisah melewati dua kutub. Simulasi karakter ini tidak memuat seluruh kendaraan dan bangunan.
- Graf memiliki 12 simpul dan 16 ruas kendaraan. Setiap ruas dihapus bergantian dalam tes untuk memastikan tidak ada tujuan yang terputus. Jalur 19 tujuan diperiksa terhadap tapak bangunan dan danau. Pengujian ini belum mencakup semua ornamen atau lalu lintas.
- Chrome headless menggunakan SwiftShader pada 1152 × 720 dan 390 × 844. Pemeriksaan mencakup masuk permainan, tombol globe, rotasi, zoom, kembali ke karakter, dan berjalan. Layar kecil disimulasikan. Seret satu jari dan cubit dua jari berhasil pada emulasi sentuh. Ponsel fisik belum diuji.
- `npm run build` lulus dengan peringatan ukuran bundel JavaScript. Perlu optimasi sebelum rilis.

### Hasil render

Sampel pendek di Chrome headless SwiftShader pada 1152 × 720 mencatat sekitar 13,4 FPS untuk pengembangan awal. Pada build globe, sampel mode detail naik dari 2,1 ke 3,9 FPS setelah pembatasan jarak pandang dan penyederhanaan gedung jauh. Mode ringan mencatat 4,4 FPS. Angka berasal dari interval requestAnimationFrame pada mesin uji bersama. Angka awal dan akhir memakai mode server berbeda, sehingga tidak dapat dianggap sebagai tolok ukur GPU perangkat pengguna. Target performa fase 7 belum terbukti. Sebelum produksi model tambahan, lakukan pengukuran GPU perangkat nyata dengan rute serta konfigurasi identik.

| Sebelum | Sesudah |
|---|---|
| ![Versi awal](docs/milestone-1-2/pti-pre2.jpg) | ![Gerbang UMS](docs/milestone-1-2/pti-opt.jpg) |

![Kalibrasi skala](docs/milestone-1-2/pti-scale.jpg)

| Globe | Cubit | Putar | Kembali |
|---|---|---|---|
| ![Globe](docs/milestone-1-2/pti-touch-full.jpg) | ![Zoom](docs/milestone-1-2/pti-touch-zoom.jpg) | ![Rotasi](docs/milestone-1-2/pti-touch-pan.jpg) | ![Kembali](docs/milestone-1-2/pti-touch-back.jpg) |
