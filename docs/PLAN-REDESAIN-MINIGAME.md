# Redesain minigame Jelajah PTI UMS

**Status** — Mekanik utama sudah diterapkan. Angka performa masih menjadi sasaran uji perangkat fisik.

## Keputusan desain

Pemain tetap berada di dunia kampus. Lapangan, dermaga, avatar dan suasana sekitar menjadi bagian utama layar. Beri satu keputusan yang mudah dipahami pada setiap giliran.

| Permainan | Yang terlihat saat ini | Fokus desain baru | Yang dipertahankan |
| --- | --- | --- | --- |
| Basket dekat Manahan | Bola polos, meter bolak-balik, lima lemparan | Menentukan kapan melepas bola dari jarak berbeda | Lima lemparan, dua poin per bola |
| Penalti di lapangan mini soccer | Pilih tiga arah, baca teks posisi kiper, hentikan meter | Baca langkah kiper dan pilih ruang kosong di gawang | Lima penalti, satu poin per gol |
| Memancing di danau UMS | Tunggu 3–7 detik, tekan saat indikator tepat, tarikan otomatis | Kenali sambaran dan kendalikan tegangan senar | Lima jenis ikan, ukuran, kelangkaan, jumlah dan rekor |

## Alur bersama

1. **Dekati lokasi.** Tampilkan nama, rekor singkat, dan tombol Main atau Mancing. Tetap gunakan tombol E. Pertahankan titik akses basket di sisi trotoar. Pakai koordinat dari modul geometri agar minimap, kamera, avatar, dan pemicu selalu sama.
2. **Bersiap.** Kamera beralih lembut ke sudut permainan. Tampilkan kartu ringkas dengan satu ilustrasi gerakan, satu kalimat, tombol Mulai dan Kembali. Tawarkan Bantuan untuk pemain yang memerlukan waktu lebih lama. Masuk tanpa hitung mundur pada sesi ulang.
3. **Bermain.** Sisakan skor kecil di kiri atas, keluar di kanan atas, dan satu kontrol utama di bawah. Sembunyikan minimap, penanda lokasi, tombol gerak dan informasi eksplorasi selama sesi. Jeda saat tab kehilangan fokus. Saat kembali, lanjutkan melalui tombol agar pemain tidak kehilangan giliran.
4. **Melihat hasil.** Tampilkan penyebab yang spesifik di dekat aksi selama sekitar satu detik. Lanjut otomatis setelah bola berhenti. Sediakan opsi Lanjut manual. Kartu akhir memuat skor, rekor, stempel baru, Main lagi dan Kembali menjelajah. Saat keluar, pulihkan kamera, fokus keyboard, kontrol, dan posisi aman pemain.
5. **Menjelajah lagi.** Tampilkan pencapaian di paspor tanpa membuka dialog kedua. Aktivitas bersifat opsional dan tidak mengubah syarat selesai tur 15 lokasi.

## Tampilan dan kontrol

Gunakan gaya paspor dari src/components/passport.css. Kartu krem #fffcf5, garis biru tua #143263, teks #132c52, aksi kuning #ffda56. Fredoka untuk judul dan skor, Plus Jakarta Sans untuk instruksi. Gunakan ikon Phosphor dengan label singkat. Oranye, hijau lapangan dan biru danau menjadi aksen masing-masing permainan.

| Area layar | Basket | Sepak bola | Memancing |
| --- | --- | --- | --- |
| Atas | 6/10 · 4 dari 5 | 3 gol · 4 dari 5 | Koleksi 3/5 |
| Tengah | Ring dan panduan lengkung | Kiper dan tiga sasaran | Pelampung, riak dan senar |
| Bawah | Tahan lalu lepaskan | Pilih arah, lalu tendang | Tahan untuk gulung, lepas untuk kendurkan |
| Hasil | Lima titik hasil dan medali | Lima hasil tendangan dan medali | Ikan 3D, panjang dan rekor |

- Desktop memakai Spasi untuk aksi, tombol panah untuk arah, Esc untuk jeda atau keluar. Di ponsel, sasaran minimal 48 piksel CSS dan tombol utama bisa dijangkau satu jempol. Jangan memerlukan gerakan usap presisi.
- Sediakan alternatif dua ketukan untuk gerakan tahan dan lepas. Beri tanda bentuk, teks dan bunyi agar keberhasilan tidak bergantung pada warna atau audio. Ikuti pengaturan suara global dan preferensi pengurangan gerakan.
- Potret memakai kontrol bawah di atas area aman layar. Lanskap pendek menempatkan aksi di samping. Pastikan tombol tidak menutup ring, kaki kiper atau pelampung. Uji perubahan orientasi di tengah giliran.
- Jika pemain melepas sentuhan di luar tombol atau menerima panggilan, batalkan input tanpa menghitung kegagalan. Satu input hanya memicu satu aksi.

## Basket — Lima Lemparan Manahan

**Kamera.** Pandangan dari belakang bahu, mengarah ke pusat ring dan menyesuaikan posisi pemain di tiap titik. Stadion, rel dan kereta menjadi latar jika masuk bingkai. Jaga agar ring terdekat tidak menutupi sasaran.

**Permainan.** Mulai dekat ring, lanjut serong kiri, serong kanan, jarak jauh, lalu lemparan penutup. Tahan untuk mengisi tenaga. Garis lengkung pendek di dekat bola menunjukkan perkiraan lintasan. Lepaskan ketika ujung panduan sejajar dengan penanda jarak. Jarak lebih jauh memerlukan tenaga lebih besar. Mode bantuan memperlebar toleransi.

**Respons.** Avatar menekuk lutut, mengangkat tangan lalu melepas bola. Bola berputar dengan garis sambungan gelap. Lemparan terlalu lemah jatuh di depan ring, terlalu kuat memantul dari papan atau bibir belakang. Bola masuk harus melewati tengah ring dari atas dan menggerakkan jaring. Gunakan satu hasil simulasi untuk animasi, skor dan suara. Beri umpan balik seperti “Kurang tenaga” atau “Masuk bersih!”. Lemparan bersih mendapat penanda khusus tanpa bonus skor.

**Aset.** Gunakan lapangan dan ring yang sudah ada. Tambah tekstur bola, jaring yang bisa bergerak, bayangan kontak, suara pantulan, besi dan jaring. Dua penonton dari NPC kampus di sisi rumput, di luar trotoar. Reaksi singkat setelah lemparan berhasil.

## Sepak bola — Adu Penalti

**Kamera.** Di belakang penendang, sedikit bergeser agar bola, kedua tiang gawang dan kiper terlihat bersama. Pemain sepak bola latar menepi selama penalti.

**Permainan.** Kiper mengambil ancang-ancang lalu berkomitmen ke satu arah. Pemain membaca langkahnya, memilih kiri, tengah atau kanan, lalu menekan Tendang. Arah masih bisa diganti sebelum kaki menyentuh bola. Kunci keputusan kiper sebelum input terakhir agar kiper tidak mengikuti pilihan secara instan. Hilangkan meter tenaga pada mode utama. Mode bantuan memperpanjang waktu membaca gerak dan memberi penanda arah.

**Respons.** Gunakan NPC Polyfork kampus dengan jersey, sarung tangan dan warna kontras. Buat pose siaga, langkah pendek, tangkapan tengah dan lompatan kiri atau kanan. Gol terjadi saat bola melewati garis di dalam gawang. Jika ditepis, bola berbelok dari tangan kiper. Gunakan kode hasil seperti goal, saved dan wide untuk animasi dan terjemahan. Hapus ketergantungan pada pencarian kata “melebar” di teks.

**Aset.** Pakai bola dan gawang yang tersedia, tambah jaring lentur, bayangan, suara peluit, tendangan dan sorak pendek. Tampilkan statistik arah tendangan pada hasil sesi.

## Memancing — Santai di Danau UMS

**Kamera.** Mulai di samping dermaga, lalu bingkai ujung joran dan pelampung. Pertahankan bebek, bunga teratai, dan kantin sebagai latar. Arahkan jalur bebek menjauhi titik sambaran.

**Permainan.** Lempar umpan sekali. Setelah jeda 3–7 detik, pelampung bergetar lalu tenggelam. Tekan Tarik untuk mengaitkan ikan. Tahan untuk menggulung dan lepas untuk mengendurkan. Saat ikan melawan, tegangan naik lebih cepat. Peringatkan “Kendurkan!” sebelum senar putus. Saat terlalu kendur, kemajuan berkurang perlahan. Target durasi tarik 4–8 detik. Mode santai mempertahankan tarikan otomatis yang tersedia sekarang.

**Respons.** Ujung joran melengkung sesuai tegangan, riak mengikuti ikan, dan terdengar percikan serta putaran penggulung. Kartu hasil menampilkan model ikan, ukuran dalam cm, kelangkaan, dan cap Baru atau Rekor. Jika lepas, berikan satu petunjuk spesifik. Tawarkan Lempar lagi langsung dari hasil.

**Aset.** Bedakan lima siluet ikan, terutama kumis lele, tubuh pipih gurame, dan ekor patin. Pertahankan bobot pilihan saat ini yaitu nila 35%, mujair 30%, lele 20%, patin 10%, gurame 5%. Humor opsional seperti kucing oren mengintip hasil tangkapan tidak boleh mengurangi koleksi.

## Paspor dan kompatibilitas

Tambahkan bagian Aktivitas di paspor yang membaca data olahraga dan koleksi ikan. Tampilkan medali dan rekor terbaik, lima siluet album, serta petunjuk lokasi. Contoh pencapaian yang dapat dihitung dari data lama ialah “Tangan Emas” untuk basket 10/10, “Lima Gol” untuk 5/5 dan “Sahabat Danau” untuk kelima spesies.

Pertahankan kunci jelajah-pti-sports-v1 dan jelajah-pti-fishing-v1. Jangan menulis ulang progres saat membuka paspor. Gunakan fungsi medalFor yang ada. Karena mekanik berubah, beri label rekor sepanjang waktu dan periksa keseimbangan skor sebelum rilis. Jika kelak dibutuhkan statistik tambahan, simpan terpisah. Saat penyimpanan tidak tersedia, sesi tetap bisa dimainkan dan pemain mendapat pemberitahuan.

## Tahapan pengerjaan

| Fase | Pekerjaan dan berkas utama | Syarat selesai |
| --- | --- | --- |
| 0 · Audit | Ambil gambar dan data performa dari tiga lokasi. Simpan contoh progres lama. Periksa Player.tsx, minimap, audio dan NPC latar. | Ada pembanding desktop dan ponsel untuk mode ringan serta detail. |
| 1 · Tampilan bersama | Buat komponen bersama untuk kartu, skor, input, jeda dan hasil. Hubungkan SportsOverlay.tsx, FishingOverlay.tsx dan Interface.tsx. | Ketiganya dapat dimulai, diulang dan ditutup melalui sentuh dan keyboard dengan aturan lama. |
| 2 · Basket | Ubah src/sports/game.ts, useSports.ts, SportsScene.tsx dan kamera Player.tsx. Pisahkan perhitungan lintasan dari render. | Lima titik berfungsi. Posisi bola saat masuk dan gagal sesuai dengan skor. |
| 3 · Penalti | Pisahkan logika kiper dari basket. Tambahkan animasi NPC, sasaran lapangan, dan hasil tendangan terstruktur. | Keputusan kiper konsisten dengan gerakannya. Semua arah dapat dipilih pada layar kecil. |
| 4 · Memancing | Tambah status mengaitkan dan tegangan di src/fishing/game.ts dan useFishing.ts. Ubah FishingSpot.tsx serta album. | Lima spesies dapat ditangkap. Hasil tersimpan tepat sekali. Mode santai dan manual berfungsi. |
| 5 · Paspor dan suasana | Integrasikan Passport.tsx, passportData.ts, respons NPC, audio dan pencapaian. | Rekor lama terbaca, tidak ada cap ganda, tur 15 lokasi tetap independen. |
| 6 · Pengujian | Uji regresi, aksesibilitas, kamera globe, anggaran render dan audio. Jalankan npm test dan npm run build. | Seluruh skenario kritis lulus dan hasil perangkat fisik dicatat terpisah dari simulasi. |

## Pengujian wajib

- Bandingkan input identik pada 30, 60 dan 120 fps. Gunakan waktu simulasi yang sama untuk keputusan, lintasan, animasi dan audio. Jeda tidak menghabiskan waktu giliran.
- Uji 360×800, 800×360, tablet dan desktop. Cek tampilan tombol, pembesaran teks, fokus, kontrol satu tangan dan mode tanpa suara.
- Uji keluar pada setiap tahap, tombol ganda, tab tersembunyi, ulang sepuluh sesi, dan pemulihan setelah menyelesaikan minigame. Pastikan pemain tidak tersangkut di ring, gawang, dermaga atau danau.
- Uji data kosong, data lama dengan medali dan lima ikan, data rusak serta penyimpanan diblokir. Jangan menghapus catatan valid karena satu entri bermasalah.
- Mode ringan mematikan penonton tambahan, efek partikel berlebih dan bayangan jauh. Pakai kamera utama yang sama, gunakan kembali model serta material, dan hindari pembaruan React setiap frame. Target awal 30 fps stabil pada ponsel uji dan 60 fps pada desktop uji. Ukur kembali setelah setiap fase.


## Catatan implementasi dan verifikasi

Tombol Main atau E langsung membuka posisi siap. Bantuan & kontrol menyediakan opsi sebelum lemparan atau tendangan pertama. Pada penalti, tombol panah masih dapat mengubah arah selama 108 ms sebelum kontak. Kiper memilih arah sekali per giliran. Mode manual memancing memakai langkah simulasi 10 ms. Mode santai mempertahankan indikator waktu dan tarikan otomatis.

- Build produksi berhasil. Vite memperingatkan ukuran beberapa bundel di atas 500 kB.
- 188 tes lulus, termasuk penanganan data lama, rekor, waktu jeda, 10 sesi tiap olahraga dan simulasi gulungan pada 30, 60 dan 120 fps.
- [Tangkapan layar Chrome lokal](visual/minigames/) mencakup desktop, potret 360×800 (-m), lanskap 800×360 (-l) dan tablet 768×1024 (-tablet, mode ringan). Pengujian membuka sesi lewat store untuk memeriksa kamera. Gambar merupakan cuplikan iterasi pengembangan.
- Belum ada pembanding performa sebelum perubahan. Uji jalur masuk dari trotoar, audio, sentuh dan kecepatan render pada perangkat fisik masih diperlukan. Laju simulasi tes tidak mengukur laju render.
