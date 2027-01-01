# Jelajah PTI UMS di Dokploy

Gunakan cabang `main` untuk produksi. GitHub Actions menjalankan tes dan build Docker. Dokploy menangani deployment dari GitHub. Jika aplikasi sudah terhubung ke cabang fitur, ubah sumbernya ke `main`.

| Pengaturan | Nilai |
| --- | --- |
| Repositori GitHub | https://github.com/arifsetwn/jelajahptiyuk |
| Cabang | main |
| Build | Dockerfile |
| Lokasi Dockerfile | ./Dockerfile |
| Konteks build | . |
| Port internal HTTP | 8080 |
| Path domain | / |
| Health check | GET /healthz |

Hubungkan domain atau subdomain yang DNS-nya sudah mengarah ke server Dokploy. Pilih port kontainer 8080 dan aktifkan HTTPS. Jangan menerbitkan port host tambahan. Nginx meneruskan permintaan ke API Menfess di loopback port 8787 dalam kontainer yang sama.

## Mengaktifkan Menfess

1. Jalankan **satu replika**. Pasang volume persisten bernama `pti-menfess` ke `/data` sebelum deployment pertama. Pastikan pengguna nginx dapat menulis ke sana.
2. Atur variabel runtime `BOARD_ADMIN_KEY` dengan nilai acak minimal 24 karakter, misalnya hasil `openssl rand -hex 32`. Simpan di pengelola rahasia. Hindari awalan VITE dan jangan masukkan kunci ke URL. Set `COOKIE_SECURE=1` untuk HTTPS.
3. Buka `/?moderator` di domain gim dan masukkan kunci. Tanpa kunci, moderator tidak dapat menerbitkan kiriman. Periksa antrean dan laporan secara berkala. Tolak data pribadi, perundungan, dan spam. Pemblokiran hanya berlaku untuk sesi tersebut.
4. Kirim dari satu peramban, setujui lewat panel, dan cek dari peramban kedua. Pastikan pesan bertahan setelah redeploy. Jika reverse proxy menyatukan alamat IP, batas jaringan juga berlaku bersama untuk semua pengguna proxy.
5. Cadangkan SQLite dengan fasilitas backup SQLite atau hentikan aplikasi sebelum menyalin seluruh volume termasuk WAL. Uji pemulihan pada volume lain. Pesan berumur 30 hari dihapus saat permintaan berikutnya. Atur retensi cadangan secara terpisah.

## Pilihan alamat

Untuk subdomain khusus, gunakan pengaturan bawaan. Untuk pemasangan di subpath /jelajah/, tetapkan argumen build `BASE_PATH=/jelajah/`, pilih path /jelajah/ pada domain dan pertahankan awalan path saat meneruskan permintaan. Bangun ulang setelah mengubah argumen.

## Pemeriksaan lokal

```sh
docker build -t jelajah-pti:dokploy .
docker run --rm -p 127.0.0.1:18080:8080 jelajah-pti:dokploy
```

Buka http://127.0.0.1:18080/ dan pastikan tombol Mulai Jelajah aktif. Periksa minimap, foto di paspor, dan audio. Setelah deploy, ulangi pemeriksaan di domain HTTPS dan periksa bahwa /healthz mengembalikan HTTP 200. Jika domain berubah, progres di penyimpanan lokal browser tetap berada di domain lama.
