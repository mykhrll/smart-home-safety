# Prompt Video Google Flow — Smart Home Safety

## Sasaran

Buat video promosi penjelasan landscape 16:9, durasi akhir sekitar 90–100 detik. Video terdiri dari 12 klip pendek yang akan dirangkai, diberi narasi Bahasa Indonesia dari ElevenLabs, subtitle, dan efek suara saat penyuntingan.

## Prompt utama

~~~text
Create a polished landscape 16:9 animated explainer for a university Smart Home Safety IoT prototype. Use a coherent stylized 3D diorama and clean motion-graphics language, not live action, not photographs, and not a flat slideshow. The miniature open-front home has a white foam-board structure, a grey-and-white checkerboard floor, a rear wall, yellow kitchen cupboards and counter, an extractor hood, a white refrigerator on the right, a small dining table with food and four neat stools in front, three small sensor modules on the wall, a tiny OLED display, and a visible ESP32 board with colorful jumper wires and a buzzer at the back. Keep this same room layout, object scale, colors, and camera geography consistent in every clip.

Visual style: elegant university engineering presentation, friendly and credible, cinematic but clearly illustrative, realistic miniature materials with a refined toy-diorama finish. Deep forest-green studio background, warm ivory highlights, restrained gold and mint accents, soft studio lighting, crisp edges, subtle depth of field, smooth camera movement, clean transitions, gentle animated data paths, small glowing indicators. Show accurate sensor-to-controller-to-dashboard relationships. Keep the device and room as the focus.

Do not generate readable text, labels, logos, watermarks, numbers, subtitles, interface copy, or human dialogue. Leave uncluttered negative space for titles and captions to be added in editing. No people, no hands, no unrelated furniture, no extra sensors, no floating objects, no warped wires, no changing room layout, and no photorealistic backgrounds. Generate a silent visual clip; narration, music, and sound effects will be mixed separately. One continuous, steady camera move per shot. Match the specified action for this clip and end on a composition that can cut smoothly to the next scene.
~~~

## Prompt per klip

Pakai prompt utama sebagai arahan proyek. Untuk setiap klip, pilih video 16:9 dengan durasi 8 detik. Tambahkan satu prompt adegan berikut ke prompt utama.

### 01 — Pembuka maket

~~~text
Begin with a dark forest-green studio. A tiny warm light switches on inside the miniature Smart Home Safety room. The complete diorama gently rises into view, front-facing at a three-quarter angle. Reveal the yellow kitchen, white refrigerator, small dining table, stools, wall sensors, OLED, and ESP32 details together. Finish with a subtle mint glow around the home.
~~~

### 02 — Putaran 360 derajat

~~~text
Show the same complete miniature home. The camera makes one smooth, controlled orbit around it from front-left to front-right, revealing the open room, checkerboard floor, rear sensor wall, and the ESP32 wiring at the back. Keep the house geometry and every object fixed in place. End at a clear three-quarter view.
~~~

### 03 — Area dapur

~~~text
Move closer to the kitchen wall. Glide past the yellow upper cupboards and extractor hood, then the counter and lower cabinets, finishing with the refrigerator on the right. The camera movement is slow and precise. Use restrained gold edge lighting to guide attention across the layout.
~~~

### 04 — Ruang makan

~~~text
Track across the front of the miniature room. Show the small dining table with food resting firmly on its surface and four evenly spaced stools aligned neatly around it. Nothing floats or changes shape. End with a gentle pullback that restores the full room context.
~~~

### 05 — Tiga sensor

~~~text
Focus on the three small sensor modules attached to the rear wall. Each module lights up in sequence, left to right. Thin mint data pulses travel from the sensors toward the ESP32 board. Preserve the compact physical scale and visible mounting positions.
~~~

### 06 — Suhu dan kelembapan

~~~text
Show a clean illustrative close-up of the DHT22 sensor mounted on the miniature wall. A soft temperature-wave and humidity droplet animation appear as abstract icons only, with no letters or numbers. A small green signal pulse travels toward the controller.
~~~

### 07 — Gas dan api

~~~text
Show the MQ-2 gas sensor and flame sensor as two separate mounted modules. A faint amber gas-wave approaches the MQ-2; a tiny distant flame icon activates the flame sensor. The signal turns into a clear red alert pulse traveling toward the ESP32. Do not depict a real fire in the room.
~~~

### 08 — ESP32 dan rangkaian

~~~text
Orbit close to the rear of the foam-board house, revealing the ESP32 board, colorful jumper wires, OLED connections, and small buzzer. The ESP32 indicator glows mint. Animate one light pulse through the wires to suggest that the controller is processing sensor readings.
~~~

### 09 — Jalur data ke Node-RED

~~~text
Show an elegant three-dimensional data-flow visualization: sensor modules in the miniature house, then the ESP32, then a USB cable connection to a laptop running a generic node-flow dashboard, then a phone on the same local Wi-Fi. Use clear moving light pulses and simple device silhouettes. No readable interface text, no brand marks.
~~~

### 10 — Dashboard pemantauan

~~~text
Push in toward a laptop and phone displaying a clean generic monitoring dashboard. Four abstract cards represent temperature, humidity, gas level, and flame status through icons, simple graph lines, and colored indicators only. The screen updates smoothly from green normal status to a brief amber warning and returns to green.
~~~

### 11 — Alarm dan kendali

~~~text
Show the miniature buzzer responding to a sensor alert. A gentle warning pulse becomes a stronger red safety alert, then a hand-free interface illustration changes from automatic mode to manual continuous buzzer mode. Include soft sound-wave graphics as visual elements only; create no spoken voice.
~~~

### 12 — Penutup proyek

~~~text
Pull back to the complete miniature home in a warm, confident hero composition. The camera completes a small final orbit and settles on the same three-quarter front view from the opening. Leave spacious clean negative space along the upper area for real university and project logos, and along the lower area for the team credits to be added in editing. End with a soft mint light and a calm fade.
~~~

## Narasi untuk ElevenLabs

Gunakan Bahasa Indonesia, suara perempuan dewasa muda yang terdengar fasih dan akrab, seperti presenter yang menjelaskan proyek kepada teman sekelas. Hangat, jelas, antusias secukupnya, tempo sedang, intonasi alami, jeda singkat antarkalimat. Hindari suara penyiar berita, intonasi robotik, aksen bahasa Inggris, atau emosi berlebihan. Pilih model multilingual berkualitas tinggi dan suara yang beraksen Bahasa Indonesia.

~~~text
Halo! Kami dari Kelompok Lima. Ini Smart Home Safety, maket rumah pintar yang dirancang untuk membantu memantau keamanan ruangan.

Yuk, kita lihat dari dekat. Pada maket ini ada area dapur, lemari, kulkas, dan ruang makan. Modelnya bisa dilihat dari berbagai sisi, termasuk rangkaian yang berada di bagian belakang.

Tiga sensor membantu membaca kondisi sekitar. DHT dua puluh dua mengukur suhu dan kelembapan. MQ dua mendeteksi perubahan gas. Sementara itu, sensor api memberi sinyal saat mendeteksi nyala.

Semua pembacaan diproses oleh ESP tiga puluh dua. Ringkasannya dapat ditampilkan pada layar OLED, dan buzzer memberi respons langsung ketika sistem mendeteksi kondisi yang perlu diperhatikan.

ESP tiga puluh dua terhubung ke laptop melalui USB serial. Node-RED menerima data tersebut dan menyajikannya pada dashboard. Selama ponsel berada di jaringan Wi-Fi yang sama, halaman pemantauan juga bisa dibuka dari ponsel.

Dalam satu tampilan, pengguna dapat melihat suhu, kelembapan, nilai gas, dan status sensor api. Status berubah sesuai data yang masuk. Saat kondisi berbahaya terdeteksi, sistem memberi alarm.

Buzzer dapat bekerja otomatis mengikuti sensor, atau dinyalakan terus melalui kontrol. Asisten suara Bahasa Indonesia juga membantu menyampaikan perubahan kondisi dengan lebih jelas.

Itulah Smart Home Safety, proyek Internet of Things dari Kelompok Lima, Universitas Lampung. Terima kasih sudah menyimak!
~~~

## Efek suara saat penyuntingan

- Pembuka: bunyi daya aktif yang lembut dan whoosh singkat saat maket muncul.
- Putaran maket: whoosh stereo halus mengikuti orbit kamera.
- Sensor: tiga bunyi indikator yang pendek dan lembut; jangan terasa seperti alarm darurat.
- Alur data: bunyi klik digital kecil saat sinyal melewati ESP32, laptop, dan ponsel.
- Dashboard: bunyi konfirmasi ringan ketika status berubah.
- Peringatan: buzzer pendek dan jelas hanya pada adegan alarm; redam agar tidak menutupi narasi.
- Penutup: nada resolusi hangat dan fade-out pendek.

Narasi harus paling jelas. Musik latar instrumental elektronik yang tenang boleh dipakai sangat pelan. Jangan menambahkan dialog sintetis dari Flow karena narasi utama berasal dari ElevenLabs.
