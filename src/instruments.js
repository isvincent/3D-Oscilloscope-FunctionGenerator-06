// ===== 儀器 3D 模型與可互動零件 =====
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FONT, std, mesh, box, rbox, canvasTex, labelSprite } from './scene.js';

export const PARTS = {};      // id -> part
export const PICKABLE = [];   // 可被點選的 mesh

const S = 0.0004; // 面板 1px = 0.4 mm
function addPick(obj, id) { obj.traverse(m => { if (m.isMesh) { m.userData.pick = { type: 'part', id }; PICKABLE.push(m); } }); }

class Panel {
  constructor(parent, PW, PH, w, h, d) {
    this.PW = PW; this.PH = PH; this.w = w; this.h = h; this.z = d / 2 + 0.001;
    this.group = new THREE.Group(); parent.add(this.group);
  }
  map(px, py) { return [px * S - this.w / 2, this.h - py * S]; }
}

function printLabel(g, text, x, y, size = 15, color = '#1d2733', weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
}
function printBox(g, x0, y0, x1, y1, title) {
  g.strokeStyle = '#7a8796'; g.lineWidth = 2; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 10); g.stroke();
  if (title) { g.font = `800 16px ${FONT}`; const tw = g.measureText(title).width + 16; g.fillStyle = '#d5dae0'; g.fillRect((x0 + x1) / 2 - tw / 2, y0 - 10, tw, 20); printLabel(g, title, (x0 + x1) / 2, y0, 16, '#33475b', 800); }
}

function makeKnob(panel, id, px, py, rpx, color = 0x2a2f36, def) {
  const [x, y] = panel.map(px, py);
  const r = rpx * S, kd = Math.max(0.012, r * 0.55);
  const holder = new THREE.Group(); holder.position.set(x, y, panel.z); panel.group.add(holder);
  const skirt = mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.15, 0.004, 40), std(0x9aa3ad, 0.3, 0.8), holder, 0, 0, 0.002); skirt.rotation.x = Math.PI / 2;
  const rot = new THREE.Group(); holder.add(rot);
  const body = mesh(new THREE.CylinderGeometry(r * 0.92, r, kd, 30, 1), std(color, 0.45, 0.2, { flatShading: true }), rot, 0, 0, kd / 2 + 0.003); body.rotation.x = Math.PI / 2;
  const cap = mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.8, 0.002, 30), std(0x8d96a1, 0.25, 0.85), rot, 0, 0, kd + 0.004); cap.rotation.x = Math.PI / 2;
  box(r * 0.12, r * 0.7, 0.002, std(0xffffff, 0.4, 0, { emissive: 0xffffff, emissiveIntensity: 0.25 }), rot, 0, r * 0.42, kd + 0.0055, false);
  addPick(holder, id);
  return reg(id, { ...def, kind: 'knob', holder, rot, r, sizeW: r * 2.3, sizeH: r * 2.3, shape: 'ring', panel, local: new THREE.Vector3(x, y, panel.z + kd + 0.01) });
}
function makeButton(panel, id, px, py, wpx, hpx, color, def, ledColor) {
  const [x, y] = panel.map(px, py);
  const w = wpx * S, h = hpx * S;
  const holder = new THREE.Group(); holder.position.set(x, y, panel.z); panel.group.add(holder);
  box(w + 0.003, h + 0.003, 0.002, std(0x30363d, 0.6), holder, 0, 0, 0.001, false);
  const mat = std(color, 0.5, 0.05, { emissive: 0x000000 });
  const b = mesh(new RoundedBoxGeometry(w, h, 0.009, 2, Math.min(w, h) * 0.18), mat, holder, 0, 0, 0.006);
  addPick(holder, id);
  return reg(id, { ...def, kind: 'button', holder, btn: b, mat, ledColor, sizeW: w * 1.5, sizeH: h * 1.9, shape: 'rect', panel, local: new THREE.Vector3(x, y, panel.z + 0.012) });
}
function makeLed(panel, px, py, color) {
  const [x, y] = panel.map(px, py);
  const m = std(0x222222, 0.3, 0, { emissive: color, emissiveIntensity: 0 });
  mesh(new THREE.SphereGeometry(0.0028, 12, 8), m, panel.group, x, y, panel.z + 0.001, false);
  return m;
}
function makeBNC(panel, id, px, py, def) {
  const [x, y] = panel.map(px, py);
  const holder = new THREE.Group(); holder.position.set(x, y, panel.z); panel.group.add(holder);
  const nut = mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.004, 6), std(0xc8ccd1, 0.25, 0.9), holder, 0, 0, 0.002); nut.rotation.x = Math.PI / 2;
  const sl = mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.016, 24), std(0xd9dde2, 0.2, 0.95), holder, 0, 0, 0.012); sl.rotation.x = Math.PI / 2;
  const ins = mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.017, 16), std(0xf2f2ea, 0.7), holder, 0, 0, 0.012); ins.rotation.x = Math.PI / 2;
  addPick(holder, id);
  const world = new THREE.Vector3(x, y, panel.z + 0.02);
  return reg(id, { ...def, kind: 'info', holder, sizeW: 0.03, sizeH: 0.03, shape: 'ring', panel, local: new THREE.Vector3(x, y, panel.z + 0.022), bncLocal: world });
}
function reg(id, p) { p.id = id; PARTS[id] = p; return p; }

// ---------------------------------------------------------------
// 函數波產生器
export function buildGenerator(parent, defs) {
  const W = 0.44, H = 0.17, D = 0.30, PW = 1100, PH = 425;
  const g0 = new THREE.Group(); parent.add(g0);
  rbox(W, H, D, 0.012, std(0xc7ccd3, 0.55, 0.1), g0, 0, H / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, 0.012, 0.03, std(0x222222, 0.8), g0, sx * (W / 2 - 0.04), 0.006, sz * (D / 2 - 0.04));
  const panel = new Panel(g0, PW, PH, W, H, D);
  const pt = canvasTex(PW, PH, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#e3e7ec'); gr.addColorStop(1, '#c9cfd6'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    g.textAlign = 'left'; g.font = `800 20px ${FONT}`; g.fillStyle = '#1f3a5a'; g.fillText('FG-2202', 34, 26); g.font = `600 16px ${FONT}`; g.fillStyle = '#4b5a6b'; g.fillText('雙通道函數波產生器  DUAL CHANNEL FUNCTION GENERATOR', 130, 26);
    g.fillStyle = '#1b1f24'; g.beginPath(); g.roundRect(30, 44, 500, 212, 10); g.fill();
    printLabel(g, 'WAVEFORM 波形', 280, 270, 14, '#33475b', 800);
    const icons = [['SINE 正弦', 'sine'], ['SQUARE 方波', 'square'], ['TRI 三角', 'triangle'], ['RAMP 鋸齒', 'ramp']];
    icons.forEach(([t, w], i) => {
      const cx = 85 + i * 110; printLabel(g, t, cx, 368, 14);
      g.strokeStyle = '#1d2733'; g.lineWidth = 2.5; g.beginPath();
      for (let k = 0; k <= 40; k++) { const p = k / 40; let v = w === 'sine' ? Math.sin(p * 2 * Math.PI) : w === 'square' ? (p < 0.5 ? 1 : -1) : w === 'triangle' ? 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5) : 2 * ((p + 0.5) % 1) - 1; const X = cx - 26 + p * 52, Y = 342 - v * 9; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.stroke();
    });
    printLabel(g, 'FREQUENCY 頻率', 650, 248, 15);
    printLabel(g, 'AMPL 振幅', 800, 162, 14); printLabel(g, 'OFFSET 偏移', 905, 162, 14); printLabel(g, 'PHASE CH2相位', 1010, 162, 14);
    printLabel(g, 'CH SELECT 設定通道', 840, 190, 13, '#33475b', 800);
    printLabel(g, 'CH1', 800, 250, 14, '#8a6d00'); printLabel(g, 'CH2', 880, 250, 14, '#006c8a');
    printBox(g, 755, 292, 1085, 405, 'OUTPUT 輸出');
    printLabel(g, 'CH1', 830, 392, 15, '#8a6d00'); printLabel(g, 'CH2', 1000, 392, 15, '#006c8a');
    printLabel(g, 'POWER', 600, 400, 14);
    g.fillStyle = '#7a8796'; g.font = `600 12px ${FONT}`; g.textAlign = 'center'; g.fillText('50Ω  OUT', 870, 372); g.fillText('50Ω  OUT', 1040, 372);
  });
  mesh(new THREE.PlaneGeometry(W, H), std(0xffffff, 0.55, 0.05, { map: pt.t }), panel.group, 0, H / 2, panel.z, false);
  // 顯示器
  const disp = canvasTex(600, 238);
  const [dx, dy] = panel.map(280, 150);
  const dm = mesh(new THREE.PlaneGeometry(480 * S, 190 * S), new THREE.MeshBasicMaterial({ map: disp.t, toneMapped: false }), panel.group, dx, dy, panel.z + 0.0012, false);
  addPick(dm, 'gen.display');
  reg('gen.display', { ...defs['gen.display'], kind: 'info', sizeW: 0.21, sizeH: 0.09, shape: 'rect', panel, local: new THREE.Vector3(dx, dy, panel.z + 0.004) });
  ['sine', 'square', 'triangle', 'ramp'].forEach((w, i) => makeButton(panel, 'gen.w.' + w, 85 + i * 110, 302, 80, 42, 0x4d5866, defs['gen.w.' + w]));
  makeKnob(panel, 'gen.freq', 650, 150, 72, 0x2a2f36, defs['gen.freq']);
  makeKnob(panel, 'gen.ampl', 800, 105, 36, 0x2a2f36, defs['gen.ampl']);
  makeKnob(panel, 'gen.offset', 905, 105, 36, 0x2a2f36, defs['gen.offset']);
  makeKnob(panel, 'gen.phase', 1010, 105, 36, 0x2a2f36, defs['gen.phase']);
  makeButton(panel, 'gen.sel1', 800, 222, 64, 34, 0xd8b23a, defs['gen.sel1']);
  makeButton(panel, 'gen.sel2', 880, 222, 64, 34, 0x3aa9d8, defs['gen.sel2']);
  makeButton(panel, 'gen.out1', 790, 345, 64, 36, 0x4d5866, defs['gen.out1']);
  makeButton(panel, 'gen.out2', 960, 345, 64, 36, 0x4d5866, defs['gen.out2']);
  const led1 = makeLed(panel, 790, 312, 0x33ff66), led2 = makeLed(panel, 960, 312, 0x33ff66);
  makeBNC(panel, 'gen.bnc1', 870, 345, defs['gen.bnc1']);
  makeBNC(panel, 'gen.bnc2', 1040, 345, defs['gen.bnc2']);
  makeButton(panel, 'gen.power', 600, 362, 60, 40, 0x3a3f46, defs['gen.power']);
  return { group: g0, W, H, D, panel, disp, led1, led2 };
}

// ---------------------------------------------------------------
// 示波器
export function buildScope(parent, defs) {
  const W = 0.52, H = 0.30, D = 0.34, PW = 1300, PH = 750;
  const g0 = new THREE.Group(); parent.add(g0);
  rbox(W, H, D, 0.014, std(0x34404e, 0.55, 0.15), g0, 0, H / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.014, 0.03, std(0x111111, 0.8), g0, sx * (W / 2 - 0.05), 0.007, sz * (D / 2 - 0.05));
  // 提把
  const hm = std(0x22272e, 0.6);
  const hd = mesh(new THREE.TorusGeometry(0.17, 0.008, 10, 30, Math.PI), hm, g0, 0, H, -0.02); hd.rotation.x = -Math.PI / 2 + 0.25; hd.scale.set(1, 0.32, 1);
  const panel = new Panel(g0, PW, PH, W, H, D);
  const pt = canvasTex(PW, PH, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#dfe3e8'); gr.addColorStop(1, '#c6ccd3'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    g.textAlign = 'left'; g.font = `800 22px ${FONT}`; g.fillStyle = '#1f3a5a'; g.fillText('DSO-1102', 30, 26); g.font = `600 17px ${FONT}`; g.fillStyle = '#4b5a6b'; g.fillText('數位儲存示波器  100 MHz  1 GSa/s', 140, 26);
    g.fillStyle = '#15191e'; g.beginPath(); g.roundRect(18, 42, 684, 574, 12); g.fill();
    printBox(g, 722, 52, 1010, 560, 'VERTICAL 垂直');
    printLabel(g, 'CH1 VOLTS/DIV', 795, 212, 14, '#8a6d00'); printLabel(g, 'CH2 VOLTS/DIV', 935, 212, 14, '#006c8a');
    printLabel(g, 'POSITION 位置', 795, 318, 13); printLabel(g, 'POSITION 位置', 935, 318, 13);
    printLabel(g, 'CH1 開/關', 795, 418, 13, '#8a6d00'); printLabel(g, 'CH2 開/關', 935, 418, 13, '#006c8a');
    printLabel(g, 'COUPLING 耦合', 795, 524, 13); printLabel(g, 'COUPLING 耦合', 935, 524, 13);
    printBox(g, 1030, 52, 1282, 262, 'HORIZONTAL 水平');
    printLabel(g, 'TIME/DIV 時間/格', 1156, 238, 14);
    printBox(g, 1030, 288, 1282, 560, 'TRIGGER 觸發');
    printLabel(g, 'LEVEL 準位', 1095, 428, 14);
    printLabel(g, 'SOURCE 來源', 1222, 378, 12); printLabel(g, 'SLOPE 斜率', 1222, 456, 12); printLabel(g, 'MODE 模式', 1222, 534, 12);
    printLabel(g, 'AUTO SET 自動設定', 110, 718, 13); printLabel(g, 'RUN/STOP 執行/停止', 250, 718, 13); printLabel(g, 'MEASURE 量測', 390, 718, 13); printLabel(g, 'DISPLAY Y-T/X-Y', 530, 718, 13);
    printLabel(g, 'POWER', 650, 718, 13);
    printLabel(g, 'CH1 輸入', 800, 722, 14, '#8a6d00'); printLabel(g, 'CH2 輸入', 940, 722, 14, '#006c8a'); printLabel(g, 'EXT TRIG', 1080, 722, 13);
    g.fillStyle = '#6b7785'; g.font = `600 12px ${FONT}`; g.textAlign = 'center'; g.fillText('1MΩ ∥ 16pF   CAT I 300V', 1190, 690);
  });
  mesh(new THREE.PlaneGeometry(W, H), std(0xffffff, 0.55, 0.05, { map: pt.t }), panel.group, 0, H / 2, panel.z, false);
  const scr = canvasTex(720, 600);
  const [sx, sy] = panel.map(360, 330);
  const sm = mesh(new THREE.PlaneGeometry(660 * S, 550 * S), new THREE.MeshBasicMaterial({ map: scr.t, toneMapped: false }), panel.group, sx, sy, panel.z + 0.0012, false);
  // 螢幕玻璃反光
  mesh(new THREE.PlaneGeometry(660 * S, 550 * S), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false }), panel.group, sx, sy, panel.z + 0.0025, false);
  addPick(sm, 'sc.screen');
  reg('sc.screen', { ...defs['sc.screen'], kind: 'info', sizeW: 0.29, sizeH: 0.245, shape: 'rect', panel, local: new THREE.Vector3(sx, sy, panel.z + 0.004) });
  makeKnob(panel, 'sc.v1', 795, 150, 44, 0x8a6d00, defs['sc.v1']);
  makeKnob(panel, 'sc.v2', 935, 150, 44, 0x00607a, defs['sc.v2']);
  makeKnob(panel, 'sc.p1', 795, 280, 26, 0x2a2f36, defs['sc.p1']);
  makeKnob(panel, 'sc.p2', 935, 280, 26, 0x2a2f36, defs['sc.p2']);
  makeButton(panel, 'sc.ch1', 795, 385, 80, 36, 0x5b5a4c, defs['sc.ch1']);
  makeButton(panel, 'sc.ch2', 935, 385, 80, 36, 0x4c5a5e, defs['sc.ch2']);
  makeButton(panel, 'sc.c1', 795, 490, 80, 36, 0x4d5866, defs['sc.c1']);
  makeButton(panel, 'sc.c2', 935, 490, 80, 36, 0x4d5866, defs['sc.c2']);
  makeKnob(panel, 'sc.time', 1156, 150, 52, 0x2a2f36, defs['sc.time']);
  makeKnob(panel, 'sc.level', 1095, 368, 32, 0x2a2f36, defs['sc.level']);
  makeButton(panel, 'sc.src', 1222, 350, 72, 32, 0x4d5866, defs['sc.src']);
  makeButton(panel, 'sc.slope', 1222, 428, 72, 32, 0x4d5866, defs['sc.slope']);
  makeButton(panel, 'sc.mode', 1222, 506, 72, 32, 0x4d5866, defs['sc.mode']);
  makeButton(panel, 'sc.auto', 110, 675, 110, 44, 0xd0782c, defs['sc.auto']);
  makeButton(panel, 'sc.run', 250, 675, 110, 44, 0x4d5866, defs['sc.run']);
  makeButton(panel, 'sc.meas', 390, 675, 110, 44, 0x4d5866, defs['sc.meas']);
  makeButton(panel, 'sc.disp', 530, 675, 110, 44, 0x4d5866, defs['sc.disp']);
  makeButton(panel, 'sc.power', 650, 675, 60, 44, 0x3a3f46, defs['sc.power']);
  makeBNC(panel, 'sc.in1', 800, 680, defs['sc.in1']);
  makeBNC(panel, 'sc.in2', 940, 680, defs['sc.in2']);
  makeBNC(panel, 'sc.ext', 1080, 680, defs['sc.ext']);
  return { group: g0, W, H, D, panel, scr };
}

// ---------------------------------------------------------------
// BNC 訊號線
export function buildCable(scene, a, b, color = 0x15181c, sag = 0.12, tagColor) {
  const mid1 = a.clone().add(new THREE.Vector3(0, -0.02, 0.09));
  const mid2 = b.clone().add(new THREE.Vector3(0, -0.02, 0.09));
  const low1 = new THREE.Vector3(a.x + (b.x - a.x) * 0.3, 0.915, Math.max(a.z, b.z) + sag);
  const low2 = new THREE.Vector3(a.x + (b.x - a.x) * 0.7, 0.915, Math.max(a.z, b.z) + sag * 0.9);
  const curve = new THREE.CatmullRomCurve3([a, mid1, low1, low2, mid2, b]);
  const m = mesh(new THREE.TubeGeometry(curve, 80, 0.0042, 10, false), std(color, 0.55), scene);
  for (const p of [a, b]) {
    const c = mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.026, 20), std(0xd5d9de, 0.25, 0.9), scene, p.x, p.y, p.z + 0.004); c.rotation.x = Math.PI / 2;
    const bo = mesh(new THREE.CylinderGeometry(0.006, 0.0075, 0.03, 16), std(0x111111, 0.6), scene, p.x, p.y, p.z + 0.03); bo.rotation.x = Math.PI / 2;
  }
  if (tagColor) {
    for (const t of [0.12, 0.88]) { const p = curve.getPointAt(t); const r = mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.02, 14), std(tagColor, 0.5), scene, p.x, p.y, p.z); const tg = curve.getTangentAt(t); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); }
  }
  return m;
}

// 簡易顯示器（共用工具）
export function smallDisplay(parent, w, h, cw, ch, x, y, z) {
  const t = canvasTex(cw, ch);
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t.t, toneMapped: false }), parent, x, y, z, false);
  return t;
}
