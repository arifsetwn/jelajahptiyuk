# Cara Berkontribusi

Terima kasih telah tertarik membantu mengembangkan **Jelajah PTI UMS**. Kontribusi dapat berupa perbaikan bug, peningkatan aksesibilitas, optimasi performa, penambahan informasi lokasi, penyempurnaan lingkungan 3D, dokumentasi, maupun pengujian.

Sebelum mengubah kode, baca [peta modul dan pengujian per fitur](docs/DOKUMENTASI-PROGRAM.md). Jika memakai agen AI, minta agen memulai dari bagian yang sesuai dengan tugasnya.

## Persiapan

Pastikan perangkat sudah memiliki:

- Git
- Node.js 22.13+ (gunakan rilis terbaru seri 22)
- npm
- Browser modern dengan dukungan WebGL

Repositori proyek tersedia di:

<https://github.com/arifsetwn/jelajahptiyuk>

## Menyiapkan proyek

1. Fork repositori melalui GitHub.
2. Clone hasil fork ke perangkat:

   ```bash
   git clone https://github.com/USERNAME_ANDA/jelajahptiyuk.git
   cd jelajahptiyuk
   ```

3. Tambahkan repositori utama sebagai upstream:

   ```bash
   git remote add upstream https://github.com/arifsetwn/jelajahptiyuk.git
   ```

4. Instal dependensi:

   ```bash
   npm ci
   npm ci --prefix server
   ```

5. Jalankan layanan Menfess dan multiplayer dengan `npm run board`. Di terminal kedua, jalankan Vite dari direktori proyek yang sama.

   ```bash
   npm run dev
   ```

Buka alamat lokal yang ditampilkan Vite dengan akhiran `/jelajah/`.

## Membuat perubahan

Sinkronkan branch utama sebelum mulai bekerja:

```bash
git checkout main
git pull upstream main
```

Buat branch baru dengan nama yang menjelaskan perubahan:

```bash
git checkout -b fitur/nama-fitur
```

Contoh nama branch:

- `fitur/lokasi-baru`
- `perbaikan/kontrol-mobile`
- `dokumentasi/panduan-deploy`

Usahakan satu branch hanya menangani satu fitur atau perbaikan agar perubahan mudah diperiksa.

## Berkontribusi dengan bantuan AI agent

Setelah membuat branch, buka folder `jelajahptiyuk` di editor yang memiliki AI agent, misalnya Codex, Cursor, atau GitHub Copilot. Pilih satu masalah dan gunakan prompt berikut secara berurutan dalam percakapan yang sama. Contoh ini memakai kasus hipotetis tombol kamera yang tertutup minimap.

### 1. Minta agent memeriksa masalah

Lampirkan tangkapan layar jika ada. Jelaskan langkah yang kamu lakukan dan hasil yang kamu harapkan.

```text
Baca README.md dan cara_kontribusi.md. Periksa branch aktif dan git status.
Di Jelajah PTI UMS, buka mode jelajah pada layar 360 × 800, lalu putar
ke 800 × 360. Periksa apakah minimap menutupi tombol kamera.
Cari komponen dan aturan CSS yang mengatur keduanya. Jangan ubah file dulu.
Laporkan cara mereproduksi masalah, dugaan penyebab, dan rencana perbaikan.
Jika kamu tidak bisa membuka browser, jelaskan apa yang perlu saya cek.
```

### 2. Terapkan satu perubahan kecil

Periksa temuan agent lebih dulu. Jika masalah belum bisa direproduksi, berikan bukti tambahan sebelum meminta perubahan.

```text
Terapkan perbaikan yang disepakati pada tata letak kontrol jelajah.
Tombol kamera dan minimap harus terlihat dan bisa disentuh pada kedua
orientasi. Pertahankan posisi kontrol desktop dan perilaku tombol C.
Ikuti pola komponen yang ada, tanpa dependensi baru. Pertahankan perubahan
lokal milik orang lain. Tampilkan daftar file yang diubah dan alasannya.
Jangan commit atau push.
```

**Alternatif untuk kontribusi lingkungan 3D** jika kamu ingin mengubah posisi stan.

```text
Periksa posisi stan nasi liwet di src/data/roadNetwork.ts dan cara stan
dirender di src/components/CampusBuildings.tsx. Cari posisi yang lebih
dekat ke angkringan dengan ruang berjalan yang cukup. Periksa jarak
terhadap gedung, pohon, dan jalan. Gunakan penjual Polyfork yang sudah
ada. Tunjukkan usulan koordinat sebelum mengedit. Setelah saya setujui,
terapkan perubahan dan jalankan tes tata letak tanpa melonggarkan batasnya.
```

### 3. Uji dan tinjau hasilnya

```text
Tinjau git diff dan git status --short, termasuk file baru. Jalankan
npm test dan npm run build. Periksa perubahan di /jelajah/ pada desktop,
ponsel potret, dan lanskap. Laporkan hasil setiap pemeriksaan, kegagalan,
dan hal yang belum bisa diuji. Bedakan simulasi browser dari ponsel fisik.
Jangan menyatakan tes berhasil jika belum dijalankan.
```

Coba sendiri alur yang berubah. Untuk contoh kamera, ketuk tombol kamera, kembali ke jelajah, lalu buka minimap. Pastikan setiap tindakan memicu kontrol yang tepat. Jangan mengirim token, kata sandi, atau data pribadi ke agent.

### 4. Siapkan deskripsi pull request

```text
Berdasarkan perubahan dan hasil tes yang sudah diperiksa, buat draf judul
dan deskripsi pull request dalam bahasa Indonesia. Jelaskan masalah,
solusi, langkah uji yang bisa diulangi pengulas, dan keterbatasan.
Sebutkan sumber dan lisensi jika ada aset baru. Beri tempat untuk gambar
sebelum dan sesudah. Jangan unggah apa pun atau membuka pull request.
```

Baca ulang draf, tambahkan bukti pengujian, lalu ikuti [langkah commit dan pull request](#commit-dan-pull-request).

## Panduan kode dan aset

- Gunakan TypeScript dan ikuti struktur komponen yang sudah ada.
- Pertahankan tampilan responsif untuk desktop dan perangkat mobile.
- Pastikan perubahan 3D tidak mengganggu collision, kontrol pemain, dan performa.
- Simpan aset publik di dalam folder `public` dengan nama file yang jelas.
- Optimalkan ukuran gambar dan audio sebelum menambahkannya ke repositori.
- Gunakan aset buatan sendiri, berlisensi terbuka, atau aset yang telah memperoleh izin penggunaan.
- Cantumkan sumber dan lisensi aset pihak ketiga di dokumentasi bila lisensinya mewajibkan atribusi.
- Jangan memasukkan data pribadi, kredensial, API key, atau file rahasia.

Untuk perubahan informasi gedung atau fasilitas, sertakan sumber yang dapat diverifikasi. Foto sebaiknya memiliki izin publikasi dari pemilik atau unit terkait.

## Pemeriksaan sebelum pull request

Jalankan pengujian:

```bash
npm test
```

Buat production build:

```bash
npm run build
```

Periksa perubahan secara manual pada desktop dan mobile, terutama:

- Kontrol keyboard dan joystick sentuh
- Kamera follow dan overview
- Collision pemain, gedung, sungai, dan kendaraan
- Popup informasi dan carousel foto
- Tombol suara dan backsound
- Peta serta progres kunjungan
- Tampilan pada URL berbasis subfolder `/jelajah/`

## Commit dan pull request

Buat pesan commit yang singkat dan spesifik:

```bash
git status --short
git diff
git add -p
git diff --cached
git commit -m "Perbaiki kontrol arah pada perangkat mobile"
git push -u origin HEAD
```

`git add -p` memungkinkan kamu memilih bagian perubahan yang akan disertakan. Untuk file baru, jalankan `git add nama-file` dengan jalur yang sesuai sebelum memeriksa `git diff --cached`. Pastikan `origin` mengarah ke fork kamu dan branch aktif adalah branch kontribusi.

Buka [halaman pull request](https://github.com/arifsetwn/jelajahptiyuk/pulls), pilih **New pull request**, lalu **compare across forks**. Pilih `arifsetwn/jelajahptiyuk` cabang `main` sebagai tujuan dan branch kontribusi di fork kamu sebagai sumber. Periksa daftar perubahan sebelum memilih **Create pull request**. Deskripsi pull request sebaiknya menjelaskan:

- Masalah atau kebutuhan yang ditangani
- Perubahan yang dibuat
- Cara menguji perubahan
- Screenshot atau rekaman untuk perubahan visual
- Sumber dan lisensi untuk aset baru

Pengelola proyek dapat meminta revisi sebelum kontribusi digabungkan.

## Melaporkan bug atau mengusulkan fitur

Buat issue di GitHub dan sertakan informasi berikut:

- Ringkasan masalah atau usulan
- Langkah untuk memunculkan bug
- Perilaku yang diharapkan dan yang terjadi
- Jenis perangkat, sistem operasi, dan browser
- Screenshot atau rekaman layar bila tersedia
- Pesan error dari browser console bila ada

Hindari memasukkan beberapa masalah yang tidak berkaitan ke dalam satu issue.
