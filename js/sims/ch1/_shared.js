// ============================================================================
//  ch1/_shared.js — drawing helpers and shared config factory for the
//  Chapter 1 (Vector Analysis) simulations.  Everything visual reuses the
//  Chapter 2 helpers, the core draw module and the orbit projector.
// ============================================================================
import { COL, bg, text, arrow, dot, circle, line, panel, polyline, clamp, FONT, TAU } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';
import { projector, arrow3, line3, label3, path3, circle3, axes3, defaultOrbit } from '../../core/orbit.js';
import { defineSim as defineSimBase } from '../ch2/_shared.js';

/** Chapter 1 simulations are static (no time evolution): default animate to false. */
export function defineSim(def) {
  return defineSimBase({ animate: false, ...def });
}

export {
  ro, fnum, note, infoPanel, probe, dimension, quantize, W, DEG,
  COL, bg, text, arrow, dot, circle, rr, FONT, TAU, clamp, line, panel, polyline, fmt, texNum, expr,
} from '../ch2/_shared.js';
export { projector, arrow3, line3, label3, path3, circle3, axes3, defaultOrbit };

export const H = 470;

/** Number that is never shown as NaN/∞ in readouts. */
export const safe = (v) => (Number.isFinite(v) ? v : NaN);

/** Format a 2-D vector as "(x, y)" with a dash for undefined components. */
export function fvec(v, sig = 3) {
  if (!v) return '—';
  return '(' + v.map((c) => (Number.isFinite(c) ? fmt(c, sig) : '—')).join(', ') + ')';
}

/** 2-D world → canvas pixel mapper (world y points up on screen). */
export function mapper(cx, cy, sc) {
  return { cx, cy, sc, X: (x) => cx + x * sc, Y: (y) => cy - y * sc };
}

/** Faint square grid aligned to world integer/step coordinates. */
export function grid2(ctx, m, xr, yr, step = 1) {
  ctx.save();
  ctx.strokeStyle = COL.grid; ctx.lineWidth = 1;
  for (let x = Math.ceil(xr[0] / step) * step; x <= xr[1] + 1e-9; x += step) {
    const px = Math.round(m.X(x)) + 0.5; ctx.beginPath(); ctx.moveTo(px, m.Y(yr[0])); ctx.lineTo(px, m.Y(yr[1])); ctx.stroke();
  }
  for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-9; y += step) {
    const py = Math.round(m.Y(y)) + 0.5; ctx.beginPath(); ctx.moveTo(m.X(xr[0]), py); ctx.lineTo(m.X(xr[1]), py); ctx.stroke();
  }
  ctx.restore();
}

/** 2-D axes with arrowheads, tick labels and an origin marker. */
export function axes2(ctx, m, xr, yr, o = {}) {
  const step = o.step ?? 1;
  if (o.grid !== false) grid2(ctx, m, xr, yr, step);
  line(ctx, m.X(xr[0]), m.Y(0), m.X(xr[1]), m.Y(0), { color: '#b9c6da', width: 1.5 });
  arrow(ctx, m.X(xr[1]) - 1, m.Y(0), m.X(xr[1]) + 9, m.Y(0), { color: '#8fa0b8', width: 1.5, head: 7 });
  line(ctx, m.X(0), m.Y(yr[0]), m.X(0), m.Y(yr[1]), { color: '#b9c6da', width: 1.5 });
  arrow(ctx, m.X(0), m.Y(yr[1]) + 1, m.X(0), m.Y(yr[1]) - 9, { color: '#8fa0b8', width: 1.5, head: 7 });
  text(ctx, o.xLabel ?? 'x', m.X(xr[1]) + 14, m.Y(0) + 3, { size: 12.5, weight: 800, color: COL.muted, italic: true, family: FONT.serif });
  text(ctx, o.yLabel ?? 'y', m.X(0) - 12, m.Y(yr[1]) - 8, { size: 12.5, weight: 800, color: COL.muted, italic: true, family: FONT.serif });
  if (o.ticks !== false) {
    ctx.save();
    for (let x = Math.ceil(xr[0] / step) * step; x <= xr[1] + 1e-9; x += step) {
      if (Math.abs(x) < 1e-9) continue;
      const px = m.X(x);
      if (px < m.X(xr[0]) + 6 || px > m.X(xr[1]) - 6) continue;
      line(ctx, px, m.Y(0) - 3, px, m.Y(0) + 3, { color: '#9fb0c8', width: 1.2 });
      if (o.labels !== false) text(ctx, String(+x.toFixed(2)).replace('-', '−'), px, m.Y(0) + 14, { size: 9.5, weight: 600, color: COL.faint, align: 'center' });
    }
    for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-9; y += step) {
      if (Math.abs(y) < 1e-9) continue;
      const py = m.Y(y);
      if (py < m.Y(yr[1]) + 6 || py > m.Y(yr[0]) - 6) continue;
      line(ctx, m.X(0) - 3, py, m.X(0) + 3, py, { color: '#9fb0c8', width: 1.2 });
      if (o.labels !== false) text(ctx, String(+y.toFixed(2)).replace('-', '−'), m.X(0) - 8, py, { size: 9.5, weight: 600, color: COL.faint, align: 'right' });
    }
    ctx.restore();
  }
}

/** Arrow in world coordinates: from (x0,y0) to (x1,y1). */
export function v2(ctx, m, x0, y0, x1, y1, color, o = {}) {
  arrow(ctx, m.X(x0), m.Y(y0), m.X(x1), m.Y(y1), {
    color, width: o.width ?? 3.2, head: o.head ?? 11, dash: o.dash, alpha: o.alpha ?? 1, glow: o.glow,
  });
}

/** Labelled point in world coordinates. */
export function pt2(ctx, m, x, y, label, color = COL.a, o = {}) {
  const px = m.X(x), py = m.Y(y);
  if (o.ring) circle(ctx, px, py, o.ring, { color, width: 1.6, dash: [5, 4] });
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 8;
  dot(ctx, px, py, o.r ?? 4.5, color, { ring: '#ffffff', ringW: 2 });
  ctx.restore();
  if (label) {
    const dx = o.dx ?? 9, dy = o.dy ?? -10;
    text(ctx, label, px + dx, py + dy, { size: o.size ?? 12, weight: 800, color: o.labelColor ?? color, align: o.align ?? 'left', bg: 'rgba(255,255,255,.88)', bgStroke: false });
  }
}

/** Short label with a white backing so it stays readable over lines. */
export function tag(ctx, str, x, y, color = COL.ink2, o = {}) {
  text(ctx, str, x, y, {
    size: o.size ?? 11.5, weight: o.weight ?? 800, color, align: o.align ?? 'left',
    bg: o.bg ?? 'rgba(255,255,255,.9)', bgStroke: false,
  });
}

/** Small arc from angle a0 to a1 (radians, counter-clockwise in world) at world radius r. */
export function arcW(ctx, m, r, a0, a1, color = COL.faint, o = {}) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = o.width ?? 1.6; ctx.setLineDash(o.dash ?? []);
  ctx.beginPath(); ctx.arc(m.X(0), m.Y(0), r * m.sc, -a1, -a0, false); ctx.stroke();
  ctx.restore();
}

/** Small right-angle square marker at world point (x,y) between two unit directions. */
export function rightAngle(ctx, m, x, y, u, v, size = 9, color = COL.faint) {
  const p0 = [m.X(x), m.Y(y)];
  const p1 = [p0[0] + u[0] * size, p0[1] - u[1] * size];
  const p2 = [p0[0] + (u[0] + v[0]) * size, p0[1] - (u[1] + v[1]) * size];
  const p3 = [p0[0] + v[0] * size, p0[1] - v[1] * size];
  polyline(ctx, [p1, p2, p3], { color, width: 1.4, alpha: 0.9 });
}

/** Tangent vector at arc end for drawing a direction tick. */

/** 3-D arrow with sensible defaults for Ch 1. */
export function vec3(ctx, pr, a, b, color, o = {}) {
  arrow3(ctx, pr, a, b, { color, width: o.width ?? 3, head: o.head ?? 10, alpha: o.alpha ?? 1, dash: o.dash });
}

/** 3-D dot marker. */
export function dot3(ctx, pr, v, color = COL.a, r = 4) {
  const p = pr.p(v);
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 7;
  dot(ctx, p[0], p[1], r, color, { ring: '#ffffff', ringW: 1.6 });
  ctx.restore();
}

/** Filled polygon in 3-D (world points). */
export function face3(ctx, pr, pts, fill, stroke = null, alpha = 1) {
  const px = pts.map((v) => pr.p(v));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.moveTo(px[0][0], px[0][1]);
  for (let i = 1; i < px.length; i++) ctx.lineTo(px[i][0], px[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}

/** Right-hand "corner" text for the 3-D scene. */
export function sceneTitle(ctx, str, color = COL.ink2) {
  text(ctx, str, 18, 24, { size: 12.2, weight: 800, color, bg: 'rgba(255,255,255,.9)', bgStroke: false });
}
