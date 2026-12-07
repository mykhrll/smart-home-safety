const MAX_TEXT_LENGTH = 240;
const VOICE_ID_PATTERN = /^[a-zA-Z0-9_-]{5,80}$/;

function jsonResponse(data, status, corsHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const headers = { Vary: "Origin" };
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Accept";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return { originAllowed: !origin || allowed.includes(origin), headers };
}

async function enforceRateLimit(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const result = await env.TTS_RATE_LIMIT.limit({ key: ip });
  return result.success;
}

export default {
  async fetch(request, env) {
    const { originAllowed, headers } = getCorsHeaders(request, env);
    if (!originAllowed) return jsonResponse({ error: "Origin tidak diizinkan." }, 403, headers);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    const url = new URL(request.url);
    if (url.pathname !== "/safety/api/voices" && url.pathname !== "/safety/api/tts") {
      return jsonResponse({ error: "Endpoint tidak ditemukan." }, 404, headers);
    }
    if (!env.ELEVENLABS_API_KEY) return jsonResponse({ error: "Layanan suara belum dikonfigurasi." }, 503, headers);
    if (!["GET", "POST"].includes(request.method)) return jsonResponse({ error: "Metode tidak didukung." }, 405, headers);

    try {
      if (!(await enforceRateLimit(request, env))) {
        return jsonResponse({ error: "Batas permintaan suara tercapai. Coba lagi sebentar." }, 429, headers);
      }
    } catch {
      return jsonResponse({ error: "Layanan pembatas permintaan belum tersedia." }, 503, headers);
    }

    if (url.pathname === "/safety/api/voices") {
      if (request.method !== "GET") return jsonResponse({ error: "Gunakan GET untuk daftar suara." }, 405, headers);
      const upstream = await fetch("https://api.elevenlabs.io/v1/voices", {
        headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Accept": "application/json" }
      });
      if (!upstream.ok) return jsonResponse({ error: `ElevenLabs merespons HTTP ${upstream.status}.` }, 502, headers);
      const data = await upstream.json();
      return jsonResponse({ voices: Array.isArray(data.voices) ? data.voices : [] }, 200, headers);
    }

    if (request.method !== "POST") return jsonResponse({ error: "Gunakan POST untuk membuat audio." }, 405, headers);
    let input;
    try {
      const raw = await request.text();
      if (raw.length > 4096) return jsonResponse({ error: "Permintaan terlalu besar." }, 413, headers);
      input = JSON.parse(raw);
    } catch {
      return jsonResponse({ error: "Format permintaan tidak valid." }, 400, headers);
    }
    const text = typeof input.text === "string" ? input.text.trim() : "";
    const voiceId = typeof input.voiceId === "string" ? input.voiceId.trim() : "";
    if (!text || text.length > MAX_TEXT_LENGTH || !VOICE_ID_PATTERN.test(voiceId)) {
      return jsonResponse({ error: "Teks atau pilihan suara tidak valid." }, 400, headers);
    }

    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.48, similarity_boost: 0.78, style: 0.12, use_speaker_boost: true }
        })
      }
    );
    if (!upstream.ok) {
      return jsonResponse({ error: `ElevenLabs gagal membuat audio (HTTP ${upstream.status}).` }, 502, headers);
    }
    return new Response(upstream.body, {
      status: 200,
      headers: { ...headers, "Content-Type": "audio/mpeg", "Cache-Control": "no-store" }
    });
  }
};
