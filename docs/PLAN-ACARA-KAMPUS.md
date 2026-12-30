# Dua acara di Jelajah PTI

Kedua acara sudah terpasang di dunia utama melalui `src/events/CampusEvents.tsx`. Rencana tahap 1–3 di bawah adalah rancangan awal. Perilaku aktual mengikuti `src/events/schedule.ts`.

- Penjual menyusuri trotoar antara Griya Mahasiswa dan arah Kantor Prodi PTI. Ia berhenti 3 detik di ujung rute dan menunggu jika pemain berada di depan gerobak. Aktifkan suara dan gunakan kamera ikuti untuk mendengar mangkuk saat berada dalam jarak 15 m.
- Panggung wisuda berada di bekas lapangan basket di samping Edutorium. Rombongan tetap di panggung dan bergantian mengobrol serta berpose dalam siklus 42 detik saat pemain mendekat. Ada 24 peserta pada kualitas detail dan 12 pada kualitas ringan. Kedatangan dari gedung, keluarga dan pembubaran penuh belum disimulasikan.

## Meninjau aset

Jalankan `npm run dev` dan buka `/jelajah/events.html#bakso` atau `/jelajah/events.html#wisuda` di server Vite. Halaman ini hanya untuk pengembangan. Seret untuk memutar dan gulir untuk memperbesar. Tombol bunyi memutar satu rangkaian ketukan. Penjual berjalan di tempat agar detail mudah dilihat.

- `src/events/assets.ts` menggabungkan karakter Polyfork yang dipakai NPC kampus dengan aksesori prosedural Three.js. Muat dengan `const sources = await loadEventActors()`. Satu unit mewakili satu meter. Gunakan di browser karena label memakai CanvasTexture.
- `bakso(sources.vendor)` mengembalikan root yang bergerak ke arah lokal +X. Panggil update dengan jarak tempuh dalam meter dan waktu audio dalam detik. Tanpa argumen kedua, sendok diam. Ketukan berada pada 0, 235 dan 680 ms.
- `public/audio/mangkuk-bakso.wav` adalah bunyi sintetis mono 44,1 kHz berdurasi 1,5 detik.
- `graduate(i, sources.graduates[i])` menghasilkan empat variasi warna selempang, dengan variasi wajah dan jilbab. `photoWall()` membuat latar foto selebar 7,84 m. Keduanya menghadap +Z. Warna selempang merupakan pilihan artistik dan tidak menandai fakultas tertentu.

## Tahap 1 — Penjual bakso keliling

1. Uji rute pendek di tepi jalan Kampus 1 dari Griya Mahasiswa menuju Kantor Prodi PTI. Gunakan koordinat permukaan globe dan arah singgung rute seperti pada CampusLife. Tempatkan roda di permukaan jalan dan periksa seluruh lebar gerobak saat berbelok.
2. Dorong gerobak dengan kecepatan 0,85 m/detik. Berhenti 3 detik di titik jual, beri jalan saat pemain mendekat dari depan, lalu kembali. Hindari tiga titik kucing dan penyeberangan ramai.
3. Setelah pemain mengaktifkan suara, gunakan satu sumber audio spasial pada mangkuk. Mulai saat penjual berhenti dalam jarak 15 m. Redam sampai senyap pada 20 m. Batasi satu rangkaian per 12 detik. Gunakan waktu pemutaran untuk sendok dan jam animasi jika suara mati. Hentikan audio saat tab tersembunyi.
4. Uji dari kedua sisi jalan. Pastikan suara tidak bertumpuk, tangan mengetuk sesuai irama, dan gerobak tidak menghalangi akses gedung.

## Tahap 2 — Wisuda massal Edutorium

1. Siapkan area foto di samping Edutorium pada lahan bekas lapangan basket. Ukur ruang untuk latar, tiga baris peserta, dan jalur lewat selebar 2 m. Pertahankan akses penanda gedung serta pandangan ke papan nama.
2. Saat pemain mendekat dalam radius 28 m, munculkan rombongan dari sisi gedung. Rangkaian awal terdiri dari kedatangan 10 detik, berbaris 8 detik, pose foto 12 detik, dan bubar 12 detik. Beri jeda 3 menit sebelum pengulangan. Sediakan pemicu manual untuk pengujian.
3. Gunakan 24 peserta di desktop dan 12 pada mode ringan. Pakai empat InstancedMesh untuk empat variasi model yang sama seperti di pratinjau. Tambahkan keluarga dari NPC yang sudah ada jika anggaran performa mencukupi. Gunakan anggukan dan lambaian saat foto, tanpa kilatan kamera.
4. Uji akses masuk, posisi kaki pada globe, jarak antarbaris, dan pembatalan saat pemain menjauh. Pastikan acara tidak mengubah progres paspor.

## Tahap 3 — Integrasi dan pengujian

Pasang pengendali acara di bawah CampusLife. Hentikan pembaruan di luar jangkauan kamera. Simpan model dan audio sekali per sesi, lalu lepaskan geometri, material dan tekstur bersama ketika scene dilepas. Bandingkan waktu frame serta jumlah draw call sebelum dan sesudah acara di desktop dan ponsel. Uji tombol mute, perpindahan kamera, minigame, serta keluar masuk lokasi berulang kali. Jalankan build dan seluruh tes sebelum rilis.


## Kredit karakter

Karakter oleh [Polyfork](https://polyfork.dev/) dengan lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Aset lokal di `public/models/crowd/` mengikuti proses persiapan dan kredit animasi dalam [README](../README.md).

- [Street Vendor](https://polyfork.dev/asset/street-vendor-base) memakai animasi jalan dengan penyesuaian lengan agar dapat mendorong gerobak dan mengetuk mangkuk.
- [Man Walking](https://polyfork.dev/asset/man-walking-base), [Cairo Woman in a Headscarf](https://polyfork.dev/asset/cairo-woman-in-a-headscarf-base), [School Teacher](https://polyfork.dev/asset/school-teacher-8b8bfc) dan [Student in a Hoodie](https://polyfork.dev/asset/student-in-a-hoodie-7c8223) memakai pose foto statis, warna pakaian yang disesuaikan, toga, topi, selempang, medali dan ijazah. Model asli tetap utuh.
