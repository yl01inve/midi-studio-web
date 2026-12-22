// app.js — MIDI Studio Web（純前端）
// 播放：spessasynth_lib（WorkletSynthesizer + Sequencer）
// 轉檔：spessasynth_core（主執行緒離線渲染）→ WAV / MP3(lamejs)
//
// 注意：本檔在使用者操作時才動態載入音訊引擎與建立 AudioContext。

const LIB_ESM = "https://cdn.jsdelivr.net/npm/spessasynth_lib@4.4.13/+esm";
const CORE_ESM = "https://cdn.jsdelivr.net/npm/spessasynth_core@4.4.16/+esm";
const WORKLET_URL = "https://cdn.jsdelivr.net/npm/spessasynth_lib@4.4.13/dist/spessasynth_processor.min.js";
const DEMO_MIDI = "assets/demo-beethoven5-mvt1.mid";

const state = {
  ctx: null,
  synth: null,
  seq: null,
  gain: null,
  sfBuffer: null,
  sfName: "",
  midiBuffer: null,
  midiName: "",
  volume: 0.8,
  loop: false,
  lib: null,
  core: null,
  busy: false
};

const $ = (id) => document.getElementById(id);
const statusEl = () => $("status");

function setStatus(msg, isErr) {
  const el = statusEl();
  el.textContent = msg;
  el.classList.toggle("err", !!isErr);
}

function setProgress(id, frac) {
  const el = $(id);
  if (!el) return;
  if (frac == null) { el.style.display = "none"; el.value = 0; return; }
  el.style.display = "";
  el.value = Math.max(0, Math.min(1000, Math.round(frac * 1000)));
}

async function ensureLib() {
  if (!state.lib) {
    setStatus(window.t("loading_engine"));
    state.lib = await import(LIB_ESM);
  }
  return state.lib;
}

async function ensureCore() {
  if (!state.core) state.core = await import(CORE_ESM);
  return state.core;
}

async function fetchBuffer(url, onProgress) {
  const resp = await fetch(url, { mode: "cors" });
  if (!resp.ok) throw new Error("HTTP " + resp.status);
  const total = Number(resp.headers.get("content-length") || 0);
  if (!resp.body || !total || !onProgress) return await resp.arrayBuffer();
  const reader = resp.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(received / total);
  }
  const out = new Uint8Array(received);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out.buffer;
}

// ---------------------------------------------------------------- 播放引擎
async function ensureContext() {
  const lib = await ensureLib();
  if (!state.ctx) {
    state.ctx = new AudioContext();
    await state.ctx.audioWorklet.addModule(WORKLET_URL);
  }
  if (state.ctx.state === "suspended") await state.ctx.resume();
  return lib;
}

async function buildSynth() {
  const lib = await ensureContext();
  if (!state.sfBuffer) throw new Error("no soundfont");
  // 清掉舊引擎
  if (state.seq) { try { state.seq.pause(); } catch (e) {} state.seq = null; }
  if (state.synth) { try { state.synth.disconnect(); } catch (e) {} state.synth = null; }
  if (state.gain) { try { state.gain.disconnect(); } catch (e) {} state.gain = null; }

  state.gain = state.ctx.createGain();
  state.gain.gain.value = state.volume;
  state.gain.connect(state.ctx.destination);

  state.synth = new lib.WorkletSynthesizer(state.ctx);
  state.synth.connect(state.gain);
  await state.synth.soundBankManager.addSoundBank(state.sfBuffer, "main");
  await state.synth.isReady;

  state.seq = new lib.Sequencer(state.synth);
  state.seq.loopCount = state.loop ? Infinity : 0;
  if (state.midiBuffer) {
    state.seq.loadNewSongList([{ binary: state.midiBuffer, fileName: state.midiName }]);
  }
  state.seq.eventHandler.addEvent("songChange", "ui-name", (e) => {
    try { state.midiName = e.midiData.getName() || state.midiName; $("midi-name").textContent = state.midiName; } catch (err) {}
  });
}

async function loadSoundfont(url, presetName) {
  if (state.busy) return;
  state.busy = true;
  try {
    setStatus(window.t("sf_loading") + " …");
    setProgress("sf-progress", 0);
    const buf = await fetchBuffer(url, (f) => setProgress("sf-progress", f));
    state.sfBuffer = buf;
    state.sfName = presetName || url.split("/").pop();
    setProgress("sf-progress", null);
    await buildSynth();
    $("sf-name").textContent = state.sfName;
    setStatus(window.t("sf_loaded") + state.sfName);
  } catch (e) {
    setStatus(window.t("err") + ": " + e.message, true);
  } finally {
    state.busy = false;
    updatePlayerUI();
  }
}

async function loadMidiBuffer(buf, name) {
  state.midiBuffer = buf;
  state.midiName = name || "untitled.mid";
  $("midi-name").textContent = state.midiName;
  if (state.seq) {
    state.seq.loadNewSongList([{ binary: buf, fileName: state.midiName }]);
  }
}

async function loadMidiUrl(url) {
  if (state.busy) return;
  state.busy = true;
  try {
    setStatus(window.t("midi_loading") + " …");
    setProgress("midi-progress", 0);
    const buf = await fetchBuffer(url, (f) => setProgress("midi-progress", f));
    setProgress("midi-progress", null);
    await loadMidiBuffer(buf, url.split("/").pop());
    setStatus(window.t("midi_loaded") + state.midiName);
  } catch (e) {
    setStatus(window.t("err") + ": " + e.message, true);
  } finally {
    state.busy = false;
    updatePlayerUI();
  }
}

async function loadMidiFile(file) {
  try {
    setStatus(window.t("midi_loading") + " …");
    const buf = await file.arrayBuffer();
    await loadMidiBuffer(buf, file.name);
    setStatus(window.t("midi_loaded") + state.midiName);
  } catch (e) {
    setStatus(window.t("err") + ": " + e.message, true);
  }
  updatePlayerUI();
}

// ---------------------------------------------------------------- 播放控制
async function doPlay() {
  if (!state.sfBuffer) { setStatus(window.t("need_before_play"), true); return; }
  if (!state.sfBuffer || !state.midiBuffer) { setStatus(window.t("need_sf_midi"), true); return; }
  try {
    if (!state.synth || !state.seq) await buildSynth();
    await state.ctx.resume();
    state.seq.play();
  } catch (e) {
    setStatus(window.t("err") + ": " + e.message, true);
  }
  updatePlayerUI();
}

function doPause() {
  if (state.seq && !state.seq.paused) state.seq.pause();
  updatePlayerUI();
}

function doStop() {
  if (state.seq) {
    state.seq.pause();
    try { state.seq.currentTime = 0; } catch (e) {}
  }
  updatePlayerUI();
}

function updatePlayerUI() {
  const playBtn = $("btn-play");
  const pauseBtn = $("btn-pause");
  if (!playBtn || !pauseBtn) return;
  const hasSong = !!state.midiBuffer;
  playBtn.disabled = !hasSong;
  pauseBtn.disabled = !hasSong;
  if (state.seq) {
    pauseBtn.textContent = state.seq.paused ? window.t("resume") : window.t("pause");
  } else {
    pauseBtn.textContent = window.t("pause");
  }
}

function tickUI() {
  if (state.seq && state.midiBuffer) {
    const dur = state.seq.duration || 0;
    const cur = state.seq.currentTime || 0;
    const slider = $("seek");
    if (slider && !slider.matches(":active")) {
      slider.value = String(dur ? (cur / dur) * 1000 : 0);
    }
    $("time").textContent = fmtTime(cur) + " / " + fmtTime(dur);
  }
  requestAnimationFrame(tickUI);
}

function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60).toString().padStart(2, "0");
  return m + ":" + ss;
}

// ---------------------------------------------------------------- 轉檔（core）
function toInt16(x) {
  const v = Math.round(x * 32767);
  return v > 32767 ? 32767 : (v < -32768 ? -32768 : v);
}

function wavHeader(dataLen, sr) {
  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const wr = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  const ch = 2, bits = 16, blockAlign = ch * bits / 8, byteRate = sr * blockAlign;
  wr(0, "RIFF"); v.setUint32(4, 36 + dataLen, true); wr(8, "WAVE");
  wr(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, byteRate, true); v.setUint16(32, blockAlign, true);
  v.setUint16(34, bits, true); wr(36, "data"); v.setUint32(40, dataLen, true);
  return header;
}

async function convert() {
  if (state.busy) return;
  if (!state.sfBuffer || !state.midiBuffer) { setStatus(window.t("need_sf_midi"), true); return; }
  state.busy = true;
  $("btn-convert").disabled = true;
  $("download-link").style.display = "none";
  const fmt = $("fmt").value;
  const sr = Number($("samplerate").value) || 44100;
  const kbps = Number($("bitrate").value) || 320;
  try {
    setStatus(window.t("conv_busy"));
    const core = await ensureCore();
    const { BasicMIDI, SoundBankLoader, SpessaSynthProcessor, SpessaSynthSequencer, BasicSoundBank } = core;
    await BasicSoundBank.ready; // sf3 解碼器

    const midi = BasicMIDI.fromArrayBuffer(state.midiBuffer, state.midiName);
    const bank = SoundBankLoader.fromArrayBuffer(state.sfBuffer);
    const synth = new SpessaSynthProcessor(sr);
    synth.soundBankManager.addSoundBank(bank, "main");
    const seq = new SpessaSynthSequencer(synth);
    seq.loopCount = 0;
    seq.loadNewSongList([midi]);
    seq.play();

    const Q = 128;
    const total = Math.ceil((midi.duration + 2) * sr / Q) * Q;
    const chunk = Q * 344; // ~1 秒
    const L = new Float32Array(chunk), R = new Float32Array(chunk);

    const mp3enc = fmt === "mp3" && window.lamejs ? new window.lamejs.Mp3Encoder(2, sr, kbps) : null;
    const useMp3 = !!mp3enc;
    if (fmt === "mp3" && !window.lamejs) {
      setStatus("MP3 encoder (lamejs) not loaded — falling back to WAV / 改用 WAV", true);
    }
    const parts = [];
    let dataLen = 0;
    let pos = 0;
    const t0 = performance.now();
    while (pos < total) {
      const n = Math.min(chunk, total - pos);
      for (let i = 0; i < n; i += Q) {
        seq.processTick();
        synth.process(L, R, i, Q);
      }
      if (mp3enc) {
        const li = new Int16Array(n), ri = new Int16Array(n);
        for (let i = 0; i < n; i++) { li[i] = toInt16(L[i]); ri[i] = toInt16(R[i]); }
        const enc = mp3enc.encodeBuffer(li, ri);
        if (enc.length) parts.push(enc);
      } else {
        const pcm = new Int16Array(n * 2);
        for (let i = 0; i < n; i++) { pcm[2 * i] = toInt16(L[i]); pcm[2 * i + 1] = toInt16(R[i]); }
        parts.push(pcm);
        dataLen += pcm.byteLength;
      }
      pos += n;
      setProgress("conv-progress", pos / total);
      setStatus(window.t("rendering") + " … " + Math.floor((pos / total) * 100) + "%");
      await new Promise((r) => setTimeout(r, 0)); // 讓 UI 更新
    }

    let blob;
    if (useMp3) {
      const tail = mp3enc.flush();
      if (tail.length) parts.push(tail);
      blob = new Blob(parts, { type: "audio/mpeg" });
    } else {
      blob = new Blob([wavHeader(dataLen, sr), ...parts], { type: "audio/wav" });
    }

    const url = URL.createObjectURL(blob);
    const base = (state.midiName || "output").replace(/\.[^.]+$/, "");
    const dl = $("download-link");
    dl.href = url;
    dl.download = base + (useMp3 ? ".mp3" : ".wav");
    dl.textContent = window.t("download") + " " + dl.download;
    dl.style.display = "";
    setStatus(window.t("conv_done") + ` (${(performance.now() - t0) / 1000 | 0}s)`);
    setProgress("conv-progress", null);
  } catch (e) {
    setStatus(window.t("err") + ": " + e.message, true);
  } finally {
    state.busy = false;
    $("btn-convert").disabled = false;
  }
}

// ---------------------------------------------------------------- 事件綁定
function wire() {
  $("lang-toggle").addEventListener("click", () => {
    window.setLang(window.getLang() === "zh" ? "en" : "zh");
  });

  $("sf-load").addEventListener("click", () => {
    const url = $("sf-url").value.trim();
    if (url) loadSoundfont(url);
  });
  $("sf-ms").addEventListener("click", () => { $("sf-url").value = window.DEFAULT_SF.musescore; });
  $("sf-gu").addEventListener("click", () => { $("sf-url").value = window.DEFAULT_SF.generaluser; });

  $("midi-load").addEventListener("click", () => {
    const url = $("midi-url").value.trim();
    if (url) loadMidiUrl(url);
  });
  $("midi-file").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) loadMidiFile(f);
  });
  $("midi-demo").addEventListener("click", async () => {
    try {
      setStatus(window.t("midi_loading") + " …");
      const buf = await fetchBuffer(DEMO_MIDI, null);
      await loadMidiBuffer(buf, "Beethoven5-mvt1.mid");
      setStatus(window.t("midi_loaded") + state.midiName);
    } catch (e) { setStatus(window.t("err") + ": " + e.message, true); }
    updatePlayerUI();
  });

  // 拖放
  const dz = document.body;
  dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("dragging"); });
  dz.addEventListener("dragleave", () => dz.classList.remove("dragging"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault(); dz.classList.remove("dragging");
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadMidiFile(f);
  });

  $("btn-play").addEventListener("click", doPlay);
  $("btn-pause").addEventListener("click", doPause);
  $("btn-stop").addEventListener("click", doStop);
  $("loop").addEventListener("change", (e) => {
    state.loop = e.target.checked;
    if (state.seq) state.seq.loopCount = state.loop ? Infinity : 0;
  });
  $("volume").addEventListener("input", (e) => {
    state.volume = Number(e.target.value) / 100;
    if (state.gain) state.gain.gain.value = state.volume;
  });
  $("seek").addEventListener("change", (e) => {
    if (state.seq && state.seq.duration) {
      state.seq.currentTime = (Number(e.target.value) / 1000) * state.seq.duration;
    }
  });
  $("fmt").addEventListener("change", (e) => {
    $("bitrate").disabled = e.target.value !== "mp3";
  });
  $("btn-convert").addEventListener("click", convert);

  window.addEventListener("langchange", () => { updatePlayerUI(); });
}

function init() {
  // 語言
  try {
    const saved = localStorage.getItem("midi-studio-lang");
    if (saved) window.setLang(saved); else window.applyI18N();
  } catch (e) { window.applyI18N(); }

  // 預設值
  $("sf-url").value = window.DEFAULT_SF.musescore;
  $("volume").value = "80";
  $("bitrate").disabled = $("fmt").value !== "mp3";

  wire();
  updatePlayerUI();
  setStatus(window.t("status_ready"));
  requestAnimationFrame(tickUI);

  // 預先載入示範 MIDI（僅檔案，不自動播放）
  fetchBuffer(DEMO_MIDI, null).then((buf) => {
    state.midiBuffer = buf;
    state.midiName = "Beethoven5-mvt1.mid";
    $("midi-name").textContent = state.midiName;
    updatePlayerUI();
  }).catch(() => {});
}

document.addEventListener("DOMContentLoaded", init);
