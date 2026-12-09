// ===== 3D 場景：房間、家具、人物、裝飾與輔助儀表 =====
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC","WenQuanYi Micro Hei",sans-serif';

export function std(color, rough = 0.6, metal = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
}
export function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function box(w, h, d, mat, parent, x, y, z, shadow = true) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z, shadow);
}
export function rbox(w, h, d, r, mat, parent, x, y, z) {
  return mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, parent, x, y, z);
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (draw) draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { c, g, t };
}
export function labelSprite(text, { size = 0.16, color = '#fff', bg = 'rgba(20,30,48,.82)', border = '#6cf' } = {}) {
  const fs = 52, pad = 22;
  const tmp = document.createElement('canvas').getContext('2d');
  tmp.font = `700 ${fs}px ${FONT}`;
  const w = Math.ceil(tmp.measureText(text).width) + pad * 2, h = fs + pad * 1.4;
  const { t } = canvasTex(w, h, g => {
    g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 5;
    g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 18); g.fill(); g.stroke();
    g.font = `700 ${fs}px ${FONT}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
  s.scale.set(size * w / h, size, 1);
  s.renderOrder = 5;
  return s;
}

// ---------- 房間 ----------
export function buildRoom(scene, mobile) {
  const R = { X: 8, Z: 6, H: 3.2 };
  const wallM = std(0xeae6dc, 0.9), lowerM = std(0xb9cbc4, 0.85), trimM = std(0xffffff, 0.6);
  // 地板（磁磚貼圖）
  const floorT = canvasTex(512, 512, (g, w) => {
    g.fillStyle = '#d6d3cc'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = 190 + ((i * 7 + j * 13) % 5) * 6;
      g.fillStyle = `rgb(${s + 20},${s + 18},${s + 12})`;
      g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(120,110,100,.08)'; g.fillRect(i * 128 + Math.random() * 120, j * 128 + Math.random() * 120, 3, 3); }
    }
  }).t;
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(8, 6);
  const floor = mesh(new THREE.PlaneGeometry(R.X * 2, R.Z * 2), std(0xffffff, 0.55, 0, { map: floorT }), scene, 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2;

  // 天花板
  box(R.X * 2, 0.1, R.Z * 2, std(0xf4f4f2, 0.95), scene, 0, R.H + 0.05, 0);
  // 前牆（黑板牆）、右牆、後牆
  box(R.X * 2, R.H, 0.15, wallM, scene, 0, R.H / 2, -R.Z - 0.075);
  box(0.15, R.H, R.Z * 2, wallM, scene, R.X + 0.075, R.H / 2, 0);
  box(R.X * 2, R.H, 0.15, wallM, scene, 0, R.H / 2, R.Z + 0.075);
  // 牆裙
  box(R.X * 2, 1.0, 0.02, lowerM, scene, 0, 0.5, -R.Z + 0.01, false);
  box(0.02, 1.0, R.Z * 2, lowerM, scene, R.X - 0.01, 0.5, 0, false);
  box(R.X * 2, 1.0, 0.02, lowerM, scene, 0, 0.5, R.Z - 0.01, false);
  // 左牆（含三扇窗）
  const wx = -R.X - 0.075, y0 = 0.9, y1 = 2.5;
  box(0.15, y0, R.Z * 2, wallM, scene, wx, y0 / 2, 0);
  box(0.02, y0, R.Z * 2, lowerM, scene, -R.X + 0.01, y0 / 2, 0, false);
  box(0.15, R.H - y1, R.Z * 2, wallM, scene, wx, (R.H + y1) / 2, 0);
  const segs = [[-6, -4.7], [-2.3, -1.2], [1.2, 2.3], [4.7, 6]];
  for (const [a, b] of segs) box(0.15, y1 - y0, b - a, wallM, scene, wx, (y0 + y1) / 2, (a + b) / 2);
  const glassM = std(0xcfe8ff, 0.05, 0, { transparent: true, opacity: 0.16, depthWrite: false });
  const frameM = std(0xf7f7f7, 0.5);
  for (const zc of [-3.5, 0, 3.5]) {
    const gl = mesh(new THREE.PlaneGeometry(2.4, y1 - y0), glassM, scene, wx, (y0 + y1) / 2, zc, false);
    gl.rotation.y = Math.PI / 2; gl.castShadow = false;
    box(0.2, 0.05, 2.5, frameM, scene, wx, y0, zc); box(0.2, 0.05, 2.5, frameM, scene, wx, y1, zc);
    box(0.2, y1 - y0, 0.05, frameM, scene, wx, (y0 + y1) / 2, zc);
    box(0.2, 0.04, 2.4, frameM, scene, wx, (y0 + y1) / 2 + 0.25, zc);
    box(0.25, 0.04, 2.5, trimM, scene, wx + 0.12, y0 - 0.02, zc); // 窗台
  }
  // 窗外風景
  const sky = canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6fb6f0'); gr.addColorStop(0.6, '#cfe9ff'); gr.addColorStop(1, '#e9f5ff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 9; i++) { const x = Math.random() * w, y = 40 + Math.random() * 140; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 26, y + Math.sin(k) * 8, 24 + Math.random() * 10, 0, 7); g.fill(); } }
    g.fillStyle = '#8fb38a'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, 330 + Math.sin(x / 90) * 25 + Math.sin(x / 31) * 8); g.lineTo(w, h); g.fill();
    g.fillStyle = '#5e8f5b'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 12) g.lineTo(x, 380 + Math.sin(x / 60 + 1) * 18); g.lineTo(w, h); g.fill();
    for (let i = 0; i < 14; i++) { const x = i * 75 + 20, y = 395; g.fillStyle = '#6b4a2e'; g.fillRect(x - 4, y, 8, 40); g.fillStyle = ['#3f7d3a', '#4f8f45', '#2f6b35'][i % 3]; g.beginPath(); g.arc(x, y - 6, 26 + (i % 3) * 6, 0, 7); g.fill(); }
    g.fillStyle = '#c9c2b4'; g.fillRect(0, 440, w, 72);
  });
  const skyM = new THREE.MeshBasicMaterial({ map: sky.t });
  const skyP = mesh(new THREE.PlaneGeometry(36, 18), skyM, scene, -14, 4, 0, false);
  skyP.rotation.y = Math.PI / 2;

  // 天花板燈
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: 1.6 });
  for (const x of [-4, 0, 4]) for (const z of [-3.5, 0, 3.5]) {
    box(1.3, 0.04, 0.32, std(0xdddddd, 0.6), scene, x, R.H - 0.02, z, false);
    box(1.2, 0.02, 0.26, lampM, scene, x, R.H - 0.05, z, false);
  }
  const lamps = [[-3, -2], [3, -2], [-3, 3], [3, 3], [0, -0.5]];
  for (const [x, z] of lamps) { const p = new THREE.PointLight(0xfff3df, 7, 0, 2); p.position.set(x, R.H - 0.25, z); scene.add(p); }
  return R;
}

// ---------- 黑板 ----------
export function buildBoard(scene) {
  const g0 = new THREE.Group(); g0.position.set(0, 1.75, -5.98); scene.add(g0);
  box(6.3, 1.85, 0.06, std(0x8a6a48, 0.6), g0, 0, 0, 0);
  const t = canvasTex(2048, 576, (g, w, h) => {
    g.fillStyle = '#244a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#fdfcf3'; g.font = `700 64px ${FONT}`; g.fillText('函數波產生器 × 示波器', 60, 95);
    g.font = `500 44px ${FONT}`; g.fillStyle = '#ffe9a8';
    g.fillText('週期 T = 格數 × TIME/DIV', 60, 190);
    g.fillText('頻率 f = 1 / T', 60, 255);
    g.fillText('Vpp = 格數 × VOLTS/DIV', 60, 320);
    g.fillStyle = '#bfe8ff';
    g.fillText('李賽氏圖形：fY : fX = 上切點數 : 側切點數', 60, 410);
    g.fillStyle = '#fdfcf3'; g.font = `400 34px ${FONT}`;
    g.fillText('今日任務：量週期、量電壓、穩定觸發、畫出李賽氏圖形', 60, 500);
    // 粉筆畫
    g.strokeStyle = '#fdfcf3'; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= 520; x += 4) { const y = 180 - 70 * Math.sin(x / 520 * 4 * Math.PI); x ? g.lineTo(1150 + x, y) : g.moveTo(1150 + x, y); }
    g.stroke(); g.beginPath(); g.moveTo(1140, 180); g.lineTo(1690, 180); g.moveTo(1150, 90); g.lineTo(1150, 270); g.stroke();
    g.strokeStyle = '#ffe9a8'; g.beginPath(); g.moveTo(1150, 290); g.lineTo(1410, 290); g.stroke();
    g.fillStyle = '#ffe9a8'; g.font = `400 34px ${FONT}`; g.fillText('T', 1270, 330);
    g.strokeStyle = '#bfe8ff'; g.lineWidth = 5; g.beginPath();
    for (let k = 0; k <= 200; k++) { const p = k / 200 * 2 * Math.PI; const x = 1850 + 110 * Math.sin(p), y = 430 - 90 * Math.sin(2 * p); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.strokeRect(1740, 340, 220, 180);
  });
  const b = mesh(new THREE.PlaneGeometry(6.1, 1.7), std(0xffffff, 0.92, 0, { map: t.t }), g0, 0, 0, 0.035, false);
  box(6.3, 0.05, 0.12, std(0x8a6a48, 0.6), g0, 0, -0.9, 0.07);
  for (let i = 0; i < 4; i++) box(0.08, 0.02, 0.02, std([0xffffff, 0xffe066, 0x99ddff, 0xff9999][i], 0.9), g0, -2 + i * 0.15, -0.865, 0.08);
  return g0;
}

// ---------- 時鐘 ----------
export function buildClock(scene) {
  const g0 = new THREE.Group(); g0.position.set(4.3, 2.65, -5.97); scene.add(g0);
  const face = canvasTex(256, 256, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = '#222'; g.font = `700 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(i, 128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 116 - 1, 128 - Math.cos(a) * 116 - 1, i % 5 ? 2 : 4, i % 5 ? 2 : 4); }
  });
  const rim = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 40), std(0x333a44, 0.4, 0.5), g0); rim.rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.22, 40), new THREE.MeshStandardMaterial({ map: face.t, roughness: 0.6 }), g0, 0, 0, 0.026, false);
  const hand = (len, w, c, z) => { const h = new THREE.Group(); h.position.z = z; g0.add(h); box(w, len, 0.006, std(c, 0.5), h, 0, len / 2 - 0.02, 0, false); return h; };
  return { h: hand(0.12, 0.016, 0x111111, 0.03), m: hand(0.18, 0.011, 0x111111, 0.036), s: hand(0.19, 0.005, 0xd02020, 0.042) };
}

// ---------- 吊扇 ----------
export function buildFan(scene) {
  const g0 = new THREE.Group(); g0.position.set(-2, 3.2, 4.0); scene.add(g0);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4), std(0xeeeeee, 0.4, 0.4), g0, 0, -0.2, 0);
  const rot = new THREE.Group(); rot.position.y = -0.45; g0.add(rot);
  mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.12, 24), std(0xf4f4f4, 0.4, 0.3), rot);
  for (let i = 0; i < 4; i++) { const b = box(0.62, 0.012, 0.13, std(0xf0ece4, 0.7), rot, 0, 0, 0); b.position.set(Math.cos(i * Math.PI / 2) * 0.42, 0, Math.sin(i * Math.PI / 2) * 0.42); b.rotation.y = -i * Math.PI / 2; b.rotation.x = 0.12; }
  return rot;
}

// ---------- 實驗桌 / 椅子 ----------
export function buildBench(scene, x, z, w = 2.6, d = 0.9, rot = 0) {
  const g0 = new THREE.Group(); g0.position.set(x, 0, z); g0.rotation.y = rot; scene.add(g0);
  const top = std(0x1f2427, 0.35, 0.05), cab = std(0xe9ebee, 0.6), handle = std(0x9aa3ad, 0.3, 0.8);
  box(w, 0.04, d, top, g0, 0, 0.88, 0);
  for (const s of [-1, 1]) {
    const cx = s * (w / 2 - 0.3);
    box(0.56, 0.84, d - 0.08, cab, g0, cx, 0.43, 0);
    for (let k = 0; k < 3; k++) { box(0.5, 0.005, 0.005, std(0xb5bac0, 0.6), g0, cx, 0.3 + k * 0.22, d / 2 - 0.035, false); box(0.14, 0.018, 0.02, handle, g0, cx, 0.22 + k * 0.22, d / 2 - 0.03); }
  }
  box(w - 1.2, 0.06, 0.04, cab, g0, 0, 0.82, -d / 2 + 0.06);
  // 插座排
  box(0.5, 0.06, 0.06, std(0xf2f2f2, 0.6), g0, w / 2 - 0.5, 0.93, -d / 2 + 0.05);
  return g0;
}
export function buildStool(scene, x, z) {
  const g0 = new THREE.Group(); g0.position.set(x, 0, z); scene.add(g0);
  const m = std(0x2b5d8c, 0.5), metal = std(0xb7bcc2, 0.3, 0.8);
  mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.06, 28), m, g0, 0, 0.6, 0);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12), metal, g0, 0, 0.3, 0);
  const ring = mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 28), metal, g0, 0, 0.22, 0); ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), metal, g0, 0, 0.3, 0); const a = i * Math.PI / 2 + 0.78; l.position.set(Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
  return g0;
}

// ---------- 人物 ----------
export function makePerson(o) {
  const root = new THREE.Group();
  const skin = std(o.skin || 0xf1c9a5, 0.75), shirt = std(o.shirt, 0.85), pants = std(o.pants || 0x2b3445, 0.85), hairM = std(o.hair || 0x1b1410, 0.9), shoe = std(0x222222, 0.6);
  const seated = !!o.seated;
  const hips = new THREE.Group(); hips.position.y = seated ? 0.64 : 0.92; root.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(s * 0.09, 0, 0); hips.add(L);
    mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 10), pants, L, 0, -0.22, 0);
    const knee = new THREE.Group(); knee.position.y = -0.44; L.add(knee);
    mesh(new THREE.CapsuleGeometry(0.058, 0.3, 4, 10), pants, knee, 0, -0.2, 0);
    mesh(new THREE.BoxGeometry(0.1, 0.07, 0.22), shoe, knee, 0, -0.41, 0.05);
    if (seated) { L.rotation.x = -Math.PI / 2; knee.rotation.x = Math.PI / 2; }
    legs.push({ L, knee });
  }
  const torso = new THREE.Group(); hips.add(torso);
  const body = mesh(new THREE.CapsuleGeometry(0.16, 0.3, 6, 16), shirt, torso, 0, 0.3, 0); body.scale.set(1.15, 1, 0.72);
  if (o.coat) {
    const coatM = std(0xf6f7f9, 0.8, 0, { side: THREE.DoubleSide });
    const coat = mesh(new THREE.CylinderGeometry(0.2, 0.26, seated ? 0.4 : 0.72, 18, 1, true), coatM, torso, 0, seated ? 0.32 : 0.2, 0); coat.scale.z = 0.78;
    const lap = mesh(new THREE.BoxGeometry(0.09, 0.32, 0.02), coatM, torso, 0.06, 0.4, 0.125); lap.rotation.z = 0.25;
    const lap2 = lap.clone(); lap2.position.x = -0.06; lap2.rotation.z = -0.25; torso.add(lap2);
    box(0.06, 0.07, 0.01, std(0x2a6fd6, 0.6), torso, -0.1, 0.4, 0.128, false); // 名牌
  }
  mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 12), skin, torso, 0, 0.62, 0);
  const head = new THREE.Group(); head.position.y = 0.77; torso.add(head);
  const hm = mesh(new THREE.SphereGeometry(0.115, 24, 18), skin, head); hm.scale.set(0.95, 1.06, 1);
  const hair = mesh(new THREE.SphereGeometry(0.123, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM, head, 0, 0.012, -0.008); hair.scale.set(1, 1.05, 1.04);
  if (o.longHair) { const lh = mesh(new THREE.BoxGeometry(0.22, 0.24, 0.08), hairM, head, 0, -0.06, -0.08); lh.scale.z = 1; }
  if (o.glasses) { for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.026, 0.004, 6, 16), std(0x222222, 0.4, 0.5), head, s * 0.042, 0.018, 0.108); } box(0.03, 0.004, 0.004, std(0x222222), head, 0, 0.02, 0.112, false); }
  const eyeM = std(0x111111, 0.3);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeM, head, s * 0.042, 0.018, 0.103, false); box(0.035, 0.006, 0.006, hairM, head, s * 0.042, 0.05, 0.106, false); }
  mesh(new THREE.SphereGeometry(0.015, 8, 8), skin, head, 0, -0.008, 0.113, false);
  const mouth = box(0.042, 0.009, 0.01, std(0x9b3a3a, 0.6), head, 0, -0.048, 0.104, false);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.215, 0.52, 0); torso.add(sh);
    mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), o.coat ? std(0xf6f7f9, 0.8) : shirt, sh, 0, -0.15, 0);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    mesh(new THREE.CapsuleGeometry(0.044, 0.2, 4, 10), o.coat ? std(0xf6f7f9, 0.8) : skin, el, 0, -0.13, 0);
    mesh(new THREE.SphereGeometry(0.048, 12, 10), skin, el, 0, -0.28, 0);
    sh.rotation.z = s * 0.08;
    arms.push({ sh, el });
  }
  if (seated) { for (const a of arms) { a.sh.rotation.x = -0.75; a.el.rotation.x = -0.9; } }
  const P = { root, hips, torso, body, head, mouth, arms, legs, name: o.name, seated, phase: Math.random() * 6, talking: false, busy: false, baseYaw: 0, role: o.role };
  root.traverse(m => { if (m.isMesh) m.userData.pick = { type: 'person', p: P }; });
  if (o.scale) root.scale.setScalar(o.scale);
  return P;
}

// ---------- 小型裝飾 ----------
export function buildPlant(scene, x, z) {
  const g0 = new THREE.Group(); g0.position.set(x, 0, z); scene.add(g0);
  mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 20), std(0xb86b45, 0.8), g0, 0, 0.18, 0);
  const lm = std(0x3f8f4a, 0.8);
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.SphereGeometry(0.17, 12, 10), lm, g0, Math.sin(i * 2.1) * 0.15, 0.55 + (i % 3) * 0.18, Math.cos(i * 2.1) * 0.15); l.scale.set(1, 1.3, 0.6); l.rotation.y = i; }
  return g0;
}
export function buildExtinguisher(scene, x, z) {
  const g0 = new THREE.Group(); g0.position.set(x, 0, z); scene.add(g0);
  mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 20), std(0xd32222, 0.35, 0.2), g0, 0, 0.3, 0);
  mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd32222, 0.35, 0.2), g0, 0, 0.55, 0);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08), std(0x222222), g0, 0, 0.66, 0);
  box(0.4, 0.4, 0.02, std(0xffffff, 0.6), g0, 0, 1.3, -0.04);
  return g0;
}
export function buildPoster(scene, x, y, z, rotY, w, h, draw) {
  const t = canvasTex(Math.round(w * 400), Math.round(h * 400), draw);
  const p = mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, 0.85, 0, { map: t.t }), scene, x, y, z, false);
  p.rotation.y = rotY;
  return p;
}
export function buildShelf(scene, x, z, rotY) {
  const g0 = new THREE.Group(); g0.position.set(x, 0, z); g0.rotation.y = rotY; scene.add(g0);
  const wood = std(0xc9a77b, 0.7);
  for (const y of [1.55, 1.95, 2.35]) box(2.4, 0.03, 0.34, wood, g0, 0, y, 0);
  box(0.03, 0.85, 0.34, wood, g0, -1.2, 1.95, 0); box(0.03, 0.85, 0.34, wood, g0, 1.2, 1.95, 0);
  const cols = [0x3a7bd5, 0xe8a33d, 0x58b368, 0xd9534f, 0x8e6bbf, 0xf0f0f0];
  for (const y of [1.565, 1.965]) for (let i = 0; i < 6; i++) {
    const w = 0.24 + (i % 2) * 0.08, h = 0.16 + (i % 3) * 0.05;
    box(w, h, 0.26, std(cols[(i + (y > 1.7 ? 2 : 0)) % 6], 0.7), g0, -1.0 + i * 0.38, y + h / 2 + 0.015, 0);
  }
  for (let i = 0; i < 14; i++) { const h = 0.22 + (i % 4) * 0.03; box(0.05, h, 0.22, std(cols[i % 6], 0.8), g0, -1.05 + i * 0.07, 2.365 + h / 2 + 0.015, 0); }
  return g0;
}
export function buildDoor(scene) {
  const g0 = new THREE.Group(); g0.position.set(5.2, 0, 5.98); scene.add(g0);
  box(1.1, 2.2, 0.05, std(0x9b7653, 0.6), g0, 0, 1.1, 0);
  box(1.22, 2.28, 0.03, std(0xf2f2f2, 0.6), g0, 0, 1.14, 0.02);
  box(0.06, 0.24, 0.04, std(0xcfd3d8, 0.25, 0.9), g0, -0.42, 1.05, -0.04);
  const sign = labelSprite('出口 EXIT', { size: 0.18, bg: 'rgba(20,140,60,.95)', border: '#fff' }); sign.position.set(0, 2.45, -0.05); g0.add(sign);
  return g0;
}
