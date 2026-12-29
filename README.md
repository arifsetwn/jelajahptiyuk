# Jelajah PTI-UMS

MVP website eksplorasi kampus 3D untuk promosi Program Studi Pendidikan Teknik Informatika Universitas Muhammadiyah Surakarta.

![Banner Jelajah PTI UMS](./public/promo/jelajah-pti-ums-footer.png)

## Informasi Website

- Website: <https://ptiums.id/jelajah/>
- Repositori: <https://github.com/arifsetwn/jelajahptiyuk>
- Panduan kontribusi: [cara_kontribusi.md](./cara_kontribusi.md)
- Panduan deployment Docker dan Dokploy tersedia di [DOKPLOY.md](./DOKPLOY.md).


## Tech Stack

- **Framework**: React with Vite (TypeScript)
- **3D Engine**: Three.js via @react-three/fiber and @react-three/drei
- **Physics**: @react-three/rapier
- **State Management**: Zustand
- **Styling**: Tailwind CSS (via @tailwindcss/vite) and custom CSS
- **Testing**: Vitest & jsdom
- **Build Tool**: Vite


## Fitur

- Diorama kampus low-poly yang dibuat secara procedural tanpa Blender.
- Lima belas lokasi: lima ruang PTI/FKIP dan sepuluh landmark UMS.
- Karakter yang dapat dikendalikan dengan keyboard atau tombol arah sentuh.
- Kamera follow dan overview.
- Collision karakter dengan gedung.
- Penanda lokasi dan pop-up informasi.
- Peta skematik dan progres kunjungan.
- Mini game mancing, basket, dan mini soccer dengan rekor lokal.
- Penyimpanan progres serta preferensi di browser.
- Mode grafis ringan dan detail.
- Tampilan responsif untuk desktop dan mobile.
- Fallback HTML untuk perangkat tanpa WebGL.
- CTA akhir menuju website PTI UMS.

## Menjalankan proyek

Persyaratan: Node.js versi yang didukung oleh Vite dan npm.

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite.

## Build produksi

```bash
npm run build
npm run preview
```

Hasil build tersedia di direktori `dist`.

## Pengujian

```bash
npm test
```

## Kontrol

- `WASD` atau tombol panah: berjalan.
- `E` atau `Space`: membuka informasi lokasi terdekat.
- `E` di tepi lapangan: mulai mini game basket atau mini soccer.
- `M`: membuka atau menutup peta.
- Tombol arah pada layar: kontrol mobile.

## Aset promosi

### Media sosial

<img src="./public/promo/jelajah-pti-ums-instagram.png" alt="Poster media sosial Jelajah PTI UMS" width="480" />

### Sidebar blog

<img src="./public/promo/jelajah-pti-ums-sidebar.png" alt="Banner sidebar blog Jelajah PTI UMS" width="300" />

### Footer website

![Banner footer website Jelajah PTI UMS](./public/promo/jelajah-pti-ums-footer.png)

## Struktur utama

```text
src/
├── components/
│   ├── CampusBuildings.tsx
│   ├── CampusScene.tsx
│   ├── Interface.tsx
│   └── Player.tsx
├── data/
│   └── locations.ts
├── store/
│   └── useExperience.ts
├── App.tsx
├── styles.css
└── types.ts
```


## Mini game mancing

Dekati penanda **Spot mancing** di dermaga Kantin Tepi Danau. Tekan **E** atau tombol **Mancing**, lalu **Lempar umpan**. Setelah ikan menyambar, tekan **Space** atau **Tarik!** ketika garis berada dalam zona hijau. Ikan kemudian ditarik dari danau menuju pemancing; progress penarikan selesai sebelum hasil tangkapan ditampilkan. Tombol **Selesai** atau **Escape** mengembalikan karakter ke posisi sebelum mancing.

Koleksi berisi nila, mujair, lele, patin, dan gurame, dengan jumlah tangkapan dan rekor panjang. Data tersimpan lokal di browser (`jelajah-pti-fishing-v1`), terpisah dari progres kunjungan. Data tidak tersinkron antarperangkat. Jika penyimpanan browser tidak tersedia, koleksi hanya bertahan selama sesi. Ukuran ikan adalah atribut permainan.

Membuka peta/panduan mengakhiri sesi; berpindah tab membatalkan percobaan tanpa penalti. Suara sambaran dan hasil mengikuti tombol sound. Implementasi berada di `src/fishing/`; tidak memerlukan backend atau perubahan konfigurasi hosting `/jelajah/`.

## Mini game basket dan mini soccer

Dekati tepi lapangan basket atau mini soccer, lalu tekan **E** atau tombol **Main**. Setiap sesi berisi lima percobaan. Pada basket, tekan **Siap lempar** lalu **Space** atau **Lempar!** saat indikator berada di zona hijau. Pada mini soccer, pilih arah **Kiri**, **Tengah**, atau **Kanan**, tekan **Siap tendang**, lalu **Space** atau **Tendang!** pada zona hijau sambil memperhatikan gerak kiper. Pemain mobile memakai tombol yang sama di layar.

Basket memberi dua poin per bola masuk (maksimal 10), sedangkan mini soccer memberi satu poin per gol (maksimal 5). Medali dan rekor terbaik disimpan di browser dengan kunci `jelajah-pti-sports-v1`, terpisah dari progres kunjungan dan koleksi ikan. Jika penyimpanan gagal, hasil tetap tersedia selama sesi. **Escape** atau tombol tutup mengakhiri sesi; membuka peta/panduan juga mengembalikan kontrol karakter. Implementasi berada di `src/sports/` dan tidak memerlukan backend.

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

## NPC UMS dan Solo

Karakter dari Polyfork ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Mesh dan material digabung, warna dioptimalkan dan klip animasi ditambahkan melalui `scripts/prepare-crowd.mjs`. Animasi tambahan dari Quaternius Universal Animation Library (CC0) melalui [Polyfork](https://polyfork.dev/cdn/anim-index.json).

[student-with-backpack-65d2b4](https://polyfork.dev/asset/student-with-backpack-65d2b4), [student-in-a-hoodie-7c8223](https://polyfork.dev/asset/student-in-a-hoodie-7c8223), [cairo-woman-in-a-headscarf-base](https://polyfork.dev/asset/cairo-woman-in-a-headscarf-base), [school-teacher-8b8bfc](https://polyfork.dev/asset/school-teacher-8b8bfc), [civic-security-officer-30b6fb](https://polyfork.dev/asset/civic-security-officer-30b6fb), [hospital-nurse-base](https://polyfork.dev/asset/hospital-nurse-base), [man-walking-base](https://polyfork.dev/asset/man-walking-base), [tourist-with-a-backpack-base](https://polyfork.dev/asset/tourist-with-a-backpack-base), [woman-with-shopping-bag-base](https://polyfork.dev/asset/woman-with-shopping-bag-base), [street-vendor-base](https://polyfork.dev/asset/street-vendor-base), [riverside-jogger-base](https://polyfork.dev/asset/riverside-jogger-base), [student-with-a-backpack-base](https://polyfork.dev/asset/student-with-a-backpack-base)
