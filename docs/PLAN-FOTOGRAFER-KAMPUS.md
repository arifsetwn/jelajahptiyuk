# Fotografer Kampus · Cerita dari UMS

Rencana implementasi untuk dunia 3D Jelajah PTI UMS. Angka dan ambang berikut merupakan usulan untuk diuji.

## Pengalaman pemain

Pemain membuka tugas dari Paspor → Aktivitas → Album Foto. Setiap halaman memuat petunjuk, satu ruang foto dan contoh komposisi berupa siluet. Pemain boleh memotret secara spontan sebelum memilih tugas. Semua misi terbuka sejak awal tanpa batas waktu atau biaya percobaan.

1. Pilih “Tunjukkan area” untuk menandai wilayah pencarian di minimap. Berikan petunjuk umum agar pemain tetap mencari sendiri.
2. Ketuk ikon kamera atau tekan C saat menjelajah dengan kamera mengikuti avatar. Kamera beralih ke sudut pandang mata pemain. Kaki tetap di tempat, dunia bergerak. Sembunyikan avatar sendiri, label, minimap dan kontrol berjalan. Tutup kamera untuk berpindah posisi.
3. Seret atau gunakan tombol panah untuk membidik. Cubit, gulir atau gunakan +/− untuk zoom 1–3×. Bingkai berubah dari putus-putus menjadi utuh dan menampilkan nama subjek jika syarat terpenuhi. Petunjuk spesifik misalnya “Mundur sedikit agar kedua bebek terlihat”.
4. Tekan Spasi atau tombol rana. Tampilkan hasil dari bingkai yang sama, berikut misi yang terpenuhi. Pilih “Simpan”, “Foto ulang” atau “Unduh”. Foto bebas tetap dapat diunduh. Progres diberikan saat menyimpan. Minta konfirmasi sebelum mengganti foto lama.
5. Kembali membidik atau lanjut menjelajah. Pulihkan orientasi kamera, posisi avatar, fokus dan kontrol. Esc mundur satu tahap. Saat tab tersembunyi, batalkan input aktif dan minta pemain melanjutkan.

## Tujuh misi dan sembilan foto

| Misi | Petunjuk | Syarat satu foto yang sah |
| --- | --- | --- |
| Selamat Datang | Gerbang UMS | Papan nama dan kedua pilar masuk bingkai. Misi pengenalan tanpa objek bergerak. |
| Trio Oren | Susuri Kampus 1 | Satu kucing per foto. Kumpulkan tiga ID berbeda dalam tiga slot. Boleh lintas sesi. |
| Berdua di Danau | Mundur dari ujung dermaga | Kedua bebek terlihat bersama. Sediakan petunjuk sudut lebar. |
| Sayap Walidah | Dekati kawanan, lalu arahkan kamera ke atas | Sedikitnya tiga merpati sedang terbang. Sediakan pintasan C saat mendekat dan petunjuk cara memicu ulang. |
| Ting Ting Ting | Cari gerobak yang berkeliling | Gerobak dan penjual terlihat saat mengetuk mangkuk. Beri ikon mangkuk selama animasi, termasuk saat suara dimatikan. |
| Hari Kelulusan | Pelataran Edutorium | Lima wisudawan berbeda dan latar acara terlihat dalam satu foto. Uji juga pada mode ringan dengan 12 wisudawan. |
| Walidah dari Seberang | Cari sisi seberang sungai | Fasad utama dan kanopi terlihat dari zona pandang yang bisa dicapai. Pastikan ada bagian sungai dalam bingkai. |

Jika seberang sungai tidak dapat dicapai, gunakan titik publik di jembatan sesudah uji jalur. Foto kereta menjadi misi tambahan setelah lintasan, waktu lewat dan jarak pandang diperiksa.

## Validasi foto

- Tambahkan src/photography untuk aturan misi, status kamera, daftar subjek, penyimpanan dan UI. Daftarkan titik acuan dunia yang ringan dengan ID stabil dari model aktif. Gunakan posisi per individu pada CampusAnimals.tsx, termasuk saat model memakai InstancedMesh. Gunakan LakesideDetails.tsx untuk bebek dan CampusEvents.tsx untuk gerobak serta wisudawan. Gunakan penanda arsitektur khusus untuk gedung.
- Proyeksikan titik acuan ke bingkai nyata sesuai rasio layar. Tolak objek di belakang kamera, disembunyikan, terpotong pada titik wajib atau terlalu kecil. Mulai dengan tinggi minimal 5% bingkai untuk hewan dan 20% untuk fasad. Sesuaikan tiap misi setelah uji potret dan lanskap.
- Periksa halangan dari kamera ke titik subjek dengan raycast terhadap permukaan dunia, gedung dan penghalang padat. Abaikan objek target sendiri. Saring berdasarkan jarak dan bidang pandang dahulu. Hitung petunjuk 8 kali per detik, lalu validasi ulang saat rana setelah pembaruan animasi. Gunakan status terbang aktual dan waktu ketukan dari simulasi gerobak. Jangan bergantung pada mikrofon atau bunyi.
- Untuk objek cepat, tawarkan bantuan yang memperlebar jendela waktu dan menampilkan petunjuk visual. Jangan jedakan animasi acara selama membidik. Hindari interaksi ganda dengan minigame lain, peta, transisi globe atau informasi gedung.
- Berikan satu cap per misi. Foto ulang hanya mengganti gambar. Catat ID kucing terpisah. Jika dua tugas sah, tampilkan keduanya dan izinkan satu gambar dirujuk oleh dua slot. Progres tur 15 lokasi tidak berubah.

## Desain, album dan performa

Pertahankan gaya paspor krem, biru tua dan kuning, judul Fredoka serta teks Plus Jakarta Sans. Saat membidik, sisakan petunjuk pendek di atas, empat sudut bingkai, indikator zoom dan rana bulat. Posisikan rana di bawah pada potret dan di kanan pada lanskap. Sediakan sasaran sentuh minimal 48 piksel, navigasi keyboard, label pembaca layar, opsi kisi sepertiga dan pengurangan gerak. Hindari kilatan putih layar penuh.

Gunakan kamera utama di Player.tsx dengan orientasi lokal globe. Saat rana, salin frame WebGL setelah render dan sebelum buffer dibersihkan ke kanvas sementara. Jangan aktifkan preserveDrawingBuffer sepanjang sesi. Overlay HTML tidak masuk foto. Sembunyikan penanda 3D sebelum membidik. Kunci rana sampai proses selesai. Kompres asinkron ke WebP atau JPEG dengan sisi panjang maksimal 1280 piksel, pratinjau 320 piksel. Batasi album ke sembilan slot. Lepaskan URL objek setelah dipakai.

Simpan gambar, thumbnail dan progres dalam satu transaksi IndexedDB lokal dengan versi skema. Jika kuota penuh, pertahankan foto lama, tawarkan unduhan dan beri tahu jika hasil hanya tersedia selama sesi. Tidak ada unggahan otomatis. Hapus gambar dan reset pencapaian adalah dua tindakan berbeda. Sediakan konfirmasi untuk keduanya.

Paspor menampilkan jumlah misi selesai dan foto terkumpul. Lencana **Bidikan Pertama** untuk satu foto misi, **Sahabat Oren** untuk tiga kucing, **Pemburu Momen** untuk merpati dan gerobak, serta **Fotografer Kampus** untuk tujuh misi. Hadiah akhir yang diusulkan berupa kamera yang dapat dikenakan avatar.

## Urutan pengerjaan

| Fase | Hasil yang bisa diuji | Kriteria selesai |
| --- | --- | --- |
| 0 · Survei | Titik berdiri, jalur, ukuran subjek dan performa awal | Setiap misi punya minimal satu sudut yang dapat dicapai dari jalur biasa, termasuk potret mode ringan. |
| 1 · Kamera | Masuk, bidik, zoom, ambil foto, pratinjau dan keluar | Foto sama dengan bingkai tanpa UI. Keluar mengembalikan kontrol dan kamera di lokasi semula. |
| 2 · Misi awal | Gerbang dan Trio Oren beserta penyimpanan dasar | Empat slot bisa diisi, ID berulang tidak menambah progres, objek terhalang ditolak, muat ulang memulihkan foto. |
| 3 · Momen kampus | Bebek, merpati, bakso, wisuda dan Walidah | Kelima misi dapat diselesaikan tanpa audio dalam mode ringan dan detail. |
| 4 · Paspor | Album lengkap, foto ulang, unduhan, lencana dan hadiah | Sembilan slot tersimpan, cap unik, progres lama dan tur tetap utuh. |
| 5 · Uji akhir | Regresi, aksesibilitas, penyimpanan dan profil performa | Build dan tes lulus. Catat hasil simulasi dan perangkat fisik terpisah. |

## Skenario uji akhir

- Uji 360×800, 800×360, tablet dan desktop. Putar orientasi saat membidik. Cek zoom maksimum, audio mati, keyboard saja dan sentuhan satu tangan.
- Coba foto dari balik tembok, saat objek di luar layar, ambil dua kali cepat, tukar foto yang sama, muat ulang, blokir penyimpanan dan penuhi kuota.
- Selesaikan tujuh misi dari awal tanpa teleportasi. Ulangi masuk dan keluar kamera 20 kali. Pastikan tidak ada input tersangkut, lonjakan memori berkelanjutan atau kontrol kamera ganda.
- Bandingkan waktu render sebelum dan saat membidik serta durasi simpan di perangkat yang sama. Target awal 30 fps di ponsel uji dan 60 fps di desktop uji. Jangan klaim target tercapai berdasarkan simulasi layar saja.

## Status implementasi fase 0–5

Kamera, penilaian misi, album lokal, stempel, petunjuk minimap dan hadiah sudah terintegrasi. Pengujian Chrome lokal menggunakan posisi pemain yang diatur untuk mencapai subjek. Kesembilan stempel terbaca setelah halaman dimuat ulang. Pengujian ini belum mengukur performa ponsel fisik atau perjalanan lengkap dengan berjalan kaki.

[Album](visual/fotografer/album-lengkap.jpg) · [Tampilan lanskap](visual/fotografer/lanskap.jpg)
