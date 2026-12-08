import { initRoomModel } from "./model3d.js";

(() => {
  "use strict";

  const API_BASE = String(window.SMART_HOME_API_BASE || "").replace(/\/$/, "");
  const STATUS_URL = `${API_BASE}/safety/api/status`;
  const COMMAND_URL = `${API_BASE}/safety/api/command`;
  const WHATSAPP_URL = `${API_BASE}/safety/api/whatsapp/subscribers`;
  const $ = (id) => document.getElementById(id);
  const state = { status: null, lastSpokenStatus: null, suppressAnnouncementsUntil: 0, voiceEnabled: false, voiceAudio: null, alarmEnabled: localStorage.getItem("shs-alarm-enabled") !== "false", forceBuzzer: false, pending: false, connectionReady: false, pollingTimer: null };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  function setupThemeToggle() {
    const button = $("theme-toggle");
    const prefersNight = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const storedTheme = localStorage.getItem("shs-theme");
    const applyTheme = (isDark) => {
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("aria-label", isDark ? "Aktifkan tema siang" : "Aktifkan tema malam");
      button.querySelector("span").textContent = isDark ? "☀" : "☾";
      button.querySelector("b").textContent = isDark ? "Tema siang" : "Tema malam";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#0b1715" : "#f4f1e8");
    };
    applyTheme(storedTheme ? storedTheme === "dark" : Boolean(prefersNight));
    button.addEventListener("click", () => {
      const isDark = document.documentElement.dataset.theme !== "dark";
      localStorage.setItem("shs-theme", isDark ? "dark" : "light");
      applyTheme(isDark);
    });
  }

  function setupQuickMenu() {
    const button = $("menu-toggle");
    const menu = $("quick-menu");
    const closeMenu = () => {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Buka menu");
    };
    button.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    });
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) closeMenu();
    });
  }

  const numberOrNull = (value) => value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
  const showValue = (value, digits = 0) => value === null ? "--" : Number(value).toFixed(digits);

  function setConnection(online, text) {
    const pill = $("connection-pill");
    pill.dataset.state = online ? "online" : "offline";
    $("connection-text").textContent = text;
  }

  function stateForTemperature(temp, status) {
    if (temp === null) return "nodata";
    if (temp >= 35) return "danger";
    if (temp >= 33) return "warning";
    return "normal";
  }

  function setMetricCard(id, cardId, cardState) {
    $(id).textContent = cardState === "nodata" ? "—" : cardState.toUpperCase();
    $(cardId).dataset.state = cardState === "nodata" ? "neutral" : cardState;
  }

  function updateSensorNodes(data) {
    const tempState = stateForTemperature(data.temperature, data.status);
    const gasRise = data.gas === null || data.baseline === null ? 0 : Math.max(0, data.gas - data.baseline);
    const gasState = data.gas === null ? "offline" : data.gas >= 2200 || gasRise >= 450 ? "danger" : data.gas >= 300 || gasRise >= 150 ? "warning" : "normal";
    const flameState = data.flame === true ? "danger" : data.flame === false ? "normal" : "offline";
    window.smartHomeModel?.setSensorStates({
      temp: tempState === "nodata" ? "offline" : tempState,
      gas: gasState,
      flame: flameState
    });
    $("art-status").dataset.status = data.status === "BAHAYA" ? "danger" : data.status === "WASPADA" ? "warning" : data.status === "NORMAL" ? "normal" : "waiting";
  }

  function statusDescription(data) {
    if (!data.online) return "Belum menerima data baru. Periksa kabel USB dan koneksi serial Node-RED.";
    if (data.status === "BAHAYA") {
      if (data.flame) return "Sensor api mendeteksi nyala. Segera periksa area prototipe.";
      if (data.temperature !== null && data.temperature >= 35) return "Suhu mencapai ambang bahaya 35°C.";
      return "Pembacaan sensor mencapai ambang bahaya. Periksa gas dan lingkungan.";
    }
    if (data.status === "WASPADA") {
      if (data.flame) return "Sensor api memberi peringatan. Periksa sensor dan area sekitar.";
      if (data.temperature !== null && data.temperature >= 33) return "Suhu melewati ambang waspada 33°C.";
      return "Pembacaan gas meningkat. Periksa kondisi udara di sekitar sensor.";
    }
    if (data.status === "DHT ERROR") return "Sensor DHT22 belum memberikan pembacaan suhu dan kelembapan yang valid.";
    return "Suhu, gas, dan sensor api berada pada kondisi normal.";
  }

  function applyStatus(raw) {
    const data = {
      online: Boolean(raw.online),
      gas: numberOrNull(raw.gas),
      baseline: numberOrNull(raw.baseline),
      temperature: numberOrNull(raw.temperature),
      humidity: numberOrNull(raw.humidity),
      flame: typeof raw.flame === "boolean" ? raw.flame : null,
      status: String(raw.status || "MENUNGGU DATA").toUpperCase(),
      forceBuzzer: Boolean(raw.forceBuzzer)
    };
    state.status = data;
    setConnection(data.online, data.online ? "ESP32 terhubung" : "Menunggu ESP32");

    $("temperature-value").textContent = showValue(data.temperature, 1);
    $("humidity-value").textContent = showValue(data.humidity, 0);
    $("gas-value").textContent = showValue(data.gas, 0);
    $("hero-temperature").textContent = data.temperature === null ? "--.-°" : `${showValue(data.temperature, 1)}°`;
    $("hero-gas").innerHTML = data.gas === null ? "---- <small>ADC</small>" : `${showValue(data.gas)} <small>ADC</small>`;
    $("hero-temp-state").textContent = data.temperature === null ? "Menunggu sensor" : data.temperature >= 35 ? "Bahaya · ≥35°C" : data.temperature >= 33 ? "Waspada · ≥33°C" : "Dalam batas normal";
    const gasRise = data.gas === null || data.baseline === null ? 0 : Math.max(0, data.gas - data.baseline);
    const gasDanger = data.gas !== null && (data.gas >= 2200 || gasRise >= 450);
    const gasWarning = data.gas !== null && (data.gas >= 300 || gasRise >= 150);
    $("hero-gas-state").textContent = data.gas === null ? "Menunggu sensor" : gasDanger ? "Bahaya gas" : gasWarning ? "Waspada gas" : "Stabil";

    const tempState = stateForTemperature(data.temperature, data.status);
    setMetricCard("temp-state", "temperature-card", tempState);
    setMetricCard("humidity-state", "humidity-card", data.humidity === null ? "nodata" : "normal");
    const gasState = data.gas === null ? "nodata" : gasDanger ? "danger" : gasWarning ? "warning" : "normal";
    setMetricCard("gas-state", "gas-card", gasState);
    setMetricCard("flame-state", "flame-card", data.flame === null ? "nodata" : data.flame ? "danger" : "normal");
    $("flame-value").textContent = data.flame === null ? "Menunggu" : data.flame ? "Api terdeteksi" : "Tidak terdeteksi";
    $("flame-foot").textContent = data.flame ? "Periksa sumber nyala sekarang" : "Sensor inframerah siap";

    const gasPercent = data.gas === null ? 0 : clamp(data.gas / 4095 * 100, 0, 100);
    $("gas-fill").style.width = `${gasPercent}%`;
    $("status-value").textContent = data.status;
    $("art-status-text").textContent = data.status;
    $("status-description").textContent = statusDescription(data);
    const bannerStatus = !data.online ? "offline" : data.status === "BAHAYA" ? "danger" : data.status === "WASPADA" ? "warning" : data.status === "NORMAL" ? "normal" : "waiting";
    $("status-banner").dataset.status = bannerStatus;
    $("status-icon").textContent = bannerStatus === "danger" ? "!" : bannerStatus === "warning" ? "△" : bannerStatus === "normal" ? "✓" : "✦";
    $("status-time").textContent = data.online ? new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—";
    $("updated-text").textContent = data.online ? `Data diperbarui ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "Menunggu pembacaan ESP32";
    state.forceBuzzer = data.forceBuzzer;
    $("force-on").classList.toggle("is-active", data.forceBuzzer);
    $("force-off").classList.toggle("is-active", !data.forceBuzzer);
    $("buzzer-mode-text").textContent = data.forceBuzzer ? "Buzzer dipaksa menyala terus." : "Buzzer mengikuti keadaan sensor.";
    updateSensorNodes(data);
    announceTransition(data);
  }

  async function refresh() {
    try {
      const response = await fetch(STATUS_URL, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      applyStatus(await response.json());
      if (state.connectionReady) {
        $("server-feedback").textContent = `Node-RED terhubung: ${window.location.hostname}`;
        $("server-feedback").dataset.state = "ok";
      }
    } catch (error) {
      setConnection(false, "Node-RED tidak terjangkau");
      if (state.connectionReady) {
        $("server-feedback").textContent = "Node-RED tidak merespons. Periksa IP dan pastikan Node-RED aktif.";
        $("server-feedback").dataset.state = "error";
      }
      if (state.status) applyStatus({ ...state.status, online: false });
      $("command-feedback").textContent = "Pastikan Node-RED berjalan di laptop.";
    }
  }

  async function sendCommand(command, feedback = "Perintah diterima Node-RED.") {
    if (!state.connectionReady) {
      $("command-feedback").textContent = "Masukkan IP laptop dan tekan Hubungkan terlebih dahulu.";
      return;
    }
    if (state.pending) return;
    state.pending = true;
    $("command-feedback").textContent = "Mengirim perintah…";
    try {
      const response = await fetch(COMMAND_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(command) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `HTTP ${response.status}`);
      $("command-feedback").textContent = feedback;
      await refresh();
    } catch (error) {
      $("command-feedback").textContent = `Gagal mengirim perintah: ${error.message}`;
    } finally {
      state.pending = false;
    }
  }

  function setupWhatsApp() {
    const form = $("whatsapp-form");
    const input = $("wa-number");
    const consent = $("wa-consent");
    const feedback = $("wa-status");
    const list = $("wa-subscriber-list");
    const count = $("wa-count");
    const savedPhone = localStorage.getItem("shs-wa-phone") || "";
    if (savedPhone) input.value = savedPhone;

    function showListMessage(message) {
      list.replaceChildren();
      const item = document.createElement("li");
      item.className = "wa-list-message";
      item.textContent = message;
      list.append(item);
    }

    async function loadSubscribers() {
      if (!state.connectionReady) return;
      showListMessage("Memuat daftar nomor…");
      try {
        const response = await fetch(WHATSAPP_URL, { headers: { Accept: "application/json" }, cache: "no-store" });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok === false || !Array.isArray(result.subscribers)) throw new Error(result.error || `HTTP ${response.status}`);
        const subscribers = result.subscribers;
        count.textContent = `${subscribers.length} penerima`;
        if (!subscribers.length) {
          showListMessage("Belum ada nomor WhatsApp yang terdaftar.");
          return;
        }
        list.replaceChildren();
        subscribers.forEach((subscriber) => {
          const row = document.createElement("li");
          row.className = "wa-subscriber-row";
          const details = document.createElement("div");
          details.className = "wa-subscriber-details";
          const number = document.createElement("b");
          number.textContent = subscriber.phone;
          details.append(number);
          if (subscriber.consentedAt) {
            const date = new Date(subscriber.consentedAt);
            if (Number.isFinite(date.getTime())) {
              const registered = document.createElement("small");
              registered.textContent = `Terdaftar ${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date)}`;
              details.append(registered);
            }
          }
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "wa-delete-subscriber";
          remove.textContent = "Hapus";
          remove.setAttribute("aria-label", `Hapus nomor ${subscriber.phone} dari penerima notifikasi`);
          remove.addEventListener("click", () => deleteSubscriber(subscriber.phone, remove));
          row.append(details, remove);
          list.append(row);
        });
      } catch (error) {
        count.textContent = "—";
        showListMessage(`Gagal memuat daftar nomor: ${error.message}`);
      }
    }

    async function postSubscription(phone, consented) {
      const response = await fetch(WHATSAPP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ phone, consented })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) throw new Error(result.error || `HTTP ${response.status}`);
      return result;
    }

    async function deleteSubscriber(phone, button) {
      if (!state.connectionReady) {
        feedback.textContent = "Hubungkan ke Node-RED terlebih dahulu untuk menghapus nomor.";
        return;
      }
      if (!window.confirm(`Hapus ${phone} dari daftar penerima notifikasi?`)) return;
      button.disabled = true;
      feedback.textContent = `Menghapus ${phone}…`;
      try {
        await postSubscription(phone, false);
        if (localStorage.getItem("shs-wa-phone") === phone) {
          localStorage.removeItem("shs-wa-phone");
          input.value = "";
          consent.checked = false;
        }
        feedback.textContent = `Nomor ${phone} berhasil dihapus dari penerima notifikasi.`;
        await loadSubscribers();
      } catch (error) {
        feedback.textContent = `Gagal menghapus nomor: ${error.message}`;
        button.disabled = false;
      }
    }

    async function updateSubscription(accepted) {
      if (!state.connectionReady) {
        feedback.textContent = "Hubungkan ke Node-RED terlebih dahulu untuk menyimpan nomor.";
        return;
      }
      const phone = input.value.trim() || savedPhone;
      if (!phone) {
        feedback.textContent = "Masukkan nomor WhatsApp yang akan menerima notifikasi.";
        input.focus();
        return;
      }
      feedback.textContent = accepted ? "Menyimpan nomor penerima…" : "Menghapus nomor penerima…";
      try {
        const result = await postSubscription(phone, accepted);
        if (accepted) {
          localStorage.setItem("shs-wa-phone", result.phone || phone);
          input.value = result.phone || phone;
          feedback.textContent = result.deliveryReady
            ? `Nomor berhasil didaftarkan. ${result.count} penerima aktif.`
            : "Nomor tersimpan, tetapi pengiriman belum aktif. Atur token Fonnte di laptop Node-RED lalu mulai ulang Node-RED.";
        } else {
          localStorage.removeItem("shs-wa-phone");
          input.value = "";
          consent.checked = false;
          feedback.textContent = "Nomor berhasil dihapus dari penerima notifikasi.";
        }
        await loadSubscribers();
      } catch (error) {
        feedback.textContent = `Gagal mengatur notifikasi: ${error.message}`;
      }
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!consent.checked) {
        feedback.textContent = "Centang persetujuan penerima sebelum mendaftarkan nomor.";
        consent.focus();
        return;
      }
      updateSubscription(true);
    });
    window.addEventListener("safety-node-red-connected", loadSubscribers);
    if (state.connectionReady) loadSubscribers();
  }

  function stopVoice() {
    if (!state.voiceAudio) return;
    state.voiceAudio.pause();
    state.voiceAudio.currentTime = 0;
    state.voiceAudio = null;
  }

  function audioForStatus(data) {
    if (!data?.online) return "alert-offline.mp3";
    if (data.status === "DHT ERROR") return "alert-sensor-error.mp3";
    if (data.flame) return data.status === "BAHAYA" ? "alert-fire-danger.mp3" : "alert-fire-warning.mp3";
    if (data.temperature !== null && data.temperature >= 35) return "alert-temperature-danger.mp3";
    if (data.temperature !== null && data.temperature >= 33) return "alert-temperature-warning.mp3";
    if (data.status === "BAHAYA") return "alert-gas-danger.mp3";
    if (data.status === "WASPADA") return "alert-gas-warning.mp3";
    if (data.status === "NORMAL") return "alert-normal.mp3";
    return "alert-normal.mp3";
  }

  async function speak(text, file = "alert-normal.mp3") {
    if (!state.voiceEnabled) return;
    stopVoice();
    try {
      const audio = new Audio(`./assets/audio/${file}`);
      audio.preload = "auto";
      state.voiceAudio = audio;
      audio.addEventListener("ended", () => { if (state.voiceAudio === audio) state.voiceAudio = null; }, { once: true });
      await audio.play();
      $("voice-status").textContent = "Suara ElevenLabs aktif. Pengumuman akan terdengar saat kondisi berubah.";
    } catch (error) {
      $("voice-status").textContent = "Audio belum bisa diputar. Tekan Coba suara atau periksa volume perangkat.";
      console.warn("Audio peringatan gagal diputar:", error);
    }
  }

  function transitionMessage(data) {
    if (!data.online) return "Koneksi ke perangkat terputus.";
    if (data.status === "BAHAYA") {
      if (data.flame) return "Bahaya. Sensor api mendeteksi nyala. Periksa area sekarang.";
      if (data.temperature !== null && data.temperature >= 35) return `Bahaya. Suhu mencapai ${Math.round(data.temperature)} derajat Celsius.`;
      return "Bahaya. Sensor mendeteksi kondisi gas tinggi. Periksa lingkungan sekarang.";
    }
    if (data.status === "WASPADA") {
      if (data.flame) return "Waspada. Sensor api menangkap indikasi nyala.";
      if (data.temperature !== null && data.temperature >= 33) return `Waspada. Suhu mencapai ${Math.round(data.temperature)} derajat Celsius.`;
      return "Waspada. Pembacaan gas meningkat. Periksa area sensor.";
    }
    if (data.status === "NORMAL") return "Kondisi kembali normal. Semua sensor berada dalam batas aman.";
    if (data.status === "DHT ERROR") return "Perhatian. Sensor suhu dan kelembapan belum terbaca.";
    return "ESP tiga puluh dua terhubung ke sistem.";
  }

  function announceTransition(data) {
    const signature = `${data.online}:${data.status}:${Boolean(data.flame)}`;
    if (Date.now() < state.suppressAnnouncementsUntil) {
      state.lastSpokenStatus = signature;
      return;
    }
    if (signature === state.lastSpokenStatus) return;
    if (state.lastSpokenStatus !== null) speak(transitionMessage(data), audioForStatus(data));
    state.lastSpokenStatus = signature;
  }

  function toggleVoice(example = false) {
    example = example === true;
    state.voiceEnabled = !state.voiceEnabled;
    $("voice-toggle").setAttribute("aria-pressed", String(state.voiceEnabled));
    $("voice-toggle-label").textContent = state.voiceEnabled ? "Matikan suara" : "Aktifkan suara";
    if (state.voiceEnabled) {
      if (example) {
        speak("Contoh suara ElevenLabs.", "alert-gas-warning.mp3");
      } else {
        state.suppressAnnouncementsUntil = Date.now() + 2200;
        if (state.status) state.lastSpokenStatus = `${state.status.online}:${state.status.status}:${Boolean(state.status.flame)}`;
        speak("Sistem suara aktif.", "voice-enabled.mp3");
      }
    } else {
      stopVoice();
      $("voice-status").textContent = "Pengumuman suara sedang nonaktif.";
    }
  }

  function setupModelControls() {
    const stage = $("model-stage");
    try {
      window.smartHomeModel = initRoomModel(stage);
      stage.dataset.ready = "true";
      $("rotate-left").addEventListener("click", () => window.smartHomeModel.rotateLeft());
      $("rotate-right").addEventListener("click", () => window.smartHomeModel.rotateRight());
      $("rotate-reset").addEventListener("click", () => window.smartHomeModel.reset());
      $("zoom-in").addEventListener("click", () => window.smartHomeModel.zoom(0.86));
      $("zoom-out").addEventListener("click", () => window.smartHomeModel.zoom(1.16));
    } catch (error) {
      stage.dataset.error = "true";
      $("art-status-text").textContent = "3D TIDAK DIDUKUNG";
      console.error("Model 3D tidak dapat dibuat:", error);
    }
  }

  function setupServerConnect() {
    const form = $("server-connect");
    const input = $("server-ip");
    const feedback = $("server-feedback");
    const savedIp = localStorage.getItem("shs-node-red-ip") || "";
    const currentIp = window.location.port === "1880" && /^\d{1,3}(?:\.\d{1,3}){3}$/.test(window.location.hostname)
      && !window.location.hostname.startsWith("127.")
      ? window.location.hostname
      : "";
    input.value = currentIp || savedIp;
    const alreadyConnected = Boolean(currentIp && savedIp === currentIp);
    if (alreadyConnected) {
      state.connectionReady = true;
      feedback.textContent = `Alamat tersimpan: ${currentIp}`;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const ip = input.value.trim();
      const parts = ip.split(".");
      const validIpv4 = parts.length === 4
        && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) >= 0 && Number(part) <= 255)
        && ip !== "0.0.0.0";
      if (!validIpv4) {
        feedback.textContent = "Format IP belum benar. Contoh: 192.168.1.25";
        feedback.dataset.state = "error";
        input.focus();
        return;
      }

      localStorage.setItem("shs-node-red-ip", ip);
      feedback.dataset.state = "ok";
      if (window.location.hostname === ip && window.location.port === "1880") {
        feedback.textContent = "Menghubungkan ke Node-RED…";
        state.connectionReady = true;
        window.dispatchEvent(new Event("safety-node-red-connected"));
        setConnection(false, "Menghubungkan…");
        if (!state.pollingTimer) {
          refresh();
          state.pollingTimer = window.setInterval(refresh, 1700);
        }
        return;
      }
      feedback.textContent = `Menghubungkan ke ${ip}:1880…`;
      window.location.assign(`http://${ip}:1880/safety`);
    });
    return alreadyConnected;
  }

  setupThemeToggle();
  setupQuickMenu();
  $("voice-toggle").addEventListener("click", () => toggleVoice());
  $("voice-example").addEventListener("click", () => {
    if (!state.voiceEnabled) toggleVoice(true);
    else speak("Contoh suara ElevenLabs.", "alert-gas-warning.mp3");
  });
  $("alarm-switch").setAttribute("aria-checked", String(state.alarmEnabled));
  $("alarm-switch").addEventListener("click", async () => {
    state.alarmEnabled = !state.alarmEnabled;
    localStorage.setItem("shs-alarm-enabled", String(state.alarmEnabled));
    $("alarm-switch").setAttribute("aria-checked", String(state.alarmEnabled));
    await sendCommand({ alarm: state.alarmEnabled }, state.alarmEnabled ? "Alarm sensor otomatis aktif." : "Alarm sensor otomatis nonaktif.");
  });
  $("force-on").addEventListener("click", () => sendCommand({ forceBuzzer: true }, "Buzzer diperintahkan menyala terus."));
  $("force-off").addEventListener("click", () => sendCommand({ forceBuzzer: false }, "Buzzer kembali mengikuti mode otomatis."));
  $("test-buzzer").addEventListener("click", async () => {
    await sendCommand({ buzzer: true }, "Tes buzzer dikirim selama 0,8 detik.");
    window.setTimeout(() => sendCommand({ buzzer: false }, "Tes bunyi selesai."), 800);
  });

  const hasSavedEndpoint = setupServerConnect();
  setupWhatsApp();
  setupModelControls();
  if (hasSavedEndpoint) {
    refresh();
    state.pollingTimer = window.setInterval(refresh, 1700);
  } else {
    setConnection(false, "Masukkan IP Node-RED");
    $("command-feedback").textContent = "Masukkan IP laptop lalu tekan Hubungkan.";
  }
})();
