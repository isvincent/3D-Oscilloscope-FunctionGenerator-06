import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import * as M from './model.js';
import { gen, scope, VSTEPS, TSTEPS, WAVE_ZH, WAVE_EN, fmtHz, fmtV, fmtTime, vdivLabel, clamp, round } from './model.js';
import { LESSONS, QUIZ, STUDENT_QA, TEACHER_TIPS } from './lessons.js';
import { FONT, std, mesh, box, rbox, canvasTex, labelSprite, buildRoom, buildBoard, buildClock, buildFan, buildBench, buildStool, makePerson, buildPlant, buildExtinguisher, buildPoster, buildShelf, buildDoor } from './scene.js';
import { PARTS, PICKABLE, buildGenerator, buildScope, buildCable, smallDisplay } from './instruments.js';

const $ = s => document.querySelector(s);
const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ================= 渲染器 / 場景 / 相機 =================
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('#stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe8ef);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.02, 60);
camera.position.set(0.6, 3.05, 5.6);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.95, -1.6);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.25; controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI * 0.495;
controls.zoomSpeed = 1.1; controls.rotateSpeed = mobile ? 0.7 : 0.8;
controls.screenSpacePanning = true;
controls.addEventListener('start', () => { lastCam = null; });

scene.add(new THREE.HemisphereLight(0xeef3ff, 0x8c7f6c, 0.45));
const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
sun.position.set(-16, 10, 2); sun.target.position.set(-2, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 2, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

// ================= 房間與家具 =================
const ROOM = buildRoom(scene, mobile);
buildBoard(scene);
const clockHands = buildClock(scene);
const fanRot = buildFan(scene);
const mainBench = buildBench(scene, 0, -1.0, 2.6, 0.9);
// 桌燈（主桌）
const lampG = new THREE.Group(); lampG.position.set(-1.15, 0.9, -1.32); scene.add(lampG);
mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), std(0x2b2f35, 0.4, 0.4), lampG, 0, 0.01, 0);
const arm = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45), std(0x2b2f35, 0.4, 0.4), lampG, 0, 0.23, 0);
const shade = mesh(new THREE.ConeGeometry(0.07, 0.1, 24, 1, true), std(0x2a6fd6, 0.4, 0.2, { side: THREE.DoubleSide }), lampG, 0.06, 0.46, 0.06); shade.rotation.set(0.6, 0, -0.5);

for (const [x, z] of [[-3.6, 1.6], [3.6, 1.6], [-3.6, 4.2], [3.6, 4.2]]) buildBench(scene, x, z, 2.2, 0.8);
const stools = [[-4.1, 2.35], [-3.1, 2.35], [3.1, 2.35], [4.1, 2.35], [-4.1, 4.95], [-3.1, 4.95], [3.1, 4.95], [4.1, 4.95]];
for (const [x, z] of stools) buildStool(scene, x, z);
const sideBench = buildBench(scene, 7.45, 0, 2.6, 0.9, -Math.PI / 2);
buildShelf(scene, 7.82, -3.2, -Math.PI / 2);
buildShelf(scene, -2.5, 5.82, Math.PI);
buildDoor(scene);
buildPlant(scene, -7.3, -5.3);
buildPlant(scene, 7.3, 5.3);
buildExtinguisher(scene, -7.6, 5.4);
// 垃圾桶
mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.4, 20, 1, true), std(0x3b7bd8, 0.6, 0, { side: THREE.DoubleSide }), scene, 1.9, 0.2, -1.6);
buildPoster(scene, 7.92, 1.75, 3.4, -Math.PI / 2, 1.0, 1.35, (g, w, h) => {
  g.fillStyle = '#fff8e5'; g.fillRect(0, 0, w, h); g.fillStyle = '#d33'; g.fillRect(0, 0, w, 90);
  g.fillStyle = '#fff'; g.font = `800 54px ${FONT}`; g.textAlign = 'center'; g.fillText('實驗室安全守則', w / 2, 64);
  g.fillStyle = '#222'; g.font = `600 30px ${FONT}`; g.textAlign = 'left';
  ['1. 進入實驗室不可飲食', '2. 先確認接線再開電源', '3. 插拔訊號線前關閉 OUTPUT', '4. 接地夾只接電路接地端', '5. 濕手不碰觸電器', '6. 發現異味立即關電源', '7. 實驗完畢整理桌面'].forEach((s, i) => g.fillText(s, 40, 160 + i * 52));
  g.strokeStyle = '#e8b400'; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2, 520 - 0); g.lineTo(w / 2 + 70, 640 - 100); g.stroke();
});
buildPoster(scene, -7.92, 2.85, -1.75 + 0, Math.PI / 2, 0.9, 0.5, (g, w, h) => {
  g.fillStyle = '#1d3557'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd166'; g.font = `800 52px ${FONT}`; g.textAlign = 'center'; g.fillText('科學精神：預測・觀察・解釋', w / 2, h / 2 + 18);
});
buildPoster(scene, 7.92, 1.9, -0.9 + 2.2, -Math.PI / 2, 0.7, 0.9, (g, w, h) => {
  g.fillStyle = '#eef6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#123'; g.font = `800 40px ${FONT}`; g.textAlign = 'center'; g.fillText('電阻色碼表', w / 2, 60);
  const cols = ['#000', '#7b3f00', '#e00', '#f80', '#ee0', '#0a0', '#00e', '#90c', '#888', '#fff'];
  cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(40, 90 + i * 25, 80, 20); g.strokeStyle = '#999'; g.strokeRect(40, 90 + i * 25, 80, 20); g.fillStyle = '#123'; g.font = `600 20px ${FONT}`; g.textAlign = 'left'; g.fillText(`${i}  ${'黑棕紅橙黃綠藍紫灰白'[i]}`, 140, 107 + i * 25); });
});

// ================= 零件定義（名稱、說明、操作） =================
let audioReady = false;
const G = () => gen.ch[gen.sel];
const DEFS = {
  'gen.display': { name: '產生器顯示器', desc: '顯示目前通道的波形、頻率、振幅（Vpp）、直流偏移與輸出狀態。', get: () => `${gen.sel ? 'CH2' : 'CH1'} ${WAVE_ZH[G().wave]}` },
  'gen.freq': { name: 'FREQUENCY 頻率旋鈕', desc: '調整所選通道的頻率（每秒重複次數，單位 Hz）。旁邊的 ×10、÷10 可快速換檔。', get: () => (gen.mystery && gen.sel === 1) ? '？？？' : fmtHz(G().f), inc: () => G().f = M.fStep(G().f, 1), dec: () => G().f = M.fStep(G().f, -1), extra: [['÷10', () => G().f = clamp(+(G().f / 10).toPrecision(6), 1, 1e5)], ['×10', () => G().f = clamp(+(G().f * 10).toPrecision(6), 1, 1e5)]] },
  'gen.ampl': { name: 'AMPL 振幅旋鈕', desc: '調整峰對峰電壓 Vpp（最高點到最低點的電壓差），範圍 0.1～20 Vpp。', get: () => G().vpp.toFixed(2) + ' Vpp', inc: () => G().vpp = clamp(round(G().vpp + (G().vpp < 2 ? 0.1 : 0.5), 0.1), 0.1, 20), dec: () => G().vpp = clamp(round(G().vpp - (G().vpp <= 2 ? 0.1 : 0.5), 0.1), 0.1, 20) },
  'gen.offset': { name: 'OFFSET 直流偏移旋鈕', desc: '把整個波形上下平移，範圍 −5～+5 V。', get: () => (G().off >= 0 ? '+' : '') + G().off.toFixed(2) + ' V', inc: () => G().off = clamp(round(G().off + 0.1, 0.1), -5, 5), dec: () => G().off = clamp(round(G().off - 0.1, 0.1), -5, 5) },
  'gen.phase': { name: 'PHASE 相位旋鈕（CH2）', desc: '設定 CH2 相對於 CH1 的相位差，每次 15°。兩通道頻率相同時才有固定的相位差。', get: () => gen.ch[1].phase + '°', inc: () => gen.ch[1].phase = (gen.ch[1].phase + 15) % 360, dec: () => gen.ch[1].phase = (gen.ch[1].phase + 345) % 360 },
  'gen.sel1': { name: 'CH1 設定鍵', desc: '選擇要設定 CH1。旋鈕與波形鍵會作用在亮燈的通道。', get: () => gen.sel === 0 ? '設定中' : '—', press: () => gen.sel = 0 },
  'gen.sel2': { name: 'CH2 設定鍵', desc: '選擇要設定 CH2。', get: () => gen.sel === 1 ? '設定中' : '—', press: () => gen.sel = 1 },
  'gen.out1': { name: 'CH1 OUTPUT 輸出鍵', desc: '亮綠燈時 CH1 的訊號才會送到 BNC 接頭。', get: () => gen.ch[0].out ? 'ON 輸出中' : 'OFF', press: () => gen.ch[0].out = !gen.ch[0].out },
  'gen.out2': { name: 'CH2 OUTPUT 輸出鍵', desc: '亮綠燈時 CH2 的訊號才會送到 BNC 接頭。', get: () => gen.ch[1].out ? 'ON 輸出中' : 'OFF', press: () => gen.ch[1].out = !gen.ch[1].out },
  'gen.bnc1': { name: 'CH1 輸出 BNC 接頭', desc: 'CH1 訊號由此送出，經訊號線接到示波器 CH1 輸入。輸出阻抗 50 Ω。' },
  'gen.bnc2': { name: 'CH2 輸出 BNC 接頭', desc: 'CH2 訊號由此送出，接到示波器 CH2 輸入。' },
  'gen.power': { name: '產生器電源', desc: '開關函數波產生器。', get: () => gen.power ? 'ON' : 'OFF', press: () => gen.power = !gen.power },
  'gen.w.sine': { name: 'SINE 正弦波鍵', desc: '輸出正弦波：最平滑、只有單一頻率的波形。', get: () => G().wave === 'sine' ? '使用中' : '—', press: () => G().wave = 'sine' },
  'gen.w.square': { name: 'SQUARE 方波鍵', desc: '輸出方波：在高、低兩個電壓之間瞬間切換。', get: () => G().wave === 'square' ? '使用中' : '—', press: () => G().wave = 'square' },
  'gen.w.triangle': { name: 'TRIANGLE 三角波鍵', desc: '輸出三角波：電壓以固定速率上升、下降。', get: () => G().wave === 'triangle' ? '使用中' : '—', press: () => G().wave = 'triangle' },
  'gen.w.ramp': { name: 'RAMP 鋸齒波鍵', desc: '輸出鋸齒波：慢慢上升後瞬間下降。', get: () => G().wave === 'ramp' ? '使用中' : '—', press: () => G().wave = 'ramp' },

  'sc.screen': { name: '示波器螢幕', desc: '橫向 10 格、縱向 8 格。Y-T 模式：橫軸時間、縱軸電壓；X-Y 模式：CH1 控制左右、CH2 控制上下。', get: () => scope.mode === 'YT' ? 'Y-T 模式' : 'X-Y 模式' },
  'sc.v1': { name: 'CH1 VOLTS/DIV', desc: '設定 CH1 縱軸每一格代表的電壓。數值越大，波形看起來越矮（訊號本身沒變）。', get: () => vdivLabel(VSTEPS[scope.ch[0].v]) + '/div', inc: () => scope.ch[0].v = Math.min(VSTEPS.length - 1, scope.ch[0].v + 1), dec: () => scope.ch[0].v = Math.max(0, scope.ch[0].v - 1) },
  'sc.v2': { name: 'CH2 VOLTS/DIV', desc: '設定 CH2 縱軸每一格代表的電壓。', get: () => vdivLabel(VSTEPS[scope.ch[1].v]) + '/div', inc: () => scope.ch[1].v = Math.min(VSTEPS.length - 1, scope.ch[1].v + 1), dec: () => scope.ch[1].v = Math.max(0, scope.ch[1].v - 1) },
  'sc.p1': { name: 'CH1 POSITION', desc: '把 CH1 波形上下移動（單位：格）。只改變顯示位置。', get: () => scope.ch[0].pos.toFixed(1) + ' div', inc: () => scope.ch[0].pos = clamp(round(scope.ch[0].pos + 0.2, 0.1), -4, 4), dec: () => scope.ch[0].pos = clamp(round(scope.ch[0].pos - 0.2, 0.1), -4, 4) },
  'sc.p2': { name: 'CH2 POSITION', desc: '把 CH2 波形上下移動（單位：格）。', get: () => scope.ch[1].pos.toFixed(1) + ' div', inc: () => scope.ch[1].pos = clamp(round(scope.ch[1].pos + 0.2, 0.1), -4, 4), dec: () => scope.ch[1].pos = clamp(round(scope.ch[1].pos - 0.2, 0.1), -4, 4) },
  'sc.ch1': { name: 'CH1 開/關', desc: '開啟或關閉 CH1 的顯示。', get: () => scope.ch[0].on ? 'ON' : 'OFF', press: () => scope.ch[0].on = !scope.ch[0].on },
  'sc.ch2': { name: 'CH2 開/關', desc: '開啟或關閉 CH2 的顯示。', get: () => scope.ch[1].on ? 'ON' : 'OFF', press: () => scope.ch[1].on = !scope.ch[1].on },
  'sc.c1': { name: 'CH1 COUPLING 耦合', desc: '每按一次依序切換 DC → AC → GND。DC：完整訊號；AC：去掉直流成分；GND：輸入接地。', get: () => scope.ch[0].cpl, press: () => scope.ch[0].cpl = { DC: 'AC', AC: 'GND', GND: 'DC' }[scope.ch[0].cpl] },
  'sc.c2': { name: 'CH2 COUPLING 耦合', desc: '每按一次依序切換 DC → AC → GND。', get: () => scope.ch[1].cpl, press: () => scope.ch[1].cpl = { DC: 'AC', AC: 'GND', GND: 'DC' }[scope.ch[1].cpl] },
  'sc.time': { name: 'TIME/DIV 時間/格', desc: '設定橫軸每一格代表的時間（1-2-5 檔位）。數值越小，看到的時間範圍越短，波形被「拉寬」。', get: () => fmtTime(TSTEPS[scope.t]) + '/div', inc: () => scope.t = Math.min(TSTEPS.length - 1, scope.t + 1), dec: () => scope.t = Math.max(0, scope.t - 1) },
  'sc.level': { name: 'TRIGGER LEVEL 觸發準位', desc: '訊號以指定斜率通過此電壓時開始畫圖。準位必須在訊號的最低點與最高點之間。', get: () => fmtV(scope.trig.level), inc: () => scope.trig.level = clamp(round(scope.trig.level + lvStep(), lvStep()), -25, 25), dec: () => scope.trig.level = clamp(round(scope.trig.level - lvStep(), lvStep()), -25, 25) },
  'sc.src': { name: 'TRIGGER SOURCE 觸發來源', desc: '選擇用哪個通道的訊號來觸發。', get: () => scope.trig.src ? 'CH2' : 'CH1', press: () => scope.trig.src = 1 - scope.trig.src },
  'sc.slope': { name: 'TRIGGER SLOPE 斜率', desc: '上升緣：訊號往上穿過準位時觸發；下降緣：往下穿過時觸發。', get: () => scope.trig.slope === 'rise' ? '↑ 上升緣' : '↓ 下降緣', press: () => scope.trig.slope = scope.trig.slope === 'rise' ? 'fall' : 'rise' },
  'sc.mode': { name: 'TRIGGER MODE 觸發模式', desc: 'AUTO：找不到觸發點也會持續畫（畫面會跑）；NORMAL：找不到觸發點就保持上一張畫面。', get: () => scope.trig.mode, press: () => scope.trig.mode = scope.trig.mode === 'AUTO' ? 'NORMAL' : 'AUTO' },
  'sc.auto': { name: 'AUTO SET 自動設定', desc: '自動選擇適合的 VOLTS/DIV、TIME/DIV 與觸發準位，並切回 Y-T 模式。', get: () => '按一下執行', press: () => M.autoSet() },
  'sc.run': { name: 'RUN/STOP 執行/停止', desc: '停止時畫面凍結，方便讀數。', get: () => scope.run ? 'RUN 執行中' : 'STOP 已凍結', press: () => scope.run = !scope.run },
  'sc.meas': { name: 'MEASURE 自動量測', desc: '在螢幕上顯示頻率、週期與峰對峰電壓。', get: () => scope.measure ? 'ON' : 'OFF', press: () => scope.measure = !scope.measure },
  'sc.disp': { name: 'DISPLAY 顯示模式', desc: 'Y-T：電壓對時間；X-Y：CH1 當橫軸、CH2 當縱軸，可畫出李賽氏圖形。', get: () => scope.mode === 'YT' ? 'Y-T' : 'X-Y', press: () => scope.mode = scope.mode === 'YT' ? 'XY' : 'YT' },
  'sc.power': { name: '示波器電源', desc: '開關示波器。', get: () => scope.power ? 'ON' : 'OFF', press: () => scope.power = !scope.power },
  'sc.in1': { name: 'CH1 輸入 BNC', desc: 'CH1 訊號輸入端，輸入阻抗 1 MΩ。目前接到產生器 CH1。' },
  'sc.in2': { name: 'CH2 輸入 BNC', desc: 'CH2 訊號輸入端，目前接到產生器 CH2。' },
  'sc.ext': { name: 'EXT TRIG 外部觸發', desc: '外部觸發訊號輸入（本實驗未使用）。' },
};
function lvStep() { return Math.max(0.01, VSTEPS[scope.ch[scope.trig.src].v] * 0.2); }

// ================= 主桌儀器 =================
const genI = buildGenerator(scene, DEFS);
genI.group.position.set(-0.38, 0.9, -1.1);
const scI = buildScope(scene, DEFS);
scI.group.position.set(0.27, 0.9, -1.12);
scene.updateMatrixWorld(true);
const bncWorld = id => PARTS[id].holder.localToWorld(new THREE.Vector3(0, 0, 0.022));
buildCable(scene, bncWorld('gen.bnc1'), bncWorld('sc.in1'), 0x15181c, 0.2, 0xe8c020);
buildCable(scene, bncWorld('gen.bnc2'), bncWorld('sc.in2'), 0x15181c, 0.13, 0x20a8e0);

const sprGen = labelSprite('函數波產生器', { size: 0.055 }); sprGen.position.set(-0.38, 1.17, -1.1); scene.add(sprGen);
const sprSc = labelSprite('示波器', { size: 0.055 }); sprSc.position.set(0.27, 1.31, -1.12); scene.add(sprSc);
sprGen.userData.near = 1.7; sprSc.userData.near = 1.7;
const labels = [sprGen, sprSc];

// 頻率計（疊在產生器上）
const fc = new THREE.Group(); fc.position.set(-0.38, 1.07, -1.12); scene.add(fc);
rbox(0.36, 0.07, 0.26, 0.008, std(0x2e3a48, 0.5, 0.2), fc, 0, 0.035, 0);
box(0.34, 0.06, 0.002, std(0x1a2028, 0.5), fc, 0, 0.035, 0.131, false);
const fcT = smallDisplay(fc, 0.2, 0.04, 500, 100, -0.05, 0.036, 0.133);
const fcTitle = canvasTex(256, 64, g => { g.fillStyle = '#1a2028'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#9fb3c8'; g.font = `700 22px ${FONT}`; g.fillText('頻率計 (CH1)', 10, 26); g.font = `600 16px ${FONT}`; g.fillText('FREQ COUNTER', 10, 52); });
mesh(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshBasicMaterial({ map: fcTitle.t }), fc, 0.115, 0.04, 0.133, false);

// 數位電表
const dmm = new THREE.Group(); dmm.position.set(-1.0, 0.9, -1.12); dmm.rotation.set(0, 0.35, 0); scene.add(dmm);
const dmmBody = new THREE.Group(); dmmBody.rotation.x = -0.35; dmmBody.position.y = 0.09; dmm.add(dmmBody);
rbox(0.1, 0.19, 0.04, 0.01, std(0xf0b429, 0.55), dmmBody, 0, 0, 0);
box(0.085, 0.17, 0.004, std(0x2b2f35, 0.6), dmmBody, 0, 0, 0.021, false);
const dmmT = smallDisplay(dmmBody, 0.075, 0.042, 300, 168, 0, 0.05, 0.024);
const dial = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 24), std(0x444a52, 0.5), dmmBody, 0, -0.03, 0.026); dial.rotation.x = Math.PI / 2;
box(0.006, 0.03, 0.004, std(0xffffff, 0.5), dmmBody, 0, -0.03, 0.032, false);
for (const [x, c] of [[-0.022, 0x111111], [0.022, 0xd22222]]) { const j = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), std(c, 0.5), dmmBody, x, -0.075, 0.024); j.rotation.x = Math.PI / 2; }
const dmmLbl = labelSprite('數位電表 (CH1)', { size: 0.032 }); dmmLbl.userData.near = 0.45; dmmLbl.position.set(-1.0, 1.14, -1.1); scene.add(dmmLbl); labels.push(dmmLbl);

// 指針式電壓計
const am = new THREE.Group(); am.position.set(0.8, 0.9, -1.12); am.rotation.y = -0.25; scene.add(am);
rbox(0.2, 0.16, 0.1, 0.01, std(0xe9e6df, 0.6), am, 0, 0.08, 0);
const amFace = canvasTex(400, 260, g => {
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, 400, 260); g.strokeStyle = '#222'; g.lineWidth = 3;
  g.beginPath(); g.arc(200, 250, 170, Math.PI * 1.22, Math.PI * 1.78); g.stroke();
  g.font = `700 22px ${FONT}`; g.fillStyle = '#222'; g.textAlign = 'center';
  for (let i = -10; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * 0.95; const r0 = i % 5 ? 160 : 150; g.beginPath(); g.moveTo(200 + Math.cos(a) * r0, 250 + Math.sin(a) * r0); g.lineTo(200 + Math.cos(a) * 172, 250 + Math.sin(a) * 172); g.stroke(); if (i % 5 === 0) g.fillText(i, 200 + Math.cos(a) * 128, 258 + Math.sin(a) * 128); }
  g.font = `800 30px ${FONT}`; g.fillText('V', 200, 200); g.font = `600 17px ${FONT}`; g.fillText('DC 電壓計（接 CH1）', 200, 236);
});
mesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ map: amFace.t }), am, 0, 0.095, 0.0505, false);
const needle = new THREE.Group(); needle.position.set(0, 0.0435, 0.053); am.add(needle);
box(0.002, 0.085, 0.002, std(0xc81e1e, 0.4), needle, 0, 0.042, 0, false);
mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 16), std(0x222222), needle, 0, 0, 0).rotation.x = Math.PI / 2;
let needleA = 0;

// 麵包板 + LED + 喇叭
const bb = new THREE.Group(); bb.position.set(0.72, 0.9, -0.75); scene.add(bb);
box(0.17, 0.01, 0.055, std(0xf5f5f0, 0.7), bb, 0, 0.005, 0);
for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) box(0.004, 0.002, 0.004, std(0x555555), bb, -0.075 + i * 0.01, 0.011, -0.016 + j * 0.011, false);
const ledM = new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff2020, emissiveIntensity: 0, transparent: true, opacity: 0.9, roughness: 0.2 });
mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 16), ledM, bb, 0.02, 0.024, 0);
mesh(new THREE.SphereGeometry(0.0055, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), ledM, bb, 0.02, 0.03, 0);
const ledLight = new THREE.PointLight(0xff3030, 0, 0.6, 2); ledLight.position.set(0.74, 0.96, -0.75); scene.add(ledLight);
const res = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 10), std(0xd9b98a, 0.6), bb, -0.02, 0.018, 0); res.rotation.z = Math.PI / 2;
const wireM = std(0xe8c020, 0.5);
const wire = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.06, 0.015, 0.01), new THREE.Vector3(-0.1, 0.03, 0.06), new THREE.Vector3(-0.3, 0.012, 0.05)]);
mesh(new THREE.TubeGeometry(wire, 20, 0.0018, 6), wireM, bb);
const ledLbl = labelSprite('LED（接 CH1）', { size: 0.026 }); ledLbl.userData.near = 0.45; ledLbl.position.set(0.72, 0.99, -0.75); scene.add(ledLbl); labels.push(ledLbl);

const spk = new THREE.Group(); spk.position.set(-0.95, 0.9, -0.72); spk.rotation.y = 0.3; scene.add(spk);
rbox(0.11, 0.15, 0.1, 0.008, std(0x2b2f35, 0.6), spk, 0, 0.075, 0);
const cone = mesh(new THREE.ConeGeometry(0.038, 0.02, 24, 1, true), std(0x555a60, 0.8, 0, { side: THREE.DoubleSide }), spk, 0, 0.085, 0.048); cone.rotation.x = -Math.PI / 2;
mesh(new THREE.CircleGeometry(0.012, 16), std(0x1a1a1a, 0.5), spk, 0, 0.085, 0.052, false);
const spkLbl = labelSprite('喇叭（CH1）', { size: 0.028 }); spkLbl.userData.near = 0.45; spkLbl.position.set(-0.95, 1.1, -0.72); scene.add(spkLbl); labels.push(spkLbl);

// 筆電（頻譜）
const lap = new THREE.Group(); lap.position.set(1.08, 0.9, -1.05); lap.rotation.y = -0.5; scene.add(lap);
box(0.32, 0.015, 0.22, std(0x9aa3ad, 0.35, 0.7), lap, 0, 0.0075, 0);
box(0.28, 0.002, 0.1, std(0x2b2f35, 0.6), lap, 0, 0.016, 0.02, false);
const lid = new THREE.Group(); lid.position.set(0, 0.015, -0.11); lid.rotation.x = -0.25; lap.add(lid);
box(0.32, 0.21, 0.01, std(0x9aa3ad, 0.35, 0.7), lid, 0, 0.105, 0);
const lapT = smallDisplay(lid, 0.3, 0.19, 480, 304, 0, 0.105, 0.0055);

// ================= 學生桌：小示波器與電源供應器 =================
const miniTex = canvasTex(256, 200);
function miniScope(x, z, rotY = 0) {
  const g0 = new THREE.Group(); g0.position.set(x, 0.9, z); g0.rotation.y = rotY; scene.add(g0);
  rbox(0.36, 0.2, 0.26, 0.01, std(0x405060, 0.55, 0.15), g0, 0, 0.1, 0);
  box(0.2, 0.15, 0.002, std(0x15191e, 0.6), g0, -0.06, 0.1, 0.131, false);
  mesh(new THREE.PlaneGeometry(0.19, 0.14), new THREE.MeshBasicMaterial({ map: miniTex.t, toneMapped: false }), g0, -0.06, 0.1, 0.133, false);
  for (let i = 0; i < 4; i++) { const k = mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.012, 20), std(0x2a2f36, 0.5), g0, 0.08 + (i % 2) * 0.05, 0.15 - Math.floor(i / 2) * 0.06, 0.136); k.rotation.x = Math.PI / 2; }
  return g0;
}
miniScope(-3.6, 1.45, 0); miniScope(3.6, 1.45, 0); miniScope(-3.3, 4.05, 0);
const psuTex = canvasTex(400, 160);
function psu(x, z, rotY = 0) {
  const g0 = new THREE.Group(); g0.position.set(x, 0.9, z); g0.rotation.y = rotY; scene.add(g0);
  rbox(0.26, 0.15, 0.24, 0.01, std(0xd9dde2, 0.55, 0.1), g0, 0, 0.075, 0);
  box(0.2, 0.06, 0.002, std(0x111111, 0.5), g0, -0.01, 0.105, 0.121, false);
  mesh(new THREE.PlaneGeometry(0.19, 0.055), new THREE.MeshBasicMaterial({ map: psuTex.t, toneMapped: false }), g0, -0.01, 0.105, 0.123, false);
  for (const [px, c] of [[-0.07, 0xd22222], [-0.03, 0x111111], [0.06, 0x2a2f36], [0.1, 0x2a2f36]]) { const k = mesh(new THREE.CylinderGeometry(px > 0 ? 0.014 : 0.007, px > 0 ? 0.015 : 0.007, 0.012, 16), std(c, 0.5), g0, px, 0.04, 0.126); k.rotation.x = Math.PI / 2; }
  return g0;
}
psu(3.0, 1.5); psu(7.35, -0.6, -Math.PI / 2);
// 側桌：馬達風扇（由電源供應器驅動）
const motor = new THREE.Group(); motor.position.set(7.3, 0.9, 0.35); motor.rotation.y = -Math.PI / 2; scene.add(motor);
box(0.16, 0.012, 0.12, std(0x6b4a2e, 0.7), motor, 0, 0.006, 0);
mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1), std(0xb7bcc2, 0.3, 0.8), motor, 0, 0.06, -0.02);
const mot = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 20), std(0xb7bcc2, 0.3, 0.8), motor, 0, 0.12, -0.02); mot.rotation.x = Math.PI / 2;
const prop = new THREE.Group(); prop.position.set(0, 0.12, 0.02); motor.add(prop);
for (let i = 0; i < 3; i++) { const b = box(0.012, 0.07, 0.003, std(0xff8c1a, 0.5), prop, 0, 0, 0); b.geometry.translate(0, 0.035, 0); b.rotation.z = i * Math.PI * 2 / 3; }
const motLbl = labelSprite('直流馬達風扇', { size: 0.03 }); motLbl.position.set(7.3, 1.13, 0.35); scene.add(motLbl); labels.push(motLbl);
miniScope(7.35, 0.95, -Math.PI / 2);
// 側桌電腦螢幕（儀表板）
const mon = new THREE.Group(); mon.position.set(7.55, 0.9, -1.0); mon.rotation.y = -Math.PI / 2; scene.add(mon);
box(0.12, 0.01, 0.1, std(0x222222), mon, 0, 0.005, 0); box(0.03, 0.22, 0.02, std(0x222222), mon, 0, 0.12, -0.02);
box(0.5, 0.3, 0.025, std(0x1a1a1a, 0.4), mon, 0, 0.33, 0);
const monT = smallDisplay(mon, 0.47, 0.27, 560, 320, 0, 0.33, 0.0135);

// ================= 人物 =================
const teacher = makePerson({ name: '李老師', role: 'teacher', shirt: 0x5577aa, pants: 0x30343c, hair: 0x2a2420, coat: true, glasses: true });
teacher.root.position.set(1.75, 0, -0.55); teacher.root.rotation.y = -0.75; teacher.baseYaw = -0.75; scene.add(teacher.root);
const S1 = makePerson({ name: '小安', role: 'student', seated: true, shirt: 0xf2f2f2, pants: 0x1e3a6b, hair: 0x15100c, scale: 0.94 });
S1.root.position.set(-4.1, 0, 2.3); S1.root.rotation.y = Math.PI; S1.baseYaw = Math.PI;
const S2 = makePerson({ name: '小晴', role: 'student', seated: true, shirt: 0xf2f2f2, pants: 0x1e3a6b, hair: 0x2b1a10, longHair: true, scale: 0.92 });
S2.root.position.set(-3.1, 0, 2.3); S2.root.rotation.y = Math.PI; S2.baseYaw = Math.PI;
const S3 = makePerson({ name: '小宇', role: 'student', seated: true, shirt: 0x2f6fb0, pants: 0x1e3a6b, hair: 0x15100c, glasses: true, scale: 0.95 });
S3.root.position.set(3.1, 0, 2.3); S3.root.rotation.y = Math.PI; S3.baseYaw = Math.PI;
const S4 = makePerson({ name: '小哲', role: 'student', seated: true, shirt: 0xf2f2f2, pants: 0x1e3a6b, hair: 0x1a1410, scale: 0.95 });
S4.root.position.set(-4.1, 0, 4.9); S4.root.rotation.y = Math.PI; S4.baseYaw = Math.PI;
const PEOPLE = [teacher, S1, S2, S3, S4];
for (const p of PEOPLE) {
  scene.add(p.root);
  const s = labelSprite(p.name, { size: p.role === 'teacher' ? 0.1 : 0.09, bg: p.role === 'teacher' ? 'rgba(30,80,160,.9)' : 'rgba(20,30,48,.82)' });
  s.position.set(0, p.seated ? 1.62 : 2.0, 0); s.userData.near = 1.6; p.root.add(s); labels.push(s);
  p.root.traverse(m => { if (m.isMesh) PICKABLE.push(m); });
}
let qaIndex = 0; const studentQA = new Map([[S1, STUDENT_QA[0]], [S2, STUDENT_QA[2]], [S3, STUDENT_QA[1]], [S4, STUDENT_QA[3]]]);

// ================= 顯示器繪製 =================
const SC = { W: 720, H: 600, gx: 40, gy: 40, gw: 640, gh: 512, div: 64 };
const COL = ['#ffe14d', '#4dd8ff'];
let lastTraces = null, lastT0 = 0, trigState = '';
function drawScope(T) {
  const g = scI.scr.g, { W, H, gx, gy, gw, gh, div } = SC;
  g.save();
  g.fillStyle = '#030b08'; g.fillRect(0, 0, W, H);
  if (!scope.power) { g.restore(); scI.scr.t.needsUpdate = true; return; }
  // 格線
  g.strokeStyle = 'rgba(150,170,160,.33)'; g.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(gx + i * div + 0.5, gy); g.lineTo(gx + i * div + 0.5, gy + gh); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(gx, gy + j * div + 0.5); g.lineTo(gx + gw, gy + j * div + 0.5); g.stroke(); }
  g.fillStyle = 'rgba(180,200,190,.5)';
  for (let i = 0; i <= 50; i++) { g.fillRect(gx + i * div / 5 - 1, gy + gh / 2 - 4, 2, 8); }
  for (let j = 0; j <= 40; j++) { g.fillRect(gx + gw / 2 - 4, gy + j * div / 5 - 1, 8, 2); }
  g.strokeStyle = 'rgba(200,220,210,.8)'; g.lineWidth = 2; g.strokeRect(gx, gy, gw, gh);

  const tdiv = TSTEPS[scope.t], Wt = 10 * tdiv;
  let traces;
  if (!scope.run && lastTraces) traces = lastTraces;
  else if (scope.mode === 'YT') {
    let t0 = M.findTrigger(T, Wt);
    if (t0 !== null) trigState = 'Trig\'d';
    else if (scope.trig.mode === 'AUTO') { t0 = T + Math.random() * Wt * 3; trigState = 'Auto'; }
    else { trigState = 'Wait'; t0 = null; }
    if (t0 === null && lastTraces && lastTraces.mode === 'YT') traces = lastTraces;
    else {
      if (t0 === null) t0 = lastT0;
      lastT0 = t0;
      traces = { mode: 'YT', ch: [] };
      for (let i = 0; i < 2; i++) {
        const f = gen.ch[i].f, dense = M.chActive(i) && f * Wt > 220 && scope.ch[i].cpl !== 'GND';
        if (dense) {
          let mn = 1e9, mx = -1e9; for (let k = 0; k < 400; k++) { const v = M.scopeIn(i, t0 + k / 400 / f); mn = Math.min(mn, v); mx = Math.max(mx, v); }
          traces.ch.push({ dense: true, mn, mx });
        } else {
          const N = 900, arr = new Float32Array(N + 1);
          for (let k = 0; k <= N; k++) arr[k] = M.scopeIn(i, t0 + k / N * Wt);
          traces.ch.push({ arr });
        }
      }
    }
  } else {
    const f1 = gen.ch[0].f, f2 = gen.ch[1].f;
    const win = (M.chActive(0) || M.chActive(1)) ? 4 / Math.min(M.chActive(0) ? f1 : 1e9, M.chActive(1) ? f2 : 1e9) : Wt;
    const N = 2400, xs = new Float32Array(N + 1), ys = new Float32Array(N + 1);
    for (let k = 0; k <= N; k++) { const t = T + k / N * win; xs[k] = M.scopeIn(0, t); ys[k] = M.scopeIn(1, t); }
    traces = { mode: 'XY', xs, ys }; trigState = 'XY';
  }
  lastTraces = traces;
  g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
  const yOf = (i, v) => gy + gh / 2 - (v / VSTEPS[scope.ch[i].v] + scope.ch[i].pos) * div;
  g.lineJoin = 'round';
  if (traces.mode === 'YT') {
    for (let i = 1; i >= 0; i--) {
      if (!scope.ch[i].on) continue;
      const tr = traces.ch[i];
      g.strokeStyle = COL[i]; g.fillStyle = COL[i]; g.shadowColor = COL[i]; g.shadowBlur = 10; g.lineWidth = 2.4;
      if (tr.dense) { g.globalAlpha = 0.55; const a = yOf(i, tr.mx), b = yOf(i, tr.mn); g.fillRect(gx, a, gw, Math.max(2, b - a)); g.globalAlpha = 1; }
      else { g.beginPath(); const N = tr.arr.length - 1; for (let k = 0; k <= N; k++) { const x = gx + k / N * gw, y = yOf(i, tr.arr[k]); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    }
  } else if (scope.ch[0].on || scope.ch[1].on) {
    const c = '#7dff9a';
    g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 10; g.lineWidth = 2.2; g.beginPath();
    const v0 = VSTEPS[scope.ch[0].v], v1 = VSTEPS[scope.ch[1].v];
    for (let k = 0; k < traces.xs.length; k++) { const x = gx + gw / 2 + (traces.xs[k] / v0 + scope.ch[0].pos) * div, y = gy + gh / 2 - (traces.ys[k] / v1 + scope.ch[1].pos) * div; k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  g.restore(); g.shadowBlur = 0;
  // 標記
  g.font = `800 20px ${FONT}`; g.textBaseline = 'middle';
  if (scope.mode === 'YT') {
    for (let i = 0; i < 2; i++) { if (!scope.ch[i].on) continue; const y = clamp(yOf(i, 0), gy, gy + gh); g.fillStyle = COL[i]; g.beginPath(); g.moveTo(gx - 4, y); g.lineTo(gx - 22, y - 11); g.lineTo(gx - 22, y + 11); g.fill(); g.fillStyle = '#000'; g.font = `800 15px ${FONT}`; g.fillText(i + 1, gx - 20, y + 1); }
    const s = scope.trig.src; const ty = clamp(yOf(s, scope.trig.level), gy, gy + gh);
    g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(gx + gw + 4, ty); g.lineTo(gx + gw + 22, ty - 11); g.lineTo(gx + gw + 22, ty + 11); g.fill(); g.fillStyle = '#000'; g.font = `800 14px ${FONT}`; g.fillText('T', gx + gw + 12, ty + 1);
    g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(gx, gy - 4); g.lineTo(gx - 9, gy - 18); g.lineTo(gx + 9, gy - 18); g.fill();
  }
  // 上方狀態列
  g.font = `800 19px ${FONT}`; g.textBaseline = 'middle';
  const run = scope.run ? 'RUN' : 'STOP';
  g.fillStyle = scope.run ? '#34d058' : '#ff4d4d'; g.fillRect(gx + 24, 8, 66, 26); g.fillStyle = '#000'; g.textAlign = 'center'; g.fillText(run, gx + 57, 22);
  g.textAlign = 'left'; g.fillStyle = '#cfe'; g.fillText(scope.mode === 'YT' ? 'Y-T' : 'X-Y', gx + 102, 22);
  const st = scope.mode === 'XY' ? '' : (scope.run ? trigState : 'Stop');
  g.fillStyle = st === 'Trig\'d' ? '#7dff9a' : st === 'Auto' ? '#ffcf4d' : '#ff8080';
  g.fillText(st === 'Trig\'d' ? 'Trig\'d 已觸發' : st === 'Auto' ? 'Auto 未觸發' : st === 'Wait' ? 'Wait 等待觸發' : st, gx + 160, 22);
  g.textAlign = 'right'; g.fillStyle = '#ff9a3c';
  if (scope.mode === 'YT') g.fillText(`T ${scope.trig.src ? 'CH2' : 'CH1'} ${scope.trig.slope === 'rise' ? '↑' : '↓'} ${fmtV(scope.trig.level)}  ${scope.trig.mode}`, gx + gw, 22);
  // 下方設定列
  g.textAlign = 'left';
  const by = gy + gh + 24;
  for (let i = 0; i < 2; i++) {
    const x = gx + i * 200;
    g.fillStyle = scope.ch[i].on ? COL[i] : '#555'; g.fillRect(x, by - 13, 38, 26); g.fillStyle = '#000'; g.fillText(`CH${i + 1}`, x + 2, by);
    g.fillStyle = scope.ch[i].on ? COL[i] : '#666'; g.fillText(`${vdivLabel(VSTEPS[scope.ch[i].v])}/div ${scope.ch[i].cpl}`, x + 44, by);
  }
  g.fillStyle = '#fff'; g.fillText(scope.mode === 'YT' ? `M ${fmtTime(tdiv)}/div` : 'X = CH1　Y = CH2', gx + 410, by);
  // 量測
  if (scope.measure) {
    const lines = [];
    for (let i = 0; i < 2; i++) {
      if (!scope.ch[i].on) continue;
      const act = M.chActive(i) && scope.ch[i].cpl !== 'GND';
      const c = gen.ch[i];
      lines.push([COL[i], act ? `CH${i + 1}  f=${fmtHz(c.f)}  T=${fmtTime(1 / c.f)}  Vpp=${fmtV(c.vpp)}` : `CH${i + 1}  f=----  Vpp=${fmtV(0)}`]);
    }
    if (lines.length) {
      g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(gx + 6, gy + 6, 470, 12 + lines.length * 26);
      g.font = `700 18px ${FONT}`; lines.forEach(([c, s], k) => { g.fillStyle = c; g.fillText(s, gx + 16, gy + 22 + k * 26); });
    }
  }
  g.restore();
  scI.scr.t.needsUpdate = true;
}

function waveIcon(g, type, x, y, w, h, color) {
  g.strokeStyle = color; g.lineWidth = 3; g.beginPath();
  for (let k = 0; k <= 60; k++) { const p = k / 60 * 2; const v = M.wf(type, p); const X = x + k / 60 * w, Y = y - v * h / 2; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }
  g.stroke();
}
function drawGen() {
  const { g, t } = genI.disp, W = 600, H = 238;
  g.fillStyle = gen.power ? '#0b1f33' : '#05080b'; g.fillRect(0, 0, W, H);
  if (gen.power) {
    const c = G(), col = COL[gen.sel];
    g.fillStyle = col; g.fillRect(0, 0, W, 40); g.fillStyle = '#000'; g.font = `800 24px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText(`CH${gen.sel + 1}  ${WAVE_EN[c.wave]}  ${WAVE_ZH[c.wave]}`, 14, 21);
    waveIcon(g, c.wave, 470, 21, 110, 26, '#000');
    g.fillStyle = '#e8f4ff'; g.font = `800 54px ${FONT}`;
    g.fillText((gen.mystery && gen.sel === 1) ? '？？？  Hz' : fmtHz(c.f), 20, 92);
    g.font = `700 25px ${FONT}`; g.fillStyle = '#9fd3ff';
    g.fillText(`振幅 AMPL  ${c.vpp.toFixed(2)} Vpp`, 20, 145);
    g.fillText(`偏移 OFFSET  ${(c.off >= 0 ? '+' : '') + c.off.toFixed(2)} V`, 20, 180);
    if (gen.sel === 1) { g.textAlign = 'right'; g.fillText(`相位 ${gen.ch[1].phase}°`, 580, 145); g.textAlign = 'left'; }
    for (let i = 0; i < 2; i++) { const on = gen.ch[i].out; g.fillStyle = on ? '#33dd66' : '#555'; g.fillRect(20 + i * 290, 204, 270, 28); g.fillStyle = on ? '#002b10' : '#ccc'; g.font = `800 19px ${FONT}`; g.fillText(`CH${i + 1} OUTPUT ${on ? 'ON' : 'OFF'}`, 30 + i * 290, 219); }
  }
  t.needsUpdate = true;
}
function drawAux(T) {
  // 頻率計
  { const { g, t } = fcT; g.fillStyle = '#100'; g.fillRect(0, 0, 500, 100); g.font = `700 62px "Courier New",monospace`; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = '#ff3b2f'; g.shadowColor = '#f00'; g.shadowBlur = 12;
    const on = M.chActive(0); g.fillText(on ? gen.ch[0].f.toFixed(3) : '0.000', 400, 52); g.shadowBlur = 0; g.font = `700 30px ${FONT}`; g.fillText('Hz', 480, 58); t.needsUpdate = true; }
  // 數位電表
  { const { g, t } = dmmT; g.fillStyle = '#b8c4a8'; g.fillRect(0, 0, 300, 168); g.fillStyle = '#1a1f14'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `700 70px "Courier New",monospace`;
    let v = M.trueRms(0); v += (Math.random() - 0.5) * 0.002 * (v > 0); g.fillText(v.toFixed(3), 240, 82); g.font = `700 32px ${FONT}`; g.fillText('V', 290, 90); g.textAlign = 'left'; g.font = `700 20px ${FONT}`; g.fillText('TRUE RMS  AC+DC', 12, 22); g.fillText('V~', 12, 145); t.needsUpdate = true; }
  // 筆電：頻譜（CH1 的諧波）
  { const { g, t } = lapT, W = 480, H = 304; g.fillStyle = '#0f1724'; g.fillRect(0, 0, W, H); g.fillStyle = '#1e2a3c'; g.fillRect(0, 0, W, 34);
    g.fillStyle = '#e6f0ff'; g.font = `700 18px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('頻譜分析 Spectrum (CH1)', 12, 18);
    const c = gen.ch[0], on = M.chActive(0);
    g.strokeStyle = '#33475e'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(40, 60 + i * 45); g.lineTo(W - 16, 60 + i * 45); g.stroke(); }
    for (let n = 1; n <= 9; n++) {
      let a = 0; if (on) { if (c.wave === 'sine') a = n === 1 ? 1 : 0; else if (c.wave === 'square') a = n % 2 ? 1 / n : 0; else if (c.wave === 'triangle') a = n % 2 ? 1 / (n * n) : 0; else a = 1 / n; }
      const h = a * 190 * (0.97 + 0.03 * Math.sin(T * 9 + n)); const x = 40 + (n - 1) * 47;
      const gr = g.createLinearGradient(0, 240 - h, 0, 240); gr.addColorStop(0, '#4dd8ff'); gr.addColorStop(1, '#2a6fd6'); g.fillStyle = gr; g.fillRect(x, 240 - h, 30, h);
      g.fillStyle = '#9fb3c8'; g.font = `600 14px ${FONT}`; g.textAlign = 'center'; g.fillText(n === 1 ? 'f' : n + 'f', x + 15, 256);
    }
    g.textAlign = 'left'; g.fillStyle = '#ffd166'; g.font = `700 16px ${FONT}`; g.fillText(on ? `基頻 f = ${fmtHz(c.f)}   ${WAVE_ZH[c.wave]}` : '無訊號（CH1 OUTPUT OFF）', 14, 286); t.needsUpdate = true; }
  // 小示波器
  { const { g, t } = miniTex; g.fillStyle = '#031008'; g.fillRect(0, 0, 256, 200); g.strokeStyle = 'rgba(120,160,140,.35)'; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(8 + i * 30, 10); g.lineTo(8 + i * 30, 190); g.stroke(); } for (let j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(8, 10 + j * 30); g.lineTo(248, 10 + j * 30); g.stroke(); }
    g.strokeStyle = '#7dff9a'; g.lineWidth = 2.5; g.shadowColor = '#7dff9a'; g.shadowBlur = 8; g.beginPath(); for (let x = 0; x <= 240; x += 3) { const y = 100 - 55 * Math.sin(x / 240 * 6 * Math.PI) - 3 * Math.sin(x * 0.7 + T * 30) * 0.3; x ? g.lineTo(8 + x, y) : g.moveTo(8, y); } g.stroke(); g.shadowBlur = 0; t.needsUpdate = true; }
  // 電源供應器
  { const { g, t } = psuTex; g.fillStyle = '#100'; g.fillRect(0, 0, 400, 160); g.font = `700 70px "Courier New",monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ff3b2f'; g.fillText('12.0', 10, 80); g.fillStyle = '#3bff6a'; g.fillText((0.35 + 0.01 * Math.sin(T * 3)).toFixed(2), 210, 80); g.font = `700 24px ${FONT}`; g.fillStyle = '#ff3b2f'; g.fillText('V', 165, 115); g.fillStyle = '#3bff6a'; g.fillText('A', 370, 115); t.needsUpdate = true; }
  // 儀表板螢幕
  { const { g, t } = monT, W = 560, H = 320; g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d3557'; g.fillRect(0, 0, W, 40); g.fillStyle = '#fff'; g.font = `700 20px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('實驗室儀表板', 14, 20);
    const tiles = [['室溫', (24.6 + 0.1 * Math.sin(T / 5)).toFixed(1) + ' °C'], ['濕度', '58 %'], ['CH1 頻率', M.chActive(0) ? fmtHz(gen.ch[0].f) : '—'], ['CH1 有效值', M.trueRms(0).toFixed(3) + ' V']];
    tiles.forEach(([a, b], i) => { const x = 14 + (i % 2) * 270, y = 54 + Math.floor(i / 2) * 76; g.fillStyle = '#fff'; g.fillRect(x, y, 260, 66); g.strokeStyle = '#d7dee8'; g.strokeRect(x, y, 260, 66); g.fillStyle = '#5b6b7d'; g.font = `600 16px ${FONT}`; g.fillText(a, x + 12, y + 18); g.fillStyle = '#1d3557'; g.font = `800 26px ${FONT}`; g.fillText(b, x + 12, y + 46); });
    g.strokeStyle = '#2a6fd6'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= 532; x += 4) { const y = 270 - 28 * Math.sin(x / 40 + T * 2) * Math.exp(-((x - 266) ** 2) / 60000); x ? g.lineTo(14 + x, y) : g.moveTo(14, y); } g.stroke(); t.needsUpdate = true; }
}

// ================= 視覺同步 =================
function setBtn(id, on, col = 0xffb020, int = 0.9) { const p = PARTS[id]; if (!p) return; p.mat.emissive.setHex(on ? col : 0x000000); p.mat.emissiveIntensity = on ? int : 0; }
const knobAngle = (frac) => (0.5 - frac) * Math.PI * 1.5;
function refresh() {
  const c = G();
  for (const w of M.WAVES) setBtn('gen.w.' + w, gen.power && c.wave === w);
  setBtn('gen.sel1', gen.power && gen.sel === 0, 0xffd84d, 0.8); setBtn('gen.sel2', gen.power && gen.sel === 1, 0x4dd8ff, 0.8);
  setBtn('gen.out1', gen.power && gen.ch[0].out, 0x33ff66, 0.7); setBtn('gen.out2', gen.power && gen.ch[1].out, 0x33ff66, 0.7);
  genI.led1.emissiveIntensity = gen.power && gen.ch[0].out ? 3 : 0; genI.led2.emissiveIntensity = gen.power && gen.ch[1].out ? 3 : 0;
  setBtn('gen.power', gen.power, 0x33ff66, 0.5);
  PARTS['gen.freq'].rot.rotation.z = knobAngle(Math.log10(c.f) / 5) * 2;
  PARTS['gen.ampl'].rot.rotation.z = knobAngle(c.vpp / 20);
  PARTS['gen.offset'].rot.rotation.z = knobAngle((c.off + 5) / 10);
  PARTS['gen.phase'].rot.rotation.z = knobAngle(gen.ch[1].phase / 360);
  for (let i = 0; i < 2; i++) {
    PARTS['sc.v' + (i + 1)].rot.rotation.z = knobAngle(scope.ch[i].v / (VSTEPS.length - 1));
    PARTS['sc.p' + (i + 1)].rot.rotation.z = knobAngle((scope.ch[i].pos + 4) / 8);
    setBtn('sc.ch' + (i + 1), scope.power && scope.ch[i].on, i ? 0x4dd8ff : 0xffd84d, 0.8);
    setBtn('sc.c' + (i + 1), scope.power && scope.ch[i].cpl !== 'DC', 0xffb020, 0.5);
  }
  PARTS['sc.time'].rot.rotation.z = knobAngle(scope.t / (TSTEPS.length - 1));
  PARTS['sc.level'].rot.rotation.z = knobAngle(clamp((scope.trig.level + 10) / 20, 0, 1));
  setBtn('sc.run', scope.power, scope.run ? 0x33ff66 : 0xff3030, 0.7);
  setBtn('sc.meas', scope.power && scope.measure, 0xffb020, 0.6);
  setBtn('sc.disp', scope.power && scope.mode === 'XY', 0x7dff9a, 0.7);
  setBtn('sc.src', scope.power && scope.trig.src === 1, 0x4dd8ff, 0.5);
  setBtn('sc.slope', scope.power && scope.trig.slope === 'fall', 0xffb020, 0.5);
  setBtn('sc.mode', scope.power && scope.trig.mode === 'NORMAL', 0xffb020, 0.5);
  setBtn('sc.power', scope.power, 0x33ff66, 0.5);
  setBtn('sc.auto', false);
  drawGen();
  syncUI();
  Audio.update();
  if (popPart) updatePopover();
}

// ================= 高亮提示 =================
const ringTex = canvasTex(256, 256, g => { g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke(); }).t;
const rectTex = canvasTex(256, 256, g => { g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.roundRect(10, 10, 236, 236, 30); g.stroke(); }).t;
const HL = { lesson: [], select: [] };
function setHL(kind, ids, color) {
  for (const m of HL[kind]) m.parent.remove(m);
  HL[kind] = [];
  for (const id of ids || []) {
    const p = PARTS[id]; if (!p) continue;
    const mat = new THREE.MeshBasicMaterial({ map: p.shape === 'ring' ? ringTex : rectTex, color, transparent: true, depthTest: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.scale.set(p.sizeW, p.sizeH, 1); m.position.copy(p.local); m.renderOrder = 10;
    p.panel.group.add(m); HL[kind].push(m);
  }
}

// ================= 相機預設 =================
function wp(obj, x, y, z) { return obj.localToWorld(new THREE.Vector3(x, y, z)); }
// 依視窗比例自動計算距離，讓目標物完整入鏡
function fitDist(w, h) {
  const R = freeRect(), tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * (R.b - R.t) / innerHeight, asp = (R.r - R.l) / (R.b - R.t);
  return Math.max((h / 2) / tv, (w / 2) / (tv * asp)) * 1.1;
}
function frontView(obj, lx, ly, lz, w, h, up = 0.18) {
  const t = wp(obj, lx, ly, lz), d = fitDist(w, h);
  const dir = new THREE.Vector3(0, up, 1).normalize().multiplyScalar(d);
  return [t.clone().add(dir), t];
}
const PRESETS = {
  overview: () => [new THREE.Vector3(0.6, 3.05, 5.6), new THREE.Vector3(0, 0.95, -1.6)],
  bench: () => { const t = new THREE.Vector3(0.1, 1.02, -1.0); return [t.clone().add(new THREE.Vector3(0, 0.45, 1).normalize().multiplyScalar(fitDist(2.2, 0.6))), t]; },
  gen: () => frontView(genI.group, 0, 0.11, genI.D / 2, genI.W * 1.05, 0.26),
  scope: () => frontView(scI.group, 0, scI.H / 2, scI.D / 2, scI.W * 1.05, scI.H * 1.1),
  screen: () => frontView(scI.group, -0.1, 0.168, scI.D / 2, 0.3, 0.26, 0.08),
  teacher: () => [new THREE.Vector3(0.9, 1.65, 1.5), new THREE.Vector3(1.6, 1.3, -0.55)],
  students: () => [new THREE.Vector3(0, 2.2, -0.3), new THREE.Vector3(-1.5, 1.0, 3)],
  board: () => [new THREE.Vector3(0, 1.8, -1.4), new THREE.Vector3(0, 1.75, -6)],
  side: () => [new THREE.Vector3(5.2, 1.7, 0), new THREE.Vector3(7.4, 1.0, 0)],
};
// 面板打開時，把畫面中心移到沒有被遮住的可視區
function freeRect() {
  const W = innerWidth, H = innerHeight, top = $('#top').getBoundingClientRect().bottom;
  const cb = $('#camBar').getBoundingClientRect();
  const R = { l: 0, r: W, t: top, b: cb.top > H * 0.6 && cb.width > W * 0.7 ? cb.top : H };
  for (const el of [$('#lessonPanel'), $('#ctrlPanel')]) {
    if (!el.classList.contains('open')) continue;
    const r = el.getBoundingClientRect();
    if (r.width > W * 0.7) R.b = Math.min(R.b, r.top);          // 底部抽屜
    else if (r.left < W / 2) R.l = Math.max(R.l, r.right);     // 左側面板
    else R.r = Math.min(R.r, r.left);                           // 右側面板
  }
  if (R.r - R.l < 200) { R.l = 0; R.r = W; }
  if (R.b - R.t < 160) { R.t = top; R.b = H; }
  return R;
}
function updateViewOffset() {
  const R = freeRect(); const dx = (R.l + R.r) / 2 - innerWidth / 2, dy = (R.t + R.b) / 2 - innerHeight / 2;
  camera.setViewOffset(innerWidth, innerHeight, -dx, -dy, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
let lastCam = null;
function flyTo(name, dur = 1.4) {
  const p = PRESETS[name]; if (!p) return; lastCam = name;
  const [pos, tgt] = p();
  if (reduceMotion) dur = 0;
  gsap.killTweensOf(camera.position); gsap.killTweensOf(controls.target);
  gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power2.inOut' });
  gsap.to(controls.target, { x: tgt.x, y: tgt.y, z: tgt.z, duration: dur, ease: 'power2.inOut' });
}

// ================= 聲音（Web Audio） =================
const Audio = {
  ctx: null, osc: null, gain: null, on: false, type: null,
  init() { if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.gain = this.ctx.createGain(); this.gain.gain.value = 0; this.gain.connect(this.ctx.destination); } catch (e) { } },
  update() {
    if (!this.ctx) return;
    const c = gen.ch[0];
    const want = this.on && M.chActive(0) && c.f >= 20 && c.f <= 18000;
    const type = { sine: 'sine', square: 'square', triangle: 'triangle', ramp: 'sawtooth' }[c.wave];
    if (!this.osc || this.type !== type) { if (this.osc) { try { this.osc.stop(); } catch (e) { } } this.osc = this.ctx.createOscillator(); this.osc.type = type; this.type = type; this.osc.frequency.value = c.f; this.osc.connect(this.gain); this.osc.start(); }
    const now = this.ctx.currentTime;
    this.osc.frequency.setTargetAtTime(clamp(c.f, 20, 18000), now, 0.01);
    const comp = { sine: 1, triangle: 1, square: 0.45, sawtooth: 0.55 }[type];
    this.gain.gain.setTargetAtTime(want ? Math.min(0.16, 0.03 * c.vpp) * comp : 0, now, 0.03);
    this.playing = want;
  },
  click() { if (!this.ctx) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 1800; g.gain.value = 0.04; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.012); o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + 0.06); },
};

// ================= 語音導覽 =================
function speechify(s) {
  return s.replace(/(\d+(?:\.\d+)?)\s*kHz/g, '$1千赫茲').replace(/(\d+(?:\.\d+)?)\s*Hz/g, '$1赫茲').replace(/Hz/g, '赫茲')
    .replace(/(\d+(?:\.\d+)?)\s*Vpp/g, '$1伏特峰對峰值').replace(/Vpp/g, 'V P P')
    .replace(/(\d+(?:\.\d+)?)\s*V\/div/g, '$1伏特每格').replace(/(\d+(?:\.\d+)?)\s*µs\/div/g, '$1微秒每格').replace(/(\d+(?:\.\d+)?)\s*ms\/div/g, '$1毫秒每格')
    .replace(/VOLTS\/DIV/g, 'VOLTS per DIV').replace(/TIME\/DIV/g, 'TIME per DIV').replace(/RUN\/STOP/g, 'RUN STOP')
    .replace(/(\d+(?:\.\d+)?)\s*ms/g, '$1毫秒').replace(/(\d+(?:\.\d+)?)\s*µs/g, '$1微秒').replace(/(\d+(?:\.\d+)?)\s*s\b/g, '$1秒')
    .replace(/-(\d)/g, '負$1').replace(/\+(\d)/g, '正$1').replace(/(\d+(?:\.\d+)?)\s*V\b/g, '$1伏特').replace(/(\d+)°/g, '$1度')
    .replace(/ × /g, '乘以').replace(/ ÷ /g, '除以').replace(/ = /g, '等於').replace(/ \/ /g, '除以').replace(/x² \+ y² = A²/g, 'x平方加y平方等於A平方')
    .replace(/1 div/g, '1格').replace(/div/g, '格').replace(/Y-T/g, 'Y T').replace(/X-Y/g, 'X Y');
}
const Voice = {
  on: true, rate: 1, v: null, token: 0, ok: 'speechSynthesis' in window,
  pick() { if (!this.ok) return; const vs = speechSynthesis.getVoices(); this.v = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; },
  stop() { this.token++; if (this.ok) try { speechSynthesis.cancel(); } catch (e) { } for (const p of PEOPLE) p.talking = false; hideSub(); },
  say(items, onDone) {
    this.stop(); const tk = this.token;
    const run = i => {
      if (tk !== this.token) return;
      for (const p of PEOPLE) p.talking = false;
      if (i >= items.length) { hideSub(); hideBubble(); onDone && onDone(); return; }
      const it = items[i]; showSub(it.who.name, it.text); it.who.talking = true; if (it.bubble) showBubble(it.who, it.text);
      this._speak(speechify(it.text), it.who.role === 'teacher' ? 1 : 1.35, tk, () => run(i + 1));
    };
    run(0);
  },
  _speak(text, pitch, tk, cb) {
    const fallback = () => setTimeout(() => { if (tk === this.token) cb(); }, Math.max(2200, text.length * 190 / this.rate));
    if (!this.on || !this.ok) return fallback();
    const parts = text.split(/(?<=[。！？；])/).filter(s => s.trim());
    let k = 0;
    const next = () => {
      if (tk !== this.token) return;
      if (k >= parts.length) return cb();
      const u = new SpeechSynthesisUtterance(parts[k++]);
      u.lang = this.v ? this.v.lang : 'zh-TW'; if (this.v) u.voice = this.v; u.rate = this.rate; u.pitch = pitch;
      let done = false; const fin = () => { if (done) return; done = true; clearTimeout(wd); next(); };
      const wd = setTimeout(fin, u.text.length * 450 / this.rate + 4000);
      u.onend = fin; u.onerror = fin;
      speechSynthesis.speak(u);
    };
    next();
  },
};
if (Voice.ok) { Voice.pick(); speechSynthesis.onvoiceschanged = () => Voice.pick(); }

const sub = $('#subtitle');
function showSub(who, text) { sub.innerHTML = `<b>${who}：</b>${text}`; sub.classList.add('show'); }
function hideSub() { sub.classList.remove('show'); }
const bubble = $('#bubble'); let bubbleWho = null, bubbleTimer = 0;
function showBubble(p, text) { bubbleWho = p; bubble.textContent = text.length > 60 ? text.slice(0, 58) + '…' : text; bubble.classList.add('show'); clearTimeout(bubbleTimer); }
function hideBubble() { bubbleTimer = setTimeout(() => { bubble.classList.remove('show'); bubbleWho = null; }, 600); }

// ================= 人物互動 =================
function wave(p) {
  const a = p.arms[0]; p.busy = true;
  const tl = gsap.timeline({ onComplete: () => { p.busy = false; } });
  tl.to(a.sh.rotation, { z: -2.5, x: 0, duration: 0.45, ease: 'power2.out' })
    .to(a.el.rotation, { z: -0.5, duration: 0.2, yoyo: true, repeat: 5 })
    .to(a.sh.rotation, { z: -0.08, x: p.seated ? -0.75 : 0, duration: 0.5, ease: 'power2.inOut' })
    .to(a.el.rotation, { z: 0, duration: 0.2 }, '<');
}
function raiseHand(p, hold = 2.6) {
  const a = p.arms[0]; p.busy = true;
  gsap.timeline({ onComplete: () => { p.busy = false; } })
    .to(a.sh.rotation, { x: -0.3, z: -2.85, duration: 0.4 }).to(a.el.rotation, { x: -0.15, duration: 0.3 }, '<')
    .to({}, { duration: hold })
    .to(a.sh.rotation, { x: -0.75, z: -0.08, duration: 0.5 }).to(a.el.rotation, { x: -0.9, duration: 0.4 }, '<');
}
function gesture(p) {
  const a = p.arms[1]; p.busy = true;
  gsap.timeline({ onComplete: () => { p.busy = false; } })
    .to(a.sh.rotation, { x: -1.1, z: 0.35, duration: 0.5 }).to(a.el.rotation, { x: -0.5, duration: 0.5 }, '<')
    .to({}, { duration: 1.6 })
    .to(a.sh.rotation, { x: 0, z: 0.08, duration: 0.6 }).to(a.el.rotation, { x: 0, duration: 0.6 }, '<');
}
let tipIdx = 0;
function onPerson(p) {
  if (p.role === 'teacher') { wave(p); Voice.say([{ who: p, bubble: 1, text: TEACHER_TIPS[tipIdx++ % TEACHER_TIPS.length] }]); }
  else { const qa = studentQA.get(p); raiseHand(p, 2.4); Voice.say([{ who: p, bubble: 1, text: qa.q }, { who: teacher, bubble: 1, text: qa.a }]); setTimeout(() => gesture(teacher), 2500); }
}

// ================= 點選與懸停 =================
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(PICKABLE, false)[0];
  return hit ? hit.object.userData.pick : null;
}
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 8 || dt > 600) return;
  tip.classList.remove('show');
  const pk = pickAt(e.clientX, e.clientY);
  if (!pk) { closePopover(); return; }
  if (pk.type === 'person') { onPerson(pk.p); return; }
  openPopover(pk.id, e.clientX, e.clientY);
});
const tip = $('#tip'); let hoverT = 0;
renderer.domElement.addEventListener('pointermove', e => {
  if (mobile || e.buttons) { tip.classList.remove('show'); return; }
  const now = performance.now(); if (now - hoverT < 60) return; hoverT = now;
  const pk = pickAt(e.clientX, e.clientY);
  renderer.domElement.style.cursor = pk ? 'pointer' : 'grab';
  if (pk) { tip.textContent = pk.type === 'person' ? `${pk.p.name}（點我對話）` : PARTS[pk.id].name; tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px'; tip.classList.add('show'); }
  else tip.classList.remove('show');
});

// ---- 零件彈出面板 ----
const pop = $('#popover'); let popPart = null;
function act(fn) { fn(); Audio.click(); refresh(); }
function pressAnim(p) { if (p.btn) gsap.fromTo(p.btn.position, { z: 0.002 }, { z: 0.006, duration: 0.18, ease: 'power2.out' }); }
function openPopover(id, x, y) {
  const p = PARTS[id]; popPart = p;
  setHL('select', [id], 0x4dd8ff);
  let ctl = '';
  if (p.kind === 'knob') ctl = `<div class="pctl">${p.extra ? `<button data-x="0">${p.extra[0][0]}</button>` : ''}<button data-d="-1" aria-label="減少">◀ 減少</button><button data-d="1" aria-label="增加">增加 ▶</button>${p.extra ? `<button data-x="1">${p.extra[1][0]}</button>` : ''}</div>`;
  else if (p.kind === 'button') ctl = `<div class="pctl"><button data-press="1" class="primary">按下</button></div>`;
  pop.innerHTML = `<button class="pclose" aria-label="關閉">✕</button><h4>${p.name}</h4><div class="pval">${p.get ? p.get() : ''}</div><p>${p.desc}</p>${ctl}`;
  pop.classList.add('show');
  if (!mobile) { pop.style.left = clamp(x + 16, 8, innerWidth - 330) + 'px'; pop.style.top = clamp(y - 40, 60, innerHeight - 260) + 'px'; }
  pop.querySelector('.pclose').onclick = closePopover;
  pop.querySelectorAll('[data-d]').forEach(b => holdRepeat(b, () => { act(+b.dataset.d > 0 ? p.inc : p.dec); spinAnim(p, +b.dataset.d); }));
  pop.querySelectorAll('[data-x]').forEach(b => b.onclick = () => act(p.extra[+b.dataset.x][1]));
  const pb = pop.querySelector('[data-press]'); if (pb) pb.onclick = () => { pressAnim(p); act(p.press); };
  if (p.kind === 'button') { pressAnim(p); act(p.press); }
}
function spinAnim() { }
function updatePopover() { const v = pop.querySelector('.pval'); if (v && popPart && popPart.get) v.textContent = popPart.get(); }
function closePopover() { pop.classList.remove('show'); popPart = null; setHL('select', []); }
function holdRepeat(el, fn) {
  let t1, t2;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 90); }, 420); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
}

// ================= 控制面板（HTML） =================
const CTRL = {
  gen: [
    ['設定通道', [['seg', 'gen.sel1', 'CH1'], ['seg', 'gen.sel2', 'CH2']]],
    ['波形', [['seg', 'gen.w.sine', '正弦'], ['seg', 'gen.w.square', '方波'], ['seg', 'gen.w.triangle', '三角'], ['seg', 'gen.w.ramp', '鋸齒']]],
    ['頻率', [['step', 'gen.freq']]],
    ['振幅', [['step', 'gen.ampl']]],
    ['直流偏移', [['step', 'gen.offset']]],
    ['CH2 相位', [['step', 'gen.phase']]],
    ['輸出', [['tog', 'gen.out1', 'CH1'], ['tog', 'gen.out2', 'CH2']]],
  ],
  scope: [
    ['快速', [['btn', 'sc.auto', 'AUTO SET'], ['tog', 'sc.run', 'RUN'], ['tog', 'sc.meas', 'MEASURE']]],
    ['顯示模式', [['seg2', 'sc.disp', 'Y-T', 'YT'], ['seg2', 'sc.disp', 'X-Y', 'XY']]],
    ['CH1', [['tog', 'sc.ch1', '顯示'], ['btn', 'sc.c1', 'COUPLING']]],
    ['CH1 V/div', [['step', 'sc.v1']]],
    ['CH1 位置', [['step', 'sc.p1']]],
    ['CH2', [['tog', 'sc.ch2', '顯示'], ['btn', 'sc.c2', 'COUPLING']]],
    ['CH2 V/div', [['step', 'sc.v2']]],
    ['CH2 位置', [['step', 'sc.p2']]],
    ['TIME/DIV', [['step', 'sc.time']]],
    ['觸發準位', [['step', 'sc.level']]],
    ['觸發設定', [['btn', 'sc.src', '來源'], ['btn', 'sc.slope', '斜率'], ['btn', 'sc.mode', '模式']]],
  ],
};
function buildCtrl() {
  for (const tab of ['gen', 'scope']) {
    const host = $('#ctrl-' + tab); host.innerHTML = '';
    for (const [label, items] of CTRL[tab]) {
      const row = document.createElement('div'); row.className = 'crow';
      row.innerHTML = `<span class="clab">${label}</span><span class="citems"></span>`;
      const box_ = row.querySelector('.citems');
      for (const it of items) {
        const [type, id, txt, val] = it, p = PARTS[id];
        if (type === 'step') {
          const w = document.createElement('span'); w.className = 'step';
          w.innerHTML = `${p.extra ? `<button class="sm" data-x="0">${p.extra[0][0]}</button>` : ''}<button class="sm" aria-label="${p.name} 減少">−</button><output data-get="${id}"></output><button class="sm" aria-label="${p.name} 增加">＋</button>${p.extra ? `<button class="sm" data-x="1">${p.extra[1][0]}</button>` : ''}`;
          const bs = w.querySelectorAll('button:not([data-x])');
          holdRepeat(bs[0], () => act(p.dec)); holdRepeat(bs[1], () => act(p.inc));
          w.querySelectorAll('[data-x]').forEach(b => b.onclick = () => act(p.extra[+b.dataset.x][1]));
          w.querySelector('output').title = p.desc;
          box_.appendChild(w);
        } else {
          const b = document.createElement('button'); b.className = 'chip'; b.title = p.desc;
          b.dataset.type = type; b.dataset.id = id; if (val) b.dataset.val = val;
          b.innerHTML = type === 'btn' || type === 'tog' ? `${txt} <small data-get="${id}"></small>` : txt;
          b.onclick = () => { if (type === 'seg2') { if (scope.mode !== val) act(p.press); } else { pressAnim(p); act(p.press); } };
          box_.appendChild(b);
        }
      }
      host.appendChild(row);
    }
  }
}
function syncUI() {
  document.querySelectorAll('[data-get]').forEach(el => { const p = PARTS[el.dataset.get]; if (p && p.get) el.textContent = p.get(); });
  document.querySelectorAll('.chip').forEach(b => {
    const id = b.dataset.id, t = b.dataset.type;
    let on = false;
    if (t === 'seg') on = PARTS[id].get() === '使用中' || PARTS[id].get() === '設定中';
    if (t === 'seg2') on = scope.mode === b.dataset.val;
    if (t === 'tog') on = /ON|RUN/.test(PARTS[id].get());
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  });
  $('#hiddenNote').style.display = gen.mystery ? 'block' : 'none';
  $('#spkBtn').classList.toggle('on', Audio.on);
}

// ================= 教學流程 =================
let LI = 0, SI = 0, autoPlay = false; const done = new Set(); let mysteryF = 600;
function lessonConfig(L) {
  M.resetAll(); M.applyConfig(L.setup); if (L.pre) M.applyConfig(L.pre);
  if (L.mystery) { mysteryF = [100, 300, 400, 600][Math.floor(Math.random() * 4)]; M.applyConfig({ gen: { mystery: true, ch: [null, { f: mysteryF }] } }); }
}
function gotoLesson(i, speak = true) {
  LI = clamp(i, 0, LESSONS.length - 1); SI = 0;
  const L = LESSONS[LI];
  lessonConfig(L);
  if (L.sound && !Audio.on) toast('提示：按右上角「🎧 訊號聲音」就能聽到訊號');
  renderLessonList(); showStep(speak);
}
function showStep(speak = true) {
  const L = LESSONS[LI], st = L.steps[SI];
  // 重建狀態：setup + 0..SI 的 apply（保持可逆）
  lessonConfig(L);
  for (let k = 0; k <= SI; k++) if (L.steps[k].apply) M.applyConfig(L.steps[k].apply);
  if (L.mystery) M.applyConfig({ gen: { mystery: true, ch: [null, { f: mysteryF }] } });
  refresh();
  setHL('lesson', st.hl || [], 0xffc21a);
  if (st.cam) flyTo(st.cam);
  const card = $('#lessonCard');
  let html = `<div class="lhead"><span class="lch">${L.ch}</span><h3>${L.title}</h3><span class="lprog">${SI + 1} / ${L.steps.length}</span></div><p class="ltext">${st.text}</p>`;
  if (st.q) html += `<div class="quiz1"><div class="qopts">${st.q.opts.map((o, k) => `<button data-k="${k}">${o}</button>`).join('')}</div><div class="qexp"></div></div>`;
  if (st.challenge) html += `<div class="chal"><label>CH2 頻率是 <input id="chalIn" type="number" inputmode="numeric" min="1" placeholder="例如 500"> Hz</label><button id="chalOk" class="primary">檢查答案</button><button id="chalNew">換一題</button><div class="qexp" id="chalExp"></div></div>`;
  if (L.quiz) html += renderQuiz();
  html += `<div class="lnav"><button id="prevB">◀ 上一步</button><button id="replayB" title="重播語音">🔁 重播</button><button id="nextB" class="primary">${SI < L.steps.length - 1 ? '下一步 ▶' : (LI < LESSONS.length - 1 ? '下一單元 ▶' : '完成 ✓')}</button></div>`;
  card.innerHTML = html;
  $('#prevB').onclick = () => { if (SI > 0) { SI--; showStep(); } else if (LI > 0) { LI--; SI = LESSONS[LI].steps.length - 1; renderLessonList(); showStep(); } };
  $('#nextB').onclick = next;
  $('#replayB').onclick = () => narrate(st);
  if (st.q) card.querySelectorAll('.qopts button').forEach(b => b.onclick = () => answer(st.q, +b.dataset.k, card.querySelector('.quiz1')));
  if (st.challenge) {
    $('#chalOk').onclick = () => {
      const v = +$('#chalIn').value, ok = Math.abs(v - mysteryF) < 0.5;
      const r = mysteryF / 200, txt = ok ? `答對了！CH2 = ${mysteryF} Hz。fY : fX = ${mysteryF} : 200${Number.isInteger(r) ? ` = ${r} : 1` : ` = ${mysteryF / 100} : 2`}。可以切到 Y-T 模式按 MEASURE 驗證。` : '再數一次：上邊切點數 : 側邊切點數 = fY : fX，fX = 200 Hz。';
      $('#chalExp').innerHTML = (ok ? '✅ ' : '❌ ') + txt; $('#chalExp').className = 'qexp ' + (ok ? 'ok' : 'no');
      if (ok) { gen.mystery = false; refresh(); }
      Voice.say([{ who: teacher, text: txt }]);
    };
    $('#chalNew').onclick = () => { gotoLesson(LI, false); };
  }
  if (L.quiz) bindQuiz();
  if (speak) narrate(st);
}
function narrate(st) {
  Voice.say([{ who: teacher, text: st.text }], () => { if (autoPlay && !st.q && !st.challenge) setTimeout(() => { if (autoPlay) next(); }, 900); });
  if (Math.random() < 0.6 && !teacher.busy) gesture(teacher);
}
function next() {
  const L = LESSONS[LI];
  if (SI < L.steps.length - 1) { SI++; showStep(); }
  else { done.add(L.id); if (LI < LESSONS.length - 1) gotoLesson(LI + 1); else { renderLessonList(); Voice.say([{ who: teacher, text: '恭喜完成全部單元！你已經會使用函數波產生器和示波器了。可以自由操作儀器，做更多實驗。' }]); } }
}
function answer(q, k, host) {
  const ok = k === q.ans;
  host.querySelectorAll('button').forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === q.ans); b.classList.toggle('wrong', i === k && !ok); });
  const e = host.querySelector('.qexp'); e.innerHTML = (ok ? '✅ 答對了！' : '❌ 再想想：') + q.exp; e.className = 'qexp ' + (ok ? 'ok' : 'no');
  Voice.say([{ who: teacher, text: (ok ? '答對了！' : '不太對喔。') + q.exp }]);
  if (ok) wave(teacher);
}
let quizState = [];
function renderQuiz() {
  quizState = QUIZ.map(() => null);
  return `<div class="qlist">${QUIZ.map((q, i) => `<div class="qitem" data-i="${i}"><p><b>${i + 1}.</b> ${q.q}</p><div class="qopts">${q.opts.map((o, k) => `<button data-k="${k}">${o}</button>`).join('')}</div><div class="qexp"></div></div>`).join('')}<div id="qscore" class="qscore"></div></div>`;
}
function bindQuiz() {
  document.querySelectorAll('.qitem').forEach(el => {
    const i = +el.dataset.i, q = QUIZ[i];
    el.querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = k === q.ans; quizState[i] = ok;
      el.querySelectorAll('button').forEach((bb, j) => { bb.disabled = true; bb.classList.toggle('right', j === q.ans); bb.classList.toggle('wrong', j === k && !ok); });
      const e = el.querySelector('.qexp'); e.innerHTML = (ok ? '✅ ' : '❌ ') + q.exp; e.className = 'qexp ' + (ok ? 'ok' : 'no'); Audio.click();
      const n = quizState.filter(x => x !== null).length, s = quizState.filter(x => x).length;
      $('#qscore').textContent = `已作答 ${n} / ${QUIZ.length}，答對 ${s} 題` + (n === QUIZ.length ? (s >= 8 ? '　太厲害了！🎉' : s >= 6 ? '　不錯喔！回頭複習錯的題目。' : '　再看一次教學單元吧！') : '');
      if (n === QUIZ.length) Voice.say([{ who: teacher, text: `測驗完成，你答對了 ${s} 題，共 ${QUIZ.length} 題。` }]);
    });
  });
}
function renderLessonList() {
  const host = $('#lessonList'); host.innerHTML = '';
  let lastCh = '';
  LESSONS.forEach((L, i) => {
    if (L.ch !== lastCh) { const h = document.createElement('div'); h.className = 'lgrp'; h.textContent = L.ch; host.appendChild(h); lastCh = L.ch; }
    const b = document.createElement('button'); b.className = 'litem' + (i === LI ? ' cur' : '') + (done.has(L.id) ? ' done' : '');
    b.innerHTML = `<span>${done.has(L.id) ? '✓' : i + 1}</span>${L.title}`;
    b.onclick = () => { gotoLesson(i); if (mobile) $('#lessonList').classList.add('collapsed'); };
    host.appendChild(b);
  });
}

// ================= 介面按鈕 =================
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); }
document.querySelectorAll('[data-cam]').forEach(b => b.onclick = () => flyTo(b.dataset.cam));
$('#homeBtn').onclick = () => flyTo('overview');
$('#voiceBtn').onclick = () => { Voice.on = !Voice.on; $('#voiceBtn').classList.toggle('on', Voice.on); $('#voiceBtn').textContent = Voice.on ? '🗣 語音開' : '🔇 語音關'; if (!Voice.on) Voice.stop(); };
$('#spkBtn').onclick = () => { Audio.init(); if (Audio.ctx && Audio.ctx.state === 'suspended') Audio.ctx.resume(); Audio.on = !Audio.on; Audio.update(); syncUI(); toast(Audio.on ? (M.chActive(0) && gen.ch[0].f >= 20 && gen.ch[0].f <= 18000 ? `正在播放 CH1：${fmtHz(gen.ch[0].f)} ${WAVE_ZH[gen.ch[0].wave]}` : 'CH1 頻率在 20 Hz～18 kHz 之間且 OUTPUT 開啟時才聽得到') : '已關閉訊號聲音'); };
let labelsOn = true;
$('#labelBtn').onclick = () => { labelsOn = !labelsOn; labels.forEach(l => l.visible = labelsOn); $('#labelBtn').classList.toggle('on', labelsOn); };
$('#autoBtn').onclick = () => { autoPlay = !autoPlay; $('#autoBtn').classList.toggle('on', autoPlay); $('#autoBtn').textContent = autoPlay ? '⏯ 自動播放：開' : '⏯ 自動播放：關'; };
$('#rate').oninput = e => { Voice.rate = +e.target.value; $('#rateV').textContent = Voice.rate.toFixed(1) + '×'; };
$('#resetBtn').onclick = () => { M.resetAll(); closePopover(); refresh(); toast('儀器已重設為預設值'); };
$('#helpBtn').onclick = () => $('#help').classList.add('show');
$('#helpClose').onclick = () => $('#help').classList.remove('show');
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b)); $('#ctrl-gen').hidden = b.dataset.tab !== 'gen'; $('#ctrl-scope').hidden = b.dataset.tab !== 'scope'; });
const compact = () => innerWidth <= 900 || (innerHeight <= 520 && innerWidth > innerHeight);
function panelToggle(id, other) { const el = $(id), o = $(other); const open = !el.classList.contains('open'); el.classList.toggle('open', open); if (compact() && open) o.classList.remove('open'); updateViewOffset(); if (lastCam) flyTo(lastCam, 0.6); }
$('#lessonTgl').onclick = () => panelToggle('#lessonPanel', '#ctrlPanel');
$('#ctrlTgl').onclick = () => panelToggle('#ctrlPanel', '#lessonPanel');
$('#listTgl').onclick = () => $('#lessonList').classList.toggle('collapsed');
$('#startBtn').onclick = () => {
  $('#start').classList.add('hide');
  Audio.init(); if (Audio.ctx) Audio.ctx.resume();
  if (Voice.ok) { const u = new SpeechSynthesisUtterance(''); speechSynthesis.speak(u); Voice.pick(); }
  if (!Voice.ok) { Voice.on = false; $('#voiceBtn').textContent = '🔇 無語音'; toast('此瀏覽器不支援語音合成，將以字幕呈現'); }
  gotoLesson(0);
  wave(teacher);
};
if (!compact()) { $('#lessonPanel').classList.add('open'); $('#ctrlPanel').classList.add('open'); } else $('#lessonList').classList.add('collapsed');
updateViewOffset();

// ================= 動畫迴圈 =================
const clock = new THREE.Clock(); let frame = 0; const tmpV = new THREE.Vector3();
let wasCompact = compact();
function onResize() {
  camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight);
  const c = compact();
  if (c !== wasCompact) {  // 版面在「桌機／精簡」之間切換時，調整面板開關
    wasCompact = c;
    if (c && $('#lessonPanel').classList.contains('open')) $('#ctrlPanel').classList.remove('open');
    if (!c) { $('#lessonPanel').classList.add('open'); $('#ctrlPanel').classList.add('open'); }
  }
  updateViewOffset(); if (lastCam) flyTo(lastCam, 0.4);
}
addEventListener('resize', onResize);
addEventListener('orientationchange', () => setTimeout(onResize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(onResize, 50));
function clampCam() {
  const p = camera.position; p.x = clamp(p.x, -7.7, 7.7); p.z = clamp(p.z, -5.7, 5.7); p.y = clamp(p.y, 0.25, 3.05);
}
function animPeople(t) {
  for (const p of PEOPLE) {
    const ph = p.phase;
    p.body.scale.y = 1 + 0.012 * Math.sin(t * 2 + ph);
    p.mouth.scale.y = p.talking ? 1 + 3.2 * Math.abs(Math.sin(t * 13 + Math.sin(t * 5))) : 1;
    // 頭部轉向：說話時看鏡頭，否則看前方/儀器
    p.head.getWorldPosition(tmpV);
    let yaw;
    if (p.talking || p === teacher) { const dx = camera.position.x - tmpV.x, dz = camera.position.z - tmpV.z; yaw = Math.atan2(dx, dz) - p.root.rotation.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yaw = clamp(yaw, -0.9, 0.9); if (!p.talking) yaw *= 0.5; }
    else yaw = 0.25 * Math.sin(t * 0.4 + ph);
    p.head.rotation.y += (yaw - p.head.rotation.y) * 0.06;
    p.head.rotation.x = p.seated && !p.talking ? 0.25 + 0.05 * Math.sin(t * 0.7 + ph) : 0.02 * Math.sin(t + ph);
    if (p.seated && !p.busy) { p.arms[0].el.rotation.x = -0.9 + 0.12 * Math.sin(t * 6 + ph); p.arms[1].el.rotation.x = -0.9 + 0.04 * Math.sin(t * 2 + ph); }
    if (p === teacher && !p.busy) { p.torso.rotation.y = 0.06 * Math.sin(t * 0.5); }
  }
}
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, T = performance.now() / 1000;
  controls.update(); clampCam();
  fanRot.rotation.y += dt * 2.2;
  prop.rotation.z -= dt * 30;
  const d = new Date(); clockHands.s.rotation.z = -d.getSeconds() / 60 * Math.PI * 2; clockHands.m.rotation.z = -(d.getMinutes() + d.getSeconds() / 60) / 60 * Math.PI * 2; clockHands.h.rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2;
  // 指針電壓計與 LED（物理行為：低頻跟著瞬時電壓，高頻顯示平均）
  const c1 = gen.ch[0], act = M.chActive(0);
  let vMeter = 0, led = 0;
  if (act) {
    if (c1.f <= 3) { vMeter = M.genV(0, T); led = clamp((vMeter - 1.8) / 2, 0, 1); }
    else { vMeter = c1.off; for (let k = 0; k < 32; k++) led += clamp((M.genV(0, T + k / 32 / c1.f) - 1.8) / 2, 0, 1); led /= 32; }
  }
  needleA += (clamp(-vMeter / 10 * 0.95, -1.05, 1.05) - needleA) * Math.min(1, dt * 8);
  needle.rotation.z = needleA;
  ledM.emissiveIntensity = led * 6; ledLight.intensity = led * 0.5;
  cone.position.z = 0.048 + (Audio.playing ? 0.002 * Math.sin(t * 60) : 0);
  animPeople(t);
  if (scope.power) drawScope(T);
  else if (frame % 30 === 0) drawScope(T);
  if (frame % 4 === 0) drawAux(t);
  if (HL.lesson.length) { const a = 0.55 + 0.45 * Math.sin(t * 5); for (const m of HL.lesson) m.material.opacity = a; }
  // 對話泡泡定位
  if (bubbleWho) { bubbleWho.head.getWorldPosition(tmpV); tmpV.y += 0.3; tmpV.project(camera); if (tmpV.z < 1) { bubble.style.left = clamp((tmpV.x + 1) / 2 * innerWidth, 130, innerWidth - 130) + 'px'; bubble.style.top = clamp((1 - tmpV.y) / 2 * innerHeight, 150, innerHeight - 80) + 'px'; bubble.style.opacity = 1; } else bubble.style.opacity = 0; }
  if (labelsOn) for (const l of labels) { l.getWorldPosition(tmpV); l.visible = camera.position.distanceTo(tmpV) > (l.userData.near || 1.1); }
  renderer.render(scene, camera);
  frame++;
}
// ================= PWA =================
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('#installBtn').style.display = 'inline-block'; });
addEventListener('appinstalled', () => { $('#installBtn').style.display = 'none'; toast('已安裝！之後可從主畫面開啟，離線也能用。'); });
$('#installBtn').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (e) { } deferredPrompt = null; $('#installBtn').style.display = 'none'; };
(function registerSW() {
  const isHttp = /^https?:$/.test(location.protocol);
  let framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (!('serviceWorker' in navigator) || !isHttp || framed) return;
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('有新版本，重新整理頁面即可更新'); else if (nw.state === 'activated' && !navigator.serviceWorker.controller) toast('已可離線使用 ✓'); });
      });
    }).catch(() => { });
  });
})();
addEventListener('offline', () => toast('目前離線：已快取的實驗室仍可使用'));

buildCtrl();
refresh();
renderLessonList();
loop();
window.__lab = { gen, scope, refresh, flyTo, gotoLesson, PARTS, camera, controls };
