# Denah geografis Jelajah PTI UMS

Buka [versi offline](denah-ums.html) atau tambahkan `?map=ums` pada URL aplikasi. Di dalam permainan, buka peta dengan M lalu pilih **Lihat denah geografis UMS**. Peta permainan tetap memakai koordinat globe sampai penataan ulang fase 3A selesai.

## Dasar penempatan

- 7 tujuan bersumber dari objek bernama di OpenStreetMap. L01, L05, L06, L07, L08, L10 dan L11. Untuk L08, hanya danau yang dipetakan. Untuk L11, batas menunjukkan kawasan acara.
- 5 tujuan dicocokkan dengan [denah UMS 2024/2025, halaman cetak 172](https://daa.ums.ac.id/dokumen/data_buku/2024/fix/6.%20PANDUAN%20AKADEMIK%20FAKULTAS%20GEOGRAFI%202024-2025.pdf#page=186). Gedung B, C dan Masjid Sudalmiyah Rais memakai tapak OSM yang sesuai posisi dalam denah. Gedung E dan Griya Mahasiswa masih berupa titik perkiraan.
- 3 tujuan mengikuti arahan pengguna. L13 di FKIP dekat Masjid Fadhlurrahman, L14 di barat Kampus 2 dekat Fakultas Teknik dan L12 di timur Edutorium. Jarak dan posisi tepat ketiganya belum diukur. Tanda putus-putus membedakan lima titik tanpa tapak terkonfirmasi.

## Data

[GeoJSON](tujuan-ums.geojson) memuat 15 titik untuk penempatan label. Urutan koordinat adalah bujur dan lintang WGS84. Jangan menafsirkan banyaknya angka desimal sebagai ketelitian pengukuran. Data jalan dan poligon yang dipilih ada di [ums-osm.json](../src/data/ums-osm.json). Sumber geometri © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data turunan tersedia dengan [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Koordinat lokal memakai pusat kotak pembatas [way 839533953](https://www.openstreetmap.org/way/839533953) dengan X positif ke timur dan Z positif ke selatan. Proyeksi lokal menggunakan pendekatan linier untuk jarak pendek. Jalan merupakan potongan dua kawasan OSM dan belum menjadi graf kendaraan. Jarak antarkawasan tidak dipadatkan dalam data ini.

## Memperbarui data

Unduh [ekstrak Pabelan](https://api.openstreetmap.org/api/0.6/map.json?bbox=110.7652,-7.5625,110.7762,-7.5525) dan [ekstrak Edutorium](https://api.openstreetmap.org/api/0.6/map.json?bbox=110.769,-7.554,110.784,-7.545) sebagai campus.json dan edutorium.json. Jalankan dari root proyek.

```sh
python3 scripts/import-ums-osm.py campus.json edutorium.json
npm test
npm run build
node scripts/export-ums-map.mjs
```

Periksa kembali ID dan titik dalam [umsLayout.ts](../src/data/umsLayout.ts) jika poligon berubah. Tangkapan layar [denah-ums.png](denah-ums.png) dibuat terpisah dari ekspor interaktif.
