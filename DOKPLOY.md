# Jelajah PTI UMS di Dokploy

Gunakan aplikasi berbasis Dockerfile. Cabang ini bisa diterbitkan terpisah dari situs Hostinger. Push ke main masih menjalankan workflow Hostinger.

| Pengaturan | Nilai |
| --- | --- |
| Repositori GitHub | https://github.com/arifsetwn/jelajahptiyuk |
| Cabang | feature/globe-ums-solo |
| Build | Dockerfile |
| Lokasi Dockerfile | ./Dockerfile |
| Konteks build | . |
| Port internal HTTP | 8080 |
| Path domain | / |
| Health check | GET /healthz |

Hubungkan domain atau subdomain yang DNS-nya sudah mengarah ke server Dokploy. Pilih port kontainer 8080 dan aktifkan HTTPS. Jangan menerbitkan port host tambahan. Aplikasi statis ini tidak memerlukan database, volume, rahasia, atau perintah start tambahan.

## Pilihan alamat

Untuk subdomain khusus, gunakan pengaturan bawaan. Untuk pemasangan di subpath /jelajah/, tetapkan argumen build `BASE_PATH=/jelajah/`, pilih path /jelajah/ pada domain dan pertahankan awalan path saat meneruskan permintaan. Bangun ulang setelah mengubah argumen. Perintah npm run build di luar Docker tetap memakai /jelajah/ untuk Hostinger.

## Pemeriksaan lokal

```sh
docker build -t jelajah-pti:dokploy .
docker run --rm -p 127.0.0.1:18080:8080 jelajah-pti:dokploy
```

Buka http://127.0.0.1:18080/ dan pastikan tombol Mulai Jelajah aktif. Periksa minimap, foto di paspor, dan audio. Setelah deploy, ulangi pemeriksaan di domain HTTPS dan periksa bahwa /healthz mengembalikan HTTP 200. Jika domain berubah, progres di penyimpanan lokal browser tetap berada di domain lama.
