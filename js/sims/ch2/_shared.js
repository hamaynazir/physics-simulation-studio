// ============================================================================
//  ch2/_shared.js — drawing helpers and the small config factory shared by
//  the Chapter 2 (Electrostatics) simulations.
// ============================================================================
import {
  COL, bg, text, arrow, dot, circle, rr, FONT, TAU, clamp, line, panel, polyline, traceLine, drawFieldLine,
} from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';

export const DEG = Math.PI / 180;
export const W = 760;

/** Number formatting that never invents a value for NaN/∞. */
export function fnum(v, sig = 3) {
  if (typeof v !== 'number') return '—';
  if (Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return v > 0 ? '+∞' : '−∞';
  return fmt(v, sig);
}
export const finiteOrNaN = (v) => (Number.isFinite(v) ? v : NaN);

/** Readout row helper. */
export const ro = (label, value, unit = '', color) => ({ label, value, unit, color });

/**
 * Plus / minus / neutral charge marker.
 * `charge` (the third argument) may be a boolean (true = plus, false = minus,
 * the historical call style) or a signed number: > 0 plus, < 0 minus, 0 or
 * null/undefined neutral (grey disc with a white 0).
 */
export function charge(ctx, x, y, positive, r = 11, color) {
  const neutral = typeof positive === 'number' ? positive === 0 : positive == null;
  const isPos = typeof positive === 'number' ? positive > 0 : !!positive;
  const c = color ?? (neutral ? COL.muted : isPos ? COL.pos : COL.neg);
  ctx.save(); ctx.shadowColor = neutral ? 'transparent' : c; ctx.shadowBlur = neutral ? 0 : 8;
  dot(ctx, x, y, r, c, { ring: '#ffffff', ringW: 2 });
  ctx.restore();
  ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = Math.max(2, r * 0.24); ctx.lineCap = 'round';
  if (neutral) {
    ctx.font = `800 ${Math.round(r * 1.1)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('0', x, y + r * 0.06);
  } else {
    ctx.beginPath(); ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x + r * 0.45, y); ctx.stroke();
    if (isPos) { ctx.beginPath(); ctx.moveTo(x, y - r * 0.45); ctx.lineTo(x, y + r * 0.45); ctx.stroke(); }
  }
  ctx.restore();
}

/** Draggable probe point: target rings + dot + label. */
export function probe(ctx, x, y, label = 'P', color = COL.e, r = 7) {
  ctx.save();
  ctx.strokeStyle = color; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.arc(x, y, r + 8, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 10;
  dot(ctx, x, y, r * 0.66, color, { ring: '#ffffff', ringW: 2 });
  ctx.restore();
  if (label) text(ctx, label, x + r + 6, y - r - 6, { size: 11.5, weight: 800, color, bg: 'rgba(255,255,255,.88)', bgStroke: false });
}

/** Small pill note on the canvas. */
export function note(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, {
    size: o.size ?? 11, weight: o.weight ?? 600, color: o.color ?? COL.ink2,
    align: o.align ?? 'left', bg: o.bg ?? 'rgba(255,255,255,.88)', bgStroke: false,
  });
}

/** Floating info panel with a heading and up to a few bullet lines. */
export function infoPanel(ctx, x, y, w, title, lines, o = {}) {
  const lh = o.lh ?? 19;
  const h = (o.h) ?? 30 + lines.length * lh + 8;
  panel(ctx, x, y, w, h);
  text(ctx, title, x + 12, y + 17, { size: 11.5, weight: 800, color: COL.ink2 });
  lines.forEach((ln, i) => {
    const yy = y + 37 + i * lh;
    if (Array.isArray(ln)) {
      // [label, value, color?]
      text(ctx, ln[0], x + 12, yy, { size: 11.2, weight: 600, color: COL.muted });
      text(ctx, ln[1], x + w - 12, yy, { size: 11.5, weight: 800, color: ln[2] ?? COL.ink, align: 'right' });
    } else {
      text(ctx, ln, x + 12, yy, { size: 11.2, weight: 700, color: o.color ?? COL.ink2 });
    }
  });
  return h;
}

/** Labeled dimension line with end ticks and a centred label. */
export function dimension(ctx, x1, y1, x2, y2, label, o = {}) {
  const color = o.color ?? COL.muted;
  line(ctx, x1, y1, x2, y2, { color, width: 1.3, dash: [5, 4], alpha: 0.9 });
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  const t = 5;
  for (const [px, py] of [[x1, y1], [x2, y2]]) line(ctx, px - nx * t, py - ny * t, px + nx * t, py + ny * t, { color, width: 1.3 });
  text(ctx, label, (x1 + x2) / 2 + nx * (o.off ?? 13), (y1 + y2) / 2 + ny * (o.off ?? 13), {
    size: 11, weight: 800, color: o.labelColor ?? COL.ink2, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false,
  });
}

/** Field of point charges located in canvas pixels: q is in arbitrary signed units. */
export function pxField(charges) {
  return (x, y) => {
    let ex = 0, ey = 0;
    for (const c of charges) {
      const dx = x - c.x, dy = y - c.y;
      const r2 = dx * dx + dy * dy;
      if (!(r2 > 9)) return null;
      const f = c.q / Math.pow(r2, 1.5);
      ex += f * dx; ey += f * dy;
    }
    return [ex, ey];
  };
}

/** Trace and draw true 2D field lines of point charges given in pixel coordinates. */
export function fieldLines(ctx, charges, o = {}) {
  const H = o.H ?? 470;
  const bounds = o.bounds ?? [2, W - 2, 2, H - 2];
  const field = pxField(charges);
  const color = o.color ?? COL.b;
  const per = o.per ?? 12;
  const r0 = o.r0 ?? 15;
  const seeds = o.seeds ?? charges.filter((c) => c.q > 0);
  for (const c of seeds) {
    const sgn = c.q > 0 ? 1 : -1;
    for (let k = 0; k < per; k++) {
      const a = ((k + 0.5) / per) * TAU + (o.phase ?? 0);
      const seed = [c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0];
      const pts = traceLine(field, seed, { step: o.step ?? 6, maxSteps: o.maxSteps ?? 240, bounds, dir: sgn });
      drawFieldLine(ctx, pts, (x, y) => [x, y], { color, width: o.width ?? 1.5, alpha: o.alpha ?? 0.55, arrowEvery: o.arrowEvery ?? 26 });
    }
  }
}

/** A simple axis-aligned in-scene plot. fn(xData) -> y; curX marks the operating point. */
export function miniPlot(ctx, x, y, w, h, spec) {
  const { xMin, xMax, fn, curX, xLabel = '', yLabel = '', title = '', color = COL.b, curColor = COL.e, xTicks = 4, yTicks = 4 } = spec;
  panel(ctx, x - 10, y - 26, w + 20, h + 52, { fill: 'rgba(255,255,255,.9)' });
  if (title) text(ctx, title, x, y - 14, { size: 11, weight: 800, color: COL.ink2 });
  const N = 120, xs = [], ys = [];
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i <= N; i++) {
    const xv = xMin + (xMax - xMin) * i / N;
    const yv = fn(xv);
    xs.push(xv); ys.push(yv);
    if (Number.isFinite(yv)) { yMin = Math.min(yMin, yv); yMax = Math.max(yMax, yv); }
  }
  if (!Number.isFinite(yMin)) { yMin = 0; yMax = 1; }
  const rawMin = yMin, rawMax = yMax;
  if (yMax - yMin < 1e-30) { const p = Math.max(Math.abs(yMax) * 0.1, 1); yMin -= p; yMax += p; }
  else { const p = (yMax - yMin) * 0.12; yMin -= p; yMax += p; }
  if (spec.includeZero !== false && rawMin > 0 && yMin < (rawMax - rawMin) * 0.6) yMin = 0;
  // A non-negative quantity (e.g. a magnitude) never gets a negative axis floor.
  if (spec.includeZero !== false && rawMin >= 0) yMin = 0;
  const X = (v) => x + ((v - xMin) / (xMax - xMin || 1)) * w;
  const Y = (v) => y + h - ((v - yMin) / (yMax - yMin || 1)) * h;
  ctx.save();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#dfe7f3'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w, h);
  ctx.strokeStyle = '#edf2fa';
  for (let i = 1; i < yTicks; i++) { const yy = Math.round(y + h * i / yTicks) + .5; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
  for (let i = 1; i < xTicks; i++) { const xx = Math.round(x + w * i / xTicks) + .5; ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let started = false;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) { started = false; continue; }
    const px = X(xs[i]), py = Y(ys[i]);
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  if (Number.isFinite(curX) && curX >= xMin && curX <= xMax) {
    const cv = fn(curX);
    const px = X(curX);
    line(ctx, px, y, px, y + h, { color: 'rgba(249,115,22,.4)', width: 1.2, dash: [4, 4] });
    if (Number.isFinite(cv)) {
      const py = Y(clamp(cv, yMin, yMax));
      dot(ctx, px, py, 4.6, curColor, { ring: '#ffffff', ringW: 2 });
    }
  }
  text(ctx, fnum(yMax, 3), x - 5, y + 2, { size: 9.5, weight: 600, color: COL.muted, align: 'right' });
  text(ctx, fnum(yMin, 3), x - 5, y + h - 2, { size: 9.5, weight: 600, color: COL.muted, align: 'right' });
  text(ctx, fmt(xMin, 3), x, y + h + 11, { size: 9.5, weight: 600, color: COL.muted, align: 'center' });
  text(ctx, fmt(xMax, 3), x + w, y + h + 11, { size: 9.5, weight: 600, color: COL.muted, align: 'center' });
  if (xLabel) text(ctx, xLabel, x + w / 2, y + h + 22, { size: 10, weight: 700, color: COL.ink2, align: 'center' });
  if (yLabel) text(ctx, yLabel, x - 10, y - 14, { size: 10, weight: 700, color: COL.ink2, align: 'right' });
}

/** Gauss's-law style dashed circle (or ellipse) with a subtle fill. */
export function gaussCircle(ctx, x, y, r, label = 'Gaussian surface', o = {}) {
  circle(ctx, x, y, r, { color: o.color ?? COL.a, width: 1.8, dash: [6, 5], fill: o.fill ?? 'rgba(124,58,237,.05)' });
  if (label) text(ctx, label, x, y - r - 12, { size: 10.5, weight: 800, color: o.color ?? COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
}

/** Radial arrows on a circle (field at a Gaussian surface). */
export function radialArrows(ctx, cx, cy, r, n, dir, color = COL.e, len = 20, o = {}) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + (o.phase ?? 0.12);
    const c = Math.cos(a), s = Math.sin(a);
    arrow(ctx, cx + c * r, cy + s * r, cx + c * (r + dir * len), cy + s * (r + dir * len), { color, width: 1.8, head: 6, alpha: o.alpha ?? 0.85 });
  }
}

/** Vertical (or horizontal) hatch marks along a wall/plate. */
export function tickMarks(ctx, x1, y1, x2, y2, n, color = COL.ink2, len = 6) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = x1 + dx * t, py = y1 + dy * t;
    line(ctx, px, py, px + nx * len, py + ny * len, { color, width: 1.6, alpha: 0.65 });
  }
}

/** Short readable expression label used on canvas (plain text, not KaTeX). */
export function expr(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, { size: o.size ?? 11.5, weight: 700, color: o.color ?? COL.ink2, align: o.align ?? 'left', bg: o.bg });
}

/** Round a value to the parameter's step grid (keeps controls and drag in sync). */
export function quantize(v, def) {
  const st = def.step ?? 1;
  const dec = Math.max(0, (String(st).split('.')[1] || '').length);
  const q = Math.round((v - def.min) / st) * st + def.min;
  return +Math.min(def.max, Math.max(def.min, q)).toFixed(dec);
}

/**
 * defineSim — fills in defaults and the pointer→parameter mapping.
 * def.drag = { x: 'paramKey', y?: 'paramKey' } maps horizontal pointer position
 * onto the x key's range (and vertical position, bottom→top, onto y).
 */
export function defineSim(def) {
  // Chapter 2 models are static (pointer/state driven); no Chapter 2 simulation
  // uses the playback clock, so none should show or run a playbar (UI-06).
  const cfg = { aspect: 760 / 470, animate: false, ...def };
  cfg.params = (def.params || []).map((q) => ({ step: (q.type === 'seg' || q.type === 'toggle') ? undefined : 0.01, ...q }));
  const byKey = Object.fromEntries(cfg.params.map((q) => [q.key, q]));
  const H = Math.round(W / cfg.aspect);
  if (!cfg.onMove && def.drag) {
    const isRange = (k) => k && byKey[k] && !byKey[k].type;
    cfg.livePointer = true; cfg.draggable = true;
    if (!cfg.hint) {
      const names = [def.drag.x, def.drag.y].filter(isRange).map((k) => byKey[k].label.replace(/<[^>]+>/g, ''));
      cfg.hint = `Drag to change ${names.join(' and ')} — or use the arrow keys`;
    }
    const apply = (S, x, y) => {
      let changed = false;
      if (isRange(def.drag.x)) {
        const q = byKey[def.drag.x];
        const t = clamp((x - 24) / (W - 48), 0, 1);
        const v = quantize(q.min + t * (q.max - q.min), q);
        if (S.p[q.key] !== v) { S.p[q.key] = v; changed = true; }
      }
      if (isRange(def.drag.y)) {
        const q = byKey[def.drag.y];
        const t = clamp(1 - (y - 24) / (H - 48), 0, 1);
        const v = quantize(q.min + t * (q.max - q.min), q);
        if (S.p[q.key] !== v) { S.p[q.key] = v; changed = true; }
      }
      if (changed && cfg.derive) S.d = cfg.derive(S.p);
    };
    cfg.onMove = apply;
    cfg.onDown = apply;
  }
  return cfg;
}

export { COL, bg, text, arrow, dot, circle, rr, FONT, TAU, clamp, line, panel, polyline, fmt, texNum };