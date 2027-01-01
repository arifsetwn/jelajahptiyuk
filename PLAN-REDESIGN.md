# Jelajah PTI UMS dan Solo

Rencana pengembangan untuk versi web Three.js. Sasaran pengalaman pertama adalah pemain berangkat dari gerbang UMS, mengenali gedung dari bentuknya, berjalan sampai kawasan Solo, lalu kembali ke kampus lewat jalur berbeda tanpa menemui ujung peta.

## Revisi prioritas — Dunia ringkas UMS dan Solo

**Fase 3A sudah dapat dimainkan.** Radius globe sekarang 35 m. Pertahankan globe 360°, tetapi susun UMS dan ikon Solo sebagai dua kawasan bertetangga. Saat keluar dari kampus, pemain sudah bisa melihat tujuan berikutnya. UMS tetap menjadi titik awal dan fokus utama.

Pada versi radius 180 m, satu jalan penghubung sepanjang sekitar 493 m memerlukan sekitar 103 detik pada kecepatan 4,8 m/detik. Dua jalan itu menyita sekitar 88% panjang rute keliling. Lihat [pengukuran awal](MILESTONE-1-2.md). Revisi ini memangkas jarak kosong sambil mempertahankan ukuran karakter, kendaraan, pohon dan bangunan.

| Bagian | Usulan revisi |
|---|---|
| UMS | Pertahankan 15 tujuan, gerbang, danau, area olahraga dan tiga mini game. Kelompokkan lokasi PTI dan FKIP di dekat titik mulai. |
| Solo | Batasi pada Pasar Gede, Keraton Surakarta, Masjid Agung dan Loji Gandrung. Tempatkan keempatnya di sepanjang satu putaran pendek. |
| Penghubung | Sambungkan sisi Edutorium ke Pasar Gede dan sisi Siti Walidah ke Loji Gandrung. Targetkan 25–45 m per penghubung, sekitar 5–10 detik tanpa hambatan. |
| Lingkungan | Hilangkan deretan rumah generik di sepanjang penghubung. Sisakan pohon peneduh, taman kecil dan penunjuk arah yang membantu orientasi. Hindari kawasan baru atau ruas panjang tanpa tujuan. |
| Kamera | Saat globe dibuka, tampilkan UMS dan setidaknya satu ikon Solo dalam satu pandangan. Gunakan label kawasan yang tidak menutupi bangunan. |

## Arah desain

Gunakan [Jalan KL](https://kl.jalanmalaysia.com/) sebagai acuan interaksi. Pemain bisa berpindah dari pandangan dekat ke globe yang dapat diputar, memperbesar tampilan, memilih lokasi, dan kembali ke karakter. Buat ilustrasi low-poly orisinal khas UMS dan Solo. Peta permainan menyederhanakan jarak antarkawasan dan diberi keterangan sebagai miniatur. Dimensi fisik objek tetap konsisten.

Pertahankan 15 ID lokasi UMS, progres tersimpan, kontrol sentuh dan keyboard, mode ringan, tampilan tanpa WebGL, serta permainan memancing, basket, dan mini soccer. Usulan awal menempatkan Solo sebagai wisata tambahan. Pisahkan daftar tujuan wajib dari daftar seluruh lokasi karena useExperience saat ini membandingkan jumlah kunjungan dengan locations.length.

## 1. Inventaris dan desain gedung

Di public/photos tersedia 50 JPG. Cocokkan setiap foto dengan lokasi dan gedung induk. Periksa sudut serta kualitas foto sebelum memodelkan. Foto interior dipakai untuk isi ruang dan kartu informasi. Jika hanya ada foto interior, tandai eksterior sebagai belum terverifikasi. Minta atau ambil referensi depan, samping, dan sudut tiga perempat yang boleh digunakan. Catat sumber, tanggal, izin, perkiraan dimensi dan dasar pengukurannya untuk setiap aset.

| Kelompok | Pekerjaan |
| --- | --- |
| Pilot UMS | Gedung Induk Siti Walidah untuk menguji siluet dari jauh dan Bookstore untuk detail setinggi mata |
| PTI dan FKIP | Petakan ruang kuliah E, lab B, area FKIP, kantor prodi, dan Griya Mahasiswa ke bangunan fisiknya. Jika dua lokasi berbagi gedung, gunakan dua titik interaksi |
| Fasilitas UMS | Edutorium, RS UMS, MMC, Perpustakaan Pusat, Auditorium M. Djazman, Masjid Sudalmiyah Rais dan Masjid Fadhlurrahman |
| Lanskap | Danau dan kantin, akses tepi air, dermaga serta jalur ke titik memancing |
| Pilot Solo | Pasar Gede sebagai tujuan pertama di luar kampus |
| Perluasan Solo | Keraton Surakarta, Masjid Agung Surakarta dan Loji Gandrung. Validasi foto dan dimensi masing-masing sebelum produksi |

Pilihan awal Solo mengacu pada [daftar kawasan wisata Pemerintah Kota Surakarta](https://dispendukcapil.surakarta.go.id/wp-content/uploads/2022/04/Peraturan-Daerah-Nomor-1-Tahun-2019-Tentang-Perubahan-Atas-Peraturan-Daerah-Kota-Surakarta-Tahun-2005-2025.pdf#page=36). Urutan dalam game bersifat ilustratif.

Untuk setiap gedung, buat bentuk dasar sesuai lebar, kedalaman, tinggi dan jumlah lantai. Cocokkan siluet atap, pintu utama, ritme jendela, kolom, warna dan papan nama dengan foto. Simpan model detail dekat dan versi sederhana untuk globe dengan titik asal sama. Gunakan fondasi bertingkat untuk tapak besar agar sudut gedung tidak melayang di permukaan melengkung. Pisahkan bentuk tabrakan sederhana dari ornamen.

**Syarat diterima** — tampilkan foto dan render dari sudut sepadan, lalu uji pengenalan tanpa label bersama warga kampus atau warga Solo. Target awal 4 dari 5 orang mengenali tiap gedung pilot. Perbaiki siluet sebelum menambah ornamen.

## 2. Skala objek

Tetapkan 1 unit Three.js = 1 meter. Angka di bawah merupakan contoh kalibrasi awal. Ganti dengan ukuran model atau pengukuran lapangan yang terdokumentasi.

| Objek | Acuan awal |
| --- | --- |
| Karakter dewasa | Tinggi 1,70 m dari telapak sampai kepala, aksesori dihitung terpisah |
| Mobil penumpang | Panjang 4,4 m, lebar 1,8 m, tinggi 1,5 m |
| Pohon | Tinggi 3–5 m untuk pohon kecil dan 8–12 m untuk peneduh, sesuaikan jenis dan umur |
| Bangku dan pintu | Tinggi dudukan 0,45 m dan tinggi bukaan 2,1 m |
| Jalan dan trotoar | Awali dengan dua lajur masing-masing 3 m dan trotoar 1,8 m per sisi |
| Gedung, bus, skuter, perahu, alat olahraga dan properti lain | Gunakan ukuran objek rujukan masing-masing dan catat bagian yang masih diperkirakan |

Audit 32 GLB di public/models dan objek procedural. Buat katalog dimensi dalam src/data/assetMetrics.ts. Ukur bounding box pada orientasi baku, normalisasi satu kali dengan faktor seragam, lalu tempatkan titik pijak di dasar objek. Perbaiki proporsi yang keliru di model. Hapus pengali lama per instans setelah migrasi. Sesuaikan kapsul karakter, langkah animasi, kecepatan, kamera, jarak interaksi, collider kendaraan dan lintasan bola.

**Syarat diterima** — satu adegan uji memperlihatkan karakter di samping pintu, bangku, mobil, bus dan pohon. Deviasi dimensi utama model maksimal 5% terhadap target katalog. Pisahkan status ukuran hasil estimasi dari ukuran terverifikasi. Kaki dan roda harus menyentuh permukaan.

## 3. Globe penuh dan jalan tersambung

1. Uji radius 35, 40 dan 45 m dengan tata letak baru. Mulai dari 40 m. Pada radius tersebut satu lingkaran besar sekitar 251 m, setara 52 detik berjalan tanpa hambatan. Angka ini acuan geometris. Ukur waktu rute sebenarnya setelah jalan dipasang. Gunakan kriteria fase 3A untuk menentukan pilihan.
2. Simpan lokasi sebagai arah dari pusat bola, ketinggian lokal dan orientasi. Gunakan vektor radial sebagai arah atas. Gerak pemain mengikuti bidang singgung, lalu proyeksikan kembali ke bola. Gunakan pengendali kinematik dengan pemeriksaan tabrakan Rapier. Hindari gravitasi global ke bawah untuk objek di permukaan. Pertahankan arah kamera ketika melewati kutub.
3. Buat satu graf jalan di src/data/roadNetwork.ts. Simpul mewakili simpang, gerbang dan akses lokasi. Ruas memuat lebar, jalur pejalan kaki dan izin kendaraan. Gunakan graf yang sama untuk mesh jalan, marka, peta dan rute kendaraan. Gabungkan permukaan di simpang dan gunakan jembatan ketika jalur melintasi air.
4. Susun tiga putaran yang berbagi simpul. Rute berikut adalah konsep tata letak permainan.

| Putaran | Urutan simpul |
| --- | --- |
| Kampus | Gerbang UMS → Bookstore → area B/C/E dan PTI → Edutorium → Siti Walidah → gerbang UMS |
| Solo | Pasar Gede → Keraton → Masjid Agung → Loji Gandrung → Pasar Gede |
| Penghubung | Edutorium → Pasar Gede → Loji Gandrung → Siti Walidah → Edutorium |

5. Tempatkan dua penghubung pendek pada batas kawasan yang berbeda. Hubungkan lokasi lainnya melalui ruas tembus atau jalur pedestrian ke dua titik jalan. Pintu gedung boleh menjadi tujuan akhir jalur pejalan kaki. Semua ruas kendaraan harus membentuk putaran. Tambahkan penyeberangan dan periksa lebar bebas di antara pohon, halte dan bangunan.
6. Kamera dekat mengikuti arah atas lokal. Kamera global menampilkan bola utuh, mendukung putar, zoom dan fokus lokasi tanpa memindahkan pemain. Sembunyikan label di balik globe. Tombol kembali memulihkan posisi kamera pemain. Gunakan koordinat lokal di lapangan dan danau untuk menjaga mekanisme mini game.

**Syarat diterima** — uji otomatis memastikan seluruh simpul terjangkau dari gerbang, tidak ada jalan kendaraan buntu, setiap ruas kendaraan masuk siklus, serta setiap pintu memiliki jalur yang bisa dilalui. Uji perjalanan nyata melalui kedua penghubung, kutub dan sambungan peta tanpa celah, teleportasi, kamera terbalik atau karakter jatuh.

## 4. Fase pengembangan

Implementasi fase 0–3 sudah tersedia di cabang lokal. Lihat [hasil pengujian dan batasan](MILESTONE-1-2.md). Fase 4–7 masih direncanakan. Kerjakan fase 0–4 secara berurutan. Setelah fase 4 lolos, fase 5 dan 6 dapat dikerjakan terpisah. Fase 7 membutuhkan hasil keduanya.

### Fase 0 — Audit versi awal

- [x] Catat perubahan lokal dan buat cabang pengembangan agar pekerjaan yang sudah ada tetap terjaga.
- [x] Petakan 50 foto ke 15 lokasi, inventarisasi 32 GLB dan aset procedural, lalu tandai referensi yang kurang.
- [x] Selidiki enam galat worker Vitest. Jalankan ulang npm test dan npm run build. Rekam tampilan dan sampel FPS di Chrome. Pengukuran waktu muat pada perangkat fisik masih perlu dilakukan.

**Selesai bila** daftar aset, kekurangan referensi dan hasil pengujian awal tersedia. Pastikan seluruh berkas tes dapat dijalankan sebelum mengubah mekanisme permainan.

### Fase 1 — Kalibrasi skala

- [x] Buat katalog ukuran dan adegan pembanding sesuai bagian 2. Gunakan karakter sebagai patokan visual.
- [x] Normalisasi ukuran dan titik pijak model. Sesuaikan collider, kecepatan jalan, animasi, kamera dan jangkauan interaksi.
- [x] Buat tapak sederhana untuk seluruh lokasi termasuk empat landmark Solo.

**Selesai bila** objek pembanding memenuhi toleransi 5% terhadap katalog, karakter dapat melewati pintu uji, serta kaki dan roda menapak dengan benar.

### Fase 2 — Globe dan kontrol pemain

- [x] Buat adegan uji bola penuh di worldGeometry.ts dan CampusScene.tsx. Bandingkan tiga radius secara geometris dan uji render radius terpilih.
- [x] Sesuaikan Player.tsx, orientasi kamera dan tabrakan dengan permukaan bola.
- [x] Hubungkan mode berjalan dan tampilan global. Uji rotasi, zoom dan kembali ke pemain pada emulasi layar sentuh serta desktop.

**Selesai bila** pemain bisa mengelilingi globe melewati kedua kutub dan kembali ke titik awal tanpa jatuh, berpindah mendadak atau kehilangan kendali kamera. Catat radius sementara.

### Fase 3 — Jaringan jalan dan perjalanan UMS–Solo

- [x] Ganti empat ruas manual di curvedRoad.ts dengan graf bersama untuk tiga putaran dan dua penghubung pada bagian 3.
- [x] Bentuk simpang, trotoar, penyeberangan, jembatan dan akses ke setiap tapak. Uji satu kendaraan pada rute tertutup.
- [x] Tambahkan pengujian konektivitas graf dan simulasikan satu putaran berjalan kaki dengan Rapier. Uji browser mencakup area gerbang.

**Selesai bila** semua tujuan terjangkau dari gerbang, setiap ruas kendaraan masuk dalam putaran, dan pemain bisa pergi ke Solo serta kembali melalui jalur berbeda tanpa teleportasi.

### Fase 3A — Pemadatan dunia sebelum produksi gedung

- [x] Susun [denah geografis UMS](docs/OSM-UMS.md) sebelum pemadatan. Gunakan data lokal di src/data/umsLayout.ts untuk orientasi dan urutan lokasi. Posisi tanpa tapak terverifikasi tetap perkiraan.

- [x] **Tata ulang tapak.** Bandingkan panjang jalan pada tiga radius dengan susunan blok yang sama. Gunakan koordinat busur dan orientasi lokal untuk 15 tujuan UMS dan empat ikon Solo pada radius terpilih.
- [x] **Perpendek rute.** Atur ulang graf, jalur pejalan kaki, simpang, jembatan dan lintasan kendaraan. Hapus deretan rumah di GlobeDistrict dan kurangi area hutan kosong di Terrain. Pertahankan semua putaran jalan tanpa jalan buntu.
- [x] **Sesuaikan interaksi.** Pindahkan titik awal, penanda, collider, lapangan, dermaga dan kamera mengikuti tapak baru. Ganti batas ketinggian tetap untuk deteksi kawasan dengan jarak di permukaan globe. Pertahankan ID dan progres UMS.
- [ ] **Bandingkan hasil.** Rekam tampilan gerbang, globe dan dua batas kawasan pada desktop dan ponsel. Ukur panjang dan waktu perjalanan, periksa visibilitas ikon, tabrakan, fondasi serta performa dengan pengaturan yang sama. Jalankan ulang tes fase 1–3 dan build.

### Hasil pemadatan

| Radius | Edutorium ke Pasar Gede | Loji Gandrung ke sisi gerbang UMS | Keliling |
|---|---:|---:|---:|
| 35 m | 26,96 m | 35,96 m | 219,91 m |
| 40 m | 42,66 m | 51,66 m | 251,33 m |
| 45 m | 58,37 m | 67,37 m | 282,74 m |

Pada sumbu Jalan Garuda Mas, panjang kedua ruas adalah πR dikurangi 83 m dan πR dikurangi 74 m. Hanya radius 35 m yang memenuhi target 25–45 m pada kedua ruas. Dua kandidat lainnya dibandingkan secara matematis. Denah geografis tetap terpisah dari jarak dalam permainan.

Simulasi Rapier di Player.test.tsx pada 60 langkah per detik dengan input maju penuh mengukur waktu antarsimpang 5,78 dan 7,70 detik. Pemain kembali dalam radius 30 cm dari titik awal setelah 47,03 detik. Simulasi ini memakai tubuh pemain tanpa lalu lintas atau objek lingkungan. Pengujian geometri terpisah memeriksa akses 19 tujuan, ruang kendaraan, kotak pembatas gedung, dan konektivitas saat satu ruas ditutup.

Tampilan gerbang, globe dan peta diperiksa di Chrome pada 1152 × 720 dan 390 × 844. Pengujian perangkat fisik, perbandingan FPS dan inspeksi visual di kedua perbatasan masih terbuka. Empat bangunan Solo memakai model sementara dan tidak memengaruhi progres 15 lokasi UMS.

**Kriteria selesai yang diusulkan**

1. Masing-masing penghubung dapat dilalui dalam maksimal 10 detik pada kecepatan normal tanpa lalu lintas. Ukur dari simpang terakhir UMS hingga simpang pertama Solo.
2. Satu putaran utama UMS–Solo–UMS memerlukan maksimal 75 detik tanpa berhenti. Pemain dapat kembali lewat jalan berbeda tanpa teleportasi.
3. Semua 19 tujuan dapat dicapai. Tidak ada tapak bertumpuk, jalan menembus gedung, karakter melayang, atau kendaraan terputus saat melalui sambungan globe.
4. Pilih radius terkecil yang memenuhi kriteria tersebut. Jika ketiganya terlalu sempit, tata ulang blok terlebih dahulu. Pertahankan skala aset dan laporkan kebutuhan radius tambahan sebelum produksi gedung.

### Fase 4 — Uji tiga gedung percontohan

- [ ] Modelkan Bookstore UMS, Gedung Induk Siti Walidah dan Pasar Gede berdasarkan foto. Buat versi dekat dan jauh.
- [ ] Bandingkan render dengan foto, uji pengenalan sesuai bagian 1, dan ukur performa perjalanan dari kampus ke Solo.
- [ ] Perbaiki fondasi, jarak pandang dan kepadatan kawasan. Jika radius berubah, ulangi uji fase 2 dan 3.

**Selesai bila** tiap gedung dikenali minimal 4 dari 5 penguji, radius final ditetapkan dan rute percontohan memenuhi target performa. Gunakan hasilnya sebagai acuan produksi kedua kawasan.

### Fase 5 — Kawasan UMS

- [ ] Selesaikan area PTI dan FKIP terlebih dahulu, lalu fasilitas kampus, danau, kantin dan lanskap sesuai bagian 1.
- [ ] Hubungkan pintu masuk dengan trotoar, penanda, foto dan ID lama di locations.ts. Periksa lokasi yang berbagi gedung.
- [ ] Sesuaikan posisi lapangan, dermaga dan titik interaksi mini game.

**Selesai bila** seluruh 15 lokasi UMS dapat dikunjungi, kartu informasi sesuai dengan bangunan, dan ketiga mini game dapat dimulai serta ditutup dari lokasi masing-masing.

### Fase 6 — Kawasan Solo

- [ ] Lengkapi kawasan Pasar Gede dan Keraton Surakarta, kemudian Masjid Agung Surakarta serta Loji Gandrung.
- [ ] Tambahkan informasi, penanda, jalur pedestrian dan rute kendaraan. Uji kembali dua penghubung setelah model final terpasang.
- [ ] Pisahkan tujuan wisata Solo dari syarat penyelesaian UMS di useExperience.ts. Uji progres pemain lama dan baru.

**Selesai bila** keempat landmark dapat dikunjungi dan pemain tetap bisa menyelesaikan tur UMS dengan tepat 15 lokasi kampus, termasuk jika mereka mengunjungi Solo terlebih dahulu.

### Fase 7 — Integrasi, optimasi dan persiapan rilis

- [ ] Sinkronkan peta, label, kamera, kontrol sentuh dan tampilan tanpa WebGL dengan kedua kawasan.
- [ ] Uji sesi lengkap memancing, basket dan mini soccer, termasuk skor, rekor lokal dan kembali ke eksplorasi.
- [ ] Terapkan pemuatan per kawasan, instancing dan model sederhana untuk jarak jauh. Bandingkan hasil dengan perangkat dan rute uji fase 0 serta 4.
- [ ] Jalankan npm test dan npm run build. Uji hasil build di jalur /jelajah/ dan dokumentasikan masalah tersisa sebelum merge ke main.

**Selesai bila** pengujian dan build lulus, progres lama terbaca, seluruh rute dan mini game berfungsi, serta target performa tercapai pada perangkat yang dicatat.

### Target performa lintas fase

Target performa awal 30 FPS di HP uji pada mode ringan dan 60 FPS di desktop uji. Catat perangkat dan waktu muat. Muat detail per kawasan, gunakan instancing untuk aset berulang dan tampilkan model sederhana saat kamera jauh. Jangan memulai produksi seluruh model sebelum pilot membuktikan skala, kelengkungan dan performa dapat berjalan bersama.
