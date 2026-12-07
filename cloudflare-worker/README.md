# Proxy TTS aman untuk GitHub Pages

Worker ini meneruskan daftar voice dan permintaan teks ke ElevenLabs. API key hanya tersimpan sebagai Cloudflare Worker secret; key tidak dikirim ke browser dan tidak masuk ke repository.

## Siapkan dan deploy

1. Masuk atau buat akun Cloudflare, lalu otorisasi Wrangler dari folder proyek:

   ```powershell
   npx --yes wrangler@4.157.0 login
   ```

2. API key ElevenLabs sudah disimpan di Windows sebagai `ELEVENLABS_API_KEY`. Jalankan skrip deploy:

   ```powershell
   .\cloudflare-worker\Deploy-Worker.ps1
   ```

   Skrip membaca key dari environment User Windows dan mengirimkannya langsung ke Cloudflare sebagai secret. Key tidak ditampilkan dan tidak ditulis ke berkas.

3. Salin URL `workers.dev` yang ditampilkan Wrangler. Isi URL itu pada `window.SMART_HOME_TTS_API_BASE` di `config.js` dan `web/config.js`, misalnya `https://smart-home-safety-tts.<subdomain-akun>.workers.dev`. URL ini bukan rahasia.
4. Commit dan push perubahan `config.js` agar GitHub Pages memakai proxy. Node-RED lokal tetap dapat melayani dashboard LAN.

## Proteksi yang diterapkan

- Hanya origin `https://mykhrll.github.io` yang mendapat izin CORS; daftar ini dapat diubah pada `ALLOWED_ORIGINS` di `wrangler.toml`.
- Batas 12 permintaan per menit per alamat IP di tiap lokasi Cloudflare. Rate limit Cloudflare bersifat perkiraan dan dapat terlampaui sebentar saat penghitung tersebar antar lokasi.
- Panjang teks maksimal 240 karakter, body maksimal 4 KB, dan voice ID divalidasi.
- Model serta format audio ditentukan di Worker; browser tidak bisa memilih endpoint lain.
- Untuk mengganti key, perbarui secret Worker dengan `wrangler secret put ELEVENLABS_API_KEY`. Jangan pernah memasukkan key ke `config.js`.
