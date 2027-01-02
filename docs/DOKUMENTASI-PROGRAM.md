# Dokumentasi program Jelajah PTI UMS

Panduan untuk pengembang dan agen AI. Semua jalur kode dan perintah dihitung dari akar repositori. Mulai dari satu baris tabel. Nama tes adalah filter untuk `npm test -- <filter>`. Jika dokumentasi berbeda dari implementasi, periksa sumber dan tes terkait lalu perbarui panduan ini.

## Peta tugas

| Tugas | Baca dahulu | Periksa juga | Filter tes |
| --- | --- | --- | --- |
| Aset produksi | `src/modelUrl.ts`, `vite.config.ts` | `scripts/optimize-assets.mjs`, `nginx.conf` | `scripts/check-assets.mjs` saat build |
| Loading dan progres | `src/loading.ts`, `src/components/Loading.tsx` | `src/components/CampusScene.tsx`, `src/components/SceneReady.tsx`, `src/components/Nearby.tsx` | loading.test SceneReady.test |
| Resolusi adaptif | `src/components/CampusScene.tsx` | `src/components/frameBudget.ts` | frameBudget.test |
| Kontrol, joystick, kamera | `src/components/Player.tsx` | `src/components/Interface.tsx`, `src/components/followCamera.ts`, `src/styles.css` | Player.test followCamera.test |
| Waktu kampus dan cahaya | `src/components/dayCycle.ts` | `src/components/MorningLight.tsx`, `src/store/useExperience.ts`, menu jam di Interface | dayCycle.test MorningLight.test useExperience.test |
| Gedung dan stempel | `src/data/locations.ts` | `src/components/CampusBuildings.tsx`, `src/components/passportData.ts`, `src/components/Passport.tsx` | locations.test passportData.test layout.test |
| Jalan, pintu, minimap | `src/data/roadNetwork.ts` | `src/minimap/network.ts` untuk A*, `src/minimap/render.ts` untuk gambar, `src/minimap/Minimap.tsx` untuk input | network.test Minimap.test curvedRoad.test |
| Toko Solo dan penjual | `src/data/soloShops.ts` | `src/components/GlobeDistrict.tsx`, `src/street/Greeting.tsx`, `src/data/treeSites.ts` | layout.test curvedRoad.test dialogue.test |
| Pengemudi ojol | `src/components/CampusLife.tsx` | `public/models/riders/pengemudi-ojol.glb`, pose statis dengan tiga tingkat detail | `scripts/check-assets.mjs` |
| Gerobak dan kendaraan | `src/street/Market.tsx`, `src/street/Vehicles.tsx` | `src/street/StreetTraffic.tsx`, `src/street/routes.ts` | market.test routes.test |
| Bus BST dan kereta | `src/components/CampusLife.tsx`, `src/components/BataraKresna.tsx` | `src/data/roadNetwork.ts`, `src/components/bataraGeometry.ts` | bstSpacing.test bataraGeometry.test |
| Pejalan kaki dan Batik PTI | `src/crowd/routes.ts`, `src/crowd/batikPti.ts` | `src/crowd/Crowd.tsx` mengelola pemakaian ulang model per peran dan varian batik | crowd.test batikPti.test |
| Sapaan NPC | `src/street/dialogue.ts` | `src/street/Greeting.tsx`, `src/street/greeting.css` | dialogue.test QuickChat.test |
| Wisuda dan acara | `src/events/schedule.ts` | `src/events/CampusEvents.tsx`, `src/events/assets.ts` | schedule.test |
| Avatar dan aksesori | `src/avatar/profile.ts`, `src/avatar/parts.ts` | `src/avatar/Editor.tsx`, validasi server di `server/live.mjs` | profile.test |
| Multiplayer dan reaksi | `src/avatar/live.ts`, `src/avatar/Multiplayer.tsx` | `src/avatar/QuickChat.tsx`, `src/avatar/Social.tsx`, `src/minimap/live.ts` | QuickChat.test dan tes server di bawah |
| Total permainan | `server/live.mjs`, `server/menfess.mjs` | `src/avatar/live.ts`, `src/playCount.ts`, `src/main.tsx`, `scripts/seo.mjs`, Interface dan Social | server/live-check.mjs |
| Menfess dan moderasi | `src/menfess/Board.tsx` | `src/menfess/Mading.tsx`, `server/menfess.mjs` | Tes server di bawah |
| Basket dan sepak bola | `src/sports/game.ts` | `src/sports/flight.ts`, `src/sports/SportsScene.tsx`, `src/sports/SportsOverlay.tsx` | src/sports src/minigames |
| Memancing | `src/fishing/game.ts` | `src/fishing/FishingSpot.tsx`, `src/fishing/FishModel.tsx`, `src/fishing/FishingOverlay.tsx` | src/fishing src/minigames |
| Guru Sehari (microteaching) | `src/teaching/scenarios.ts` untuk materi, `src/teaching/game.ts` untuk aturan | `src/teaching/useTeaching.ts`, `src/teaching/TeachingOverlay.tsx`, `src/teaching/Classroom.tsx`, `src/teaching/seating.ts` untuk kalibrasi kursi, `src/teaching/TeachButton.tsx` | src/teaching |
| Penampakan malam Gedung B dan E | `src/mystery/rules.ts` | `src/mystery/Encounters.tsx`, `audio.ts`, `src/street/Greeting.tsx`, `src/photography/missions.ts` | mystery/rules.test, check-assets.mjs |
| Kamera, misi dan album | `src/photography/missions.ts` | `src/photography/Camera.tsx`, `src/photography/PhotoUI.tsx`, `src/photography/album.ts` | photography.test |
| Beranda dan SEO | `scripts/seo.mjs` | `scripts/check-seo.mjs`, [panduan SEO](SEO.md) | npm run build |

## Alur aplikasi dan data

1. `src/main.tsx` mempertahankan beranda statis jika tersedia. Parameter seperti `?main=1` atau `?tujuan=L10` memicu pemuatan game. `src/bootstrap.tsx` memilih moderator (`?moderator`), pratinjau model (`?batch=1` sampai 4), denah geografis (`?map=ums`), atau `src/App.tsx`.
2. `src/components/CampusScene.tsx` menyusun dunia Three.js melalui React Three Fiber. `src/components/Interface.tsx` menangani antarmuka pemain. Untuk perubahan visual, uji adegan dan lapisan kontrol di desktop serta layar sentuh.
3. `src/store/useExperience.ts` menghubungkan aksi dan tampilan lewat Zustand. Fungsi `partialize` menyimpan ID kunjungan, suara, kualitas, tinggi kamera, dan jam di kunci `jelajah-pti-ums-progress-v2`. Tujuan navigasi bersifat sementara. Album foto menggunakan IndexedDB. Pertahankan ID lokasi agar progres dan tautan tujuan tetap berlaku.
4. Vite meneruskan `/api/menfess` dan `/socket.io` ke layanan Node di port 8787. `npm run board` menjalankan keduanya. Menfess memakai SQLite, sedangkan sesi multiplayer berada di memori proses. Gunakan satu replika dan teruskan koneksi WebSocket. Jangan menaruh `BOARD_ADMIN_KEY` di klien.
5. `GET /api/stats` mengembalikan `{"plays": 0}` saat belum ada permainan. Posisi pertama yang valid mencatat ID acak per halaman di `recent_plays`. SQLite menaikkan `game_stats.plays` hanya untuk ID baru. Entri deduplikasi kedaluwarsa setelah 24 jam dan dibersihkan saat pencatatan berikutnya. Total tetap tersimpan pada volume Menfess. Socket.IO mengirim event `plays` ke panel Teman Jelajah. Angka ini mengukur sesi online, bukan jumlah orang unik.

## Optimasi aset produksi

Simpan sumber GLB di `public/models/`. Panggil `modelUrl(id)` tanpa ekstensi, termasuk subfolder bila ada. Vite membuat versi dari isi model, skrip optimasi, dan lockfile. Nginx melayani gzip statis serta menyimpan model berversi dan bundel bernama hash selama setahun. URL model tanpa versi harus divalidasi ulang.

Saat `npm run build`, Meshopt mengompresi geometri dan Sharp mengubah tekstur warna yang sesuai menjadi WebP hingga 1024 piksel. Kandidat GLB hanya dipakai bila ukuran mentah dan gzip sama-sama turun. Pemeriksa memuat model dari `dist/models` dengan decoder Three.js, memeriksa gzip, animasi dan komponen becak. Loader GLTF baru di luar Drei juga harus mendukung Meshopt.

Untuk regresi, cek Network dari cache kosong sampai tombol aktif, lalu masuk permainan dan pastikan permintaan GLB berversi berhasil. Ulangi dengan cache aktif. Uji panel peta, menfess, foto, olahraga dan memancing karena modulnya dimuat saat dibutuhkan.

## Audit loading awal

Buka `?globe=1` pada build produksi dengan cache kosong. Tunggu tombol Mulai Jelajah aktif, lalu jalankan cuplikan ini di konsol browser sebelum bermain. Ulangi pada perangkat dan kondisi jaringan yang sama. Untuk pengukuran ponsel gunakan perangkat fisik. Waktu render Chrome dengan GPU perangkat lunak dapat berbeda jauh.

```js
const stages = performance.getEntriesByType("mark").filter(m => m.name.startsWith("pti-ready-"))
console.table(stages.map(m => ({ tahap: m.name, ms: Math.round(m.startTime) })))
const ready = stages.find(m => m.name === "pti-ready-100")
if (ready) {
  const resources = performance.getEntriesByType("resource").filter(r => r.responseEnd <= ready.startTime)
  console.log({
    bytes: resources.reduce((sum, r) => sum + r.transferSize, 0),
    glb: resources.filter(r => r.name.endsWith(".glb")).length
  })
}
```

Persen menunjukkan tahap yang sudah dicapai. Nilai 100 menunggu render dunia lewat SceneReady. Biarkan collider statis dalam dunia inti. Gunakan Nearby untuk detail visual yang baru diperlukan setelah kamera mendekat dan Suspense lokal agar aset susulan tidak menyembunyikan dunia. Periksa jalur `?main=1` dengan avatar tersimpan dan tanpa avatar. Uji juga navigasi `?tujuan=L10`, putaran globe, interaksi di gerbang, dan perpindahan ke Solo.

## Perubahan yang melibatkan beberapa modul

- **Lokasi baru.** Bedakan tujuan paspor dari dekorasi. Untuk tujuan, cocokkan ID, foto, pintu, pin, dan stempel. Uji rute dari kedua sisi globe, buka informasi di pintu, lalu muat ulang untuk memeriksa stempel. Jalankan build karena generator SEO juga membaca data lokasi. Denah [OpenStreetMap](OSM-UMS.md) memiliki sumber data tersendiri.
- **Posisi aset.** Di `src/worldGeometry.ts`, x dan z adalah panjang busur dalam meter pada globe berjari-jari 35 m. Gunakan `surface(x, z, true)` untuk koordinat lokal Solo atau tambahkan `HALF_CIRCLE` ke z untuk koordinat global, cukup sekali. `shopEntrance` sudah mengembalikan koordinat global. Periksa arah fasad, penjual, dan jarak ke trotoar. Untuk GLB, cocokkan ukuran di `src/data/assetMetrics.ts` dengan `src/components/PolyforkModel.tsx` dan catat sumber di [atribusi](../README.md#atribusi-aset-3d-pihak-ketiga).
- **Dialog.** Sapaan NPC lokal muncul dalam radius 3 m selama 3,5 detik. Quick Chat antarpemain mendapat prioritas. Uji ketika dua NPC dan pemain lain berdekatan, ketika pemain menjauh, serta ketika minigame aktif.
- **Contoh tugas agen.** Untuk mengubah sapaan Warung Madura, cari ID `warung-madura` di data toko. Periksa pemakaian `greeting` di komponen Greeting. Uji dengan `npm test -- dialogue.test` dan dekati penjual di game. Untuk perubahan teks saja, biarkan geometri dan rute tetap.

## Menjalankan dan memeriksa

Gunakan Node.js seri 22 terbaru dan ikuti [instalasi dua terminal](../README.md#menjalankan-proyek). Vite memakai basis `/jelajah/`. Contoh verifikasi dari akar repo, pilih sesuai cakupan perubahan.

```bash
npm test -- dayCycle.test MorningLight.test useExperience.test
node --test server/check.mjs server/live-check.mjs
npm test
npm run build
npm run preview
```

Build menjalankan TypeScript, Vite, optimasi dan pemeriksaan aset, lalu generator dan pemeriksa SEO melalui postbuild. Edit sumber, jangan edit hasil di `dist/`. Untuk pengujian koneksi dan penyimpanan produksi, gunakan [Docker dan Dokploy](../DOKPLOY.md). Image memakai basis `/`, Nginx di port 8080, dan `/data/menfess.sqlite` pada volume persisten. Cek `/healthz`, lalu buka dua sesi peramban terpisah untuk menguji pemain dan reaksi. Health check hanya memeriksa ketersediaan halaman statis.

### Penampakan malam

Jam permainan 19.00 sampai sebelum 05.00. Hadap lantai atas dari depan pada jarak 8–25 unit dari pusat gedung. Satu undian per kunjungan, keluar melewati 27 unit untuk mencoba lagi. Jeda setelah kemunculan 90 detik per gedung. Peluang di Gedung B dan E masing-masing 80% sepanjang malam. Setiap pemain mendapat undian lokal.

`?ghost=pocong` dan `?ghost=kuntilanak` khusus localhost atau loopback memulai permainan dekat gedung pada jam 23 dengan penampakan 15 detik berulang. Gunakan profil uji karena lencana (`pti-night-seen`) dan foto tetap tersimpan. Foto bonus menggunakan `photoSlots`, sedangkan sembilan stempel reguler menggunakan `allSlots`.
