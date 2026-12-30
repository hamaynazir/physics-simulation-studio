// 2.4 Problem 12 - infinite sheet of charge: E = sigma / (2 eps0), independent of distance.
import { COL, bg, text, arrow, line, polyline, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, charge, W, clamp, panel } from './_shared.js';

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
  const sigma = p.sigma * 1e-9, z = p.z / 100;
  const Emag = C2.infiniteSheetField(sigma);
  const dir = sigma > 1e-18 ? 'away, both sides' : sigma < -1e-18 ? 'toward, both sides' : 'no field (σ = 0)';
  return { sigma, z, Emag, dir, jump: Math.abs(sigma) / C2.EPS0, zero: sigma === 0, pos: sigma > 0, neg: sigma < 0 };
};

export default defineSim({
  id: 'sim24prob12', title: 'Problem 12: an infinite sheet of charge',
  kicker: 'Worked problem · §2.4',
  sub: 'An infinite flat sheet carries a uniform surface density σ. A pillbox Gaussian surface that pokes out equally on both sides has flux EA through each of its two end faces and none through its sides: 2EA = σA/ε₀, so E = σ/(2ε₀) on either side, pointing away for σ > 0 and toward the sheet for σ < 0. The distance from the sheet does not appear.',
  hint: 'Drag vertically to move the pillbox up or down relative to the sheet',
  params: [
    { key: 'sigma', label: 'Surface density <span class="sym">σ</span>', min: -10, max: 10, step: 0.5, value: 4, unit: 'nC/m²' },
    { key: 'z', label: 'Pillbox half-height <span class="sym">z</span>', min: 0.5, max: 10, step: 0.1, value: 3, unit: 'cm' },
  ],
  drag: { y: 'z' },
  legend: [
    { color: COL.b, label: 'Infinite charged sheet' }, { color: COL.a, label: 'Pillbox Gaussian surface' }, { color: COL.e, label: 'Field E on each side' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const y0 = 240, cx = 226, hw = 78;
    const hpx = 28 + (p.z / 10) * 104;
    const top = y0 - hpx, bot = y0 + hpx;
    // pillbox: gradient body + dashed outline
    ctx.save();
    const pg = ctx.createLinearGradient(0, top, 0, bot);
    pg.addColorStop(0, 'rgba(124,58,237,.11)'); pg.addColorStop(.5, 'rgba(124,58,237,.035)'); pg.addColorStop(1, 'rgba(124,58,237,.11)');
    ctx.fillStyle = pg; ctx.strokeStyle = 'rgba(124,58,237,.82)'; ctx.lineWidth = 1.8; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.rect(cx - hw, top, hw * 2, hpx * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    // infinite sheet: soft shadow under the bar, then the charged line
    ctx.save(); ctx.shadowColor = 'rgba(37,99,235,.28)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    line(ctx, 30, y0, 446, y0, { color: COL.bSoft, width: 12 }); ctx.restore();
    line(ctx, 30, y0, 446, y0, { color: COL.b, width: 2.4 });
    if (!d.zero) {
      const s = d.pos ? 1 : -1;
      for (let x = 48; x <= 430; x += 31) { if (x > cx - hw && x < cx + hw) continue; text(ctx, s > 0 ? '+' : '−', x, y0 + 5, { size: 13, weight: 900, color: d.pos ? COL.pos : COL.neg, align: 'center' }); }
      for (let x = cx - hw + 22; x <= cx + hw - 20; x += 28) text(ctx, s > 0 ? '+' : '−', x, y0 + 5, { size: 12, weight: 900, color: '#ffffff', align: 'center' });
    }
    // field arrows at the two end faces: same length whatever z is
    const len = 12 + 46 * Math.min(1, Math.abs(p.sigma) / 10);
    if (!d.zero) {
      const out = d.pos ? 1 : -1;
      for (const fx of [cx - 44, cx, cx + 44]) {
        arrow(ctx, fx, top, fx, top - out * len, { color: COL.e, width: 2.6, head: 9, alpha: 0.9 });
        arrow(ctx, fx, bot, fx, bot + out * len, { color: COL.e, width: 2.6, head: 9, alpha: 0.9 });
      }
      arrow(ctx, cx + hw + 24, y0 - 26, cx + hw + 24, y0 - 26 - out * len, { color: 'rgba(249,115,22,.55)', width: 2, head: 7 });
      arrow(ctx, cx + hw + 24, y0 + 26, cx + hw + 24, y0 + 26 + out * len, { color: 'rgba(249,115,22,.55)', width: 2, head: 7 });
      // E on the two far sides: the field does not weaken with distance
      text(ctx, 'E', cx - hw - 22, top - len - 2, { size: 11.5, weight: 800, color: COL.e, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
      text(ctx, 'E', cx - hw - 22, bot + len + 2, { size: 11.5, weight: 800, color: COL.e, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    } else {
      tip(ctx, 'σ = 0: no field and no flux', cx, top - 56, { size: 11, align: 'center', color: PAL.muted });
    }
    probe(ctx, cx, top, 'P', COL.e, 7);
    dimension(ctx, cx + hw + 52, y0, cx + hw + 52, top, `z = ${fnum(p.z, 3)} cm`, { off: 30, color: PAL.brass, labelColor: PAL.ink2 });
    text(ctx, 'end face (area A): flux EA', cx - hw, top - len - 18, { size: 10.5, weight: 800, color: COL.a, bg: 'rgba(251,249,243,.9)', bgStroke: false });
    tip(ctx, 'side walls: E ∥ wall, no flux', cx - hw - 8, y0 - 16, { size: 10, color: PAL.muted });
    // readout ledger
    const lines = [
      ['E = |σ|/(2ε₀)', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Direction on both sides', d.dir, d.zero ? PAL.muted : COL.b],
      ['Field jump across the sheet |σ|/ε₀', `${fnum(d.jump, 4)} V/m`, COL.f],
      ['Pillbox half-height z', `${fnum(p.z, 3)} cm`, COL.a],
    ];
    ledger(ctx, 466, 22, 278, 'Infinite sheet: Gauss’s law', lines);
    tip(ctx, 'Each end face contributes E·A; the sides contribute zero.', 466, 170);
    tip(ctx, '2 E A = σ A / ε₀, so A cancels and E = σ/(2ε₀).', 466, 194);
    tip(ctx, 'E does not depend on the distance z: drag the pillbox', 466, 218);
    tip(ctx, 'up and down and the arrows keep the same length.', 466, 238);
    tip(ctx, 'Real finite sheets obey this only close to the sheet.', 466, 262, { color: PAL.muted });
    // inset: E against z is flat
    curveInset(ctx, 466, 300, 278, 120, {
      title: 'E vs z at fixed σ (V/m)', xMin: 0.5, xMax: 10,
      fn: () => C2.infiniteSheetField(p.sigma * 1e-9), curX: p.z,
    });
    footer(ctx, 'Drag vertically to change the pillbox height z; the field arrows stay the same size.', H);
    void polyline; void charge; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field magnitude either side |E| = |σ|/(2ε₀)', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Direction of E', d.dir, '', d.zero ? COL.muted : COL.b),
      ro('Field jump across the sheet |σ|/ε₀', fnum(d.jump, 4), 'V/m', COL.f),
      ro('Pillbox half-height z (E is independent of z)', fnum(p.z, 3), 'cm', COL.a),
      ro('Surface density σ', fnum(p.sigma, 3), 'nC/m²', d.pos ? COL.pos : d.neg ? COL.neg : COL.muted),
      ro('Flux through a pillbox with end-face area A', '2 E A = |σ|A/ε₀', '', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Pillbox: flux EA through each end face, zero through the sides', tex: String.raw`2EA=\frac{\sigma A}{\varepsilon_0}\quad\Rightarrow\quad E=\frac{\sigma}{2\varepsilon_0}` },
    { tag: 'Magnitude with the current surface density', tex: String.raw`|E|=\frac{|\sigma|}{2\varepsilon_0}=\frac{${fnum(Math.abs(d.sigma), 3)}\times10^{-9}}{2(8.854\times10^{-12})}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'No distance appears: E is uniform on each side of an infinite sheet', tex: String.raw`E(z)=\frac{|\sigma|}{2\varepsilon_0}=\text{constant}\qquad\text{for every }z>0` },
    { tag: 'Direction: away from a positive sheet, toward a negative sheet', tex: String.raw`\sigma>0:\ \vE=\frac{\sigma}{2\varepsilon_0}\,\hat{\mathbf{n}}\ \text{(outward)};\qquad \sigma<0:\ \vE\ \text{(inward)}` },
    { tag: 'Field jump from one side to the other', tex: String.raw`E_{\text{above}}-E_{\text{below}}=\frac{\sigma}{\varepsilon_0}=${fnum(d.jump, 4)}\ \text{V/m}` },
  ],
  presets: [
    { label: 'Default: σ = 4 nC/m², z = 3 cm', params: { sigma: 4, z: 3 } },
    { label: 'Negative sheet (σ = −6 nC/m², z = 3 cm)', params: { sigma: -6, z: 3 } },
    { label: 'Neutral sheet (σ = 0, z = 5 cm)', params: { sigma: 0, z: 5 } },
    { label: 'Dense sheet, close pillbox (σ = 10 nC/m², z = 0.5 cm)', params: { sigma: 10, z: 0.5 } },
    { label: 'Same sheet, tall pillbox (σ = 4 nC/m², z = 10 cm)', params: { sigma: 4, z: 10 } },
  ],
  steps: [
    { title: 'Choose a pillbox', params: { sigma: 4, z: 3 }, text: 'Let the sheet be the plane through the middle of a small box (pillbox) whose two end faces each have area \\(A\\), one on each side of the sheet. By symmetry \\(\\vE\\) is perpendicular to the sheet, points away from a positive sheet, and has the same magnitude above and below.' },
    { title: 'Count the flux', params: { sigma: 4, z: 3 }, text: 'Through each end face the flux is \\(EA\\); through the four side walls it is zero because \\(\\vE\\) runs parallel to them. The enclosed charge is \\(\\sigma A\\), so Gauss’s law reads \\(2EA=\\sigma A/\\varepsilon_0\\).' },
    { title: 'Solve for E', params: { sigma: 4, z: 3 }, text: 'The area cancels: \\(E=\\sigma/(2\\varepsilon_0)=|\\sigma|/(2\\varepsilon_0)\\). With \\(\\sigma=4\\) nC/m² this gives about 226 V/m on each side. Notice that \\(\\sigma\\) here is the total sheet density; the field on one side is half of \\(\\sigma/\\varepsilon_0\\).' },
    { title: 'Raise the pillbox: nothing changes', params: { sigma: 4, z: 10 }, text: 'Drag the pillbox upward so its end faces sit much farther from the sheet. The arrows are exactly the same length and the readout is unchanged: an infinite sheet produces a uniform field that does not weaken with distance. Its field lines are parallel straight lines leaving both faces.' },
    { title: 'Flip the sign of the charge', params: { sigma: -6, z: 3 }, text: 'With \\(\\sigma=-6\\) nC/m² the field arrows reverse and point toward the sheet from both sides. The magnitude grows with \\(|\\sigma|\\), and the jump across the sheet is \\(|\\sigma|/\\varepsilon_0\\): twice the field on either side.' },
  ],
});