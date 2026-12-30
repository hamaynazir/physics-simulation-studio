// Shared drawing widgets used by several simulations.
import { COL, circle, text, arrow, rr, dot, FONT, TAU, clamp } from '../core/draw.js';

/** Compass: needle's north (red) end points along `ang` (canvas radians). */
export function compass(ctx, x, y, ang, r, o = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(13,27,54,.22)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  circle(ctx, x, y, r, { fill: '#ffffff', color: o.ring ?? '#aebdd6', width: 1.6 });
  ctx.restore();
  circle(ctx, x, y, r * 0.86, { color: '#edf2fa', width: 1 });
  // tick marks
  ctx.save(); ctx.strokeStyle = '#c8d4e6'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); ctx.lineTo(x + Math.cos(a) * r * (i % 3 === 0 ? 0.78 : 0.83), y + Math.sin(a) * r * (i % 3 === 0 ? 0.78 : 0.83)); ctx.stroke(); }
  ctx.restore();
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  const L = r * 0.72, w = r * 0.17;
  // south tail
  ctx.fillStyle = '#7d8ba3';
  ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -w); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
  // north tip
  ctx.fillStyle = o.color ?? '#e11d48';
  ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
  ctx.restore();
  dot(ctx, x, y, Math.max(1.6, r * 0.07), '#0d1b36');
  text(ctx, 'N', x + Math.cos(ang) * r * 0.56, y + Math.sin(ang) * r * 0.56, { size: Math.max(8, r * 0.34), weight: 800, color: '#fff', align: 'center', baseline: 'middle', family: FONT.sans });
}

/** Bar magnet drawn horizontally, centred at (cx, cy). Blue S | red N. */
export function barMagnet(ctx, cx, cy, w, h, o = {}) {
  const x0 = cx - w / 2, y0 = cy - h / 2, r = o.r ?? 7;
  ctx.save();
  ctx.shadowColor = 'rgba(13,27,54,.18)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, x0, y0, w / 2, h, r); ctx.fillStyle = o.sColor ?? '#2f6fed'; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(13,27,54,.18)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, cx, y0, w / 2, h, r); ctx.fillStyle = o.nColor ?? '#ef4444'; ctx.fill();
  ctx.restore();
  // hide inner rounding: square off the join
  ctx.fillStyle = o.sColor ?? '#2f6fed'; ctx.fillRect(cx - 2, y0, 3, h);
  ctx.fillStyle = o.nColor ?? '#ef4444'; ctx.fillRect(cx - 1, y0, 3, h);
  // glossy stripe
  const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, 'rgba(255,255,255,.32)'); g.addColorStop(.45, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(0,0,0,.12)');
  rr(ctx, x0, y0, w, h, r); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(13,27,54,.16)'; ctx.lineWidth = 1; rr(ctx, x0, y0, w, h, r); ctx.stroke();
  const fs = Math.min(h * 0.56, w * 0.2);
  if (o.labels !== false) {
    text(ctx, 'S', cx - w / 4, cy + 1, { size: fs, weight: 800, color: '#fff', align: 'center', baseline: 'middle', family: FONT.sans, alpha: .95 });
    text(ctx, 'N', cx + w / 4, cy + 1, { size: fs, weight: 800, color: '#fff', align: 'center', baseline: 'middle', family: FONT.sans, alpha: .95 });
  }
}

/** A small "charges in a tube" stream: returns animated phase offset for dot positions. */
export const animPhase = (t, speed, n, spacing = 1) => {
  const p = ((t * speed) % spacing + spacing) % spacing;
  return p;
};

/** Draw a rounded chip label with a tiny coloured square (canvas legend etc.). */
export function tag(ctx, txt, x, y, color, o = {}) {
  ctx.save();
  ctx.font = `700 ${o.size ?? 11}px ${FONT.sans}`;
  const w = ctx.measureText(txt).width + 22, h = (o.size ?? 11) + 11;
  let bx = x; if (o.align === 'right') bx = x - w; else if (o.align === 'center') bx = x - w / 2;
  rr(ctx, bx, y - h / 2, w, h, 6); ctx.fillStyle = o.bg ?? 'rgba(255,255,255,.92)'; ctx.fill();
  ctx.strokeStyle = o.stroke ?? COL.line; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(bx + 10, y, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle = o.color ?? COL.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${o.size ?? 11}px ${FONT.sans}`;
  ctx.fillText(txt, bx + 17, y + .5);
  ctx.restore();
  return w;
}

/** Point on a circle in canvas coords for a world-style angle measured CCW from +x. */
export const circPt = (cx, cy, r, angCCW) => [cx + r * Math.cos(angCCW), cy - r * Math.sin(angCCW)];

/** Clamp drag helper. */
export const clampTo = clamp;
