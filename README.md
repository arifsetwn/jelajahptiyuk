# Jelajah PTI UMS

Jelajahi kampus Universitas Muhammadiyah Surakarta (UMS) dan Kota Solo dalam satu globe 3D. Buat avatar, temui pemain lain, dan saling sapa dengan reaksi cepat. Mulai dari gerbang kampus, cari laboratorium Pendidikan Teknik Informatika (PTI), lalu kumpulkan **15 stempel** untuk melengkapi Paspor Jelajah.

![Pemain di depan gerbang UMS dengan rute menuju Bookstore pada minimap](docs/visual/minimap/mini-wide.jpg)

[Main sekarang](https://jelajah.ptiums.id/?main=1) · [Panduan bermain](#cara-bermain) · [Menjalankan proyek](#menjalankan-proyek) · [Deployment Dokploy](DOKPLOY.md) · [Contributor](#contributor) · [Dokumentasi program untuk agen AI](docs/DOKUMENTASI-PROGRAM.md)

## Yang baru

- **Total permainan** — beranda, layar awal, dan panel Teman Jelajah menampilkan berapa kali game dimainkan sejak fitur ini aktif. Sesi tercatat ketika server menerima posisi avatar pertama yang valid. Membuka beranda saja tidak dihitung. Memuat ulang halaman dan masuk kampus lagi memulai sesi baru.

- **Waktu kampus** — buka menu jam dan pilih Pagi, Siang, Senja, atau Malam. Geser pengatur jam untuk melihat perubahan cahaya. Pilihanmu tersimpan di peramban.
- **Batik PTI** — sebagian mahasiswa yang berjalan di kampus kini mengenakan batik, termasuk karakter berhijab.
- **Suasana Solo** — ikuti bus merah BST Solo atau cari becak yang melintas. Di luar kampus, temukan Koperasi Desa, Sebelah Mart, Warung Madura, dan Tenda Penyetan. Dekati penjual untuk membaca sapaan mereka. Keempat tempat ini tidak menambah target stempel paspor.

## Cara bermain

1. Pilih **Mulai Jelajah**, buat avatar, lalu ketuk **Simpan & masuk kampus**. Gunakan joystick di kiri bawah layar ponsel atau tekan **WASD** di komputer.
2. Ketuk minimap di kanan atas, lalu pilih pin atau nama lokasi. Ikuti garis oranye sampai ke pintu masuk.
3. Berhenti di dekat pintu agar kamera menghadap fasad. Tekan **E** atau ketuk tombol informasi untuk memperoleh stempel. Tiba di lokasi saja belum mencatat kunjungan.
4. Lihat foto, fungsi gedung, dan fakta menarik. Pilih rekomendasi berikutnya untuk melihat tujuan di peta, lalu tekan **Arahkan ke** untuk memulai rute.
5. Buka **Paspor Jelajah** untuk melihat pencapaian atau membuka kembali informasi tempat yang sudah dikunjungi.

### Kontrol dan navigasi

| Aksi | Kontrol |
| --- | --- |
| Berjalan | WASD, tombol panah, atau joystick di kiri bawah layar |
| Melihat sekeliling | Seret layar |
| Berinteraksi di dekat lokasi | E, Space, atau tombol yang muncul |
| Membuka atau menutup peta | M atau ikon peta |
| Mengubah skala minimap | Tombol + dan − |
| Mengunci utara atau kembali mengikuti kamera | Tombol N pada minimap |
| Mengecilkan minimap | Ketuk panah di sudut minimap |
| Membatalkan rute | Ketuk × di samping nama tujuan |
| Meninjau globe | Ketuk ikon globe, seret untuk memutar, lalu cubit atau gulir untuk memperbesar |
| Menelusuri galeri | Geser foto, gunakan panah kiri dan kanan, atau pilih gambar mini |

**Minimap** menampilkan pemain, kendaraan, dan aktivitas di sekitar. Lingkaran kuning menandai lokasi yang belum dikunjungi, centang hijau menandai kunjungan, dan bintang ungu menunjukkan ikon Solo. Jarak mengikuti rute di dunia permainan. Untuk melihat letak kampus di dunia nyata, pilih **Lihat denah geografis UMS** dari peta atau buka Google Maps dari informasi lokasi.

## Paspor Jelajah

Lima lokasi PTI dan FKIP serta sepuluh ikon UMS membentuk koleksi paspor. Galeri memuat 50 foto yang bisa dibuka dalam layar penuh. Membuka kembali stempel tidak menambah jumlah kunjungan.

| Stempel unik | Pencapaian |
| ---: | --- |
| 1 | Langkah pertama |
| 5 | Penjelajah muda |
| 10 | Pemandu kampus |
| 15 | Ahli UMS |

<p align="center">
  <img src="docs/visual/minimap/mini-phone.jpg" width="29%" alt="Navigasi ke Bookstore UMS di ponsel" />
  <img src="docs/visual/paspor/pass-phone.jpg" width="29%" alt="Galeri foto dan informasi Griya Mahasiswa" />
  <img src="docs/visual/paspor/pass-book.jpg" width="29%" alt="Koleksi stempel dan pencapaian Paspor Jelajah" />
</p>

Progres, rekor permainan, dan preferensi tersimpan di browser pada perangkat dan alamat situs yang sama. Jika berpindah perangkat atau domain, progres tidak ikut berpindah.

## Dari kampus ke Solo

Susuri jalan utama untuk melihat kereta Batara Kresna di sisi jalan. Di kawasan Solo, temukan Pasar Gede, Keraton Surakarta, Pura Mangkunegaran, Masjid Agung Surakarta, Loji Gandrung, Stadion Manahan, dan Patung Slamet Riyadi. Ketujuh ikon ini dapat dijelajahi di luar koleksi 15 stempel kampus.

### Permainan di kampus

| Lokasi | Cara bermain |
| --- | --- |
| Dermaga danau | Pilih **Mancing**, lalu **Lempar umpan**. Setelah ikan menyambar, tekan **Tarik!** saat indikator masuk zona hijau. Kumpulkan nila, mujair, lele, patin, dan gurame. |
| Lapangan basket | Pilih **Main** lalu **Siap lempar**. Tekan **Lempar!** di zona hijau. Lima lemparan memberi maksimal 10 poin. |
| Lapangan sepak bola | Pilih arah tendangan, perhatikan kiper, lalu tekan **Siap tendang** dan **Tendang!** di zona hijau. Lima tendangan memberi maksimal 5 poin. |
| Gedung B | Pilih **Jadi guru** atau tekan **G**. Hadapi lima situasi kelas, pilih tindakan, lalu amati reaksi siswa. Kuasai delapan keterampilan dasar mengajar dan raih tiga bintang. |

Di komputer, gunakan **Space** untuk menarik ikan, melempar, atau menendang. Tekan **Esc** untuk mengakhiri sesi. Membuka peta atau panduan juga mengakhiri permainan yang sedang berlangsung.

## Avatar mahasiswa

Saat pertama memilih **Mulai Jelajah**, isi nama panggilan hingga 16 karakter. Pilih rambut atau hijab, topi, kacamata, dan tas. Seret pratinjau untuk memutar karakter. Ketuk **Simpan & masuk kampus** untuk menggunakan tampilan yang sama saat menjelajah dan bermain mini game.

Gunakan ikon profil di halaman awal atau nama pemain di kiri atas saat bermain untuk mengedit avatar. Pilihan tersimpan di peramban ini.

## Multiplayer dan Teman jelajah

Setelah masuk, semua pemain otomatis berbagi satu dunia. Angka online di bawah nama mencakup dirimu. Coba buka game di dua jendela, lalu berjalan dan ubah aksesori di salah satunya. Saat bermain minigame, avatar terlihat menunggu di titik masuk.

### Menyapa teman

1. Dekati pemain lain hingga sekitar 6 meter. **Quick Chat** muncul otomatis di bagian bawah layar. Ketuk satu reaksi untuk langsung menyapa. Pilihan menghilang setelah semua pemain berjarak lebih dari 8 meter.
2. Cari titik toska di minimap. Saat mendekat, nama pemain muncul di atas avatar. Pemain yang diam selama tiga menit ditandai **AFK** dan titiknya menjadi abu-abu.
3. Kamu juga bisa mengetuk jumlah pemain **online** untuk melihat daftar pemain dan mengirim reaksi dari panel **Teman jelajah**. Pilih **Halo**, **Keren**, **Haha**, atau **Suka**. Reaksi terlihat selama tiga detik. Setelah itu kamu bisa mengirim lagi. Interaksi ini tidak memakai chat bebas.

Nama dan reaksi disembunyikan saat membidik foto. Gunakan nama panggilan yang aman untuk ditampilkan ke publik.

### Performa dan koneksi

Game merender hingga 6 avatar lain dalam mode **Ringan** atau 12 dalam mode **Detail**, dipilih dari pemain terdekat dalam radius 22 meter. Daftar online tetap menampilkan seluruh pemain. Server mengirim perubahan posisi dalam kelompok setiap 100 milidetik dan membatasi dunia hingga 80 koneksi. Batas ini merupakan pengaturan aplikasi, bukan hasil pengukuran kapasitas produksi.

Jika jaringan terputus, kamu tetap bisa berjalan selama game mencoba tersambung kembali. Server menyimpan identitas sesi selama 15 detik setelah koneksi putus. Setelah 15 menit tanpa aktivitas, ketuk layar atau tekan tombol untuk terhubung lagi.

Untuk Docker dan Dokploy, gunakan satu replika dengan dukungan WebSocket di `/socket.io/`. Nginx meneruskannya ke layanan Node bersama Menfess. Posisi pemain hanya disimpan di memori server.

## Contributor

| Kontributor | Kontribusi |
| --- | --- |
| [Arif Setiawan](https://github.com/arifsetwn) | Dunia 3D, permainan, multiplayer, Menfess PTI, serta penampakan malam dan misi foto rahasia |
| [Miftah](https://github.com/itsmifai) | [Batik PTI dan pengaturan waktu kampus](https://github.com/arifsetwn/jelajahptiyuk/pull/1), [langit malam dan lampu jalan](https://github.com/arifsetwn/jelajahptiyuk/pull/5), [mode selfie](https://github.com/arifsetwn/jelajahptiyuk/pull/6), serta [RoboPTI, pemandu tur 15 lokasi](https://github.com/arifsetwn/jelajahptiyuk/pull/7) |
| [justpaisss](https://github.com/justpaisss) | [Mini game Guru Sehari di Gedung B](https://github.com/arifsetwn/jelajahptiyuk/pull/8) |

Lihat [daftar kontributor di GitHub](https://github.com/arifsetwn/jelajahptiyuk/graphs/contributors). Untuk ikut mengembangkan game, ikuti [panduan kontribusi melalui pull request dan contoh prompt agen AI](cara_kontribusi.md). Mulai dari [peta kode dan pengujian per fitur](docs/DOKUMENTASI-PROGRAM.md) untuk menentukan berkas yang perlu dibaca.

## Menjalankan proyek

Gunakan Node.js 22 versi terbaru dan npm. Untuk pengalaman 3D, buka di browser dengan WebGL aktif. Pilih kualitas grafis **Ringan** jika gerakan terasa tersendat.

```bash
git clone https://github.com/arifsetwn/jelajahptiyuk.git
cd jelajahptiyuk
npm ci
npm ci --prefix server
npm run board
# Di terminal kedua, dari direktori proyek
npm run dev
```

Buka alamat yang ditampilkan Vite. Jika port bawaan tersedia, gunakan [game lokal](http://localhost:5173/jelajah/) atau [denah UMS](http://localhost:5173/jelajah/?map=ums).

### Pengujian dan build

```bash
node --test server/check.mjs server/live-check.mjs
npm test
npm run build
npm run preview
```

Vite menghasilkan berkas statis di `dist/` dengan jalur bawaan `/jelajah/`. Tes mencakup jaringan jalan lintas globe, navigasi ke pintu masuk, pencatatan stempel, dan permainan.

### Beranda dan halaman SEO

Produksi menggunakan [jelajah.ptiums.id](https://jelajah.ptiums.id/). Jalankan `npm run build` lalu `npm run preview` untuk melihat halaman statis. `npm run dev` tetap membuka antarmuka game untuk pengembangan. Gunakan Docker untuk menguji Nginx dan multiplayer bersama halaman statis.

- Beranda, panduan, katalog lokasi, dan panduan mini game bisa dibaca tanpa WebGL. Pilih **Mulai Jelajah** untuk memuat game atau **Lihat globe 3D** untuk membuka layar pengaturan interaktif.
- Halaman lokasi dibuat dari `src/data/locations.ts`. Foto pertama menjadi gambar WebP responsif. Tombol **Jelajahi dalam game 3D** membawa ID seperti `?tujuan=L10` ke minimap.
- `scripts/seo.mjs` membuat halaman HTML, metadata berbagi, JSON-LD, ikon, manifest, robots.txt, dan sitemap.xml. `scripts/check-seo.mjs` memeriksa hasilnya setelah build. Jalankan melalui npm agar tahap postbuild ikut berjalan.
- Kartu promosi tersedia di `public/seo/share-1200.png` dan `public/seo/share-1080.png`. URL kanonis menggunakan domain produksi. Saat migrasi domain, sesuaikan generator dan pemeriksa URL.
- Setelah rilis, periksa `/robots.txt` melalui domain publik karena CDN dapat menambahkan aturan sendiri. Kirim `https://jelajah.ptiums.id/sitemap.xml` ke Google Search Console.

### Docker dan Dokploy

```bash
docker build -t jelajah-pti:dokploy .
docker run --rm -p 127.0.0.1:18080:8080 -v jelajah-data:/data -e BOARD_ADMIN_KEY jelajah-pti:dokploy
```

Buka [game dalam kontainer](http://127.0.0.1:18080/) dan periksa [health check](http://127.0.0.1:18080/healthz). Image Docker menggunakan jalur `/` secara bawaan.

Untuk produksi di Dokploy, pilih cabang `main`, berkas `./Dockerfile`, konteks `.`, dan port internal `8080`. GitHub Actions menjalankan tes dan build image. Pengaturan domain, HTTPS, serta opsi subpath tersedia di [panduan Dokploy](DOKPLOY.md).

## Struktur proyek

Antarmuka memakai React, TypeScript, dan Vite. Three.js, React Three Fiber, Drei, dan Rapier menangani dunia 3D serta fisika. Zustand menyimpan status permainan. Minimap memakai Canvas 2D dan algoritma A* untuk mencari rute.

| Modul | Fungsi |
| --- | --- |
| [src/avatar](src/avatar/) | Editor avatar, sinkronisasi pemain, nama dan reaksi |
| [server/live.mjs](server/live.mjs) | Server Socket.IO, validasi gerakan, sesi dan pembatasan pesan |
| [src/components](src/components/) | Adegan 3D, karakter, kamera, antarmuka, dan paspor |
| [src/data/locations.ts](src/data/locations.ts) | Informasi gedung, foto, dan koordinat |
| [src/data/roadNetwork.ts](src/data/roadNetwork.ts) | Jalan, simpang, jalur kendaraan, dan pintu masuk |
| [src/minimap](src/minimap/) | Proyeksi globe, posisi pemain, dan navigasi |
| [src/crowd](src/crowd/) | Rute dan aktivitas pejalan kaki |
| [src/fishing](src/fishing/) dan [src/sports](src/sports/) | Permainan, skor, dan koleksi |
| [src/store](src/store/) | Progres kunjungan dan pengaturan pemain |

Lihat [catatan data OpenStreetMap](docs/OSM-UMS.md) untuk sumber denah geografis kampus.

## Aset promosi

### Media sosial

<a href="http://jelajah.ptiums.id/"><img src="./public/promo/jelajah-pti-ums-instagram.png" alt="Poster media sosial Jelajah PTI UMS" width="480" /></a>

### Sidebar blog

<a href="http://jelajah.ptiums.id/"><img src="./public/promo/jelajah-pti-ums-sidebar.png" alt="Banner sidebar blog Jelajah PTI UMS" width="300" /></a>

### Footer website

[![Banner footer website Jelajah PTI UMS](./public/promo/jelajah-pti-ums-footer.png)](http://jelajah.ptiums.id/)

## Atribusi Aset 3D Pihak Ketiga

Sebagian model 3D *low-poly* pada `public/models/` (kendaraan, pepohonan, dan perlengkapan olahraga) bersumber dari [Polyfork](https://polyfork.dev/) dan digunakan di bawah lisensi **CC BY 4.0**:

- Campus Shuttle Bus by Polyfork (<https://polyfork.dev/asset/campus-shuttle-bus-27dcaa>), CC BY 4.0
- Town Car by Polyfork (<https://polyfork.dev/asset/town-car-56eeb6>), CC BY 4.0
- Rental Scooter by Polyfork (<https://polyfork.dev/asset/rental-scooter-031ee2>), CC BY 4.0
- Single-Engine Light Aircraft by Polyfork (<https://polyfork.dev/asset/single-engine-light-aircraft-24478f>), CC BY 4.0
- Broadleaf Oak by Polyfork (<https://polyfork.dev/asset/broadleaf-oak-997c22>), CC BY 4.0
- Ornamental Front-Yard Tree by Polyfork (<https://polyfork.dev/asset/ornamental-front-yard-tree-c6781a>), CC BY 4.0
- Broad Canopy Shade Tree by Polyfork (<https://polyfork.dev/asset/broad-canopy-shade-tree-e7c4a2>), CC BY 4.0
- Tree in Pit Grate by Polyfork (<https://polyfork.dev/asset/tree-in-pit-grate-ea8010>), CC BY 4.0
- Yard Basketball Post by Polyfork (<https://polyfork.dev/asset/yard-basketball-post-b71ee3>), CC BY 4.0
- Training Goal by Polyfork (<https://polyfork.dev/asset/training-goal-50f1ca>), CC BY 4.0
- Match Ball by Polyfork (<https://polyfork.dev/asset/match-ball-0e675d>), CC BY 4.0
- Bus Shelter by Polyfork (<https://polyfork.dev/asset/bus-shelter-f786b4>), CC BY 4.0
- Lake Dock Run by Polyfork (<https://polyfork.dev/asset/lake-dock-run-f5380e>), CC BY 4.0
- Propped Fishing Rod by Polyfork (<https://polyfork.dev/asset/propped-fishing-rod-072978>), CC BY 4.0
- Tackle Box by Polyfork (<https://polyfork.dev/asset/tackle-box-efd0ee>), CC BY 4.0
- Maintenance Bucket by Polyfork (<https://polyfork.dev/asset/maintenance-bucket-f1c8e8>), CC BY 4.0
- Split-Log Bench by Polyfork (<https://polyfork.dev/asset/split-log-bench-289780>), CC BY 4.0
- Wooden Rowboat by Polyfork (<https://polyfork.dev/asset/wooden-rowboat-916981>), CC BY 4.0
- Duck by Polyfork (<https://polyfork.dev/asset/duck-base>), CC BY 4.0
- Lily Pads by Polyfork (<https://polyfork.dev/asset/lily-pads-b0c5d0>), CC BY 4.0
- Pergola Bay Module by Polyfork (<https://polyfork.dev/asset/pergola-bay-module-1ad452>), CC BY 4.0
- Seminar Table by Polyfork (<https://polyfork.dev/asset/seminar-table-3c1cf6>), CC BY 4.0
- Laptop by Polyfork (<https://polyfork.dev/asset/laptop-e775ba>), CC BY 4.0
- Campus Planter Box by Polyfork (<https://polyfork.dev/asset/campus-planter-box-10970a>), CC BY 4.0
- Cafe Table Set by Polyfork (<https://polyfork.dev/asset/cafe-table-set-1868d1>), CC BY 4.0
- Cafe Counter by Polyfork (<https://polyfork.dev/asset/cafe-counter-d8b226>), CC BY 4.0
- Cafe Parasol by Polyfork (<https://polyfork.dev/asset/cafe-parasol-61a313>), CC BY 4.0
- Campus Bench by Polyfork (<https://polyfork.dev/asset/campus-bench-0d6036>), CC BY 4.0
- Campus Coffee Kiosk by Polyfork (<https://polyfork.dev/asset/campus-coffee-kiosk-ec2395>), CC BY 4.0
- Ramen Yatai Stall by Polyfork (<https://polyfork.dev/asset/ramen-yatai-stall-53974b>), CC BY 4.0
- Sopaipilla Cart by Polyfork (<https://polyfork.dev/asset/sopaipilla-cart-712632>), CC BY 4.0
- Welcome Week Tent Stall by Polyfork (<https://polyfork.dev/asset/welcome-week-tent-stall-c27020>), CC BY 4.0

### Aset 3D Lokal Indonesia

Aset 3D oleh chalidade, https://github.com/chalidade/character-3d (koperasi desa dan gudang, minimarket, Warung Madura, tenda penyetan, lapak kuliner, angkringan, gerobak bakso & mie, gerobak gorengan & es teh, stand kopi susu & bazar bambu, bangku kayu, halte bis, pangkalan ojol, bus, mobil LCGC, ambulans, motor matic, becak, pohon beringin & kelapa, bebek jawa, dan kucing oren).

Model disesuaikan untuk game, termasuk perubahan skala, cat dan tulisan BST Solo, papan lapak, serta animasi roda dan pedal becak. [Lisensi](public/aset-3d/LICENSE.md) dan [kredit](public/aset-3d/CREDITS.md).

## NPC UMS dan Solo

Saat pemain berpapasan dengan warga kampus atau Solo dalam jarak 3 meter, satu balon sapaan muncul selama 3,5 detik. Sapaan mengikuti NPC yang bergerak dan berhenti saat Quick Chat atau minigame aktif. Atur melalui **Panduan Jelajah → Tampilkan sapaan NPC saat berpapasan**. Pilihan tersimpan di peramban. Dialog berjalan lokal tanpa mengirim pesan ke pemain lain.

Karakter dari Polyfork ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Mesh dan material digabung, warna dioptimalkan dan klip animasi ditambahkan melalui `scripts/prepare-crowd.mjs`. Animasi tambahan dari Quaternius Universal Animation Library (CC0) melalui [Polyfork](https://polyfork.dev/cdn/anim-index.json).

[student-with-backpack-65d2b4](https://polyfork.dev/asset/student-with-backpack-65d2b4), [student-in-a-hoodie-7c8223](https://polyfork.dev/asset/student-in-a-hoodie-7c8223), [cairo-woman-in-a-headscarf-base](https://polyfork.dev/asset/cairo-woman-in-a-headscarf-base), [school-teacher-8b8bfc](https://polyfork.dev/asset/school-teacher-8b8bfc), [civic-security-officer-30b6fb](https://polyfork.dev/asset/civic-security-officer-30b6fb), [hospital-nurse-base](https://polyfork.dev/asset/hospital-nurse-base), [man-walking-base](https://polyfork.dev/asset/man-walking-base), [tourist-with-a-backpack-base](https://polyfork.dev/asset/tourist-with-a-backpack-base), [woman-with-shopping-bag-base](https://polyfork.dev/asset/woman-with-shopping-bag-base), [street-vendor-base](https://polyfork.dev/asset/street-vendor-base), [riverside-jogger-base](https://polyfork.dev/asset/riverside-jogger-base), [student-with-a-backpack-base](https://polyfork.dev/asset/student-with-a-backpack-base)

## Fotografer Kampus

Tekan **C** atau ketuk ikon kamera saat menjelajah. Pilih misi, dekati subjek, lalu atur sudut dan zoom. Lengkapi tujuh misi untuk mengumpulkan sembilan stempel. Foto yang diterima dapat diganti dan diunduh dari album. Foto tersimpan di IndexedDB pada peramban dan perangkat yang digunakan. Menghapus data situs juga menghapus album.

[Album lengkap](docs/visual/fotografer/album-lengkap.jpg)

## Aset ikan

Model [Koi](https://polyfork.dev/asset/koi-base) dan [Reef Fish](https://polyfork.dev/asset/reef-fish-base) karya Polyfork digunakan dengan lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Gim menyesuaikan warna, proporsi, dan gerak renang untuk lima variasi ikan serta menambahkan kumis pada lele.

## Menfess PTI

Dekati mading di samping Kantor Prodi PTI, lalu tekan **E** atau ketuk **Baca menfess**. Akses alternatif tersedia di Panduan. Tab Pesanku hanya mengenali sesi peramban yang sama. Pesan harus disetujui moderator sebelum tampil. Pengguna bisa memberi satu reaksi per pesan, melaporkan, atau menghapus pesan sendiri.

Untuk pengembangan, gunakan Node.js 22.13+ dengan modul SQLite. Jalankan `npm run dev` dan `npm run board` di dua terminal. Tetapkan `BOARD_ADMIN_KEY` minimal 24 karakter di lingkungan proses board. Buka `/jelajah/?moderator` pada server Vite untuk meninjau kiriman. Jalankan `node --test server/check.mjs` untuk menguji API dengan database sementara. Lihat [konfigurasi produksi](DOKPLOY.md) sebelum deploy.
