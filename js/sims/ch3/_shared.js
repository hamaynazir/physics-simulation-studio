// ============================================================================
//  ch3/_shared.js — small drawing helpers shared by the Chapter 3 simulations.
// ============================================================================
import { COL, text, dot, circle, rr, FONT, TAU, clamp, arrow, line } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';

export const D2R = Math.PI / 180;
export const DEG = 180 / Math.PI;
export const QC = 1.602176634e-19; // elementary charge (C)
export const DEBYE = 3.33564e-30;  // 1 D in C·m

/** Draggable field/probe point: target rings + dot + label. */
export function probe(ctx, x, y, label = 'P', color = COL.e, r = 7) {
  ctx.save();
  ctx.strokeStyle = color; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.arc(x, y, r + 8, 0, TAU); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 10;
  dot(ctx, x, y, r * 0.62, color, { ring: '#ffffff', ringW: 2 });
  ctx.restore();
  if (label) text(ctx, label, x + r + 5, y - r - 5, { size: 11.5, weight: 800, color, bg: 'rgba(255,255,255,.86)' });
}

/** Plus / minus charge marker. */
export function charge(ctx, x, y, positive, r = 10, color) {
  const c = color ?? (positive ? COL.pos : COL.neg);
  dot(ctx, x, y, r, c, { ring: '#ffffff', ringW: 2 });
  ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, r * 0.24); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, y); ctx.lineTo(x + r * 0.45, y); ctx.stroke();
  if (positive) { ctx.beginPath(); ctx.moveTo(x, y - r * 0.45); ctx.lineTo(x, y + r * 0.45); ctx.stroke(); }
  ctx.restore();
}

/** Horizontal bar chart. items: [{label, value, color, valueText}] */
export function bars(ctx, x, y, w, h, items, o = {}) {
  const max = o.max ?? Math.max(...items.map((it) => Math.abs(it.value)), 1e-30);
  const labelW = o.labelW ?? 92;
  const rowH = h / items.length;
  items.forEach((it, i) => {
    const cy = y + rowH * (i + 0.5);
    const bh = Math.min(o.barH ?? 20, rowH * 0.56);
    const bx = x + labelW, bw = Math.max(10, w - labelW - 74);
    text(ctx, it.label, x, cy, { size: 11.5, weight: 700, color: COL.ink2 });
    rr(ctx, bx, cy - bh / 2, bw, bh, 5); ctx.fillStyle = '#eef3fb'; ctx.fill();
    const frac = clamp(Math.abs(it.value) / max, 0, 1);
    const len = Math.max(2, bw * frac);
    ctx.save(); rr(ctx, it.value < 0 ? bx + bw - len : bx, cy - bh / 2, len, bh, 5); ctx.fillStyle = it.color ?? COL.b; ctx.fill(); ctx.restore();
    text(ctx, it.valueText ?? fmt(it.value, 3), x + w, cy, { size: 11.5, weight: 700, color: it.color ?? COL.ink2, align: 'right' });
  });
}

/** Small pill note on the canvas. */
export function note(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, { size: o.size ?? 11, weight: o.weight ?? 600, color: o.color ?? COL.ink2, align: o.align ?? 'left', bg: o.bg ?? 'rgba(255,255,255,.86)', bgStroke: false });
}

/** Uniform-field arrows pointing along angle (canvas radians) inside a box. */
export function fieldArrows(ctx, x0, y0, x1, y1, step, ang, color = COL.e, alpha = 0.45, len = 22) {
  const ux = Math.cos(ang), uy = Math.sin(ang);
  ctx.save(); ctx.globalAlpha = alpha;
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
    arrow(ctx, x - ux * len / 2, y - uy * len / 2, x + ux * len / 2, y + uy * len / 2, { color, width: 1.5, head: 5.5 });
  }
  ctx.restore();
}

/** Radial tick marks on a circle. */
export function dashedCircle(ctx, x, y, r, color = COL.faint, dash = [5, 5], width = 1.4) {
  circle(ctx, x, y, r, { color, width, dash, fill: 'rgba(255,255,255,.02)' });
}

export { COL, text, dot, circle, rr, FONT, TAU, clamp, arrow, line, fmt };
