// ===== 訊號模型與儀器狀態（物理正確：理想函數波產生器 + 理想示波器輸入） =====
export const VSTEPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
export const TSTEPS = [1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2, 2e-2, 5e-2, 0.1, 0.2, 0.5];
export const WAVES = ['sine', 'square', 'triangle', 'ramp'];
export const WAVE_ZH = { sine: '正弦波', square: '方波', triangle: '三角波', ramp: '鋸齒波' };
export const WAVE_EN = { sine: 'SINE', square: 'SQUARE', triangle: 'TRIANGLE', ramp: 'RAMP' };

export const vi = v => VSTEPS.findIndex(x => Math.abs(x - v) < v * 1e-6);
export const ti = t => TSTEPS.findIndex(x => Math.abs(x - t) < t * 1e-6);

export function baseConfig() {
  return {
    gen: {
      power: true, sel: 0, mystery: false,
      ch: [
        { wave: 'sine', f: 1000, vpp: 4, off: 0, phase: 0, out: true },
        { wave: 'sine', f: 1000, vpp: 4, off: 0, phase: 0, out: false },
      ],
    },
    scope: {
      power: true,
      ch: [
        { on: true, v: vi(1), pos: 0, cpl: 'DC' },
        { on: false, v: vi(1), pos: 0, cpl: 'DC' },
      ],
      t: ti(2e-4),
      trig: { src: 0, level: 0, slope: 'rise', mode: 'AUTO' },
      mode: 'YT', run: true, measure: true,
    },
  };
}

const cfg0 = baseConfig();
export const gen = cfg0.gen;
export const scope = cfg0.scope;

export function applyConfig(c) {
  if (!c) return;
  if (c.gen) {
    for (const k of ['power', 'sel', 'mystery']) if (k in c.gen) gen[k] = c.gen[k];
    if (c.gen.ch) c.gen.ch.forEach((o, i) => o && Object.assign(gen.ch[i], o));
  }
  if (c.scope) {
    for (const k of ['power', 't', 'mode', 'run', 'measure']) if (k in c.scope) scope[k] = c.scope[k];
    if (c.scope.trig) Object.assign(scope.trig, c.scope.trig);
    if (c.scope.ch) c.scope.ch.forEach((o, i) => o && Object.assign(scope.ch[i], o));
  }
}
export function resetAll() {
  const b = baseConfig();
  applyConfig(b);
}

export const frac = x => x - Math.floor(x);
// 波形函數：p 為「週期數」，回傳 -1 ~ 1；四種波形在 p=0 時都從 0（或跳變點）開始、上升
export function wf(type, p) {
  switch (type) {
    case 'sine': return Math.sin(2 * Math.PI * p);
    case 'square': return frac(p) < 0.5 ? 1 : -1;
    case 'triangle': return 1 - 4 * Math.abs(frac(p + 0.25) - 0.5);
    default: return 2 * frac(p + 0.5) - 1; // ramp（鋸齒波）
  }
}
export const chActive = i => gen.power && gen.ch[i].out;
// 產生器輸出端電壓 v(t) = Vpp/2 · w(f t + φ/360) + Voffset
export function genV(i, t) {
  const c = gen.ch[i];
  if (!chActive(i)) return 0;
  return (c.vpp / 2) * wf(c.wave, c.f * t + c.phase / 360) + c.off;
}
// 示波器各通道經耦合後的輸入電壓（AC 耦合 = 去掉平均值；本模型四種波形平均值皆等於 offset）
export function scopeIn(i, t) {
  const s = scope.ch[i];
  if (s.cpl === 'GND') return 0;
  let v = genV(i, t);
  if (s.cpl === 'AC' && chActive(i)) v -= gen.ch[i].off;
  return v;
}
// 交流成分的方均根值（理論值）
export function acRms(i) {
  const c = gen.ch[i];
  if (!chActive(i)) return 0;
  const vp = c.vpp / 2;
  return c.wave === 'sine' ? vp / Math.SQRT2 : c.wave === 'square' ? vp : vp / Math.sqrt(3);
}
export function trueRms(i) {
  if (!chActive(i)) return 0;
  return Math.sqrt(acRms(i) ** 2 + gen.ch[i].off ** 2);
}

// 觸發：從時間 T 起往後尋找訊號以指定斜率穿越觸發準位的時刻（找到後以二分法精修）
export function findTrigger(T, W) {
  const src = scope.trig.src;
  if (!chActive(src) || scope.ch[src].cpl === 'GND') return null;
  const f = gen.ch[src].f;
  const L = scope.trig.level, rise = scope.trig.slope === 'rise';
  let dt = Math.min(1 / (f * 120), W / 300);
  const span = Math.max(2.2 / f, W);
  let n = Math.ceil(span / dt);
  if (n > 5000) { n = 5000; dt = span / n; }
  let prev = scopeIn(src, T);
  for (let k = 1; k <= n; k++) {
    const t = T + k * dt;
    const v = scopeIn(src, t);
    const hit = rise ? (prev < L && v >= L) : (prev > L && v <= L);
    if (hit) {
      let a = t - dt, b = t;
      for (let j = 0; j < 30; j++) {
        const m = (a + b) / 2, vm = scopeIn(src, m);
        const below = rise ? vm < L : vm > L;
        if (below) a = m; else b = m;
      }
      return b;
    }
    prev = v;
  }
  return null;
}

// ===== 格式化 =====
export function fmtHz(f) {
  if (f >= 1000) return (f / 1000).toFixed(3) + ' kHz';
  if (f >= 100) return f.toFixed(1) + ' Hz';
  return f.toFixed(2) + ' Hz';
}
export function fmtV(v, d = 2) {
  const a = Math.abs(v);
  if (a > 0 && a < 1) return (v * 1000).toFixed(0) + ' mV';
  return v.toFixed(d) + ' V';
}
export function vdivLabel(v) { return v < 1 ? (v * 1000) + 'mV' : v + 'V'; }
export function fmtTime(t) {
  if (t < 1e-3) return +(t * 1e6).toPrecision(3) + 'µs';
  if (t < 1) return +(t * 1e3).toPrecision(3) + 'ms';
  return +t.toPrecision(3) + 's';
}
export function fStep(f, dir) {
  const mag = Math.pow(10, Math.floor(Math.log10(f + 1e-9)));
  let step = mag / 10;
  if (dir < 0 && Math.abs(f - mag) < 1e-9) step = mag / 100;
  let nf = Math.round((f + dir * step) / step) * step;
  nf = Math.min(100000, Math.max(1, nf));
  return +nf.toPrecision(6);
}
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const round = (x, s) => Math.round(x / s) * s;

// ===== AUTO SET =====
export function autoSet() {
  scope.mode = 'YT'; scope.run = true;
  let ref = -1;
  for (let i = 0; i < 2; i++) {
    if (!chActive(i)) continue;
    const c = gen.ch[i], s = scope.ch[i];
    s.on = true; if (s.cpl === 'GND') s.cpl = 'DC'; s.pos = 0;
    const off = s.cpl === 'AC' ? 0 : c.off;
    const peak = Math.max(Math.abs(off + c.vpp / 2), Math.abs(off - c.vpp / 2), 1e-3);
    let k = VSTEPS.findIndex(v => peak / v <= 3.5);
    if (k < 0) k = VSTEPS.length - 1;
    s.v = k;
    if (ref < 0) ref = i;
  }
  if (ref >= 0) {
    const f = gen.ch[ref].f;
    let k = TSTEPS.findIndex(t => 10 * t >= 2.5 / f);
    if (k < 0) k = TSTEPS.length - 1;
    scope.t = k;
    scope.trig.src = ref;
    scope.trig.level = scope.ch[ref].cpl === 'AC' ? 0 : round(gen.ch[ref].off, 0.01);
    scope.trig.slope = 'rise';
  }
}
