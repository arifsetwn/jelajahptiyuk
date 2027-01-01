# Rencana migrasi aset lokal Indonesia untuk Jelajah PTI UMS

## Tujuan dan batas perubahan

Utamakan objek yang dikenali pemain saat menyusuri kampus dan Solo. Pertahankan bentuk gedung UMS, ikon Solo, avatar voxel, kustomisasi, paspor, rute, fisika, dan sinkronisasi multiplayer. Aset pengganti harus bisa dinonaktifkan per objek selama pengujian. Jangan hapus model lama sampai pengganti lolos uji.

## Pemetaan kandidat

ID bersumber dari [katalog chalidade](https://raw.githubusercontent.com/chalidade/character-3d/main/katalog.json). Ukuran berikut adalah ukuran unduhan mentah yang dibulatkan, belum dioptimalkan. Kecocokan visual, rangka, dan titik duduk perlu diperiksa pada model aktual.

| Objek dan area | ID kandidat | Rencana adaptasi |
| --- | --- | --- |
| Becak di jalan Solo | becak, pemuda | Uji posisi sadel, animasi Pedal, pijakan, arah roda dan belokan. Gunakan warna becak yang sudah dikenal pemain. |
| Bakso keliling | gerobak-bakso, pemuda-pedagang | Pertahankan bunyi mangkuk dan jadwal. Sesuaikan tangan dengan tinggi pegangan dan kaki dengan kecepatan gerobak. |
| Mahasiswa Kampus 1 | pemuda, mbak-hijab, mbak-kemeja | Pertahankan variasi pakaian, rambut gelap, dan tas. Uji satu karakter per peran. |
| Dosen dan keamanan | pria-batik, pemuda-satpam | Pertahankan lokasi dan fungsi NPC. Uji animasi diam dan berjalan. |
| Wisuda Edutorium | wisudawan, wisudawati | Gunakan dua sumber model untuk banyak peserta dengan rangka terpisah. Pertahankan formasi dan jadwal acara. |
| Angkringan dan kedai | angkringan-lesehan, kios-kopi, penjaga-kopi | Pertahankan pola interaksi dan pastikan penjual terlihat di balik meja. |
| Nasi liwet | stand-bazar-bambu, bu-tini | Alternatif untuk rangka lapak dan penjual. Pertahankan tulisan, menu dan perlengkapan khas nasi liwet Solo. |
| Motor roti | motor-bebek-pedagang | Uji hanya rangka motor. Pertahankan boks roti, animasi dan rute yang ada. |
| Lalu lintas | motor-matic-ramping, mobil-keluarga, sepeda-onthel | Prioritaskan skala, radius belok, posisi pengendara dan keterbacaan dari kamera game. |
| Kampus 1 dan danau | kucing-oren, bebek-jawa | Pertahankan tiga kucing, perilaku dan titik foto. Ganti bebek hanya bila model mendukung gerak yang sesuai. |

Belum ditemukan padanan langsung untuk merpati, odong-odong, kereta Batara Kresna, dan lapak nasi liwet lengkap. Pertahankan aset khusus tersebut. Hindari mengganti bus kampus dengan angkot tanpa alasan yang sesuai dengan rute.

## Fase 0 — Data pembanding dan lisensi

- Catat ukuran GLB, segitiga, material, tekstur, tulang, klip, sumbu depan, titik pijak dan duduk per model. Bandingkan gerbang, Kampus 1, food court, Solo dan Edutorium pada kamera dan perangkat yang sama.
- Ikuti [AGENTS.md](https://raw.githubusercontent.com/chalidade/character-3d/main/AGENTS.md). Pilih ID dari katalog, ambil hanya file yang diperlukan, catat commit sumber dan dependensi gerak. Simpan GLB terpilih di public/models/indonesia/ dan daftar asal, perubahan, serta ukuran di manifest. Tinjau modul bila dipakai, lalu bundel melalui Vite.
- Sertakan [LICENSE.md](https://github.com/chalidade/character-3d/blob/main/LICENSE.md) dan [CREDITS.md](https://github.com/chalidade/character-3d/blob/main/CREDITS.md) bersama distribusi. Tulis “Aset 3D oleh chalidade, https://github.com/chalidade/character-3d” di Tentang dan README serta jelaskan modifikasi. Aset tidak boleh dijual tersendiri. Izin merek perlu ditinjau terpisah.

## Fase 1 — Prototipe dan keputusan visual

Buat halaman pratinjau internal untuk membandingkan model lama dan baru pada pencahayaan game. Uji becak (2,55 MiB), pemuda (5,17 MiB), dan gerobak-bakso (2,02 MiB). Total sekitar 9,74 MiB sebelum optimasi. Jangan masukkan seluruh prototipe ke unduhan awal. Tampilkan karakter di samping avatar voxel. Evaluasi proporsi, detail wajah, warna, bayangan, dan keterbacaan pada ponsel. Jika gaya karakter terlalu berbeda, lanjutkan migrasi properti sambil mempertahankan NPC lama.

## Fase 2 — Integrasi gerak dan kendaraan

- Gunakan src/street/StreetTraffic.tsx, src/street/Vehicles.tsx dan komponen becak yang ada untuk pemasangan model. Jalur dan orientasi globe tetap dikendalikan game. Letakkan model di bawah grup lokal agar pengendali aset tidak menggerakkan objek dua kali.
- Cocokkan klip aktual dengan aksi yang dibutuhkan. Bila memakai modul sumber, perbarui kendaraan sebelum pengendara. Untuk pakaian pemuda-satpam dan pemuda-pedagang, muat klip dari character.glb sesuai kolom gerak. Gunakan ulang model dasar.
- Pastikan kaki menyentuh permukaan, pengendara terlihat dari depan dan belakang, tidak ada badan menembus kanopi, serta kendaraan tidak melayang saat berpindah belahan globe.

## Fase 3 — NPC dan wisuda

Integrasikan ke src/crowd/Crowd.tsx dan src/crowd/routes.ts. Pertahankan rute, peran, identitas target fotografi dan jadwal. Gunakan SkeletonUtils.clone untuk karakter dan AnimationMixer per aktor aktif. Bagikan geometri, tekstur, dan klip yang kompatibel. Uji peserta wisuda dekat kamera sebelum memperluas ke kerumunan. Jangan mengirim data rangka NPC lewat Socket.IO.

## Fase 4 — Lapak, hewan dan lingkungan

Migrasikan lapak melalui src/street/Market.tsx satu per satu. Periksa penjual, area interaksi, tulisan, jalur pejalan kaki, dan titik foto. Setelah itu uji hewan dan kendaraan tambahan. Gunakan ulang satu model kucing untuk tiga individu yang bergerak independen. Setiap kandidat boleh ditunda bila mengurangi ciri khas lokasi.

## Fase 5 — Performa dan rilis

- Bandingkan kompresi Meshopt dan tekstur KTX2 atau WebP setelah memastikan dukungan loader. Pertahankan nama tulang, klip, dan titik pemasangan. Gunakan versi ringan untuk jarak jauh, kurangi frekuensi animasi di luar kamera, dan muat aset acara hanya saat dibutuhkan.
- Target awal yang diusulkan adalah nol permintaan GLB di beranda, tambahan unduhan awal game maksimal 1 MiB setelah optimasi dan penurunan median FPS maksimal 10% pada rute uji yang sama. Ukur juga waktu siap bermain, frame time persentil ke-95, draw calls, dan memori setelah tiga putaran. Bila gagal, gunakan model lama untuk kategori terkait.
- Uji ponsel dan desktop, dua pemain, Quick Chat, minimap, foto, empat mini game, cahaya dan bayangan. Jalankan tes game, tes server serta build Docker. Pastikan semua URL aset termuat dan perbarui tes yang masih merujuk ke model lama.
- Rilis per kelompok. Hapus file lama hanya setelah seluruh referensi, tes, dokumentasi dan kredit diperbarui.
