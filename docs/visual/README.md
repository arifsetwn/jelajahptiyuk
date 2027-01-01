# Studi cahaya dan material — Jelajah PTI

Buka [perbandingan interaktif](index.html) di browser. Pilih lokasi dan kualitas, lalu geser batas gambar. Rekaman lama dan baru memakai skrip kamera yang sama. Waktu pengambilan sampel, animasi dan posisi kendaraan bisa sedikit berbeda.

## Kondisi pengujian

Chrome Headless 159 pada macOS, WebGL melalui SwiftShader, ukuran 800 × 540 piksel, DPR 1, FOV vertikal 44°. Cache jaringan dinonaktifkan. Angka ini mengukur renderer perangkat lunak pada mesin pengembangan. Target 30 FPS ponsel dan 60 FPS desktop perlu diuji terpisah dengan akselerasi perangkat keras.

Setiap putaran diawali pemanasan 6 detik setelah adegan siap. Lima lintasan kamera masing-masing berlangsung 12 detik, dengan perpindahan langsung antar lokasi. Kamera maju sampai 30% jarak menuju sasaran lalu mundur kembali. Pergerakan ini menguji tampilan dunia dan LOD. Karakter tidak berjalan sepanjang rute. HUD disembunyikan dan label dunia tetap aktif. Waktu siap dihitung dari navigasi hingga frame pertama setelah sinyal kesiapan adegan. Transfer awal menjumlahkan transferSize yang tersedia saat itu. Pengambilan gambar termasuk dalam pengukuran.

| Lokasi | Titik peta (x, z) | Offset kamera lokal (x, tinggi, z) | Tinggi sasaran |
|---|---|---|---|
| Gerbang dari jembatan | 0, 32 | 0, 4, 11 | 1,9 |
| Siti Walidah | 12, 15 | 3, 6, 19 | 3,5 |
| Danau | 26, 10 | −5, 6, 14 | 0,8 |
| Pasar Gede | 11, 6 (Solo) | −4, 4, 15 | 2,3 |
| Stadion | −23, 0 (Solo) | −22, 16, 5 | 2 |

## Reproduksi

Gunakan Node 22 dan Chrome. Jalankan build dan server pratinjau dengan perintah berikut.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 5176
```

Di terminal lain jalankan kedua pengujian secara berurutan. Perintah berikut mengganti hasil di folder terkait. Atur CHROME untuk lokasi Chrome lain dan BASE_URL bila server menggunakan alamat berbeda. Argumen opsional ketiga setelah nama skrip dan folder hasil adalah light atau detail untuk mengulang satu mode.

```sh
node scripts/visual-route.mjs baseline
node scripts/visual-route.mjs fase-1
node scripts/visual-route.mjs fase-2
```

Konfigurasi lama memakai `?benchmark=detail&lighting=original&materials=original`. Fase 1 memakai `?benchmark=detail&materials=original`. Fase 2 memakai `?benchmark=detail`. Gunakan `light` untuk kualitas ringan. Pengaturan pengujian disimpan terpisah dari progres permainan.

## Implementasi

- Satu matahari hangat, ambient 0,56 dan hemisphere 1,34. Arah cahaya mengikuti normal lokal dengan interpolasi quaternion. Dalam ikhtisar arah kembali ke kerangka global dan intensitas bayangan lokal memudar.
- Mode detail menggunakan peta bayangan 1024 × 1024 dengan lebar cakupan 38 meter, sebelumnya 112 meter. Mode ringan memakai satu geometri transparan gabungan untuk bayangan kontak statis pada pohon, gerbang dan bangunan.
- Gradien langit dikoreksi ke ruang warna keluaran. Kabut mode ikuti pemain berlangsung dari 22 hingga 58 meter. Ikhtisar tetap bebas kabut. Tone mapping bawaan dipertahankan.

## Hasil pengukuran

| Konfigurasi | Frame | Median ms | P95 ms | Draw call | Segitiga | Tekstur | Transfer MB | Siap detik |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ringan awal | 1411 | 40.1 | 70.8 | 83 | 105404 | 29 | 5.674 | 3.82 |
| Ringan percobaan | 1232 | 45.1 | 78.1 | 84 | 111018 | 29 | 5.675 | 4.07 |
| Ringan akhir | 1187 | 48.8 | 81.6 | 84 | 107497 | 29 | 5.675 | 7.36 |
| Detail awal | 538 | 109.4 | 186 | 568 | 223110 | 26 | 5.656 | 3.22 |
| Detail akhir | 476 | 126.5 | 196.8 | 265 | 148318 | 26 | 5.657 | 3.84 |

Draw call dan segitiga memakai median per frame, tekstur memakai jumlah puncak yang dicatat renderer. Waktu frame yang lebih rendah berarti animasi lebih lancar. P95 adalah waktu yang tidak dilampaui oleh 95% interval frame.

Mode ringan pada percobaan pertama mencatat P95 78,1 ms, naik 10,3% dari awal. Segmen bayangan pohon dan objek kecil kemudian dikurangi dari 48 menjadi 12, dan objek sedang menjadi 24. Mode detail mengurangi median draw call dari 568 ke 265, tetapi waktu frame median bertambah dari 109,4 menjadi 126,5 ms. Perubahan ini perlu diperiksa pada GPU nyata sebelum menambah efek baru. Satu putaran per konfigurasi belum cukup untuk menyimpulkan penyebab perbedaan performa.

## Fase 2 — Material percontohan

- Tekstur prosedural dihasilkan lokal dari seed tetap. Tidak ada sumber gambar eksternal. Mode ringan memakai tekstur warna 256 × 256. Mode detail memakai 512 × 512 dan normal map dari gradien ketinggian untuk aspal, paving, plester dan genteng.
- Jaringan jalan dan trotoar memakai UV mengikuti panjang tiap ruas. Sambungan paving, permukaan aspal dan warna rumput berlaku di seluruh peta. Pagar jembatan memakai logam bercat.
- Gerbang dan Siti Walidah memakai tiga kelompok material per model dekat. Model jauh tetap sederhana. Kaca dan logam Siti Walidah memakai panorama sintetis 128 × 64 dalam mode detail. Pantulan tidak menampilkan kendaraan bergerak.
- Hasil berikut memakai metode yang sama dengan Fase 1. Baris detail akhir diulang tersendiri setelah penyesuaian penyaringan normal map dan rumput. Pencatatan draw call memakai statistik renderer per frame yang bisa berubah saat memproses peta lingkungan. Jangan anggap penurunan hitungan otomatis berarti penghematan waktu GPU.

| Mode | Median ms | P95 ms | Selisih P95 dari Fase 1 | Tekstur | Transfer MB | Siap detik |
|---|---:|---:|---:|---:|---:|---:|
| Ringan | 53.8 | 86 | +5.4% | 35 | 5.677 | 4.31 |
| Detail percobaan | 120.7 | 227.4 | +15.5% | 45 | 5.659 | 3.69 |
| Detail akhir | 111.6 | 204.2 | +3.8% | 45 | 5.677 | 5.22 |

Pemeriksaan pembukaan langsung mode ikhtisar melalui `?view=kampus1` menemukan peta bayangan belum dialokasikan pada frame pertama mode detail. Setelah koreksi, tanah, jalan, dan bangunan terlihat di kedua mode. Lihat [ringan](fase-2/light-overview.jpg) dan [detail](fase-2/detail-overview.jpg). Pengukuran rute menggunakan mode ikuti pemain sebelum koreksi khusus ikhtisar ini.

## Fase 3 hingga 5

- **Fase 3.** Tanah memakai warna berskala besar dan transisi ke tanah kering di bahu jalan. Tiga bentuk tajuk memakai instancing. Koordinat tekstur sungai mengikuti aliran. Mode Detail menambahkan riak kecil di danau. Ketinggian air dan titik aktivitas tetap mengikuti model yang ada.
- **Fase 4.** Gedung pada keempat batch berbagi material plester, logam, kaca dan genteng. Beberapa fasad mendapat ambang dan kusen tambahan. Satu mahasiswa di jalur FKIP memakai tinggi sekitar 1,75 m, dengan gerak siku dan lutut berdasarkan jarak tempuh. Mobil dan Batara Kresna memakai model lebih sederhana dari jauh.
- **Fase 5.** Pohon tepi danau ikut memakai instancing. Mode Ringan menampilkan enam pohon di danau dan mode Detail sepuluh. Dua pohon di sekitar jalan dipindah, satu titik tanam di area sempit dihapus. Material bangunan jauh disederhanakan. Peta bayangan lokal diperkecil dari 1024 menjadi 768 piksel dengan area 32 m. Aspal digambar sebelum trotoar dan rumput untuk mengurangi penghitungan warna piksel yang tertutup.

Reproduksi memakai build masing-masing fase dan server pratinjau seperti di atas. Untuk menyimpan pengukuran baru tanpa mengganti rekaman acuan, jalankan `node scripts/visual-route.mjs uji-lokal`. Perbandingan memakai lima lokasi dan dua pilihan kualitas. Foto fase 2 mendahului revisi bentuk danau dan penataan trotoar Gedung B.

### Hasil pengukuran fase 3–5

Setiap baris memakai satu putaran Chrome Headless dengan SwiftShader pada resolusi 800 × 540. Waktu yang lebih kecil berarti render lebih cepat. P95 menunjukkan batas waktu untuk 95% frame yang terukur. Hasil bisa berubah mengikuti beban mesin dan posisi objek bergerak.

| Fase | Mode | Median (ms) | P95 (ms) | Draw call median | Segitiga median | Tekstur | Transfer (MB) | Siap (detik) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | [Ringan](fase-2/light.json) | 53.8 | 86 | 88 | 107708 | 35 | 5.68 | 4.31 |
| 2 | [Detail](fase-2/detail.json) | 111.6 | 204.2 | 64 | 120321 | 45 | 5.68 | 5.22 |
| 3 | [Ringan](fase-3/light.json) | 39.4 | 60.9 | 85 | 108509 | 35 | 5.40 | 4.12 |
| 3 | [Detail](fase-3/detail.json) | 90.5 | 230.7 | 57 | 122766 | 41 | 5.38 | 3.27 |
| 4 | [Ringan](fase-4/light.json) | 43.8 | 72.4 | 93 | 109079 | 34 | 5.40 | 4.23 |
| 4 | [Detail](fase-4/detail.json) | 143.6 | 247.1 | 290 | 165392 | 44 | 5.38 | 5.18 |
| 5 | [Ringan](fase-5/light.json) | 44.9 | 84.6 | 87 | 105603 | 27 | 5.40 | 4.05 |
| 5 | [Detail](fase-5/detail.json) | 82.5 | 168.6 | 238 | 149277 | 37 | 5.40 | 6.31 |

Pada [uji pertama Detail fase 5](detail-fase-5-msaa.json), median mencapai 111,9 ms dan P95 266,4 ms. Setelah MSAA dimatikan, pengukuran ulang mencatat median 82,5 ms dan P95 168,6 ms. Detail tetap memakai batas DPR 1,5. Tepi objek tipis dapat terlihat bergerigi pada DPR 1. Waktu siap Detail naik dari 5,22 detik pada fase 2 menjadi 6,31 detik pada uji terakhir.

Dibanding fase 0, P95 Ringan masih lebih tinggi sekitar 19,5%. Angka ini juga bervariasi antara fase 3 dan 5 walau jumlah tekstur turun. Pengujian ini belum mengisolasi biaya simulasi, kompilasi shader dan rasterisasi pada GPU perangkat. Target 30 FPS di ponsel dan 60 FPS di desktop masih memerlukan uji perangkat fisik.

Uji antarmuka Chrome berhasil berpindah dari Detail ke Ringan, membuka [globe Ringan](fase-5/light-overview.jpg), mengganti ke [globe Detail](fase-5/detail-overview.jpg) dan [kembali mengikuti karakter](fase-5/detail-follow.jpg) tanpa kesalahan konsol. Pengujian otomatis mencakup gerakan keliling globe, olahraga dan memancing. Aktivitas tersebut belum dimainkan manual pada perangkat fisik.
