// Dashboard normalnya dilayani Node-RED pada origin yang sama.
// Jika web dipasang di hosting terpisah, isi dengan origin Node-RED HTTPS dan aktifkan CORS di Node-RED.
window.SMART_HOME_API_BASE = window.SMART_HOME_API_BASE || "";
// Set to the public Cloudflare Worker URL after deployment; this URL is not a secret.
window.SMART_HOME_TTS_API_BASE = window.SMART_HOME_TTS_API_BASE || "https://smart-home-safety-tts.muhamad-khoirul-ramadhan.workers.dev";
