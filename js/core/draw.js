// ============================================================================
//  draw.js — canvas drawing helpers for the Chapter 4 simulations
//  All coordinates are in CSS pixels relative to the canvas; colours follow
//  the textbook's semantic palette.
// ============================================================================
export const COL = {
  b: '#2563eb', bDark: '#1e40af', bSoft: '#93b4fb',
  e: '#f97316', eDark: '#c2410c',
  j: '#16a34a', jDark: '#15803d',
  v: '#0891b2', vDark: '#0e7490',
  f: '#dc2626', fDark: '#b91c1c',
  a: '#7c3aed', aDark: '#5b21b6',
  m: '#db2777', mDark: '#9d174d',
  pos: '#e11d48', neg: '#0284c7',
  ink: '#0d1b36', ink2: '#2b3a57', muted: '#5f6f8d', faint: '#93a1b8',
  line: '#d9e3f2', line2: '#e9eff8', grid: '#edf2fa', bg: '#fbfdff',
  navy: '#0a1834', white: '#ffffff', amber: '#d97706', teal: '#0f9b8e',
};
export const FONT = {
  sans: '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
  serif: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif',
  mono: 'ui-monospace, "Cascadia Mono", Consolas, monospace',
};

const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Rounded rectangle path. */
export function rr(ctx, x, y, w, h, r = 8) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Canvas background with a very faint blueprint grid. */
export function bg(ctx, w, h, gridStep = 0, ox = 0, oy = 0) {
  ctx.save();
  ctx.fillStyle = COL.bg;
  ctx.fillRect(0, 0, w, h);
  if (gridStep > 0) grid(ctx, w, h, gridStep, ox, oy);
  ctx.restore();
}

export function grid(ctx, w, h, step = 36, ox = w / 2, oy = h / 2) {
  ctx.save();
  ctx.strokeStyle = COL.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ox % step; x < w; x += step) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, h); }
  for (let y = oy % step; y < h; y += step) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(w, Math.round(y) + .5); }
  ctx.stroke();
  ctx.restore();
}

/** Rounded translucent panel (used for inset plots / labels). */
export function panel(ctx, x, y, w, h, o = {}) {
  ctx.save();
  rr(ctx, x, y, w, h, o.r ?? 10);
  ctx.fillStyle = o.fill ?? 'rgba(255,255,255,.92)';
  ctx.fill();
  if (o.stroke !== false) { ctx.strokeStyle = o.stroke ?? COL.line; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
}

/** Arrow between two points. */
export function arrow(ctx, x1, y1, x2, y2, o = {}) {
  const dx = x2 - x1, dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (!(L > 0.01)) return;
  const head = Math.min(o.head ?? 8, L * 0.55);
  const ux = dx / L, uy = dy / L;
  const bx = x2 - ux * head, by = y2 - uy * head;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.strokeStyle = o.color ?? COL.b;
  ctx.fillStyle = o.color ?? COL.b;
  ctx.lineWidth = o.width ?? 2.2;
  ctx.lineCap = o.lineCap ?? 'round';
  ctx.lineJoin = 'round';
  if (o.dash) ctx.setLineDash(o.dash);
  if (o.glow) { ctx.shadowColor = o.color ?? COL.b; ctx.shadowBlur = o.glow; }
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(o.butt ? bx + ux * 1.2 : bx, o.butt ? by + uy * 1.2 : by);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx - uy * head * (o.headW ?? 0.42), by + ux * head * (o.headW ?? 0.42));
  ctx.lineTo(bx + uy * head * (o.headW ?? 0.42), by - ux * head * (o.headW ?? 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Plain line. */
export function line(ctx, x1, y1, x2, y2, o = {}) {
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.strokeStyle = o.color ?? COL.ink;
  ctx.lineWidth = o.width ?? 1.5;
  ctx.lineCap = o.lineCap ?? 'round';
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

export function polyline(ctx, pts, o = {}) {
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.strokeStyle = o.color ?? COL.b;
  ctx.lineWidth = o.width ?? 2;
  ctx.lineJoin = 'round'; ctx.lineCap = o.cap ?? 'round';
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (o.close) ctx.closePath();
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  ctx.stroke();
  ctx.restore();
}

export function circle(ctx, x, y, r, o = {}) {
  if (!(r > 0)) return;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.beginPath(); ctx.arc(x, y, r, o.a0 ?? 0, o.a1 ?? TAU);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke !== false && (o.width ?? 1.6) > 0) {
    ctx.strokeStyle = o.color ?? COL.ink; ctx.lineWidth = o.width ?? 1.6;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.stroke();
  }
  ctx.restore();
}

export function text(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.fillStyle = o.color ?? COL.ink;
  ctx.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 500} ${o.size ?? 12.5}px ${o.family ?? FONT.sans}`;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.baseline ?? 'middle';
  if (o.bg) {
    const m = ctx.measureText(str);
    const pw = m.width + (o.padX ?? 10), ph = (o.size ?? 12.5) + (o.padY ?? 8);
    let bx = x - pw / 2;
    if ((o.align ?? 'left') === 'left') bx = x - 5;
    else if ((o.align ?? 'left') === 'right') bx = x - pw + 5;
    let by = y - ph / 2;
    if (o.baseline === 'top') by = y - 2;
    else if (o.baseline === 'bottom') by = y - ph + 2;
    rr(ctx, bx, by, pw, ph, 6);
    ctx.fillStyle = o.bg; ctx.fill();
    if (o.bgStroke !== false) { ctx.strokeStyle = o.bgStroke || COL.line; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = o.color ?? COL.ink;
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** Draw a running index label such as B, F_B, v with subscript support: "B_{mag}". */
export function sym(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, { family: FONT.serif, italic: true, weight: 600, size: 15, ...o });
}

/** Conventional current-into-page (cross) or out-of-page (dot) symbol. */
export function currentSymbol(ctx, x, y, r, out, o = {}) {
  const color = o.color ?? COL.j;
  ctx.save();
  circle(ctx, x, y, r, { fill: '#fff', color, width: o.width ?? 2.2 });
  ctx.strokeStyle = color; ctx.lineWidth = o.width ?? 2.2; ctx.lineCap = 'round';
  if (out) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, r * 0.32), 0, TAU); ctx.fill();
  } else {
    const d = r * 0.48;
    ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke();
  }
  ctx.restore();
}

/** Small marker dot. */
export function dot(ctx, x, y, r, color, o = {}) {
  ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (o.ring) { ctx.strokeStyle = o.ring; ctx.lineWidth = o.ringW ?? 2; ctx.stroke(); }
  ctx.restore();
}

/** Cross / tick marker. */
export function cross(ctx, x, y, r, color = COL.ink, width = 1.8) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
  ctx.restore();
}

/** Draws an arrowhead on a path at (x,y) pointing along angle a. */
export function arrowAt(ctx, x, y, ang, size, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.55, size * 0.55); ctx.lineTo(-size * 0.25, 0); ctx.lineTo(-size * 0.55, -size * 0.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Circular arc with an arrow showing circulation direction (a0→a1, canvas angles clockwise). */
export function arcArrow(ctx, cx, cy, r, a0, a1, o = {}) {
  const ccw = o.ccw ?? false;
  ctx.save();
  ctx.strokeStyle = o.color ?? COL.b; ctx.lineWidth = o.width ?? 2; ctx.globalAlpha = o.alpha ?? 1;
  if (o.dash) ctx.setLineDash(o.dash);
  ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1, ccw); ctx.stroke();
  ctx.setLineDash([]);
  const end = a1, dir = ccw ? -1 : 1;
  const px = cx + r * Math.cos(end), py = cy + r * Math.sin(end);
  arrowAt(ctx, px, py, end + dir * Math.PI / 2, o.head ?? 7, o.color ?? COL.b, o.alpha ?? 1);
  ctx.restore();
}

/**
 * Trace a field line from a world-space seed using midpoint (RK2) integration of
 * the normalised field. field(x,y) → [Fx, Fy]. Bounds in world units.
 */
export function traceLine(field, seed, o = {}) {
  const seg = o.step ?? 0.03, max = o.maxSteps ?? 500, dir = o.dir ?? 1;
  const [x0, x1, y0, y1] = o.bounds ?? [-1, 1, -1, 1];
  const pts = [[seed[0], seed[1]]];
  let x = seed[0], y = seed[1];
  const n = (fx, fy) => { const m = Math.hypot(fx, fy); return m > 1e-14 ? [fx / m, fy / m] : null; };
  for (let i = 0; i < max; i++) {
    const f1 = field(x, y); if (!f1) break; const d1 = n(f1[0], f1[1]); if (!d1) break;
    const mx = x + dir * d1[0] * seg * 0.5, my = y + dir * d1[1] * seg * 0.5;
    const f2 = field(mx, my); if (!f2) break; const d2 = n(f2[0], f2[1]); if (!d2) break;
    x += dir * d2[0] * seg; y += dir * d2[1] * seg;
    if (!(x >= x0 && x <= x1 && y >= y0 && y <= y1)) { pts.push([x, y]); break; }
    pts.push([x, y]);
    if (o.stop && o.stop(x, y)) break;
  }
  return pts;
}

/** Draw a traced field line with small arrowheads. */
export function drawFieldLine(ctx, pts, toPx, o = {}) {
  if (pts.length < 2) return;
  const px = pts.map((p) => toPx(p[0], p[1]));
  polyline(ctx, px, { color: o.color ?? COL.b, width: o.width ?? 1.5, alpha: o.alpha ?? 0.8 });
  const every = o.arrowEvery ?? 0;
  if (every > 0) {
    for (let i = every, k = 0; i < px.length - 1; i += every, k++) {
      if (k % 2 === 1 && o.altArrows) continue;
      const a = px[i - 1], b = px[i + 1] || px[i];
      arrowAt(ctx, px[i][0], px[i][1], Math.atan2(b[1] - a[1], b[0] - a[0]), o.arrowSize ?? 5.5, o.color ?? COL.b, o.arrowAlpha ?? 0.9);
    }
  }
}

/** Number formatter for ticks. */
export function tickFmt(v) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e4 || a < 1e-3) {
    const e = Math.floor(Math.log10(a));
    const m = v / 10 ** e;
    return `${Number(m.toFixed(1))}e${e}`;
  }
  return String(Number(v.toPrecision(3)));
}

function niceTicks(min, max, count = 5) {
  const span = max - min;
  if (!(span > 0)) return [min];
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/**
 * Rich inset graph. Box: {x,y,w,h} in canvas px. All curves are recomputed from
 * their fn on every call (no cached values).
 *
 * o = { xmin, xmax, ymin?, ymax?, curves:[{fn,color,width,dash,label,alpha}],
 *       points:[{x,y,color,label,r}], vlines:[{x,color,label,dash}],
 *       hlines:[{y,color,label,dash}], xlabel, ylabel, title, xfmt, yfmt,
 *       xticks, yticks, samples, padL, padB, zeroX, zeroY }
 */
export function drawGraph(ctx, o) {
  const { x, y, w, h } = o;
  const padL = o.padL ?? 46, padR = o.padR ?? 12, padT = o.padT ?? (o.title ? 22 : 10);
  // Always reserve at least 36 px below the plot: 10-px tick labels sit
  // directly under the frame and the axis title needs its own line below.
  const padB = Math.max(o.padB ?? 28, 36);
  const px = x + padL, py = y + padT, pw = w - padL - padR, ph = h - padT - padB;
  const xmin = o.xmin, xmax = o.xmax;
  const N = o.samples ?? 220;
  const curves = (o.curves ?? []).filter((c) => c.fn);
  const vals = [];
  const sampled = curves.map((c) => {
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const xv = xmin + (xmax - xmin) * (i / N);
      let yv; try { yv = c.fn(xv); } catch { yv = NaN; }
      if (Number.isFinite(yv)) { pts.push([xv, yv]); vals.push(yv); }
    }
    return pts;
  });
  for (const p of o.points ?? []) if (Number.isFinite(p.y)) vals.push(p.y);
  let ymin = o.ymin, ymax = o.ymax;
  if (ymin == null || ymax == null) {
    let lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.08;
    if (ymin == null) ymin = o.zeroFloor ? Math.min(0, lo) : lo - pad;
    if (ymax == null) ymax = o.zeroFloor ? Math.max(0, hi) + pad * 0.5 : hi + pad;
    if (ymin > 0 && o.zeroFloor) ymin = 0;
    if (ymax < 0 && o.zeroFloor) ymax = 0;
  }
  const X = (v) => px + ((v - xmin) / (xmax - xmin)) * pw;
  const Y = (v) => py + ph - ((v - ymin) / (ymax - ymin)) * ph;
  const xfmt = o.xfmt ?? tickFmt, yfmt = o.yfmt ?? tickFmt;

  // frame
  ctx.save();
  rr(ctx, x, y, w, h, 9); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
  ctx.strokeStyle = COL.line; ctx.lineWidth = 1; ctx.stroke();

  // title
  if (o.title) text(ctx, o.title, x + 10, y + 12, { size: 11.5, weight: 700, color: COL.ink2 });

  // clip plot region
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  ctx.fillStyle = '#fcfdff'; ctx.fillRect(px, py, pw, ph);

  const xt = o.xticks ?? niceTicks(xmin, xmax, 5);
  const yt = o.yticks ?? niceTicks(ymin, ymax, 4);
  ctx.strokeStyle = COL.grid; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const tv of xt) { const xx = Math.round(X(tv)) + .5; ctx.moveTo(xx, py); ctx.lineTo(xx, py + ph); }
  for (const tv of yt) { const yy = Math.round(Y(tv)) + .5; ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); }
  ctx.stroke();

  // zero axes
  if (ymin < 0 && ymax > 0) { ctx.strokeStyle = '#c7d3e6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, Y(0)); ctx.lineTo(px + pw, Y(0)); ctx.stroke(); }
  if (xmin < 0 && xmax > 0) { ctx.strokeStyle = '#c7d3e6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(0), py); ctx.lineTo(X(0), py + ph); ctx.stroke(); }

  // reference lines
  for (const hline of o.hlines ?? []) {
    ctx.strokeStyle = hline.color ?? COL.faint; ctx.lineWidth = hline.width ?? 1.3; ctx.setLineDash(hline.dash ?? [5, 4]);
    ctx.beginPath(); ctx.moveTo(px, Y(hline.y)); ctx.lineTo(px + pw, Y(hline.y)); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const vl of o.vlines ?? []) {
    ctx.strokeStyle = vl.color ?? COL.faint; ctx.lineWidth = vl.width ?? 1.3; ctx.setLineDash(vl.dash ?? [5, 4]);
    ctx.beginPath(); ctx.moveTo(X(vl.x), py); ctx.lineTo(X(vl.x), py + ph); ctx.stroke(); ctx.setLineDash([]);
  }

  // curves
  for (let ci = 0; ci < curves.length; ci++) {
    const c = curves[ci], pts = sampled[ci];
    if (!pts.length) continue;
    ctx.strokeStyle = c.color ?? COL.b; ctx.lineWidth = c.width ?? 2.2; ctx.globalAlpha = c.alpha ?? 1;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (c.dash) ctx.setLineDash(c.dash);
    ctx.beginPath();
    let started = false, prevY = 0;
    for (const [xv, yv] of pts) {
      if (o.breakY && Number.isFinite(prevY) && Math.abs(yv - prevY) > (ymax - ymin) * 0.5) started = false; // avoid wrap-around lines
      const sx = X(xv), sy = clamp(Y(yv), py - 2000, py + ph + 2000);
      if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
      prevY = yv;
    }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }

  // fills (area under curve) optional
  if (o.fills) for (const f of o.fills) {
    ctx.fillStyle = f.color ?? 'rgba(37,99,235,.12)';
    ctx.beginPath(); const y0 = Y(clamp(f.y0 ?? 0, Math.min(ymin, 0), Math.max(ymax, 0)));
    let first = true;
    for (let i = 0; i <= 80; i++) { const xv = f.x0 + (f.x1 - f.x0) * i / 80; const xx = X(xv), yy = Y(clamp(f.fn(xv), ymin, ymax)); if (first) { ctx.moveTo(xx, y0); first = false; } ctx.lineTo(xx, yy); }
    ctx.lineTo(X(f.x1), y0); ctx.closePath(); ctx.fill();
  }

  // points
  for (const p of o.points ?? []) {
    if (p.x < xmin || p.x > xmax || !Number.isFinite(p.y)) continue;
    const cx0 = X(p.x), cy0 = Y(p.y);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx0, cy0, (p.r ?? 4.5) + 1.5, 0, TAU); ctx.stroke();
    dot(ctx, cx0, cy0, p.r ?? 4.5, p.color ?? COL.f);
  }
  ctx.restore(); // end clip

  // frame again
  ctx.strokeStyle = '#b9c8e0'; ctx.lineWidth = 1.2; ctx.strokeRect(px + .5, py + .5, pw - 1, ph - 1);

  // ticks & tick labels
  ctx.fillStyle = COL.muted; ctx.font = `500 10px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (const tv of xt) ctx.fillText(xfmt(tv), X(tv), py + ph + 5);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (const tv of yt) ctx.fillText(yfmt(tv), px - 5, Y(tv));

  // axis titles
  if (o.xlabel) text(ctx, o.xlabel, px + pw, y + h - 3, { size: 10.5, color: COL.muted, align: 'right', baseline: 'bottom', italic: true, family: FONT.serif });
  if (o.ylabel) {
    // anchor at the bottom-left so the rotated label runs up the left margin
    // instead of colliding with the title in the top-left corner
    ctx.save(); ctx.translate(x + 9, py + ph - 2); ctx.rotate(-Math.PI / 2);
    text(ctx, o.ylabel, 0, 0, { size: 10.5, color: COL.muted, align: 'left', baseline: 'middle', italic: true, family: FONT.serif });
    ctx.restore();
  }

  // labels for reference lines / points
  for (const vl of o.vlines ?? []) if (vl.label) {
    const lx = clamp(X(vl.x), px + 22, px + pw - 22);
    text(ctx, vl.label, lx, py + 5, { size: 10, weight: 700, color: vl.color ?? COL.faint, align: 'center', baseline: 'top', bg: 'rgba(255,255,255,.86)' });
  }
  for (const hl of o.hlines ?? []) if (hl.label) {
    text(ctx, hl.label, px + pw - 4, clamp(Y(hl.y), py + 8, py + ph - 8), { size: 10, weight: 700, color: hl.color ?? COL.faint, align: 'right', baseline: 'middle', bg: 'rgba(255,255,255,.86)' });
  }
  ctx.restore();
  return { X, Y, px, py, pw, ph };
}

/** Convert pointer event coordinates to canvas CSS pixels. */
export function evPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

export const TAU2 = TAU;
export { TAU };
