# Rencana visual semi-realistis Jelajah PTI

## Arah visual

Pertahankan globe, jarak perjalanan, identitas UMS dan Solo, serta kemudahan mengenali lokasi dari atas. Saat kamera mendekat, pemain bisa membedakan kaca, plester, genteng, aspal dan rumput lewat tekstur, pantulan dan bayangan. Gunakan suasana pagi cerah di Solo dengan cahaya hangat dan langit biru pucat. Proporsi pintu, pagar, kendaraan, dan karakter menjadi acuan skala.

## Fase 0 — Rekam kondisi awal

- Rekam tampilan dari jembatan ke gerbang, depan Siti Walidah, tepi danau, Pasar Gede, dan stadion. Simpan posisi, orientasi, tinggi kamera dan ukuran layar agar perbandingan bisa diulang.
- Uji mode `light` dan `detail` pada perjalanan yang sama selama 60 detik setelah pemanasan. Catat waktu frame median dan persentil ke-95, draw call, segitiga, jumlah tekstur, ukuran unduhan awal dan waktu siap bermain. Catat perangkat dan browser. Jumlah tekstur tidak menyatakan pemakaian memori dalam byte.
- Target awal yang perlu divalidasi pada perangkat nyata adalah waktu frame median maksimal 33,3 ms di ponsel mode ringan dan 16,7 ms di desktop mode detail. Selidiki kenaikan persentil ke-95 lebih dari 10% dibanding hasil awal di perangkat yang sama.

## Fase 1 — Cahaya dan suasana

Area percontohan mencakup gerbang, jembatan, sungai, dan Siti Walidah. Gunakan salinan konfigurasi untuk membandingkan tampilan lama dan baru.

- Di `CampusScene.tsx`, seimbangkan ulang ambient, hemisphere dan satu sumber cahaya matahari. Uji penurunan ambient dari 1,65 secara bertahap. Pastikan langit, kabut dan paparan warna konsisten. Periksa konfigurasi renderer sebelum mengubah tone mapping.
- Periksa arah matahari di kedua sisi globe. Dalam mode ikuti pemain, gunakan arah yang stabil terhadap permukaan lokal dan haluskan transisi. Dalam mode ikhtisar, pertahankan arah cahaya global yang stabil.
- Pisahkan aktivasi bayangan dari visibilitas label. Periksa objek yang menerima dan menghasilkan bayangan. Fokuskan peta bayangan 1024 pada lingkungan dekat kamera sebelum menaikkan resolusi. Gunakan bayangan kontak sederhana di bawah objek pada mode ringan.
- Lulus bila sisi terang dan teduh terbaca, detail dinding putih tidak hilang, papan gerbang jelas, dan bayangan tidak melompat saat berjalan, berganti mode atau mematikan label.

## Fase 2 — Material dan permukaan percontohan

- `landmarkGeometry.ts` saat ini menggabungkan posisi dan warna tanpa UV. Tambahkan koordinat tekstur dan kelompok material terbatas pada pembuat geometri. Pertahankan penggabungan per jenis bahan. Jangan membuat material baru untuk tiap jendela.
- Di `Landmark.tsx`, bedakan plester kusam, genteng bertekstur, bingkai logam dan kaca dengan pantulan lingkungan. Gunakan kaca buram berwarna untuk fasad tanpa interior. Uji satu peta lingkungan beresolusi rendah. Pertahankan warna logo dan keterbacaan tulisan.
- Tambahkan UV berdasarkan jarak sepanjang jalan di `curvedRoad.ts`. Gunakan variasi halus pada aspal, sambungan beton trotoar dan sisi jembatan. Pertahankan tinggi jalan dan posisi marka.
- Gunakan tekstur buatan sendiri atau berlisensi jelas. Mulai dari 512–1024 piksel untuk bahan berulang. Warna memakai sRGB, data normal dan kekasaran memakai NoColorSpace. Periksa sambungan dan kedipan dari kamera atas.
- Lulus bila material mudah dibedakan di layar ponsel, gerbang dan jalan tetap terbaca dari atas, dan hasil pengukuran fase 0 masih terpenuhi. Tinjau hasil sebelum menerapkan gaya ke seluruh peta.

## Fase 3 — Lanskap dan air

- `Terrain.tsx` memakai warna vertex dan flat shading. Haluskan normal tanah, pertahankan bentuk tebing sungai, lalu padukan rumput dengan tanah di tepi jalan. Gunakan variasi warna berskala besar untuk mengurangi pola berulang.
- Di `CampusBuildings.tsx` dan `treeSites.ts`, ganti tajuk geometris dengan beberapa bentuk kanopi, batang bercabang dan kelompok daun. Gunakan instancing dan model lebih ringan dari jauh. Jaga pandangan ke fasad, jalan dan rel.
- Di `CampusRiver.tsx` dan model danau, tambahkan variasi warna tepian serta riak kecil. Ikuti aliran sungai dengan tekstur bergerak. Pertahankan kedalaman air, ketinggian perahu dan pelampung. Hindari pantulan waktu nyata yang merender dunia dua kali.
- Lulus bila tepian air dan akar pohon menyatu dengan tanah, vegetasi tidak menembus jalan, dan rumput tidak berkilau saat kamera bergerak.

## Fase 4 — Arsitektur dan penghuni

- Terapkan material yang lolos ke Batch 1–4 secara bertahap. Dahulukan kedalaman kusen, ambang pintu, teritis, kolom dan tangga yang terlihat dari jalan. Pertahankan siluet khas tiap bangunan dan uji batas fisik setelah perubahan.
- Cocokkan tinggi karakter dengan pintu, bangku, kendaraan dan gerbong. Uji satu karakter dengan proporsi lebih alami, siku serta lutut yang bergerak dan langkah yang sesuai kecepatan. Tinjau sebelum mengganti seluruh NPC.
- Tambahkan detail yang terlihat dari jarak bermain pada kendaraan dan kereta, seperti ban, bingkai kaca dan lampu. Gunakan model sederhana dari jauh.
- Lulus bila pemain bisa mengenali lokasi dari sudut jalan maupun atas dan tidak ada tabrakan baru pada jalur kamera, kendaraan atau aktivitas.

## Fase 5 — Optimasi dan validasi

| Aspek | Ringan | Detail |
|---|---|---|
| Cahaya | Bayangan kontak sederhana | Bayangan dinamis lokal |
| Bahan | Warna dan tekstur dasar bersama | Tambahan normal, kekasaran dan pantulan terpilih |
| Lanskap | Vegetasi jarang, air sederhana | Tajuk lebih kaya dan riak air |
| Kamera | Pertahankan DPR 1 | Uji batas DPR 1,5 yang ada |

Ulangi pengukuran fase 0 setiap fase. Periksa pergantian kualitas, peralihan globe ke kamera pemain, perjalanan melewati batas peta, olahraga dan memancing. Jalankan `npm test` dan `npm run build`. Simpan pasangan gambar sebelum dan sesudah serta hasil uji perangkat. Pertimbangkan ambient occlusion ringan hanya jika masih ada ruang performa. Hindari blur dan bloom yang mengurangi keterbacaan label.

## Skill Three.js yang tersedia secara lokal

| Skill | Penggunaan |
|---|---|
| `threejs-performance` | Ukur biaya render sejak fase 0, kurangi draw call dan periksa memori |
| `threejs-lighting` | Cahaya matahari, lingkungan dan bayangan |
| `threejs-materials` | Perbedaan respons cahaya pada kaca, logam, plester dan genteng |
| `threejs-textures` | UV, ruang warna, tekstur berulang dan kompresi |
| `threejs-geometry` | Pendukung untuk normal tanah, UV dan geometri gabungan |
| `threejs-react-three-fiber` | Pendukung integrasi komponen dan siklus hidup aset React |
| `threejs-animation` | Pendukung gerak karakter pada fase 4 |

## Evaluasi sembilan teknik untuk globe UMS–Solo

Hasil inspeksi kode sumber dan dependensi lokal. Belum ada pengukuran tambahan pada perangkat nyata.

| Teknik | Kondisi saat ini | Penerapan yang disarankan |
|---|---|---|
| Procedural geometry | Sudah dipakai pada gedung, jalan dan sungai | Pertahankan geometri gabungan. Tambahkan cekungan jendela, kusen dan lis pada model dekat. Tambahkan UV saat membentuk geometri dan jaga batas tabrakan. |
| Shadow mapping | Mode detail memakai peta 1024 × 1024. Bayangan matahari mengikuti kondisi label yang saat ini mati pada mode ikhtisar. | Uji cakupan lokal 30–40 meter dibanding lebar sekarang 112 meter. Stabilkan pusat bayangan saat kamera bergerak. Periksa bayangan terlepas dan garis gelap pada dinding. |
| Procedural texture | CanvasTexture sudah membuat garis lapangan dan papan nama | Buat tekstur aspal dan beton berulang dengan seed tetap. Buat sekali, gunakan ulang, dan periksa sambungan saat jalan mengitari globe. |
| Normal mapping | Belum ditemukan pemakaian eksplisit di kode aplikasi | Buat normal map dari pola tinggi yang sama dengan tekstur warna. Mulai pada trotoar dan genteng. Pakai UV dan normal yang sesuai, lalu uji dengan cahaya samping. |
| Weathering | Belum ada efek pelapukan sistematis | Hitung noda dari tinggi lokal di atas fondasi, arah aliran air dan jarak ke tepi. Tambahkan variasi kekasaran dan warna tipis pada kaki tembok, drainase dan marka. Hindari logo dan tulisan. |
| Instancing | Belum ada instancing eksplisit di kode aplikasi | Kelompokkan pohon per model, geometri dan material yang sama. Gunakan matriks orientasi permukaan globe per pohon. Kelompokkan per kawasan agar objek jauh dapat disembunyikan. Bandingkan draw call dan waktu frame. |
| Atmospheric fog | Fog linear 35–62 meter saat kamera mengikuti pemain | Selaraskan dengan warna horizon. Pertahankan ikhtisar bebas kabut. Uji kabut berdasarkan ketinggian hanya bila diperlukan, menggunakan jarak radial dari pusat globe. |
| Color grading | React Three Fiber memakai ACES Filmic secara bawaan pada konfigurasi ini. Belum ada grading khusus | Seimbangkan paparan dan warna cahaya dahulu. Uji koreksi halus pada kontras dan saturasi bila perlu. Pastikan tone mapping dan konversi warna keluaran hanya sekali. |
| Planar reflection | Belum dipakai. Danau tersusun dari cakram datar bertingkat dan sungai mengikuti kelengkungan globe. | Pisahkan air danau menjadi satu bidang lokal dengan orientasi danau dan pertahankan kedalaman warna melalui tekstur. Uji satu reflektor 256 × 256 tanpa multisampling saat danau dekat dan tampak dalam mode detail. Gunakan pantulan lingkungan untuk sungai dan mode ringan. |

### Urutan eksperimen

1. Rekam gerbang dari seberang jembatan dan sisi bangunan. Bandingkan perubahan bayangan dan kabut satu per satu. Tunda grading sampai material diuji.
2. Buat satu set material aspal dan trotoar. Bandingkan warna dasar, tambahan normal map, lalu pelapukan ringan pada posisi matahari yang sama.
3. Terapkan instancing sebelum memperbanyak pohon. Ukur juga mode ikhtisar. Lanjutkan detail geometri dekat dan koreksi warna akhir.
4. Uji refleksi danau secara terpisah. Reflektor merender adegan tambahan dari kamera cermin. Pastikan tidak ada permukaan air ganda, label terpantul, lonjakan saat kamera berpindah atau gangguan aktivitas memancing. Matikan bila anggaran waktu frame fase 0 terlampaui.

### Titik pemeriksaan kode

- Cahaya dan atmosfer di `src/components/CampusScene.tsx`.
- Geometri dan material di `landmarkGeometry.ts`, `Landmark.tsx`, `curvedRoad.ts`, `SoccerPitch.tsx`, dan `BasketballFloor.tsx`.
- Vegetasi di `CampusBuildings.tsx`, `PolyforkModel.tsx`, dan `src/data/treeSites.ts`.
- Air di `campusTwoGeometry.ts`, `riverGeometry.ts`, dan `src/fishing/geometry.ts`. Implementasi reflektor lokal ada di `three/examples/jsm/objects/Reflector.js`.
