// ============================================================================
//  orbit.js — lightweight orthographic 3-D projection for canvas diagrams.
//  World frame: x right, y into the screen, z up (right-handed). Drag the
//  canvas to rotate (yaw about z, pitch = elevation of the camera).
// ============================================================================
import { dot, cross, scale } from './vec.js';
import { arrow, text, line, COL, FONT, dot as pt, polyline } from './draw.js';

export function defaultOrbit(yaw = -0.9, pitch = 0.42, zoom = 1) { return { yaw, pitch, zoom }; }

/** Returns an orthographic projector closure for a canvas centre (cx, cy). */
export function projector(orbit, cx, cy, scalePx) {
  const cp = Math.cos(orbit.pitch), sp = Math.sin(orbit.pitch);
  const cyw = Math.cos(orbit.yaw), syw = Math.sin(orbit.yaw);
  const dir = [cp * cyw, cp * syw, sp];            // from origin toward the camera
  const f = scale(dir, -1);                         // camera forward (toward scene)
  const r = [-syw, cyw, 0];                         // camera right
  const u = cross(r, f);                            // camera up
  const s = scalePx * (orbit.zoom ?? 1);
  const p = (v) => [cx + s * dot(v, r), cy - s * dot(v, u)];
  return {
    orbit, r, u, f, s, cx, cy,
    p,
    depth: (v) => dot(v, f),
    /** draw two points sorted back-to-front: a behind camera is "far" when depth larger */
    far: (a, b) => dot(a, f) > dot(b, f),
  };
}

export function arrow3(ctx, pr, a, b, o = {}) {
  const A = pr.p(a), B = pr.p(b);
  if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.6) return;
  arrow(ctx, A[0], A[1], B[0], B[1], { color: o.color ?? COL.b, width: o.width ?? 2.2, head: o.head ?? 8, alpha: o.alpha ?? 1, dash: o.dash });
}

export function line3(ctx, pr, a, b, o = {}) {
  const A = pr.p(a), B = pr.p(b);
  line(ctx, A[0], A[1], B[0], B[1], { color: o.color ?? COL.line, width: o.width ?? 1.4, alpha: o.alpha ?? 1, dash: o.dash });
}

export function label3(ctx, pr, v, str, o = {}) {
  const P = pr.p(v);
  text(ctx, str, P[0] + (o.dx ?? 0), P[1] + (o.dy ?? 0), { size: 12.5, weight: 600, color: o.color ?? COL.ink, align: o.align ?? 'center', baseline: 'middle', bg: o.bg, family: o.family ?? FONT.sans, italic: o.italic });
}

export function path3(ctx, pr, pts, o = {}) {
  const px = pts.map((v) => pr.p(v));
  polyline(ctx, px, { color: o.color ?? COL.b, width: o.width ?? 2, dashed: o.dash, dash: o.dash, alpha: o.alpha ?? 1, close: o.close, fill: o.fill });
  return px;
}

export function circle3(ctx, pr, centre, radius, plane = 'xy', o = {}) {
  const pts = [];
  const n = o.n ?? 72;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 + (o.phase ?? 0);
    const c = Math.cos(a) * radius, s = Math.sin(a) * radius;
    if (plane === 'xy') pts.push([centre[0] + c, centre[1] + s, centre[2]]);
    else if (plane === 'xz') pts.push([centre[0] + c, centre[1], centre[2] + s]);
    else pts.push([centre[0], centre[1] + c, centre[2] + s]);
  }
  return path3(ctx, pr, pts, o);
}

/** Small labelled triad (x, y, z) drawn at the world origin corner. */
export function axes3(ctx, pr, o = {}) {
  const L = o.len ?? 0.45;
  const c = o.color ?? '#8a98ae';
  arrow3(ctx, pr, [0, 0, 0], [L, 0, 0], { color: '#dc2626', width: 1.6, head: 6, alpha: o.alpha ?? 0.85 });
  arrow3(ctx, pr, [0, 0, 0], [0, L, 0], { color: '#16a34a', width: 1.6, head: 6, alpha: o.alpha ?? 0.85 });
  arrow3(ctx, pr, [0, 0, 0], [0, 0, L], { color: '#2563eb', width: 1.6, head: 6, alpha: o.alpha ?? 0.85 });
  label3(ctx, pr, [L * 1.12, 0, 0], 'x', { color: '#dc2626', size: 11.5, italic: true, family: FONT.serif });
  label3(ctx, pr, [0, L * 1.12, 0], 'y', { color: '#16a34a', size: 11.5, italic: true, family: FONT.serif });
  label3(ctx, pr, [0, 0, L * 1.16], 'z', { color: '#2563eb', size: 11.5, italic: true, family: FONT.serif });
  void c;
}

/** Soft ground shadow ellipse (adds depth cue under the scene). */
export function groundShadow(ctx, cx, cy, rx, ry, alpha = 0.06) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(13,27,54,${alpha})`); g.addColorStop(1, 'rgba(13,27,54,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export { pt, text, COL, FONT };
