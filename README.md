# Smart Home Safety — Kelompok 5

Folder ini adalah satu-satunya folder proyek aktif. Sistem berjalan lewat ESP32 USB serial dan Node-RED di laptop; firmware ESP32 saat ini tidak memakai Wi-Fi atau Blynk.

## Struktur

- `src/main.cpp` — firmware utama untuk PlatformIO; sumber kode utama.
- `arduino/kelompok5_iot/kelompok5_iot.ino` — salinan sketch untuk Arduino IDE.
- `platformio.ini` — konfigurasi board ESP32 Dev Module dan pustaka.
- `nodered_data/flows.json` — flow dashboard, pembacaan serial, dan kontrol buzzer.
- `nodered_data/settings.js` — pengaturan Node-RED; dashboard menerima koneksi jaringan, editor hanya dari laptop.
- `nodered_runtime/` — instalasi runtime Node-RED.
- `start_nodered.bat` — menjalankan Node-RED.

Jika firmware diubah, perbarui kedua file kode (`src/main.cpp` dan sketch Arduino IDE) agar tetap sama.

## Pin dan ambang firmware

| Fungsi | Pin ESP32 |
|---|---:|
| MQ-2 analog | GPIO 34 |
| DHT22 | GPIO 15 |
| Flame (aktif LOW) | GPIO 27 |
| Buzzer aktif | GPIO 25 |
| OLED SDA / SCL | GPIO 21 / GPIO 22 |

- Suhu waspada: 33°C; suhu bahaya: 35°C.
- MQ-2 mulai waspada pada ADC 300; pemicu bahaya juga memakai ambang/kenaikan relatif yang ada di firmware.
- Mode otomatis membunyikan buzzer saat kondisi sensor menuntut alarm. Tombol **Buzzer menyala terus** di dashboard memaksa bunyi sampai dipilih **Mode otomatis**.

Pastikan keluaran analog MQ-2 tidak pernah melebihi 3,3 V pada GPIO34. Jika modul MQ-2 diberi 5 V, gunakan pembagi tegangan yang sesuai.

## Menjalankan dashboard

1. Sambungkan ESP32 ke laptop lewat USB dan pastikan portnya COM3.
2. Tutup Serial Monitor Arduino IDE; COM3 hanya bisa dibuka satu program pada satu waktu.
3. Untuk instalasi baru, jalankan `npm install` sekali di masing-masing folder `nodered_runtime` dan `nodered_data`.
4. Jalankan `start_nodered.bat` dan biarkan Node-RED tetap berjalan.
5. Di laptop buka `http://127.0.0.1:1880/dashboard/` untuk dashboard web Kelompok 5.
Suara peringatan ElevenLabs diputar dari klip MP3 lokal di `assets/audio/`, jadi website tidak meminta API key dan tidak memakai kuota lagi saat klip diputar.

6. Di HP yang tersambung ke Wi-Fi yang sama, buka `http://ALAMAT-IP-LAPTOP:1880/dashboard/`. Cari alamat IPv4 laptop dengan `ipconfig`; alamat dapat berubah ketika pindah jaringan.

Agar HP dapat terhubung, Windows Firewall harus mengizinkan Node-RED pada jaringan lokal. Jika Windows menolak akses, jalankan PowerShell sebagai Administrator pada jaringan yang dipercaya, lalu buat aturan terbatas ke subnet lokal:

```powershell
New-NetFirewallRule -DisplayName "Smart Home Node-RED LAN" -Direction Inbound -Action Allow -Profile Any -Protocol TCP -LocalPort 1880 -RemoteAddress LocalSubnet -Program "C:\Program Files\nodejs\node.exe"
```

Laptop harus tetap menyala, Node-RED berjalan, dan ESP32 tetap tersambung USB ke laptop agar data sensor dan kontrol tersedia. Jika ESP32 hanya diberi daya dari powerbank, dashboard Node-RED di laptop tidak menerima datanya.

Dashboard web, logo IoT, aset proyek, panduan GitHub Pages, model 3D interaktif, dan TTS ada di folder [`web`](web/README.md). Node-RED menyajikan file statis dari folder tersebut di `/dashboard/`; setelah pengaturan `nodered_data/settings.js` berubah, mulai ulang Node-RED.

## Suara peringatan

Klip suara berbahasa Indonesia dibuat dengan ElevenLabs dan disimpan di `assets/audio/`. Browser mengunduh klip tersebut dari situs yang sama; pilihan ini kompatibel dengan GitHub Pages dan ponsel tanpa mengekspos API key. Untuk mengganti narasi, ekspor ulang MP3 lalu perbarui nama file yang dipetakan di `app.js` dan `web/app.js`.

## Notifikasi WhatsApp

Bagian **Notifikasi keamanan** di dashboard menerima nomor WhatsApp Indonesia dalam format 08... atau +62.... Tiap penerima harus menyetujui notifikasi. Nomor disimpan di Node-RED lokal dan dapat dihapus melalui dashboard. Pesan dikirim saat status berubah ke WASPADA, BAHAYA, DHT ERROR, atau pulih ke NORMAL.

Pengiriman memakai API Fonnte. Hubungkan nomor pengirim melalui dashboard Fonnte dengan memindai QR WhatsApp pada menu perangkat. Buat token API dari perangkat yang terhubung; token memberi kemampuan untuk mengirim pesan dari akun tersebut, jadi jangan kirim atau simpan token di berkas website, flows.json, maupun GitHub.

Untuk memasukkan token tanpa menaruhnya di riwayat perintah, jalankan set_fonnte_token.ps1 dari PowerShell di folder proyek. Skrip meminta token secara tersembunyi dan menyimpannya sebagai variabel lingkungan User Windows FONNTE_API_TOKEN. Setelah itu tutup Node-RED yang sedang berjalan lalu jalankan start_nodered.bat kembali. Nomor penerima yang diisi pada dashboard akan digunakan untuk pesan notifikasi.

Fonnte mengandalkan perangkat WhatsApp yang terhubung dan sesi dapat terputus. Dokumentasi Fonnte juga menyebut perangkat dapat terkena pemblokiran; pertimbangkan menguji dengan nomor khusus terlebih dahulu sebelum memakai nomor bisnis utama. Pengiriman hanya aktif jika perangkat Fonnte tersambung, token valid, penerima terdaftar, dan Node-RED berjalan.

## Unggah firmware

Hentikan Node-RED terlebih dahulu agar COM3 bebas, lalu unggah firmware dari PlatformIO atau buka sketch di `arduino/kelompok5_iot/` pada Arduino IDE. Setelah upload, jalankan kembali `start_nodered.bat`.

## Website dan video penjelasan

- `index.html` adalah situs utama untuk GitHub Pages.
- `web/` adalah salinan situs yang disajikan Node-RED pada `/dashboard/`.
- Video penjelasan landscape 16:9 berdurasi sekitar 1 menit 26 detik berada di `assets/videos/video-penjelasan-smart-home-safety.mp4`; subtitle tersedia sebagai berkas VTT.
- Prompt yang dipakai untuk membuat klip konsep di Google Flow tersimpan di `docs/google-flow-video-prompt.md`.
- Repository GitHub: https://github.com/mykhrll/smart-home-safety
- GitHub Pages: https://mykhrll.github.io/smart-home-safety/

Setelah mengubah website, salin aset yang berubah dari root ke folder `web/` agar versi Node-RED juga ikut diperbarui.
