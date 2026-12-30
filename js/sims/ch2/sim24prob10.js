// 2.4 Problem 10 - an infinite line of charge: E = lambda / (2 pi eps0 r).
import { COL, bg, text, arrow, line, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp, panel } from './_shared.js';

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
  const lambda = p.lambda * 1e-9, r = p.r / 100;
  const Emag = C2.infiniteLineField(lambda, r);
  const fluxPerLen = lambda / C2.EPS0;
  return { lambda, r, Emag, fluxPerLen, QperLen: lambda, outward: p.lambda >= 0 };
};

export default defineSim({
  id: 'sim24prob10', title: 'Problem 10: an infinite line of charge',
  kicker: 'Worked problem · §2.4',
  sub: 'An infinite straight wire carries a uniform linear density λ. A coaxial cylindrical Gaussian surface of radius r and length L has E perpendicular to its curved wall and zero flux through its two end caps: E(2πrL) = λL/ε₀, so E = λ/(2πε₀r) = 2kλ/r, pointing radially outward for λ > 0.',
  hint: 'Drag horizontally to move the Gaussian cylinder in or out from the wire',
  params: [
    { key: 'lambda', label: 'Linear density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 0.5, max: 20, step: 0.1, value: 2, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Line charge λ' }, { color: COL.a, label: 'Cylindrical Gaussian surface' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 206, cy = 226, top = 58, bot = 390, ry = 15;
    const u = (Math.sqrt(p.r) - Math.sqrt(0.5)) / (Math.sqrt(20) - Math.sqrt(0.5));
    const rpx = 24 + u * 172;
    // warm glow around the wire: the field is strongest close in
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, Math.max(rpx + 70, 96));
    glow.addColorStop(0, 'rgba(249,115,22,.18)'); glow.addColorStop(.55, 'rgba(249,115,22,.05)'); glow.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx - 215, top - 34, 430, bot - top + 68);
    ctx.restore();
    // Gaussian cylinder: gradient fill between the rims + dashed ellipse caps
    ctx.save();
    const cg = ctx.createLinearGradient(cx - rpx, 0, cx + rpx, 0);
    cg.addColorStop(0, 'rgba(124,58,237,.12)'); cg.addColorStop(.5, 'rgba(124,58,237,.035)'); cg.addColorStop(1, 'rgba(124,58,237,.12)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(cx, top, rpx, ry, 0, 0, TAU); ctx.ellipse(cx, bot, rpx, ry, 0, 0, TAU, true); ctx.fill();
    ctx.strokeStyle = 'rgba(124,58,237,.82)'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 5]);
    for (const yy of [top, bot]) { ctx.beginPath(); ctx.ellipse(cx, yy, rpx, ry, 0, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - rpx, top); ctx.lineTo(cx - rpx, bot); ctx.moveTo(cx + rpx, top); ctx.lineTo(cx + rpx, bot); ctx.stroke();
    ctx.restore();
    // the line charge
    line(ctx, cx, top - 24, cx, bot + 24, { color: COL.bSoft, width: 11, alpha: .5 });
    line(ctx, cx, top - 24, cx, bot + 24, { color: COL.b, width: 2.4 });
    for (let yy = top - 10; yy <= bot + 12; yy += 27) text(ctx, '+', cx, yy + 4, { size: 12, weight: 900, color: '#ffffff', align: 'center' });
    text(ctx, `λ = ${fnum(p.lambda, 3)} nC/m`, cx, top - 38, { size: 11.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(251,249,243,.94)', bgStroke: false });
    // end-cap tag: the field never pierces a cap
    text(ctx, 'end cap: Φ = 0', cx - rpx - 9, top - 2, { size: 10, weight: 700, color: PAL.muted, align: 'right', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // field arrows leaving the curved wall on both sides
    const N = 6;
    for (let i = 0; i < N; i++) {
      const yy = top + 24 + i * ((bot - top - 48) / (N - 1));
      for (const sgn of [1, -1]) {
        if (Math.abs(yy - cy) < 10) continue;
        arrow(ctx, cx + sgn * (rpx + 3), yy, cx + sgn * (rpx + 36), yy, { color: COL.e, width: 2.2, head: 8, alpha: 0.88 });
      }
    }
    // probe at the right wall
    const px = cx + rpx, py = cy;
    arrow(ctx, px, py, px + 44, py, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + 22, py - 14, { size: 12.5, weight: 800, color: COL.e, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // radius dimension on the front cap line, clear of the footer hint
    dimension(ctx, cx, bot, cx + rpx, bot, `r = ${fnum(p.r, 3)} cm`, { off: 17, color: PAL.brass, labelColor: PAL.ink2 });
    // readout ledger
    const lines = [
      ['E = λ/(2πε₀r) = 2kλ/r', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Flux per unit length λ/ε₀', `${fnum(d.fluxPerLen, 4)} V`, COL.a],
      ['Charge per unit length λ', `${fnum(p.lambda, 3)} nC/m`, COL.b],
      ['Gaussian radius r', `${fnum(p.r, 3)} cm`, COL.a],
    ];
    ledger(ctx, 460, 22, 284, 'Infinite line: Gauss’s law', lines);
    tip(ctx, 'End caps: E is parallel to the cap, so no flux.', 460, 170);
    tip(ctx, 'Curved wall: E is normal to it and uniform around.', 460, 194);
    tip(ctx, 'The length L cancels: the answer cannot depend on L.', 460, 218);
    tip(ctx, 'The wire is assumed infinitely long and thin.', 460, 242);
    // inset: the 1/r fall-off with the operating radius marked
    curveInset(ctx, 466, 296, 278, 122, {
      title: 'E vs r at fixed λ (V/m)', xMin: 0.5, xMax: 20,
      fn: (rcm) => C2.infiniteLineField(p.lambda * 1e-9, rcm / 100), curX: p.r,
    });
    footer(ctx, 'Field points radially outward from the wire and falls as 1/r.', H);
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at radius r: E = λ/(2πε₀r)', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Flux per unit length λ/ε₀', fnum(d.fluxPerLen, 4), 'V', COL.a),
      ro('Gaussian radius r', fnum(p.r, 3), 'cm', COL.a),
      ro('Charge per unit length λ', fnum(p.lambda, 3), 'nC/m', COL.b),
      ro('Direction of E (λ > 0)', 'radially outward', '', COL.b),
      ro('Line integral of E around a circle of radius r', '0 (E·dl = 0)', '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Cylindrical Gaussian surface of radius r and length L: only the curved wall contributes', tex: String.raw`\oint_S\vE\cdot d\vA=E\,(2\pi rL)=\frac{\lambda L}{\varepsilon_0}` },
    { tag: 'L cancels: the field of an infinite line', tex: String.raw`E=\frac{\lambda}{2\pi\varepsilon_0 r}=\frac{2k\lambda}{r}` },
    { tag: 'Values at the current λ and r', tex: String.raw`E=\frac{2(8.988\times10^9)\,(${fnum(d.lambda * 1e9, 3)}\times10^{-9})}{${fnum(d.r, 3)}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Flux through the curved wall per unit length (1 V·m per metre = 1 V)', tex: String.raw`\frac{\Phi_E}{L}=\frac{\lambda}{\varepsilon_0}=${fnum(d.fluxPerLen, 4)}\ \text{V}` },
    { tag: 'Doubling r halves the field: E ∝ 1/r', tex: String.raw`\frac{E(2r)}{E(r)}=\frac{1}{2}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, r = 2 cm', params: { lambda: 5, r: 2 } },
    { label: 'Closer to the wire (r = 0.5 cm)', params: { lambda: 5, r: 0.5 } },
    { label: 'Twice as far (r = 4 cm)', params: { lambda: 5, r: 4 } },
    { label: 'Dense line, large radius (λ = 20 nC/m, r = 20 cm)', params: { lambda: 20, r: 20 } },
    { label: 'Same radius, four times the density (λ = 20 nC/m, r = 2 cm)', params: { lambda: 20, r: 2 } },
  ],
  steps: [
    { title: 'Wrap a cylinder around the wire', params: { lambda: 5, r: 2 }, text: 'Choose a cylinder of radius \\(r=2\\) cm and length \\(L\\), coaxial with the wire. By symmetry the field points radially outward and has the same magnitude everywhere on the curved wall; it is parallel to the two flat end caps.' },
    { title: 'Flux only through the curved wall', params: { lambda: 5, r: 2 }, text: 'On the curved wall \\(\\vE\\perp d\\vA\\), so the flux is \\(E\\cdot2\\pi rL\\). On the end caps \\(\\vE\\cdot d\\vA=0\\). The enclosed charge is \\(\\lambda L\\), so Gauss’s law gives \\(E\\,2\\pi rL=\\lambda L/\\varepsilon_0\\).' },
    { title: 'Cancel L and read off E', params: { lambda: 5, r: 2 }, text: 'The length cancels: \\(E=\\lambda/(2\\pi\\varepsilon_0r)=2k\\lambda/r\\). With \\(\\lambda=5\\) nC/m and \\(r=2\\) cm this is about 4.49 kV/m — the orange arrow on the probe.' },
    { title: 'Move the Gaussian surface inward', params: { lambda: 5, r: 0.5 }, text: 'At \\(r=0.5\\) cm the field is four times larger. The enclosed charge per metre is still \\(\\lambda\\), so the flux per unit length \\(\\lambda/\\varepsilon_0\\approx 565\\) V is unchanged; only the area of the wall shrank.' },
    { title: 'Move outward', params: { lambda: 5, r: 8 }, text: 'At \\(r=8\\) cm the field has dropped to a quarter of its value at 2 cm. \\(E\\propto1/r\\) for a line, slower than the \\(1/r^2\\) of a point charge, because the “charge” grows in proportion to the length of wire you are looking at.' },
  ],
});