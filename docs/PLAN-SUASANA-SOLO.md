# Suasana Solo di Jelajah PTI

## Aset dan cakupan

Buka `/jelajah/street.html` melalui server pengembangan Vite. Pilih tab, seret untuk memutar dan gunakan roda tetikus atau gestur cubit untuk mengatur jarak. Halaman ini khusus pengembangan. Satu unit setara satu meter, arah depan lokal +Z.

| Aset | Bentuk dan perilaku saat ini | Lokasi |
|---|---|---|
| [Odong-odong](visual/suasana-solo/kereta.jpg) | Lokomotif berwajah ceria, sopir, roda berputar dan dua gerbong beratap belang. Gerbong terpisah agar bisa mengikuti tikungan. | Dunia utama |
| [Motor Sari Roti](visual/suasana-solo/motor.jpg) | Skuter dengan pengendara, rak berisi roti kemasan, papan samping dan belakang. Tulisan merek dibuat ulang dengan teks biasa. | Dunia utama |
| [Nasi liwet](visual/suasana-solo/liwet.jpg) | Stan kayu, tenda hijau, lampu, panci dan tiga porsi nasi beralas daun. Penjual berjilbab. | Dunia utama di sebelah angkringan, koordinat peta (-11,6 dan -25) |
| [Es teh](visual/suasana-solo/tea.jpg), [angkringan](visual/suasana-solo/angkringan.jpg), [es kopi](visual/suasana-solo/coffee.jpg) | Satu penjual per stan, dengan posisi mengikuti etalase. | Dunia utama |
| [Kantin tepi danau](visual/suasana-solo/kantin.jpg) | Tiga penjual berdiri di ruang antara dinding dan meja. Etalase digeser ke samping. | Dunia utama |

Model [Street Vendor](https://polyfork.dev/asset/street-vendor-base), [Man Walking](https://polyfork.dev/asset/man-walking-base), [Cairo Woman in a Headscarf](https://polyfork.dev/asset/cairo-woman-in-a-headscarf-base) dan [Rental Scooter](https://polyfork.dev/asset/rental-scooter-031ee2) karya Polyfork digunakan berdasarkan [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Proyek menggunakan kembali model lokal yang sudah disiapkan untuk NPC kampus, mengubah pose dan menambahkan rak roti pada skuter. Kereta, stan liwet, aksesori serta makanan dibuat dengan geometri Three.js di src/street.

## Integrasi dunia utama

- [Odong-odong](visual/suasana-solo/sw-world-parade.jpg) mengikuti jalan lingkar barat melalui Stadion Manahan. Lokomotif berjalan hingga 2,2 m/detik dan berhenti enam detik di kawasan stadion. Setiap gerbong mengikuti lintasan yang sama pada jarak 2,46 meter. Cari 🎠 di minimap.
- [Motor roti](visual/suasana-solo/sw-world-bread.jpg) berkeliling dari sisi barat melewati jalan dekat kios dan kembali lewat jalur fakultas. Motor berjalan hingga 4 m/detik, dengan dua perhentian empat detik per putaran. Cari 🍞 di minimap.
- [Stan nasi liwet](visual/suasana-solo/sw-world-liwet.jpg), es teh dan angkringan menghadap jalan. Mendekati stan, kios kopi atau kantin dalam mode ikuti memunculkan sapaan singkat. Menjauh lalu kembali untuk memicu sapaan lagi.
- Aktifkan suara dalam mode ikuti. Bel dua nada dan melodi roti orisinal terdengar dalam radius 15 meter. Bunyi kendaraan mengikuti pengaturan audio permainan dan mereda ketika mangkuk bakso berbunyi.

## Verifikasi

Tes rute memeriksa ketinggian di globe, sambungan lintasan, jarak gerbong, respons terhadap pemain dan jadwal berhenti dua putaran. Pratinjau Chrome menggunakan posisi kamera yang diatur untuk pengujian. Pengujian di ponsel fisik serta seluruh kemungkinan pertemuan dengan lalu lintas lain masih perlu dilakukan.
