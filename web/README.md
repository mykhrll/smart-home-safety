# Smart Home Safety — Kelompok 5

Dashboard web berbahasa Indonesia untuk maket rumah pintar berbasis ESP32 dan Node-RED. Halaman menampilkan model 3D yang dapat diputar, pemantauan sensor, kontrol buzzer, pengumuman suara, serta profil anggota kelompok.

## Menjalankan di GitHub Pages

1. Buka **Settings → Pages** pada repository ini.
2. Pilih **Deploy from a branch**, branch `main`, folder `/(root)`, lalu simpan.
3. Setelah deployment selesai, buka `https://mykhrll.github.io/smart-home-safety/`.

Model 3D dan halaman informasi dapat dilihat tanpa Node-RED. Untuk data sensor dan kontrol perangkat, Node-RED harus berjalan pada laptop yang terhubung ke ESP32.

Suara ElevenLabs pada GitHub Pages memerlukan proxy HTTPS. GitHub Pages tidak menjalankan server backend; jangan menaruh API key ElevenLabs di JavaScript atau repository. Siapkan proxy Cloudflare Worker memakai panduan [`../cloudflare-worker/README.md`](../cloudflare-worker/README.md), lalu isi URL publiknya pada `SMART_HOME_TTS_API_BASE` di `config.js`.

## Menghubungkan ke Node-RED lokal

1. Sambungkan ESP32 dan laptop ke jaringan lokal yang sama dan jalankan Node-RED.
2. Cari alamat IPv4 laptop dengan perintah `ipconfig`.
3. Pada bagian **IP laptop / Node-RED**, masukkan alamat itu lalu tekan **Hubungkan**.
4. Pastikan firewall Windows mengizinkan koneksi ke port Node-RED (default `1880`).

Halaman akan beralih ke server lokal pada alamat yang dimasukkan. Jika alamat berubah saat pindah Wi-Fi, masukkan alamat IPv4 terbaru. Dashboard lokal memerlukan laptop dan Node-RED tetap menyala serta ESP32 terhubung.

## Fitur

- Model maket 3D yang bisa diputar 360° dan diperbesar/diperkecil.
- Kartu pemantauan suhu, kelembapan, gas MQ-2, dan sensor api.
- Kontrol buzzer melalui Node-RED.
- Pengumuman suara Bahasa Indonesia berupa audio neural yang sama di HP dan laptop; tidak bergantung pada voice TTS yang terpasang di perangkat.
- Tema malam, menu cepat, logo Universitas Lampung, dan anggota Kelompok 5.
- Video penjelasan proyek berdurasi sekitar 1 menit 26 detik, dengan narasi Bahasa Indonesia dan subtitle.

Video bisa diputar langsung pada bagian **Video penjelasan** di halaman. Berkas MP4, poster, dan subtitle WebVTT disimpan di `assets/videos/`.

## Pengembangan lokal

Web ini berupa file statis. Untuk menguji integrasi perangkat, sajikan folder ini melalui konfigurasi Node-RED proyek dan buka dashboard lokal dari jaringan laptop.
