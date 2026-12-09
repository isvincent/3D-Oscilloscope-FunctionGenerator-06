// ===== 教學單元（高一程度） =====
import { vi, ti } from './model.js';

const YT1 = (extra = {}) => ({
  gen: { sel: 0, mystery: false, ch: [{ wave: 'sine', f: 1000, vpp: 4, off: 0, phase: 0, out: true }, { out: false, phase: 0, f: 1000, vpp: 4, off: 0, wave: 'sine' }] },
  scope: { ch: [{ on: true, v: vi(1), pos: 0, cpl: 'DC' }, { on: false, v: vi(1), pos: 0, cpl: 'DC' }], t: ti(2e-4), trig: { src: 0, level: 0, slope: 'rise', mode: 'AUTO' }, mode: 'YT', run: true, measure: false, ...extra },
});
const XY = (f1, f2, phase = 0) => ({
  gen: { sel: 1, mystery: false, ch: [{ wave: 'sine', f: f1, vpp: 4, off: 0, phase: 0, out: true }, { wave: 'sine', f: f2, vpp: 4, off: 0, phase, out: true }] },
  scope: { ch: [{ on: true, v: vi(1), pos: 0, cpl: 'DC' }, { on: true, v: vi(1), pos: 0, cpl: 'DC' }], t: ti(1e-3), trig: { src: 0, level: 0, slope: 'rise', mode: 'AUTO' }, mode: 'XY', run: true, measure: false },
});

export const LESSONS = [
  {
    id: 'intro', ch: '開始', title: '歡迎來到電子訊號實驗室', setup: YT1(),
    steps: [
      { cam: 'overview', text: '歡迎來到電子訊號實驗室！今天要認識兩位好朋友：函數波產生器負責「製造」電壓訊號，示波器負責把看不見的電壓變化「畫」出來。' },
      { cam: 'bench', hl: ['gen.display', 'sc.screen'], text: '桌上左邊是函數波產生器，右邊是示波器，兩條黑色 BNC 訊號線把它們連起來。你可以拖曳畫面旋轉、用滾輪或兩指縮放，點儀器上的旋鈕和按鍵就能操作。' },
      { cam: 'teacher', text: '點一下老師或同學，他們會跟你說話。實驗安全提醒：插拔訊號線前先把 OUTPUT 關掉，訊號線的黑色夾子是接地端，不可以接到高電壓。準備好就按「下一步」。' },
    ],
  },
  {
    id: 'gen', ch: '介面介紹', title: '函數波產生器的介面', setup: YT1(),
    steps: [
      { cam: 'gen', hl: ['gen.display'], text: '這是函數波產生器。顯示器會告訴你現在輸出的波形、頻率、振幅和直流偏移。' },
      { cam: 'gen', hl: ['gen.w.sine', 'gen.w.square', 'gen.w.triangle', 'gen.w.ramp'], text: '這四個按鍵用來選擇波形：正弦波、方波、三角波和鋸齒波。亮燈的就是目前的波形。' },
      { cam: 'gen', hl: ['gen.freq'], text: '最大的旋鈕調整頻率，單位是赫茲 Hz，代表每秒重複幾次。1 kHz 就是每秒重複一千次。' },
      { cam: 'gen', hl: ['gen.ampl'], text: 'AMPL 旋鈕調整振幅。這台機器使用峰對峰值 Vpp，也就是波形最高點到最低點的電壓差。' },
      { cam: 'gen', hl: ['gen.offset'], text: 'OFFSET 是直流偏移，會把整個波形往上或往下平移，形狀不變。' },
      { cam: 'gen', hl: ['gen.sel1', 'gen.sel2', 'gen.phase'], text: '這是雙通道產生器。按 CH1 或 CH2 選擇要設定的通道；PHASE 設定 CH2 和 CH1 之間的相位差，做李賽氏圖形時會用到。' },
      { cam: 'gen', hl: ['gen.out1', 'gen.out2', 'gen.bnc1', 'gen.bnc2'], text: '最後，OUTPUT 按鍵要亮起綠燈，訊號才會從下方的 BNC 接頭送出去。很多同學忘了按，示波器就一片空白！' },
    ],
  },
  {
    id: 'scope', ch: '介面介紹', title: '示波器的介面', setup: YT1({ measure: true }),
    steps: [
      { cam: 'screen', hl: ['sc.screen'], text: '這是數位示波器。螢幕被格線分成橫向 10 格、縱向 8 格，每一大格叫做 1 div。橫軸是時間，縱軸是電壓，所以示波器畫的是「電壓隨時間的變化」。' },
      { cam: 'scope', hl: ['sc.v1', 'sc.v2'], text: 'VOLTS/DIV 旋鈕設定縱軸每一格代表幾伏特。例如 1 V/div，表示往上一格就是 1 伏特。螢幕下方黃色是 CH1、藍色是 CH2 的設定。' },
      { cam: 'scope', hl: ['sc.time'], text: 'TIME/DIV 設定橫軸每一格代表多少時間。現在是 200 µs/div，也就是每格 0.2 毫秒。' },
      { cam: 'scope', hl: ['sc.p1', 'sc.p2', 'sc.ch1', 'sc.ch2'], text: 'POSITION 旋鈕只是把波形上下搬動，方便觀察，不會改變訊號。螢幕左邊的 1、2 小箭頭標示各通道 0 伏特的位置。CH1、CH2 按鍵可以開關各通道的顯示。' },
      { cam: 'scope', hl: ['sc.c1', 'sc.c2'], text: 'COUPLING 耦合方式有三種：DC 顯示完整訊號；AC 會濾掉直流成分；GND 讓輸入接地，畫出 0 伏特的基準線。' },
      { cam: 'scope', hl: ['sc.level', 'sc.src', 'sc.slope', 'sc.mode'], text: 'TRIGGER 觸發讓波形穩定。示波器會等訊號以正確的方向通過觸發準位，才從螢幕最左邊開始畫，所以每次畫面都對得整整齊齊。螢幕右邊的 T 箭頭就是觸發準位。' },
      { cam: 'scope', hl: ['sc.auto', 'sc.run', 'sc.meas', 'sc.disp'], text: '下排按鍵：AUTO SET 自動找適合的設定；RUN/STOP 可以凍結畫面；MEASURE 自動量測頻率和電壓；DISPLAY 切換 Y-T 與 X-Y 模式。' },
    ],
  },
  {
    id: 'e1', ch: '操作實例', title: '實例一：量出週期與頻率', setup: YT1(),
    steps: [
      { cam: 'screen', hl: ['sc.screen'], text: '產生器輸出 1 kHz 的正弦波，示波器設定 200 µs/div。請數數看：一個完整的週期，在橫軸佔了幾格？',
        q: { opts: ['2 格', '5 格', '10 格'], ans: 1, exp: '從一個波峰到下一個波峰，或從左邊起點到下一次往上穿越中線，剛好 5 格。' } },
      { cam: 'screen', text: '週期 T = 格數 × TIME/DIV = 5 × 0.2 ms = 1 ms。頻率 f = 1 / T = 1 / 0.001 s = 1000 Hz，和產生器的設定一樣！' },
      { cam: 'bench', apply: { gen: { ch: [{ f: 2000 }] } }, hl: ['gen.freq'], text: '現在把產生器的頻率改成 2 kHz。螢幕上一個週期變成幾格？',
        q: { opts: ['10 格', '5 格', '2.5 格'], ans: 2, exp: '頻率變 2 倍，週期變一半：T = 0.5 ms，0.5 ÷ 0.2 = 2.5 格。' } },
      { cam: 'scope', apply: { scope: { measure: true } }, hl: ['sc.meas'], text: '按下 MEASURE，示波器會自動量出頻率與週期，可以用來驗證你的計算。動手試試別的頻率吧！' },
    ],
  },
  {
    id: 'e2', ch: '操作實例', title: '實例二：量出峰對峰電壓', setup: YT1(),
    steps: [
      { cam: 'screen', hl: ['sc.screen'], text: '產生器輸出 4 Vpp 的正弦波，示波器為 1 V/div。波形最高點到最低點，縱向共佔幾格？',
        q: { opts: ['2 格', '4 格', '8 格'], ans: 1, exp: '最高點在中線上 2 格，最低點在中線下 2 格，合計 4 格。' } },
      { cam: 'screen', text: '峰對峰電壓 Vpp = 格數 × VOLTS/DIV = 4 × 1 V = 4 V。振幅（峰值）是它的一半，也就是 2 V。' },
      { cam: 'scope', apply: { scope: { ch: [{ v: vi(2) }] } }, hl: ['sc.v1'], text: '把 VOLTS/DIV 改成 2 V/div，波形變矮了。這代表訊號變小了嗎？',
        q: { opts: ['訊號變小了', '訊號沒變，只是每格代表的電壓變大'], ans: 1, exp: '產生器沒動，訊號仍是 4 Vpp；只是「尺」變了：現在 2 格 × 2 V = 4 V。這是常見的迷思！' } },
      { cam: 'scope', apply: { scope: { ch: [{ v: vi(0.5) }] } }, text: '反過來，改成 0.5 V/div，波形變高，甚至超出螢幕。選擇適當的 VOLTS/DIV，讓波形佔螢幕高度的一半到八成，量起來最準。' },
    ],
  },
  {
    id: 'e3', ch: '操作實例', title: '實例三：四種波形與聲音', setup: YT1({ t: ti(1e-3) }), sound: true,
    pre: { gen: { ch: [{ f: 440 }] } },
    steps: [
      { cam: 'bench', hl: ['gen.w.sine'], text: '頻率設為 440 Hz，這是音樂中的 La 音。按右上角的「🎧 訊號聲音」，可以用喇叭聽到 CH1 的訊號。正弦波的聲音最純淨、柔和。' },
      { cam: 'screen', apply: { gen: { ch: [{ wave: 'square' }] } }, hl: ['gen.w.square'], text: '方波：電壓只在 +2 V 和 -2 V 兩個值之間切換，聲音聽起來比較「嗡嗡」、尖銳，因為含有很多高頻的泛音。' },
      { cam: 'screen', apply: { gen: { ch: [{ wave: 'triangle' }] } }, hl: ['gen.w.triangle'], text: '三角波：電壓以固定速率上升再下降，聲音介於正弦波和方波之間。' },
      { cam: 'screen', apply: { gen: { ch: [{ wave: 'ramp' }] } }, hl: ['gen.w.ramp'], text: '鋸齒波：慢慢上升，然後瞬間掉下來，聲音最「刺耳」，像老式電子合成器。旁邊筆電的頻譜圖會顯示每種波形的泛音。' },
      { cam: 'bench', apply: { gen: { ch: [{ wave: 'sine' }] } }, text: '四種波形頻率都是 440 Hz，所以音高相同；不同的是「音色」。哪一種波形只有單一頻率、聽起來最純？',
        q: { opts: ['正弦波', '方波', '鋸齒波'], ans: 0, exp: '正弦波只有基頻，沒有泛音，所以最純；方波和鋸齒波含有許多泛音。' } },
    ],
  },
  {
    id: 'e4', ch: '操作實例', title: '實例四：觸發讓波形穩定', setup: YT1(),
    steps: [
      { cam: 'screen', hl: ['sc.level'], text: '現在觸發準位是 0 V、上升緣，波形非常穩定，每次都從左邊的 0 V 往上開始畫。' },
      { cam: 'screen', apply: { scope: { trig: { level: 3 } } }, hl: ['sc.level'], text: '把觸發準位調到 3 V，比波形最高點 2 V 還高。示波器找不到觸發點，只好隨便開始畫，波形就左右亂跑了。',
        q: { opts: ['把 VOLTS/DIV 調大', '把觸發準位調回波形的電壓範圍內', '把產生器關掉'], ans: 1, exp: '觸發準位必須落在訊號最低點與最高點之間，示波器才找得到觸發點。' } },
      { cam: 'screen', apply: { scope: { trig: { level: 1 } } }, text: '觸發準位改回 1 V，波形又穩定了，而且起點變成 1 V 的位置。' },
      { cam: 'screen', apply: { scope: { trig: { slope: 'fall' } } }, hl: ['sc.slope'], text: '把 SLOPE 改成下降緣，示波器改在訊號「往下」穿過 1 V 時開始畫，所以波形從往下走的地方開始。' },
    ],
  },
  {
    id: 'e5', ch: '操作實例', title: '實例五：直流偏移與耦合', setup: YT1(),
    pre: { gen: { ch: [{ vpp: 2, off: 0 }] } },
    steps: [
      { cam: 'screen', text: '產生器輸出 2 Vpp 的正弦波，示波器是 DC 耦合、1 V/div，波形在中線上下各 1 格。' },
      { cam: 'bench', apply: { gen: { ch: [{ off: 2 }] }, scope: { trig: { level: 2 } } }, hl: ['gen.offset'], text: 'OFFSET 設為 +2 V，整個波形往上移了 2 格。這個訊號的最高電壓是多少？',
        q: { opts: ['1 V', '2 V', '3 V'], ans: 2, exp: '中心在 +2 V，再加上振幅 1 V，最高點是 3 V，最低點是 1 V。' } },
      { cam: 'scope', apply: { scope: { ch: [{ cpl: 'AC' }], trig: { level: 0 } } }, hl: ['sc.c1'], text: '把 CH1 切到 AC 耦合，直流成分被濾掉，波形回到中央。AC 耦合適合觀察「騎在直流上」的小變化。' },
      { cam: 'scope', apply: { scope: { ch: [{ cpl: 'GND' }] } }, hl: ['sc.c1'], text: '切到 GND，只剩一條水平線，這就是 0 V 的基準位置。量測前先用 GND 確認基準線，是好習慣。' },
    ],
  },
  {
    id: 'e6', ch: '李賽氏圖形', title: '實例六：李賽氏圖形與相位差', setup: XY(500, 500, 0),
    steps: [
      { cam: 'screen', hl: ['sc.disp'], text: '切到 X-Y 模式：CH1 控制光點左右移動，CH2 控制上下移動。兩個訊號頻率相同、相位相同，光點走出一條斜直線。' },
      { cam: 'screen', apply: { gen: { ch: [null, { phase: 45 }] } }, hl: ['gen.phase'], text: '相位差 45°，直線張開成一個斜橢圓。' },
      { cam: 'screen', apply: { gen: { ch: [null, { phase: 90 }] } }, text: '相位差 90°，振幅又相同，就變成一個正圓！' },
      { cam: 'screen', apply: { gen: { ch: [null, { phase: 135 }] } }, text: '相位差 135°，變成往另一個方向傾斜的橢圓。' },
      { cam: 'screen', apply: { gen: { ch: [null, { phase: 180 }] } }, text: '相位差 180°，又縮成直線，但方向和 0° 時相反。看到正圓，代表什麼？',
        q: { opts: ['兩訊號頻率不同', '同頻率、振幅相同、相位差 90°', '兩訊號完全一樣'], ans: 1, exp: 'x = A sin ωt、y = A cos ωt，合起來 x² + y² = A²，就是圓。' } },
    ],
  },
  {
    id: 'e7', ch: '李賽氏圖形', title: '實例七：用圖形判斷頻率比', setup: XY(200, 400, 0),
    steps: [
      { cam: 'screen', text: 'CH1（X）200 Hz、CH2（Y）400 Hz，頻率比 1 : 2，出現「8」字形。數一數：圖形碰到上邊框的點有 2 個，碰到右邊框的點有 1 個。' },
      { cam: 'screen', text: '規則是：Y 的頻率 : X 的頻率 = 上邊切點數 : 側邊切點數。2 : 1，所以 fY = 2 × 200 = 400 Hz。' },
      { cam: 'screen', apply: { gen: { ch: [null, { f: 300 }] } }, text: '把 CH2 改成 300 Hz。現在上邊切點數 : 側邊切點數是多少？',
        q: { opts: ['3 : 2', '2 : 3', '1 : 1'], ans: 0, exp: '上邊 3 個切點、側邊 2 個切點，fY : fX = 3 : 2，300 : 200 正確。' } },
      { cam: 'screen', apply: { gen: { ch: [null, { f: 267 }] } }, text: '如果頻率比不是整數比，例如 267 Hz 對 200 Hz，圖形會一直慢慢轉動。圖形停住，表示頻率比剛好是整數比。' },
      { cam: 'screen', apply: { gen: { ch: [null, { f: 800 }] } }, text: 'CH2 = 800 Hz，頻率比 4 : 1，上邊會有 4 個切點。你也可以自己改改看，挑戰更複雜的圖形！' },
    ],
  },
  {
    id: 'e8', ch: '李賽氏圖形', title: '挑戰：找出神秘頻率', setup: XY(200, 600, 30), mystery: true,
    steps: [
      { cam: 'screen', text: '挑戰時間！CH1 是已知的 200 Hz，CH2 的頻率被隱藏了。請數出上邊和側邊的切點數，推算 CH2 的頻率，填入下方答案。', challenge: true },
    ],
  },
  { id: 'quiz', ch: '總結', title: '小測驗：檢查你學會了嗎', quiz: true, setup: YT1(), steps: [{ cam: 'overview', text: '最後來做小測驗。每題選完會立刻看到解析。' }] },
];

export const QUIZ = [
  { q: '示波器螢幕的橫軸（左右方向）代表什麼？', opts: ['電壓', '時間', '頻率', '電流'], ans: 1, exp: 'Y-T 模式下，橫軸是時間，縱軸是電壓。' },
  { q: 'TIME/DIV = 0.5 ms，一個週期佔 4 格，訊號頻率是多少？', opts: ['2000 Hz', '500 Hz', '125 Hz', '200 Hz'], ans: 1, exp: 'T = 4 × 0.5 ms = 2 ms，f = 1/T = 500 Hz。' },
  { q: 'VOLTS/DIV = 2 V，波形最高點到最低點佔 3 格，Vpp 是多少？', opts: ['1.5 V', '3 V', '6 V', '12 V'], ans: 2, exp: 'Vpp = 3 格 × 2 V/格 = 6 V。' },
  { q: '波形在螢幕上左右亂跑、停不下來，最該調整哪一部分？', opts: ['VOLTS/DIV', 'TRIGGER 觸發', 'OFFSET', 'POSITION'], ans: 1, exp: '觸發準位不在訊號範圍內或觸發設定錯誤，畫面就不穩定。' },
  { q: '把 VOLTS/DIV 從 1 V 調到 2 V，波形高度變一半，代表什麼？', opts: ['訊號電壓變一半', '訊號沒變，只是刻度改變', '頻率變一半', '產生器故障'], ans: 1, exp: 'VOLTS/DIV 只改變「每格代表幾伏特」，不會改變訊號本身。' },
  { q: '訊號有很大的直流成分，只想觀察其中的小幅交流變化，應該選哪一種耦合？', opts: ['DC', 'AC', 'GND', '都可以'], ans: 1, exp: 'AC 耦合會濾掉直流成分。' },
  { q: 'X-Y 模式下看到一個正圓，兩個訊號的關係是？', opts: ['頻率比 1:2', '同頻率、振幅相同、相位差 90°', '同頻率、相位相同', '一個是方波'], ans: 1, exp: '同頻率、相位差 90°、振幅相等時，x² + y² = A²。' },
  { q: '李賽氏圖形上邊有 3 個切點、側邊有 1 個切點，X（CH1）為 100 Hz，CH2 頻率是？', opts: ['33.3 Hz', '100 Hz', '300 Hz', '400 Hz'], ans: 2, exp: 'fY : fX = 3 : 1，fY = 300 Hz。' },
  { q: '產生器已設定 1 kHz，示波器卻只有一條平線，最先該檢查什麼？', opts: ['產生器 OUTPUT 是否開啟', '把 TIME/DIV 調到最大', '把頻率調到 100 kHz', '換一台示波器'], ans: 0, exp: 'OUTPUT 沒開，訊號根本沒送出來；其次再檢查耦合是否為 GND、接線是否正確。' },
];

export const STUDENT_QA = [
  { q: '老師，我的螢幕只有一條平線，是不是壞掉了？', a: '先別緊張！檢查三件事：產生器的 OUTPUT 有沒有亮綠燈、示波器耦合是不是設在 GND、訊號線有沒有接到正確的通道。最後按 AUTO SET 試試看。' },
  { q: '老師，把 VOLTS/DIV 調大，訊號就變小了嗎？', a: '不是喔！訊號本身沒變，只是每一格代表的電壓變大，所以波形看起來變矮。就像用不同刻度的尺去量同一枝鉛筆。' },
  { q: '老師，波形一直左右跑來跑去，怎麼讓它停下來？', a: '調整觸發！把觸發準位調到波形的最高點和最低點之間，觸發來源選對通道，波形就會穩定下來。' },
  { q: '老師，李賽氏圖形為什麼會一直轉？', a: '因為兩個頻率不是剛好的整數比，相位差一直在變。慢慢微調其中一個頻率，等圖形停住，就能讀出頻率比。' },
];

export const TEACHER_TIPS = [
  '量測時，記得選適當的 VOLTS/DIV 和 TIME/DIV，讓波形佔滿螢幕大部分，讀數會更準。',
  '週期等於格數乘以 TIME/DIV，頻率是週期的倒數。這兩個公式要記熟！',
  '不知道怎麼設定時，先按 AUTO SET，再慢慢微調。',
  '桌上的 LED 接在 CH1：把頻率調到 2 Hz 以下、OFFSET 調高，就能看到它一閃一閃。旁邊的指針電壓計也會跟著擺動喔。',
  'X-Y 模式下，CH1 控制左右、CH2 控制上下。調整 PHASE，看看圖形怎麼變。',
];
