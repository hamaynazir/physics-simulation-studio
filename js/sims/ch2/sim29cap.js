// 2.9 Exploration - parallel-plate capacitor: C = eps0 A/d, Q = CV, U = 1/2 C V^2.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, tickMarks, W, clamp, panel } from './_shared.js';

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
  const A = p.A * 1e-4, d = p.d * 1e-3, V = p.V;
  const C = C2.capParallelPlate(A, d);
  const Cp = C * 1e12;
  const Q = C * V;
  const E = V / d;
  const U = 0.5 * C * V * V;
  const u = 0.5 * C2.EPS0 * E * E;
  const Ufield = u * A * d;
  return { A, d, V, C, Cp, Q, Qn: Q * 1e9, E, U, Un: U * 1e9, u, uMilli: u * 1000, UfieldUn: Ufield * 1e9 };
};

export default defineSim({
  id: 'sim29cap', title: 'Parallel-plate capacitor: Q = CV and the energy stored',
  kicker: 'Exploration · §2.9',
  sub: 'Two parallel plates of area A separated by a vacuum gap d form a capacitor. It stores charge Q = CV at voltage V, with capacitance C = ε₀A/d: bigger plates or a smaller gap store more charge per volt. Between the plates the field is uniform, E = V/d, and the stored energy U = ½CV² equals ½ε₀E² times the volume Ad between the plates.',
  hint: 'Drag horizontally to change the plate separation d',
  params: [
    { key: 'A', label: 'Plate area <span class="sym">A</span>', min: 10, max: 200, step: 5, value: 50, unit: 'cm²' },
    { key: 'd', label: 'Plate separation <span class="sym">d</span>', min: 0.2, max: 5, step: 0.05, value: 1, unit: 'mm' },
    { key: 'V', label: 'Voltage <span class="sym">V</span> across the plates', min: 1, max: 100, step: 1, value: 12, unit: 'V' },
  ],
  drag: { x: 'd' },
  legend: [
    { color: COL.pos, label: 'Positive plate (+Q)' }, { color: COL.neg, label: 'Negative plate (−Q)' }, { color: COL.e, label: 'Uniform field E = V/d between the plates' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const xL = 104, xR = xL + 66 + ((p.d - 0.2) / 4.8) * 172, yT = 112, yB = 338, cy = (yT + yB) / 2;
    const midX = (xL + xR) / 2, gap = xR - xL;
    // active volume between the plates: warm wash + hairline frame
    ctx.save();
    const fg = ctx.createLinearGradient(0, yT, 0, yB);
    fg.addColorStop(0, 'rgba(249,115,22,.13)'); fg.addColorStop(.55, 'rgba(249,115,22,.05)'); fg.addColorStop(1, 'rgba(249,115,22,.10)');
    ctx.fillStyle = fg; ctx.fillRect(xL + 5, yT, gap - 10, yB - yT);
    ctx.fillStyle = 'rgba(168,69,40,.28)'; ctx.fillRect(xL + 5, yT, gap - 10, 1); ctx.fillRect(xL + 5, yB - 1, gap - 10, 1);
    ctx.restore();
    // plates: rounded gradient bars with a soft glow
    const plate = (x, c0, c1, c2, glow) => {
      const g = ctx.createLinearGradient(0, yT, 0, yB);
      g.addColorStop(0, c0); g.addColorStop(.5, c1); g.addColorStop(1, c2);
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 14; ctx.fillStyle = g;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - 4, yT, 8, yB - yT, 4); else ctx.rect(x - 4, yT, 8, yB - yT);
      ctx.fill(); ctx.restore();
    };
    plate(xL, '#be123c', '#fb7185', '#e11d48', 'rgba(225,29,72,.38)');
    plate(xR, '#0369a1', '#38bdf8', '#0284c7', 'rgba(2,132,199,.38)');
    // charge signs hugging the outer faces
    for (let i = 0; i < 8; i++) {
      const yy = yT + 16 + (yB - yT - 32) * i / 7;
      text(ctx, '+', xL - 16, yy, { size: 13, weight: 900, color: COL.pos, align: 'center' });
      text(ctx, '−', xR + 16, yy, { size: 13, weight: 900, color: COL.neg, align: 'center' });
    }
    // uniform field arrows (kept clear of the centre chip when the gap allows one)
    const ys = [yT + 24, yT + 58, yB - 58, yB - 24];
    for (const yy of ys) arrow(ctx, xL + 10, yy, xR - 10, yy, { color: COL.e, width: 2, head: 7.5, alpha: 0.85 });
    // field + energy chip: inside the gap when it fits, otherwise in the open space beside the plates
    const inside = gap >= 136;
    const chipW = inside ? Math.min(148, gap - 18) : 148, chipX = inside ? midX - chipW / 2 : xR + 42, chipY = cy - 30;
    card(ctx, chipX, chipY, chipW, 60, 7);
    text(ctx, 'E = ' + fnum(d.E / 1000, 4) + ' kV/m', chipX + chipW / 2, chipY + 19, { size: 11, weight: 800, color: COL.e, align: 'center' });
    ctx.save(); ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(chipX + 14, chipY + 30.5); ctx.lineTo(chipX + chipW - 14, chipY + 30.5); ctx.stroke(); ctx.restore();
    text(ctx, 'U = ' + fnum(d.Un, 4) + ' nJ', chipX + chipW / 2, chipY + 42, { size: 11, weight: 800, color: COL.f, align: 'center' });
    if (!inside) {
      ctx.save(); ctx.strokeStyle = 'rgba(168,69,40,.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xR + 22, cy); ctx.lineTo(xR + 42, cy); ctx.stroke(); ctx.restore();
      tip(ctx, 'narrow gap: C, Q and E all rise', chipX, chipY + 74, { size: 10, color: PAL.muted });
    }
    // labels above the plates: voltage chip, then the separation dimension
    text(ctx, `V = ${fnum(p.V, 3)} V`, midX, 44, { size: 11.5, weight: 800, color: PAL.ink, align: 'center', bg: 'rgba(251,249,243,.95)', bgStroke: false });
    dimension(ctx, xL, yT - 22, xR, yT - 22, `d = ${fnum(p.d, 3)} mm`, { off: -15, color: PAL.brass, labelColor: PAL.ink2 });
    // labels below the plates: plate area and the charge on each plate
    dimension(ctx, xL, yB + 16, xR, yB + 16, `A = ${fnum(p.A, 4)} cm²`, { off: 15, color: PAL.brass, labelColor: PAL.ink2 });
    text(ctx, '+Q', xL, yB + 54, { size: 11, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    text(ctx, '−Q', xR, yB + 54, { size: 11, weight: 800, color: COL.neg, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // readout ledger
    const lines = [
      ['Capacitance C = ε₀A/d', `${fnum(d.Cp, 4)} pF`, COL.a],
      ['Charge on each plate Q = CV', `${fnum(d.Qn, 4)} nC`, COL.pos],
      ['Energy stored U = ½CV²', `${fnum(d.Un, 4)} nJ`, COL.f],
      ['Field between the plates E = V/d', `${fnum(d.E / 1000, 4)} kV/m`, COL.e],
      ['Energy density u = ½ε₀E²', `${fnum(d.uMilli, 4)} mJ/m³`, COL.f],
      ['u × (A d) − the same energy again', `${fnum(d.UfieldUn, 4)} nJ`, PAL.muted],
    ];
    ledger(ctx, 434, 22, 310, 'Parallel-plate capacitor (vacuum)', lines);
    tip(ctx, 'C = ε₀A/d: more area or a smaller gap gives more capacitance.', 434, 188);
    tip(ctx, 'Q = CV: at fixed V, closing the gap packs in more charge.', 434, 210);
    tip(ctx, 'E = V/d is uniform between the plates; Q/A = ε₀E.', 434, 232, { color: COL.e });
    tip(ctx, 'U = ½CV² = ½ε₀E²(Ad): the energy sits in the field.', 434, 254, { color: COL.f });
    tip(ctx, 'Vacuum only: a dielectric would multiply C by its κ > 1.', 434, 276, { color: PAL.muted });
    // inset: capacitance against plate separation at this plate area
    curveInset(ctx, 466, 306, 278, 120, {
      title: 'C vs d at fixed A (pF)', xMin: 0.2, xMax: 5,
      fn: (dmm) => C2.capParallelPlate(p.A * 1e-4, dmm * 1e-3) * 1e12, curX: p.d,
    });
    footer(ctx, 'Drag to change d: close the gap and C, Q and E all rise together (at fixed V).', H);
    void circle; void TAU; void tickMarks; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Capacitance C = ε₀A/d', fnum(d.Cp, 4), 'pF', COL.a),
      ro('Charge on each plate Q = CV', fnum(d.Qn, 4), 'nC', COL.pos),
      ro('Energy stored U = ½CV²', fnum(d.Un, 4), 'nJ', COL.f),
      ro('Field between the plates E = V/d', fnum(d.E / 1000, 4), 'kV/m', COL.e),
      ro('Energy density u = ½ε₀E²', fnum(d.uMilli, 4), 'mJ/m³', COL.f),
      ro('u × (A d) — the same energy again', fnum(d.UfieldUn, 4), 'nJ', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Capacitance of a parallel-plate capacitor (vacuum)', tex: String.raw`C=\frac{\varepsilon_0 A}{d}=${fnum(d.Cp, 4)}\ \text{pF}` },
    { tag: 'Charge stored at voltage V', tex: String.raw`Q=CV=${fnum(d.Qn, 4)}\ \text{nC}\qquad (V=${fnum(d.V, 3)}\ \text{V})` },
    { tag: 'Uniform field between the plates', tex: String.raw`E=\frac{V}{d}=\frac{\sigma}{\varepsilon_0}=${fnum(d.E / 1000, 4)}\ \text{kV/m}` },
    { tag: 'Energy stored, and the energy density', tex: String.raw`U=\frac{1}{2}CV^2=\frac{1}{2}\varepsilon_0E^2\,(Ad)` },
    { tag: 'Stored energy and energy density', tex: String.raw`U=${fnum(d.Un, 4)}\ \text{nJ},\qquad u=${fnum(d.uMilli, 4)}\ \text{mJ/m}^3` },
  ],
  presets: [
    { label: 'Default: A = 50 cm², d = 1 mm, V = 12 V', params: { A: 50, d: 1, V: 12 } },
    { label: 'Narrow gap (d = 0.2 mm)', params: { A: 50, d: 0.2, V: 12 } },
    { label: 'Wide gap (d = 5 mm)', params: { A: 50, d: 5, V: 12 } },
    { label: 'Large plates at high voltage (A = 200 cm², d = 1 mm, V = 100 V)', params: { A: 200, d: 1, V: 100 } },
    { label: 'Middle settings (A = 100 cm², d = 2.5 mm, V = 24 V)', params: { A: 100, d: 2.5, V: 24 } },
  ],
  steps: [
    { title: 'C = ε₀A/d', params: { A: 50, d: 1, V: 12 }, text: 'The capacitance depends only on geometry: \\(C=\\varepsilon_0A/d\\). With \\(A=50\\) cm² \\(=5\\times10^{-3}\\) m² and \\(d=1\\) mm \\(=10^{-3}\\) m, \\(C\\approx44.27\\) pF. Charged to \\(V=12\\) V, each plate carries \\(Q=CV\\approx0.5313\\) nC, and the stored energy is \\(U=\\tfrac12CV^2\\approx3.187\\) nJ.' },
    { title: 'Close the gap at fixed voltage', params: { A: 50, d: 0.2, V: 12 }, text: 'Reduce \\(d\\) from 1 mm to 0.2 mm. Since \\(C\\propto1/d\\), the capacitance rises fivefold to \\(221.4\\) pF and the charge to \\(2.656\\) nC. The field \\(E=V/d\\) rises fivefold to \\(60\\) kV/m and the energy to \\(15.94\\) nJ. Notice the energy density \\(\\tfrac12\\varepsilon_0E^2\\) grows 25-fold while the volume \\(Ad\\) shrinks fivefold — the product still rises fivefold.' },
    { title: 'Open the gap wide', params: { A: 50, d: 5, V: 12 }, text: 'At \\(d=5\\) mm the capacitance falls to \\(8.854\\) pF, the charge to \\(0.1063\\) nC and the field to just \\(2.4\\) kV/m. The energy is only \\(0.6375\\) nJ. All four quantities follow the same \\(1/d\\) dependence when \\(V\\) is held fixed, because \\(C\\), \\(Q\\), \\(E\\) and \\(U\\) are each proportional to \\(C\\) at fixed voltage.' },
    { title: 'Bigger plates, higher voltage', params: { A: 200, d: 1, V: 100 }, text: 'Four times the area quadruples \\(C\\) to \\(177.1\\) pF, and the voltage is now 100 V: \\(Q=CV\\approx17.71\\) nC. The field \\(E=V/d=100\\) kV/m is high, and the energy \\(U=\\tfrac12CV^2\\approx885.4\\) nJ is 278 times its default value: \\(U\\) grows with \\(A\\) and with \\(V^2\\).' },
    { title: 'The energy is in the field', params: { A: 100, d: 2.5, V: 24 }, text: 'For \\(A=100\\) cm², \\(d=2.5\\) mm and \\(V=24\\) V: \\(C\\approx35.42\\) pF, \\(E=9.6\\) kV/m and \\(U\\approx10.20\\) nJ. The energy density is \\(u=\\tfrac12\\varepsilon_0E^2\\approx0.408\\) mJ/m³. Multiply by the gap volume \\(Ad=2.5\\times10^{-5}\\) m³ and you get \\(10.20\\) nJ again — the last readout always repeats \\(U\\), wherever the plates are charged from.' },
  ],
});