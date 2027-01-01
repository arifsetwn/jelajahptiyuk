# Sapaan NPC saat berpapasan

Tujuan awalnya membuat jalanan Solo dan kampus terasa hidup. Pemain tetap bisa berjalan saat membaca. Sapaan muncul secara lokal dan tidak dikirim ke pemain lain.

## Pengalaman pemain

Saat pemain mendekati penjual, satu balon teks muncul di atas kepalanya. Label kecil menampilkan peran NPC. Isi maksimal 72 karakter, idealnya satu kalimat. Balon mengikuti gerak NPC dan menghilang setelah 3,5 detik atau ketika pemain menjauh. Tidak ada tombol wajib.

| NPC | Contoh sapaan |
| --- | --- |
| Penjual Warung Madura | “Lha, kok belum tidur? Mau kopi?” |
| Petugas koperasi | “Monggo, mau ambil sembako?” |
| Kasir minimarket | “Sekalian isi pulsa, Kak?” |
| Penjual penyetan | “Pedese biasa, sedang, apa level skripsi?” |
| Tukang becak | “Mau ke Manahan, Mas, Mbak?” |
| Wisudawan | “Tolong fotokan, ya. Toganya sudah lurus?” |
| Mahasiswa | “Dari tadi keliling, kelasnya ternyata daring.” |
| Pemancing | “Ssst… pelampungnya mulai gerak.” |

## Tahapan implementasi

| Fase | Pekerjaan | Kriteria selesai |
| --- | --- | --- |
| 0 | Pisahkan daftar teks dan titik sapaan dari src/street/Greeting.tsx. Gunakan ID tetap, peran, dan variasi kalimat. Pertahankan shopEntrance untuk penjual Solo. | Semua sapaan lama tetap berfungsi tanpa duplikasi. |
| 1 | Tambahkan satu pengatur sapaan untuk penjual. Periksa jarak 8 kali per detik. Mulai pada 3 m, akhiri di luar 4,5 m. | Satu NPC hanya menyapa lagi setelah pemain keluar dan jeda 30 detik selesai. Jeda antarsapaan minimal 5 detik. |
| 2 | Ambil posisi kepala dari NPC aktif di src/crowd/Crowd.tsx dan pengemudi di CampusLife.tsx. Gunakan ID NPC, bukan indeks model yang didaur ulang. | NPC bergerak tetap diikuti. Saat model hilang, balon langsung ditutup. Hanya satu wakil kelompok wisuda yang menyapa. |
| 3 | Tampilkan satu balon krem dengan teks biru tua, label peran, ekor kecil dan lebar maksimal 260 px atau 75% layar. Sesuaikan tinggi dengan panjang teks. | Tidak menutupi wajah, joystick, minimap atau tombol interaksi. Hormati pengaturan pengurangan gerak dan sediakan sakelar sapaan. |
| 4 | Uji bersama Quick Chat, mode foto, kegiatan olahraga, memancing, paspor dan navigasi. | Lulus tes logika, uji desktop dan ponsel, serta simulasi dua pemain. |

## Aturan ketika beberapa interaksi bersamaan

1. Hanya aktif saat pemain menjelajah dengan kamera mengikuti avatar. Sembunyikan ketika ada dialog, peta, mode foto, globe, minigame atau menu.
2. Prioritaskan Quick Chat pemain lain dan petunjuk aksi. Gunakan kondisi yang sama dengan src/avatar/QuickChat.tsx agar keduanya tidak berebut ruang.
3. Pilih NPC terlihat terdekat di depan kamera. Abaikan yang terhalang gedung atau berada di luar layar. Kunci pilihan sampai balon selesai agar tidak berkedip.
4. Gunakan variasi acak tanpa langsung mengulang kalimat terakhir. Simpan jeda per NPC dalam memori sesi. Jangan menumpuk antrean sapaan.
5. Gunakan satu elemen Html bersama dan perbarui posisi tanpa merender ulang seluruh kerumunan. Periksa halangan hanya untuk kandidat terpilih.

## Skenario penerimaan

- Berdiri satu menit di depan warung menghasilkan satu sapaan. Keluar lalu kembali setelah jeda menghasilkan variasi baru.
- Berjalan di antara dua pedagang atau rombongan wisuda tidak memunculkan balon bertumpuk.
- Saat becak lewat dan keluar layar, teks tidak tertinggal di jalan.
- Ketika pemain kedua mendekat, Quick Chat tetap bisa digunakan tanpa gangguan.
- Uji layar 360 × 800, lanskap ponsel dan desktop. Bandingkan waktu frame di keramaian sebelum dan sesudah fitur aktif.
