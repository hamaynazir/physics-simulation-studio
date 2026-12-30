// Tiny 3-vector & formatting helpers shared by every simulation.
// Vectors are plain arrays [x, y, z]. All functions are pure.

// Generic element-wise helpers (work for 3-vectors and for N-component state vectors).
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const scale = (a, s) => a.map((v) => v * s);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const len2 = (a) => a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
export const norm = (a) => { const l = len(a); return l > 1e-300 ? scale(a, 1 / l) : [0, 0, 0]; };
export const neg = (a) => [-a[0], -a[1], -a[2]];
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const rad = (d) => (d * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;
export const v2 = (x, y) => [x, y, 0];

// Rotate vector v about unit axis n by angle phi (Rodrigues).
export function rotateAbout(v, n, phi) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const k = dot(n, v) * (1 - c);
  const cr = cross(n, v);
  return [v[0] * c + cr[0] * s + n[0] * k, v[1] * c + cr[1] * s + n[1] * k, v[2] * c + cr[2] * s + n[2] * k];
}

// ---------- number formatting ----------
const SUP = { '-': '⁻', '+': '', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');

/** Plain-text scientific formatting: fmt(5e-5) -> "5.00×10⁻⁵" */
export function fmt(x, sig = 3) {
  if (!isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : 'NaN';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e-3 && ax < 1e5) {
    const s = Number(x.toPrecision(sig));
    return String(s).replace('-', '−');
  }
  let e = Math.floor(Math.log10(ax));
  let m = x / 10 ** e;
  let ms = m.toPrecision(sig);
  if (Math.abs(Number(ms)) >= 10) { e += 1; ms = (x / 10 ** e).toPrecision(sig); }
  return `${ms.replace('-', '−')}×10${sup(e)}`;
}

/** TeX scientific formatting for live equations: tex(5e-5) -> "5.00\\times10^{-5}" */
export function texNum(x, sig = 3) {
  if (!isFinite(x)) return x > 0 ? '\\infty' : x < 0 ? '-\\infty' : '\\text{NaN}';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax >= 1e-3 && ax < 1e5) {
    const s = Number(x.toPrecision(sig));
    return String(s).replace('-', '-');
  }
  let e = Math.floor(Math.log10(ax));
  let m = x / 10 ** e;
  let ms = m.toPrecision(sig);
  if (Math.abs(Number(ms)) >= 10) { e += 1; ms = (x / 10 ** e).toPrecision(sig); }
  return `${ms}\\times10^{${e}}`;
}

/** HTML scientific formatting for readout tiles. */
export function fmtHtml(x, sig = 3) {
  if (!isFinite(x)) return '—';
  const ax = Math.abs(x);
  if (x !== 0 && (ax < 1e-3 || ax >= 1e5)) {
    const e = Math.floor(Math.log10(ax));
    const m = x / 10 ** e;
    return `${Number(m.toPrecision(sig))}×10<sup>${e < 0 ? '−' + Math.abs(e) : e}</sup>`;
  }
  return fmt(x, sig);
}

/** Pick a "nice" unit prefix for a physical quantity in SI. Returns {k, unit, label}. */
export function autoUnit(value, unit, sig = 3) {
  const a = Math.abs(value);
  if (unit === 'T') {
    if (a !== 0 && a < 1e-3) return { k: 1e6, unit: 'µT', label: 'µT' };
    if (a !== 0 && a < 1) return { k: 1e3, unit: 'mT', label: 'mT' };
    return { k: 1, unit: 'T', label: 'T' };
  }
  if (unit === 'm') {
    if (a !== 0 && a < 1e-2) return { k: 1e3, unit: 'mm', label: 'mm' };
    if (a !== 0 && a < 1) return { k: 1e2, unit: 'cm', label: 'cm' };
    return { k: 1, unit: 'm', label: 'm' };
  }
  return { k: 1, unit, label: unit };
}

export function linspace(a, b, n) {
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = a + ((b - a) * i) / (n - 1);
  return out;
}

export function extent(arr) {
  let lo = Infinity, hi = -Infinity;
  for (const v of arr) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return [lo, hi];
}
