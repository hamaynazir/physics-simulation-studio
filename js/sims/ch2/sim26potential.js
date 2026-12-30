// 2.6 Exploration - electric potential around a point charge.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, charge, dimension, W, clamp, panel } from './_shared.js';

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
  const q = p.q * 1e-9, r = p.r / 100;
  const V = C2.pointPotential(q, [r, 0, 0]);
  const E = Math.abs(C2.KE * q / (r * r));
  const sc = 8.2;                         // px per cm for the equipotential rings
  const rings = [4, 8, 12, 16].map((cm) => ({ cm, V: C2.pointPotential(q, [cm / 100, 0, 0]) }));
  return { q, r, V, E, sc, rings, outside: r * 100 };
};

export default defineSim({
  id: 'sim26potential', title: 'Electric potential around a point charge',
  kicker: 'Exploration · §2.6',
  sub: 'The potential at a distance r from a point charge q is V = kq/r, taking V = 0 at infinity. It is a scalar: no direction is attached. The equipotential surfaces are spheres centred on the charge, and the field points perpendicular to them, from high potential toward low: E = −dV/dr = kq/r² radially.',
  hint: 'Drag horizontally to move the probe along a line from the charge',
  params: [
    { key: 'q', label: 'Charge <span class="sym">q</span>', min: -5, max: 5, step: 0.5, value: 2, unit: 'nC' },
    { key: 'r', label: 'Distance <span class="sym">r</span> from the charge', min: 2, max: 20, step: 0.2, value: 6, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.a, label: 'Equipotential surfaces (rings)' }, { color: COL.e, label: 'Field E at the probe' }, { color: COL.pos, label: 'Point charge' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 198, cy = 238, sc = 7.4;
    const qc = d.q > 0 ? COL.pos : d.q < 0 ? COL.neg : PAL.muted;
    // soft violet wash that fades with distance from the charge
    ctx.save();
    const wg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 16 * sc + 6);
    wg.addColorStop(0, 'rgba(124,58,237,.15)'); wg.addColorStop(.5, 'rgba(124,58,237,.05)'); wg.addColorStop(1, 'rgba(124,58,237,0)');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(cx, cy, 16 * sc + 6, 0, TAU); ctx.fill();
    ctx.restore();
    // equipotential rings at fixed distances 4, 8, 12, 16 cm (largest first so washes nest)
    const desc = [...d.rings].sort((a, b) => b.cm - a.cm);
    for (const ring of desc) {
      const rp = ring.cm * sc;
      circle(ctx, cx, cy, rp, { color: 'rgba(124,58,237,.48)', width: 1.5, dash: [6, 5], fill: ring.cm === 8 ? 'rgba(124,58,237,.055)' : 'rgba(124,58,237,.025)' });
    }
    for (const ring of d.rings) {
      const rp = ring.cm * sc;
      text(ctx, `${fnum(ring.V, 3)} V`, cx + rp * 0.70, cy - rp * 0.72 - 3, { size: 10, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    }
    // point charge with a soft halo
    if (d.q !== 0) {
      ctx.save();
      const hg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 42);
      hg.addColorStop(0, d.q > 0 ? 'rgba(225,29,72,.34)' : 'rgba(2,132,199,.34)');
      hg.addColorStop(1, d.q > 0 ? 'rgba(225,29,72,0)' : 'rgba(2,132,199,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, 42, 0, TAU); ctx.fill(); ctx.restore();
      charge(ctx, cx, cy, d.q > 0, 13);
    } else circle(ctx, cx, cy, 11, { color: PAL.muted, width: 2, fill: 'rgba(251,249,243,.92)' });
    // charge label sits to the left of the charge, clear of the r dimension below the line
    text(ctx, `q = ${fnum(p.q, 3)} nC`, cx - 22, cy + 4, { size: 11, weight: 800, color: qc, align: 'right', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // probe on the r line to the right of the charge
    const px = cx + p.r * sc, py = cy;
    const s = d.q >= 0 ? 1 : -1;
    dimension(ctx, cx, cy, px, py, `r = ${fnum(p.r, 3)} cm`, { off: 15, color: PAL.brass, labelColor: PAL.ink2 });
    const len = 16 + 64 * (d.E / (d.E + 14000));
    if (d.q !== 0) {
      arrow(ctx, px, py, px + s * len, py, { color: COL.e, width: 3.8, head: 12, glow: 6 });
      const ex = s > 0 ? px + len + 9 : px - len * 0.5, ey = s > 0 ? py - 12 : py - 18;
      text(ctx, 'E', ex, ey, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(251,249,243,.9)', bgStroke: false });
    }
    probe(ctx, px, py, 'P', COL.a, 7);
    text(ctx, `V = ${fnum(d.V, 4)} V`, px, py + 40, { size: 11.5, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // readout ledger
    const lines = [
      ['Potential V = kq/r', `${fnum(d.V, 4)} V`, COL.a],
      ['Field magnitude |E| = k|q|/r²', `${fnum(d.E, 4)} V/m`, COL.e],
      ['Distance r', `${fnum(p.r, 3)} cm`, COL.a],
      ['Charge q', `${fnum(p.q, 3)} nC`, qc],
    ];
    const ledH = ledger(ctx, 452, 22, 292, 'Potential of a point charge', lines);
    // short notes under the ledger
    const notes = [
      ['V is a scalar: just add kq/r for several charges.', PAL.ink2],
      ['Equipotentials are spheres around the charge (circles here).', PAL.ink2],
      ['E is perpendicular to them, from high V toward low V.', PAL.ink2],
      ['Moving outward lowers V (for q > 0); the rings spread out.', PAL.ink2],
      ['As r → ∞, V → 0; V changes sign with q.', PAL.muted],
      ['Only ΔV is measurable; V = 0 at ∞ is a choice.', PAL.muted],
    ];
    notes.forEach((nt, i) => tip(ctx, nt[0], 452, 22 + ledH + 25 + i * 22, { color: nt[1] }));
    // inset: V against r at the fixed charge
    curveInset(ctx, 466, 300, 278, 122, {
      title: 'V vs r at fixed q (V)', xMin: 2, xMax: 20,
      fn: (rcm) => C2.pointPotential(p.q * 1e-9, [rcm / 100, 0, 0]), curX: p.r,
    });
    footer(ctx, 'Drag the probe outward: V falls as 1/r, while E falls faster, as 1/r².', H);
    void line; void clamp; void note; void infoPanel;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V = kq/r', fnum(d.V, 4), 'V', COL.a),
      ro('Field magnitude at the probe |E| = k|q|/r²', fnum(d.E, 4), 'V/m', COL.e),
      ro('Distance from the charge r', fnum(p.r, 3), 'cm', COL.a),
      ro('Charge q', fnum(p.q, 3), 'nC', d.q > 0 ? COL.pos : d.q < 0 ? COL.neg : COL.muted),
      ro('Potential at r = 4 cm', fnum(d.rings[0].V, 4), 'V', COL.muted),
      ro('Potential at r = 8 cm', fnum(d.rings[1].V, 4), 'V', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Potential of a point charge with the zero at infinity', tex: String.raw`V(r)=\frac{kq}{r}=\frac{1}{4\pi\varepsilon_0}\,\frac{q}{r},\qquad V(\infty)=0` },
    { tag: 'Current values of q and r', tex: String.raw`V=\frac{(8.988\times10^9)\,(${fnum(d.q * 1e9, 3)}\times10^{-9})}{${fnum(d.r, 3)}}=${fnum(d.V, 4)}\ \text{V}` },
    { tag: 'The field is minus the gradient of V', tex: String.raw`E_r=-\frac{dV}{dr}=\frac{kq}{r^2}\quad\Rightarrow\quad |E|=${fnum(d.E, 4)}\ \text{V/m}` },
    { tag: 'V falls as 1/r, E falls as 1/r²: doubling r halves V and quarters E', tex: String.raw`\frac{V(2r)}{V(r)}=\frac{1}{2},\qquad \frac{E(2r)}{E(r)}=\frac{1}{4}` },
    { tag: 'Equipotential surfaces are spheres r = constant, perpendicular to E', tex: String.raw`V=\text{const}\ \text{on a sphere},\qquad \vE\parallel\hat r` },
  ],
  presets: [
    { label: 'Default: q = 2 nC, r = 6 cm', params: { q: 2, r: 6 } },
    { label: 'Twice as far (q = 2 nC, r = 12 cm)', params: { q: 2, r: 12 } },
    { label: 'Negative charge (q = −2 nC, r = 6 cm)', params: { q: -2, r: 6 } },
    { label: 'Stronger charge (q = 5 nC, r = 10 cm)', params: { q: 5, r: 10 } },
    { label: 'Close to the charge (q = 5 nC, r = 2 cm)', params: { q: 5, r: 2 } },
  ],
  steps: [
    { title: 'Potential is a scalar', params: { q: 2, r: 6 }, text: 'A point charge \\(q=2\\) nC sets up a potential \\(V=kq/r\\) at every point, with \\(V=0\\) chosen at infinity. At \\(r=6\\) cm, \\(V\\approx300\\) V. No direction is attached to \\(V\\): negative charges simply give negative potentials.' },
    { title: 'Equipotential surfaces', params: { q: 2, r: 12 }, text: 'The violet dashed rings are the intersections of equipotential spheres with the page: every point on one ring has the same potential. Moving the probe outward from 6 cm to 12 cm halves V from about 300 V to 150 V, while the rings get farther apart because \\(V\\) falls more slowly at large \\(r\\).' },
    { title: 'Field from potential', params: { q: 2, r: 6 }, text: 'Take the derivative: \\(E_r=-dV/dr=+kq/r^2\\). The orange arrow points in the direction of decreasing potential — radially outward for \\(q>0\\) — and is perpendicular to the equipotential rings. At \\(r=6\\) cm, \\(E=5.0\\) kV/m, while at 12 cm it has dropped to a quarter of that.' },
    { title: 'Flip the sign', params: { q: -2, r: 6 }, text: 'With \\(q=-2\\) nC the potential at 6 cm is \\(-300\\) V and the field arrow points inward, toward the charge: fields always point from higher to lower potential. The equipotential rings keep the same spacing, with reversed signs.' },
    { title: 'Close to the charge', params: { q: 5, r: 2 }, text: 'At \\(r=2\\) cm and \\(q=5\\) nC, \\(V=2.25\\) kV and \\(E=112\\) kV/m. Both blow up as \\(r\\to0\\): the point-charge model breaks down arbitrarily close to the charge, where the real charge distribution has some size.' },
  ],
});