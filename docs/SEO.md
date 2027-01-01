# Audit beranda Jelajah PTI UMS

Pengujian memakai Lighthouse 12.8.2 dan Chrome headless pada Docker lokal. Versi awal memakai antarmuka Quick Chat sebelum pemisahan beranda. Versi baru memuat game saat pengunjung memilih Mulai Jelajah, Lihat globe 3D, atau tautan tujuan. Pengukuran berakhir di beranda dan tidak mencakup waktu masuk dunia 3D.

| Metrik | Awal ponsel | Baru ponsel | Awal desktop | Baru desktop |
| --- | ---: | ---: | ---: | ---: |
| Performa | 26 | 72–99 | 44 | 100 |
| Aksesibilitas | 94 | 100 | 94 | 100 |
| SEO | 100 | 100 | 100 | 100 |
| LCP | 14,7 dtk | 2,1 dtk | 2,6 dtk | 0,5 dtk |
| CLS | 0,003 | 0 | 0 | 0 |
| Transfer | 4.158 KiB | 243 KiB | 4.158 KiB | 243 KiB |

Pada tiga pengukuran ponsel berurutan dalam satu sesi Chrome, skor performa 72, 99, dan 99. Total Blocking Time masing-masing 1.840, 0, dan 0 ms. Pengukuran awal hanya satu kali per profil. Pada sesi lain yang berbarengan dengan uji WebGL, skor ponsel sempat turun ke 69. Target 80 belum konsisten pada sesi baru. JavaScript yang ditransfer pada beranda ponsel turun dari 1.572.642 byte menjadi 1.801 byte.

## Pengujian ulang

1. Bangun image menurut README dan jalankan pada port 18080.
2. Jalankan Lighthouse di Chrome DevTools pada beranda untuk profil ponsel dan desktop. Catat apakah Chrome baru dibuka dan ulangi tiga kali tanpa menjalankan tes WebGL bersamaan.
3. Periksa Network sebelum masuk. Model GLB dan modul game hanya diperlukan sesudah pengunjung memilih pengalaman 3D.
4. Periksa halaman /lokasi/siti-walidah/ dan klik tombol permainan. Pastikan minimap memiliki tujuan Siti Walidah.
5. Setelah deploy, periksa sitemap.xml, robots.txt, URL kanonis, dan status indeks di Search Console. Periksa Core Web Vitals produksi setelah data pengguna tersedia.

Pemeriksaan build memvalidasi 25 halaman. Respons HTTP diuji melalui Nginx lokal, termasuk halaman moderator, mode pratinjau, rute tujuan, dan URL yang tidak ditemukan. API PageSpeed Insights mengembalikan HTTP 429. Belum ada pengukuran INP lapangan atau verifikasi indeks produksi.
