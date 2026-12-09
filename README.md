# ⚡ 電子訊號實驗室：函數波產生器 × 示波器

給高一學生的**互動 3D 虛擬實驗室**。在瀏覽器裡走進一間電子實驗室，跟著語音導覽認識函數波產生器與示波器，親手轉旋鈕、按按鍵，完成量週期、量電壓、觸發、耦合與李賽氏圖形等操作實例，最後用小測驗檢查學習成果。

- 單一 `index.html` 即可執行，所有程式（含 Three.js、GSAP）都已打包在檔案內，**不需要網路 CDN**
- 支援電腦、平板、手機（直向／橫向），並可**安裝成 App（PWA）離線使用**
- 全繁體中文介面與語音導覽

![桌機畫面：李賽氏圖形](screenshots/desktop.webp)

---

## 功能特色

| 類別 | 內容 |
|---|---|
| 3D 場景 | 教室、黑板、窗景與陽光投影、吊扇、時鐘、實驗桌椅、層架、海報、門、滅火器；老師與 4 位學生 |
| 主要儀器 | 雙通道函數波產生器（4 種波形、頻率、振幅 Vpp、直流偏移、CH2 相位、輸出鍵）、數位示波器（VOLTS/DIV、POSITION、耦合 DC/AC/GND、TIME/DIV、觸發準位／來源／斜率／模式、AUTO SET、RUN/STOP、MEASURE、Y-T／X-Y） |
| 連動儀表 | 頻率計、真有效值數位電表、指針式電壓計（低頻會擺動）、LED（低頻會閃爍）、頻譜筆電（顯示泛音）、喇叭、馬達風扇、儀表板螢幕 |
| 操作方式 | 電腦：拖曳旋轉、滾輪縮放、右鍵平移；手機：單指旋轉、雙指縮放；9 個快速視角與「🏠 回到全景」 |
| 互動 | 點擊 3D 旋鈕／按鍵跳出操作面板（可長按連續調整）；右側控制面板可操作全部功能；點老師聽提醒、點學生聽常見迷思問答 |
| 語音與聲音 | 瀏覽器語音合成（zh-TW）逐步導覽＋字幕、可調語速、自動播放；Web Audio 播放 CH1 訊號聲音 |
| 評量 | 單元內即時提問與解析、隨機神秘頻率挑戰、9 題總結測驗 |

## 教學單元

1. 歡迎來到電子訊號實驗室（操作方式與安全）
2. 函數波產生器的介面
3. 示波器的介面
4. 實例一：量出週期與頻率（T = 格數 × TIME/DIV，f = 1/T）
5. 實例二：量出峰對峰電壓（Vpp = 格數 × VOLTS/DIV；迷思：調 VOLTS/DIV ≠ 訊號變小）
6. 實例三：四種波形與聲音（音高相同、音色不同）
7. 實例四：觸發讓波形穩定
8. 實例五：直流偏移與 AC／DC／GND 耦合
9. 實例六：李賽氏圖形與相位差（0°、45°、90°、135°、180°）
10. 實例七：用圖形判斷頻率比（fY : fX = 上邊切點數 : 側邊切點數）
11. 挑戰：找出神秘頻率
12. 小測驗（9 題）

---

## 專案結構

```
signal-lab/
├── index.html               ← 首頁（已打包完成，直接上傳即可使用）
├── manifest.webmanifest     ← PWA 設定（名稱、圖示、主題色）
├── sw.js                    ← Service Worker（離線快取，由 build.mjs 產生）
├── .nojekyll                ← 讓 GitHub Pages 原樣提供檔案
├── icons/
│   ├── favicon.svg
│   ├── icon-32.png
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-512.png
│   └── apple-touch-icon.png
├── screenshots/             ← PWA 安裝畫面截圖、README 圖片
│   ├── desktop.webp
│   └── mobile.webp
├── src/                     ← 原始碼（要修改內容時才需要）
│   ├── template.html        ← 頁面結構與 CSS（含 RWD）
│   ├── main.js              ← 場景組裝、示波器繪圖、介面、語音、PWA 註冊
│   ├── model.js             ← 訊號模型、觸發、AUTO SET、格式化
│   ├── lessons.js           ← 教學單元、測驗題、學生問答、老師提醒
│   ├── scene.js             ← 教室、家具、人物、裝飾
│   ├── instruments.js       ← 產生器與示波器 3D 模型、可點選零件
│   └── sw.template.js       ← Service Worker 範本
├── build.mjs                ← 打包腳本
├── package.json
├── .gitignore
├── LICENSE
└── README.md
```

> 只想使用、不想改程式：根目錄的 `index.html`、`manifest.webmanifest`、`sw.js`、`.nojekyll`、`icons/`、`screenshots/` 就是完整網站。

---

## 上傳到 GitHub 並發布成網站

### 方法 A：用網頁上傳（不需要安裝任何軟體）

1. 登入 GitHub，按右上角 **＋ → New repository**，名稱例如 `signal-lab`，選 **Public**，按 **Create repository**。
2. 在新倉庫頁面點 **uploading an existing file**。
3. 把專案資料夾裡的**所有檔案與資料夾**拖進去（`node_modules` 不用上傳）。
   - `.nojekyll` 是隱藏檔，若電腦看不到，可之後在 GitHub 按 **Add file → Create new file** 建立同名空白檔。
4. 按 **Commit changes**。
5. 到 **Settings → Pages**，「Build and deployment」的 Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/ (root)**，按 **Save**。
6. 等 1～2 分鐘，網址會是：`https://你的帳號.github.io/signal-lab/`

### 方法 B：用 Git 指令

```bash
cd signal-lab
git init
git add .
git commit -m "電子訊號實驗室 v1.0"
git branch -M main
git remote add origin https://github.com/你的帳號/signal-lab.git
git push -u origin main
```

接著同方法 A 的第 5、6 步開啟 GitHub Pages。

> 所有路徑都是相對路徑（`./`），放在 `https://帳號.github.io/倉庫名/` 子路徑下也能正常運作。

---

## 安裝成 App（PWA）

PWA 需要透過 **https**（例如 GitHub Pages）開啟才會啟用；直接雙擊本機 `index.html` 仍可使用，但不能安裝、也不會離線快取。

| 裝置 | 安裝方式 |
|---|---|
| Android（Chrome） | 開啟網址 → 按頁面上方「📲 安裝」，或選單 ⋮ →「安裝應用程式」 |
| Windows／Mac／Chromebook（Chrome、Edge） | 按頁面上方「📲 安裝」，或網址列右側的安裝圖示 |
| iPhone／iPad（Safari） | 按「分享」→「加入主畫面」 |

安裝後第一次開啟完成，之後**沒有網路也能使用**。網站更新後，重新開啟並重新整理即會套用新版本（Service Worker 會依檔案內容自動更換快取版本）。

## 響應式設計（RWD）

| 螢幕 | 版面 |
|---|---|
| 桌機（> 1200 px） | 左：教學導覽；右：儀器控制；3D 畫面自動置中於兩面板之間 |
| 平板／小筆電（901–1200 px） | 同上，面板縮窄 |
| 手機直向（≤ 900 px） | 面板改成底部抽屜（一次開一個），3D 畫面自動移到抽屜上方 |
| 手機橫向（高度 ≤ 520 px） | 面板改成左側抽屜，3D 畫面留在右側 |
| 瀏海／動態島 | 使用 `safe-area-inset` 避開，安裝後全螢幕顯示 |

切換方向或調整視窗大小時，鏡頭會自動重新取景。

---

## 修改內容（開發者）

需要 [Node.js](https://nodejs.org/) 18 以上。

```bash
npm install        # 安裝 three、gsap、esbuild
npm run build      # 重新產生 index.html 與 sw.js
npm run serve      # 在 http://localhost:8080 預覽（可測試 PWA）
```

常見修改：

- **教學文字、題目、步驟**：編輯 `src/lessons.js`
  - 每個步驟可設定 `cam`（鏡頭：`overview`、`bench`、`gen`、`scope`、`screen`、`teacher`…）、`hl`（要閃黃框的零件代號）、`apply`（自動改儀器設定）、`q`（即時提問）。
- **學生問答、老師提醒**：`src/lessons.js` 最下方的 `STUDENT_QA`、`TEACHER_TIPS`
- **介面樣式與 RWD**：`src/template.html` 的 `<style>`
- **儀器外觀與零件位置**：`src/instruments.js`

改完執行 `npm run build`，再把更新後的 `index.html`、`sw.js` 上傳到 GitHub。

---

## 科學模型與限制

- 產生器輸出：v(t) = (Vpp / 2)·w(f·t + φ/360°) + V<sub>offset</sub>，w 為正弦、方波、三角波、鋸齒波（範圍 −1～1）。
- 示波器：理想輸入（無雜訊、無頻寬限制、無負載效應）；AC 耦合直接去除平均值（四種波形的平均值皆等於偏移量）。
- 觸發：從目前時間往後尋找訊號以指定斜率穿越觸發準位的時刻（二分法精修），觸發點位於畫面最左側；AUTO 模式找不到觸發點時會自由掃描（畫面亂跑），NORMAL 模式則保留上一張畫面。
- 時間與真實時間同步，因此頻率比不是整數比時，李賽氏圖形會依實際頻率差轉動。
- 頻率很高、一個畫面內週期過多時，示波器以「亮帶」呈現，類似真實儀器的密集波形。
- 數位電表顯示 AC+DC 真有效值：正弦 Vp/√2、方波 Vp、三角／鋸齒 Vp/√3，再與直流分量合成。
- 頻譜筆電顯示理想波形的諧波相對振幅（方波 1/n 奇次、三角 1/n² 奇次、鋸齒 1/n）。

## 瀏覽器支援

- 建議使用最新版 Chrome、Edge、Safari、Firefox（需支援 WebGL）。
- 語音導覽使用瀏覽器內建語音合成；裝置沒有中文語音時會自動改為只顯示字幕。
- 訊號聲音只播放 CH1 在 20 Hz～18 kHz 之間的訊號，使用前請先調小音量。

## 使用的技術

- [Three.js](https://threejs.org/) 0.170：3D 場景、燈光、陰影、鏡頭控制（MIT License）
- [GSAP](https://gsap.com/)：鏡頭與人物動畫（GSAP Standard "no charge" License）
- Web Audio API：訊號聲音與按鍵音效
- Web Speech API：中文語音導覽
- [esbuild](https://esbuild.github.io/)：打包成單一 HTML

## 授權

本專案程式與教材以 [MIT License](LICENSE) 釋出，歡迎教師自由使用、修改與分享於教學。第三方套件依其各自授權條款。
