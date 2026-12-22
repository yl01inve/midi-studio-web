# MIDI Studio Web

**Pure in-browser MIDI player & converter (WAV / MP3).**
**純網頁 MIDI 播放器與轉換器（WAV / MP3）。**

▶ Live demo / 線上示範: **https://yl01inve.github.io/midi-studio-web/**

---

## English

### What is it?
A single-page, **100% client-side** web app to **play** a MIDI file and **convert** it to **WAV** or **MP3** —
right in your browser. No server, no uploads, no external executables. The audio engine is
[SpessaSynth](https://github.com/spessasus/spessasynth_lib) (MIT) running in an AudioWorklet / main thread.

### Features
- 🎵 **Play** a MIDI file (link or upload / drag & drop), with play / pause / stop, seek, volume and loop.
- 🔄 **Convert** to **WAV** or **MP3** (128–320 kbps) using offline rendering.
- 🎹 **Bring your own SoundFont**: paste a URL to an `.sf2` / `.sf3` file (must allow CORS). *This site does not host any soundfont.*
- 🌐 **Bilingual UI** (English / 繁體中文).
- 🧩 Demo MIDI is **public domain** (Beethoven, Symphony No. 5, mov. 1).

### Quick start
1. **(SoundFont)** Paste a SoundFont URL — the default is MuseScore General (~40 MB `.sf3`).
   Click **Load SoundFont**.
2. **(MIDI)** Paste a MIDI URL, upload a file, or click **Load demo**.
3. **Play** — or choose a format and click **Convert**, then download.

> The SoundFont must be served with `Access-Control-Allow-Origin` so the browser can fetch it.
> GitHub Pages, raw.githubusercontent.com, jsDelivr and many CDNs allow this.

### Deploy
It's a static site — just publish the repo with GitHub Pages (Settings → Pages → Branch: `main` / root).

---

## 繁體中文

### 這是什麼？
一個單頁、**100% 在瀏覽器端執行**的網頁工具：**播放** MIDI，並**轉檔**為 **WAV** 或 **MP3**。
沒有伺服器、不上傳、不需任何外部執行檔。音訊引擎為
[SpessaSynth](https://github.com/spessasus/spessasynth_lib)（MIT），在 AudioWorklet／主執行緒中合成。

### 功能
- 🎵 **播放**：連結或上傳／拖放 MIDI；播放、暫停、停止、進度拖曳、音量、循環。
- 🔄 **轉檔**：離線渲染輸出 **WAV** 或 **MP3**（128–320 kbps）。
- 🎹 **自備音色庫**：貼上 `.sf2` / `.sf3` 的連結（需允許跨域 CORS）。**本頁不代管任何音色檔。**
- 🌐 **雙語介面**（English／繁體中文）。
- 🧩 示範 MIDI 為**公有領域**（貝多芬第五號交響曲第一樂章）。

### 快速開始
1. **（音色庫）** 貼上音色庫連結（預設為 MuseScore General，約 40MB `.sf3`），按 **載入音色庫**。
2. **（MIDI）** 貼上連結、上傳檔案，或按 **載入示範**。
3. **播放**，或選擇格式後按 **開始轉檔**，再下載。

> 音色庫連結必須帶有 `Access-Control-Allow-Origin` 標頭，瀏覽器才能抓取。
> GitHub Pages、raw.githubusercontent.com、jsDelivr 等 CDN 皆允許。

### 部署
純靜態網站——用 GitHub Pages 發佈即可（Settings → Pages → Branch: `main` / root）。

---

## Tech / 技術
| Part | Detail |
|---|---|
| Audio engine / 音訊引擎 | SpessaSynth `spessasynth_lib` + `spessasynth_core` (MIT) |
| Playback / 播放 | `WorkletSynthesizer` + `Sequencer` (AudioWorklet) |
| Convert / 轉檔 | `SpessaSynthProcessor` offline render → WAV / MP3 |
| MP3 encoding / 編碼 | `lamejs` (LGPL) |

## Credits & License / 致謝與授權
- Code / 程式碼: **MIT** (see [LICENSE](LICENSE)).
- SoundFont (demo link only, not hosted here): MuseScore General — MIT (samples partly CC0/PD).
- Demo MIDI: Beethoven *Symphony No. 5*, mov. 1 — **public domain** (source: Mutopia Project).
- See [NOTICE.md](NOTICE.md).

> ⚠️ Only convert MIDI you own or that is in the public domain.
> 請只轉換你擁有版權或屬公有領域的 MIDI。
