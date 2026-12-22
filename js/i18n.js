// i18n.js — 雙語字串（動態建立，不依賴 HTML attribute 複製）
// Bilingual strings. applyI18N() 會依目前語言填入所有 [data-i18n] 元素。

const I18N = {
  zh: {
    doc_title: "MIDI Studio Web — 網頁 MIDI 播放器與轉換器",
    brand: "MIDI Studio Web",
    tagline: "純網頁 MIDI 播放器與轉換器（播放 / 轉檔為 WAV・MP3）",
    github: "GitHub",
    lang_btn: "EN",

    sf_title: "① 音色庫（SoundFont）",
    sf_desc: "貼上你自己的音色庫連結（.sf2 / .sf3，需允許跨域 CORS）。本頁不代管音色檔。",
    sf_placeholder: "https://…/MuseScore_General.sf3",
    sf_load: "載入音色庫",
    sf_preset_ms: "MuseScore General（約 40MB）",
    sf_preset_gu: "GeneralUser GS（約 8MB）",
    sf_loaded: "音色庫已載入：",
    sf_loading: "下載音色庫中",

    midi_title: "② MIDI 檔",
    midi_desc: "貼上 MIDI 連結，或上傳 / 拖放檔案。",
    midi_placeholder: "https://…/song.mid",
    midi_load: "載入連結",
    midi_upload: "選擇檔案",
    midi_demo: "載入示範（貝多芬第五號交響曲，公有領域）",
    midi_loaded: "MIDI 已載入：",
    midi_loading: "下載 MIDI 中",
    drop_hint: "或將檔案拖曳到此處",

    player_title: "③ 播放器",
    play: "播放",
    pause: "暫停",
    resume: "續播",
    stop: "停止",
    loop: "循環播放",
    volume: "音量",

    conv_title: "④ 轉檔",
    conv_desc: "於瀏覽器內離線渲染，直接輸出檔案。",
    fmt: "格式",
    bitrate: "MP3 位元率",
    samplerate: "取樣率",
    convert: "開始轉檔",
    rendering: "渲染中",
    conv_done: "完成！",
    download: "下載",
    conv_busy: "轉檔中，請稍候…",

    status_ready: "就緒",
    need_sf_midi: "請先載入音色庫與 MIDI",
    need_before_play: "請先載入音色庫",
    err: "錯誤",
    footer_credit: "音訊引擎：SpessaSynth（MIT）· MP3 編碼：lamejs（LGPL）· 示範曲：貝多芬第五號交響曲（公有領域）",
    footer_note: "本工具僅處理你擁有版權或屬公有領域的 MIDI。音色庫由使用者自行提供連結。",
    loading_engine: "載入音訊引擎中…"
  },
  en: {
    doc_title: "MIDI Studio Web — In-browser MIDI Player & Converter",
    brand: "MIDI Studio Web",
    tagline: "Pure in-browser MIDI player & converter (play / export to WAV・MP3)",
    github: "GitHub",
    lang_btn: "中文",

    sf_title: "① SoundFont",
    sf_desc: "Paste your own SoundFont link (.sf2 / .sf3, must allow CORS). This site does not host any soundfont.",
    sf_placeholder: "https://…/MuseScore_General.sf3",
    sf_load: "Load SoundFont",
    sf_preset_ms: "MuseScore General (~40MB)",
    sf_preset_gu: "GeneralUser GS (~8MB)",
    sf_loaded: "SoundFont loaded: ",
    sf_loading: "Downloading SoundFont",

    midi_title: "② MIDI File",
    midi_desc: "Paste a MIDI link, or upload / drop a file.",
    midi_placeholder: "https://…/song.mid",
    midi_load: "Load Link",
    midi_upload: "Choose File",
    midi_demo: "Load demo (Beethoven Symphony No.5, public domain)",
    midi_loaded: "MIDI loaded: ",
    midi_loading: "Downloading MIDI",
    drop_hint: "or drag & drop a file here",

    player_title: "③ Player",
    play: "Play",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop",
    loop: "Loop",
    volume: "Volume",

    conv_title: "④ Convert",
    conv_desc: "Offline render in your browser, then download the file.",
    fmt: "Format",
    bitrate: "MP3 bitrate",
    samplerate: "Sample rate",
    convert: "Convert",
    rendering: "Rendering",
    conv_done: "Done!",
    download: "Download",
    conv_busy: "Converting, please wait…",

    status_ready: "Ready",
    need_sf_midi: "Please load a SoundFont and a MIDI first",
    need_before_play: "Please load a SoundFont first",
    err: "Error",
    footer_credit: "Audio engine: SpessaSynth (MIT) · MP3 encoder: lamejs (LGPL) · Demo: Beethoven Symphony No.5 (public domain)",
    footer_note: "Only convert MIDI you own or that is public domain. SoundFonts are provided by you as links.",
    loading_engine: "Loading audio engine…"
  }
};

// 預設音色庫連結（外部、允許 CORS 的公開鏡像；使用者可自行更換）
const DEFAULT_SF = {
  musescore: "https://media.githubusercontent.com/media/yjlolo/dSEQ-VAE/publish-ver/data/MuseScore_General.sf3",
  generaluser: "https://spessasus.github.io/SpessaSynth/soundfonts/GeneralUserGS.sf3"
};

let _lang = (navigator.language || "en").toLowerCase().startsWith("zh") ? "zh" : "en";

function t(key) {
  return (I18N[_lang] && I18N[_lang][key]) || key;
}

function applyI18N() {
  document.documentElement.lang = _lang === "zh" ? "zh-Hant" : "en";
  document.title = t("doc_title");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
  });
  const btn = document.getElementById("lang-toggle");
  if (btn) btn.textContent = t("lang_btn");
  window.dispatchEvent(new CustomEvent("langchange", { detail: _lang }));
}

function setLang(lang) {
  _lang = lang;
  try { localStorage.setItem("midi-studio-lang", lang); } catch (e) {}
  applyI18N();
}

function getLang() { return _lang; }

window.I18N = I18N;
window.t = t;
window.setLang = setLang;
window.getLang = getLang;
window.applyI18N = applyI18N;
window.DEFAULT_SF = DEFAULT_SF;
