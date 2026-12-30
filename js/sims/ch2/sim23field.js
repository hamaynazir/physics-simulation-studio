// 2.3 Exploration - on-axis field of a rod, a ring and a disk.
import { COL, bg, text, arrow, line, circle, FONT, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, TAU, clamp, panel } from './_shared.js';

const SHAPES = {
  rod: { name: 'Rod', srcLabel: 'Line density λ', srcUnit: 'nC/m', sizeLabel: 'Half-length l', formula: 'E = 2kλl / (z√(z² + l²))' },
  ring: { name: 'Ring', srcLabel: 'Line density λ', srcUnit: 'nC/m', sizeLabel: 'Radius R', formula: 'E = kq z / (R² + z²)^{3/2}' },
  disk: { name: 'Disk', srcLabel: 'Surface density σ', srcUnit: 'nC/m²', sizeLabel: 'Radius R', formula: 'E = (σ/2ε₀)(1 − z/√(z² + R²))' },
};

// --- Stage 3 "Scientific Atelier" canvas kit (layout only; no physics here) ---
const PAL = { paper0: '#fdfbf6', paper1: '#f3ecdf', panel: 'rgba(251,249,243,.96)', panelLine: '#d6ccb9', rule: '#e3dac9', ink: '#10231d', ink2: '#2c3d36', muted: '#58655e', brass: '#c39a5f', copper: '#a84528', teal: '#1c615a' };

function paper(ctx, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.paper0); g.addColorStop(1, PAL.paper1);
  ctx.save();
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W * 0.33, H * 0.58, 24, W * 0.33, H * 0.58, W * 0.74);
  r.addColorStop(0, 'rgba(255,255,255,.66)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(195,154,95,.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(14, 25); ctx.lineTo(14, 14); ctx.lineTo(25, 14); ctx.stroke();
  ctx.restore();
}

/** Warm-paper card with a soft shadow. */
function card(ctx, x, y, w, h, r = 8) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,35,29,.20)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 9;
  panel(ctx, x, y, w, h, { fill: PAL.panel, stroke: 'transparent', r });
  ctx.restore();
  panel(ctx, x, y, w, h, { fill: 'transparent', stroke: PAL.panelLine, r });
}

/** Readout panel: brass marker, ink title, ruled rows of label + value. */
function ledger(ctx, x, y, w, title, lines, o = {}) {
  const lh = o.lh ?? 19, h = o.h ?? 36 + lines.length * lh;
  card(ctx, x, y, w, h);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(x + 13, y + 11, 3, 12); ctx.restore();
  text(ctx, title, x + 22, y + 18, { size: 11.4, weight: 800, color: PAL.ink });
  line(ctx, x + 12, y + 29.5, x + w - 12, y + 29.5, { color: PAL.rule, width: 1 });
  lines.forEach((ln, i) => {
    const yy = y + 42 + i * lh;
    if (Array.isArray(ln)) {
      text(ctx, ln[0], x + 13, yy, { size: 11.2, weight: 600, color: PAL.muted });
      text(ctx, ln[1], x + w - 13, yy, { size: 11.5, weight: 800, color: ln[2] ?? PAL.ink, align: 'right', bg: 'rgba(251,249,243,.96)', bgStroke: false });
    } else {
      text(ctx, ln, x + 13, yy, { size: 11.2, weight: 700, color: o.color ?? PAL.ink2 });
    }
  });
  return h;
}

/** One-line annotation on the paper with a warm backing. */
function tip(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, {
    size: o.size ?? 10.6, weight: o.weight ?? 600, color: o.color ?? PAL.ink2, align: o.align ?? 'left',
    bg: o.bg === null ? undefined : (o.bg ?? 'rgba(251,249,243,.93)'), bgStroke: false,
  });
}

/** Footer interaction hint with a brass tick. */
function footer(ctx, str, H) {
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(16, H - 20, 12, 2); ctx.restore();
  text(ctx, str, 34, H - 19, { size: 10.3, weight: 600, color: PAL.muted });
}

/** Small curve inset with an operating point (and optional marks). */
function curveInset(ctx, bx, by, bw, bh, spec) {
  const px = bx + 46, py = by + 33, pw = bw - 58, ph = bh - 33 - 23;
  card(ctx, bx, by, bw, bh);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(bx + 12, by + 9, 3, 11); ctx.restore();
  text(ctx, spec.title, bx + 21, by + 15, { size: 10.4, weight: 800, color: PAL.ink });
  const N = 110, xs = [], ys = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= N; i++) {
    const xv = spec.xMin + (spec.xMax - spec.xMin) * i / N;
    const yv = spec.fn(xv); xs.push(xv); ys.push(yv);
    if (Number.isFinite(yv)) { lo = Math.min(lo, yv); hi = Math.max(hi, yv); }
  }
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  let y0 = spec.yMin ?? Math.min(0, lo), y1 = spec.yMax ?? Math.max(0, hi);
  if (spec.yMin == null) y0 = y0 < 0 ? y0 * 1.15 : 0;
  if (spec.yMax == null) y1 = y1 > 0 ? y1 * 1.15 : 0;
  if (y1 - y0 < 1e-30) y1 = y0 + 1;
  const X = (v) => px + ((v - spec.xMin) / (spec.xMax - spec.xMin || 1)) * pw;
  const Y = (v) => py + ph - ((v - y0) / (y1 - y0)) * ph;
  ctx.save(); ctx.fillStyle = '#fffdf8'; ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) { const yy = Math.round(py + ph * i / 3) + .5; ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke(); }
  ctx.strokeStyle = '#d3c8b4'; ctx.strokeRect(px + .5, py + .5, pw, ph);
  if (y0 < 0 && y1 > 0) { ctx.strokeStyle = '#b9ad98'; ctx.setLineDash([3, 3]); const yz = Math.round(Y(0)) + .5; ctx.beginPath(); ctx.moveTo(px, yz); ctx.lineTo(px + pw, yz); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  ctx.strokeStyle = PAL.copper; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let started = false; ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) { started = false; continue; }
    const qx = X(xs[i]), qy = Y(clamp(ys[i], y0, y1));
    if (!started) { ctx.moveTo(qx, qy); started = true; } else ctx.lineTo(qx, qy);
  }
  ctx.stroke();
  ctx.restore();
  const marks = spec.marks ?? (Number.isFinite(spec.curX) ? [{ x: spec.curX }] : []);
  for (const m of marks) {
    if (!(m.x >= spec.xMin && m.x <= spec.xMax)) continue;
    const mx = X(m.x), mv = spec.fn(m.x), col = m.color ?? PAL.teal;
    line(ctx, mx, py, mx, py + ph, { color: col, width: 1.2, dash: [4, 3], alpha: 0.75 });
    if (Number.isFinite(mv)) dot(ctx, mx, Y(clamp(mv, y0, y1)), 4.4, col, { ring: '#fffdf8', ringW: 2 });
    if (m.label) text(ctx, m.label, clamp(mx, px + 10, px + pw - 10), py - 8, { size: 10, weight: 800, color: col, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
  }
  text(ctx, fnum(y1, 3), px - 5, py + 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(y0, 3), px - 5, py + ph - 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  if (y0 < 0 && y1 > 0) text(ctx, '0', px - 5, Y(0), { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(spec.xMin, 3), px, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
  text(ctx, fnum(spec.xMax, 3), px + pw, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
}
// --- end canvas kit ---
const derive = (p) => {
  const shape = p.shape || 'rod';
  const srcSI = p.src * 1e-9, R = p.Rcm / 100, z = p.z / 100;
  let E, Q;
  if (shape === 'rod') { E = C2.lineSegmentMidField(srcSI, R, z); Q = 2 * srcSI * R; }
  else if (shape === 'ring') { E = C2.circularLoopField(srcSI, R, z); Q = 2 * Math.PI * R * srcSI; }
  else { E = C2.diskField(srcSI, R, z); Q = Math.PI * R * R * srcSI; }
  const Emag = C2.vecMag(E);
  const pointEst = C2.KE * Q / (z * z);
  const sheetLimit = shape === 'disk' ? Math.abs(srcSI) / (2 * C2.EPS0) : NaN;
  return { shape, srcSI, R, z, E, Emag, Ez: E[2], Q, pointEst, sheetLimit, frac: shape === 'disk' ? Emag / sheetLimit : NaN, onAxis: z > 0 };
};

export default defineSim({
  id: 'sim23field', title: 'On-axis field of a rod, a ring and a disk',
  kicker: 'Exploration · §2.3',
  sub: 'Break a continuous charge into elements dq, write the field of each as k dq/r² and add them up along the axis. The rod, the ring and the disk give three different formulas — and a wide disk approaches the infinite-sheet field σ/2ε₀.',
  hint: 'Drag horizontally to move the field point P along the axis',
  params: [
    { key: 'shape', type: 'seg', label: 'Source', value: 'rod', options: [{ value: 'rod', label: 'Rod' }, { value: 'ring', label: 'Ring' }, { value: 'disk', label: 'Disk' }] },
    { key: 'src', label: 'Source density <span class="sym">λ</span> (nC/m) or <span class="sym">σ</span> (nC/m²)', min: 0.5, max: 20, step: 0.1, value: 5 },
    { key: 'Rcm', label: 'Size: half-length <span class="sym">l</span> (rod) or radius <span class="sym">R</span> (ring, disk)', min: 1, max: 20, step: 0.1, value: 6, unit: 'cm' },
    { key: 'z', label: 'Height <span class="sym">z</span>', min: 0.5, max: 20, step: 0.1, value: 4, unit: 'cm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Charged source and its dq' }, { color: COL.e, label: 'Field vector E at P' }, { color: COL.m, label: 'Field dE of one element' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 252, y0 = 366;
    const Rpx = 30 + (p.Rcm / 20) * 124;
    const zpx = 18 + (p.z / 20) * 212;
    const px = cx, py = y0 - zpx;
    const sh = SHAPES[d.shape];
    // z axis: dashed vertical line through the centre
    line(ctx, cx, y0 + 8, cx, 28, { color: 'rgba(168,69,40,.55)', width: 1.3, dash: [5, 4] });
    text(ctx, 'z axis', cx + 10, 38, { size: 10.2, weight: 700, color: PAL.muted, bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // highlighted element of the source
    let ex, ey;
    if (d.shape === 'rod') { ex = cx + Rpx * 0.55; ey = y0; }
    else if (d.shape === 'ring') { ex = cx + Rpx; ey = y0; }
    else { ex = cx + Rpx * 0.55; ey = y0 - Rpx * 0.32 * 0.36; }
    // source: rod (edge-on bar), ring and disk (seen in perspective as ellipses)
    if (d.shape === 'rod') {
      ctx.save();
      const rg = ctx.createLinearGradient(0, y0 - 6, 0, y0 + 6);
      rg.addColorStop(0, '#60a5fa'); rg.addColorStop(.5, COL.b); rg.addColorStop(1, '#1d4ed8');
      ctx.shadowColor = 'rgba(37,99,235,.36)'; ctx.shadowBlur = 10; ctx.fillStyle = rg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - Rpx, y0 - 5, 2 * Rpx, 10, 5); else ctx.rect(cx - Rpx, y0 - 5, 2 * Rpx, 10);
      ctx.fill(); ctx.restore();
      for (let i = 0; i < 11; i++) { const x = cx - Rpx + (2 * Rpx) * (i + 0.5) / 11; line(ctx, x, y0 - 4, x, y0 + 4, { color: 'rgba(255,255,255,.72)', width: 1.3 }); }
      dimension(ctx, cx - Rpx, y0 + 24, cx, y0 + 24, `l = ${fnum(p.Rcm, 3)} cm`, { off: 15, color: PAL.brass, labelColor: PAL.ink2 });
      text(ctx, 'λ (nC/m)', cx, y0 + 62, { size: 11, weight: 800, color: COL.b, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    } else if (d.shape === 'ring') {
      const ry = Rpx * 0.32;
      ctx.save(); ctx.shadowColor = 'rgba(37,99,235,.30)'; ctx.shadowBlur = 10;
      ctx.strokeStyle = COL.b; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(cx, y0, Rpx * 0.985, ry * 0.985, 0, Math.PI * 1.05, Math.PI * 1.72); ctx.stroke(); ctx.restore();
      line(ctx, cx, y0, cx + Rpx, y0, { color: 'rgba(168,69,40,.7)', width: 1.3, dash: [5, 4] });
      text(ctx, `R = ${fnum(p.Rcm, 3)} cm`, cx + Rpx * 0.5, y0 + 17, { size: 10.5, weight: 800, color: PAL.ink2, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
      text(ctx, 'λ (nC/m)', cx, y0 + ry + 24, { size: 11, weight: 800, color: COL.b, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    } else {
      const ry = Rpx * 0.32;
      ctx.save();
      const dg = ctx.createRadialGradient(cx - Rpx * 0.25, y0 - ry * 0.3, 4, cx, y0, Rpx);
      dg.addColorStop(0, 'rgba(96,165,250,.44)'); dg.addColorStop(1, 'rgba(37,99,235,.20)');
      ctx.fillStyle = dg; ctx.shadowColor = 'rgba(37,99,235,.28)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j <= 5) {
        const dx = i * Rpx * 0.3, dy = j * ry * 0.3; text(ctx, '+', cx + dx, y0 + dy + 3.5, { size: 10.5, weight: 800, color: '#1d4ed8', align: 'center', alpha: 0.85 });
      }
      line(ctx, cx, y0, cx + Rpx, y0, { color: 'rgba(168,69,40,.7)', width: 1.3, dash: [5, 4] });
      text(ctx, `R = ${fnum(p.Rcm, 3)} cm`, cx + Rpx * 0.5, y0 + 17, { size: 10.5, weight: 800, color: PAL.ink2, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
      text(ctx, 'σ (nC/m²)', cx, y0 + ry + 24, { size: 11, weight: 800, color: COL.b, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    }
    // highlighted element dq: glow ring, dashed ray up to P
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.5)'; ctx.shadowBlur = 8;
    circle(ctx, ex, ey, d.shape === 'rod' ? 5.5 : 6.5, { color: COL.m, width: 2.6, fill: 'rgba(251,249,243,.95)' }); ctx.restore();
    line(ctx, ex, ey, px, py, { color: 'rgba(219,39,119,.48)', width: 1.2, dash: [4, 4] });
    text(ctx, 'dq', clamp(ex + 10, 20, 430), ey - 10, { size: 10.5, weight: 800, color: COL.m, bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // field at P: E up the axis (orange) and dE of the one element (magenta)
    const len = clamp(18 + 88 * d.Emag / (d.Emag + 700), 16, 100);
    const dxE = px - ex, dyE = py - ey, LE = Math.hypot(dxE, dyE) || 1;
    const dLen = Math.max(18, Math.min(44, LE * 0.6));
    arrow(ctx, px, py, px + dxE / LE * dLen, py + dyE / LE * dLen, { color: COL.m, width: 2.2, head: 7.5, alpha: 0.92 });
    arrow(ctx, px, py, px, py - len, { color: COL.e, width: 3.8, head: 11.5, glow: 6 });
    text(ctx, 'dE', px + dxE / LE * (dLen + 9) - 5, py + dyE / LE * (dLen + 9) - 5, { size: 10.5, weight: 800, color: COL.m, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + 11, py - len - 8, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(251,249,243,.9)', bgStroke: false });
    dimension(ctx, cx - Rpx - 26, y0, cx - Rpx - 26, py, `z = ${fnum(p.z, 3)} cm`, { off: -36, color: PAL.brass, labelColor: PAL.ink2 });
    // readout ledger
    const lines = [
      [sh.formula, `${fnum(d.Emag / 1000, 3)} kV/m`, COL.e],
      ['Total charge Q', `${fnum(d.Q * 1e9, 4)} nC`, COL.b],
      ['Point-charge estimate kQ/z²', `${fnum(d.pointEst / 1000, 3)} kV/m`, PAL.muted],
    ];
    if (d.shape === 'disk') lines.push(['Sheet limit σ/2ε₀', `${fnum(d.sheetLimit, 3)} V/m (${fnum(d.frac * 100, 2)} %)`, COL.f]);
    const ledH = ledger(ctx, 446, 22, 298, `${sh.name} on its axis`, lines);
    // notes under the ledger (short enough for the right column)
    const notes = d.shape === 'rod'
      ? ['Elements off-centre add extra sideways parts that cancel:',
         'each dq = λ dx gives dE = k dq/r², and only z parts survive.',
         'Long rod (l ≫ z): E → 2kλ/z.',
         'Far away (z ≫ l): it looks like a point charge Q = 2λl.']
      : d.shape === 'ring'
        ? ['Every ring element is the same distance √(R² + z²) from P.',
           'Only the axial parts survive: E = kqz/(R² + z²)^{3/2}.',
           'At the centre z = 0 the field is zero.',
           'Far away (z ≫ R): it looks like q = 2πRλ.']
        : ['Stack rings: dq = σ 2πr dr, integrated from r = 0 to R.',
           'Wide disk (R ≫ z): E → σ/2ε₀, the infinite-sheet value.',
           'Far away (z ≫ R): it looks like q = πR²σ.',
           'ε₀ appears directly: the source is a surface charge.'];
    notes.forEach((ln, i) => tip(ctx, ln, 446, 22 + ledH + 24 + i * 21, { color: i === 0 ? PAL.ink2 : i === notes.length - 1 ? PAL.muted : undefined }));
    // inset: |E| against height z for the current source
    const Eof = (zv) => {
      const z = zv / 100;
      if (d.shape === 'rod') return C2.lineSegmentMidField(d.srcSI, d.R, z)[2] / 1000;
      if (d.shape === 'ring') return C2.circularLoopField(d.srcSI, d.R, z)[2] / 1000;
      return C2.diskField(d.srcSI, d.R, z)[2] / 1000;
    };
    curveInset(ctx, 466, 300, 278, 122, { title: '|E| vs z at the current source (kV/m)', xMin: 0.5, xMax: 20, fn: Eof, curX: p.z });
    footer(ctx, 'Drag horizontally to move the field point P along the axis.', H);
    void FONT; void H; void note; void infoPanel;
  },
  readouts(p, d) {
    const sh = SHAPES[d.shape];
    const out = [
      ro('On-axis field |E|', fnum(d.Emag / 1000, 4), 'kV/m', COL.e),
      ro(sh.srcLabel, fnum(p.src, 3), sh.srcUnit, COL.b),
      ro(sh.sizeLabel, fnum(p.Rcm, 3), 'cm', COL.a),
      ro('Height z above the centre', fnum(p.z, 3), 'cm', COL.v),
      ro('Total charge Q', fnum(d.Q * 1e9, 4), 'nC', COL.j),
      ro('Far point-charge estimate kQ/z²', fnum(d.pointEst / 1000, 4), 'kV/m', COL.muted),
    ];
    if (d.shape === 'disk') out.push(ro('Infinite-sheet limit σ/2ε₀', fnum(d.sheetLimit, 4), 'V/m', COL.f));
    return out;
  },
  equations: (p, d) => {
    const lam = fnum(d.srcSI, 3), R = fnum(d.R, 4), z = fnum(d.z, 4);
    if (d.shape === 'rod') {
      return [
        { tag: 'Finite rod of half-length l, point on the axis above its centre', tex: String.raw`E_z=\frac{2k\lambda\,l}{z\sqrt{z^2+l^2}}` },
        { tag: 'With the current λ, l and z', tex: String.raw`E_z=\frac{2k\,(${lam})\,(${R})}{(${z})\sqrt{(${z})^2+(${R})^2}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
        { tag: 'Long rod limit (l much greater than z)', tex: String.raw`E_z\to\frac{2k\lambda}{z}` },
        { tag: 'Far away (z much greater than l): a point charge Q = 2λl', tex: String.raw`E_z\to\frac{kQ}{z^2},\qquad Q=2\lambda l=${fnum(d.Q, 4)}\ \text{C}` },
      ];
    }
    if (d.shape === 'ring') {
      return [
        { tag: 'Uniform ring of radius R, total charge q = 2πRλ, on its axis', tex: String.raw`E_z=\frac{kq\,z}{(R^2+z^2)^{3/2}}=\frac{2\pi k\lambda R z}{(R^2+z^2)^{3/2}}` },
        { tag: 'With the current λ, R and z', tex: String.raw`E_z=\frac{2\pi k\,(${lam})\,(${R})\,(${z})}{\left((${R})^2+(${z})^2\right)^{3/2}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
        { tag: 'At the centre the field vanishes; it is largest at z = R/√2', tex: String.raw`E_z(0)=0,\qquad z_{\text{max}}=\frac{R}{\sqrt2}=${fnum(d.R / Math.SQRT2, 4)}\ \text{m}` },
        { tag: 'Far away (z much greater than R): a point charge q', tex: String.raw`E_z\to\frac{kq}{z^2},\qquad q=2\pi R\lambda=${fnum(d.Q, 4)}\ \text{C}` },
      ];
    }
    const sig = fnum(d.srcSI, 3);
    return [
      { tag: 'Uniform disk of radius R and surface density σ, on its axis', tex: String.raw`E_z=\frac{\sigma}{2\varepsilon_0}\left(1-\frac{z}{\sqrt{z^2+R^2}}\right)` },
      { tag: 'With the current σ, R and z', tex: String.raw`E_z=\frac{${sig}}{2\varepsilon_0}\left(1-\frac{${z}}{\sqrt{(${z})^2+(${R})^2}}\right)=${fnum(d.Emag, 4)}\ \text{V/m}` },
      { tag: 'Infinite-sheet limit (R much greater than z)', tex: String.raw`E_z\to\frac{\sigma}{2\varepsilon_0}=${fnum(d.sheetLimit, 4)}\ \text{V/m}` },
      { tag: 'Far away (z much greater than R): a point charge q = πR²σ', tex: String.raw`E_z\to\frac{kq}{z^2},\qquad q=\pi R^2\sigma=${fnum(d.Q, 4)}\ \text{C}` },
    ];
  },
  presets: [
    { label: 'Rod: λ = 5 nC/m, l = 6 cm, z = 4 cm', params: { shape: 'rod', src: 5, Rcm: 6, z: 4 } },
    { label: 'Ring: λ = 5 nC/m, R = 6 cm, z = 4 cm', params: { shape: 'ring', src: 5, Rcm: 6, z: 4 } },
    { label: 'Disk: σ = 5 nC/m², R = 6 cm, z = 4 cm', params: { shape: 'disk', src: 5, Rcm: 6, z: 4 } },
    { label: 'Wide disk near the sheet limit (R = 20 cm, z = 1 cm)', params: { shape: 'disk', src: 8, Rcm: 20, z: 1 } },
    { label: 'Ring far away (z = 18 cm): looks like a point charge', params: { shape: 'ring', src: 10, Rcm: 8, z: 18 } },
  ],
  steps: [
    { title: 'A rod on its axis', params: { shape: 'rod', src: 5, Rcm: 6, z: 4 }, text: 'Each element \\(dq=\\lambda\\,dx\\) of the rod contributes \\(dE=k\\,dq/r^2\\). By symmetry the sideways parts cancel, so only the axial parts survive. Adding them gives \\(E=2k\\lambda l/(z\\sqrt{z^2+l^2})\\) for a rod of half-length \\(l\\).' },
    { title: 'A ring on its axis', params: { shape: 'ring', src: 5, Rcm: 6, z: 4 }, text: 'On a ring every element is the same distance \\(\\sqrt{R^2+z^2}\\) from P and its axial part carries the same factor \\(z/\\sqrt{R^2+z^2}\\). The sum is \\(E=kqz/(R^2+z^2)^{3/2}\\) with \\(q=2\\pi R\\lambda\\). At \\(z=0\\) the field is zero.' },
    { title: 'A disk on its axis', params: { shape: 'disk', src: 5, Rcm: 6, z: 4 }, text: 'A disk is a stack of rings. Writing \\(dq=\\sigma\\,2\\pi r\\,dr\\) and integrating from \\(0\\) to \\(R\\) gives \\(E=(\\sigma/2\\varepsilon_0)(1-z/\\sqrt{z^2+R^2})\\). Notice the field involves \\(\\varepsilon_0\\) directly, because the source is a surface charge.' },
    { title: 'Growing the disk toward a sheet', params: { shape: 'disk', src: 8, Rcm: 20, z: 1 }, text: 'With \\(R=20\\) cm and \\(z=1\\) cm, \\(z/\\sqrt{z^2+R^2}\\) is tiny, so the field is almost the infinite-sheet value \\(\\sigma/2\\varepsilon_0\\). The readout shows the fraction of the limit reached. Shrink \\(R\\) or raise \\(z\\) and the field falls below the limit.' },
    { title: 'Far away, everything looks like a point charge', params: { shape: 'ring', src: 10, Rcm: 8, z: 18 }, text: 'At \\(z=18\\) cm the ring is small compared with the distance. Its field is close to \\(kq/z^2\\), the field of a point charge with the same total charge \\(q=2\\pi R\\lambda\\). Compare “|E|” with the “point-charge estimate” readout.' },
  ],
});