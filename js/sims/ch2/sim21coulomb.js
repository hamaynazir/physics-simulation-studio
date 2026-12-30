// 2.1 Exploration - Coulomb's law between two point charges.
import { COL, bg, text, arrow, line, dot } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, charge, ro, fnum, dimension, infoPanel, note, miniPlot, W, DEG, clamp } from './_shared.js';

// Fixed, labelled distance scale: 1 cm of separation is always 26 canvas pixels.
const PX_PER_CM = 26;

// Map a logical pointer x (0..760) to r on the 26 px/cm scale, quantised to the
// slider step (0.1 cm).  Charges sit at 380 ± 13·r.
const setR = (S, x) => {
  const v = clamp(Math.round((2 * Math.abs(x - 380) / PX_PER_CM) * 10) / 10, 2, 20);
  if (S.p.r !== v) { S.p.r = v; S.d = derive(S.p); }
};

const derive = (p) => {
  const q1 = p.q1 * 1e-6, q2 = p.q2 * 1e-6, r = p.r / 100;
  const F = C2.coulombMagnitude(q1, q2, r); // signed scalar: > 0 repulsive
  return {
    q1, q2, r, F, Fm: Math.abs(F) * 1e3, Fabs: Math.abs(F),
    repel: F > 0, zero: q1 * q2 === 0, q1q2: p.q1 * p.q2,
    // Magnitude at 2r, same positive convention as Fabs (never a signed value).
    Fdouble: Math.abs(C2.coulombMagnitude(q1, q2, 2 * r)),
  };
};

export default defineSim({
  id: 'sim21coulomb', title: "Coulomb's law — force between two point charges", kicker: 'Exploration · §2.1',
  sub: 'Two point charges q₁ and q₂ a distance r apart push or pull each other along the line joining them with force F = k|q₁q₂|/r². The two forces are always equal in size and opposite in direction.',
  hint: 'Drag horizontally to change the separation r',
  params: [
    { key: 'q1', label: 'Charge <span class="sym">q₁</span>', min: -9, max: 9, step: 0.5, value: 3, unit: 'µC' },
    { key: 'q2', label: 'Charge <span class="sym">q₂</span>', min: -9, max: 9, step: 0.5, value: -4, unit: 'µC' },
    { key: 'r', label: 'Separation <span class="sym">r</span>', min: 2, max: 20, step: 0.1, value: 6, unit: 'cm' },
  ],
  legend: [
    { color: COL.pos, label: 'Positive charge' }, { color: COL.neg, label: 'Negative charge' },
    { color: COL.f, label: 'Force on each charge' },
  ],
  // Direct manipulation: the pointer sets the separation on the SAME fixed scale
  // used by the drawing (1 cm = 26 px, charges symmetric about x = 380).  Touch,
  // mouse drag and a tap all work; the range slider and arrow keys remain the
  // precise/keyboard alternative.
  onDown(S, x) { setR(S, x); },
  onMove(S, x) { setR(S, x); },
  derive, draw(ctx, S) {
    const { h: H, d } = S;
    bg(ctx, W, H, 0);
    const cx = 380, cy = 236;
    const rcm = S.p.r; // cm, the parameter the student controls
    const half = rcm * 0.5 * PX_PER_CM;
    const x1 = cx - half, x2 = cx + half;
    // separation ruler: one fixed pixel scale for every r (2–20 cm)
    line(ctx, x1, cy + 64, x2, cy + 64, { color: 'rgba(13,27,54,.28)', width: 1.3, dash: [6, 5] });
    dimension(ctx, x1, cy + 64, x2, cy + 64, `r = ${fmt(rcm, 3)} cm`, { off: 18 });

    // Forces: equal-length, opposite arrows in a lane above the charges.  Their
    // lengths are schematic; the lane and caps keep an arrow from crossing the
    // other charge (inward) or leaving the canvas (outward).
    const fl = d.zero ? 0 : Math.min(132, 24 + 17 * Math.log10(1 + d.Fabs / 1e-3));
    const dir1 = d.repel ? -1 : 1; // direction of the force on the left charge
    const fy = cy - 58;
    if (fl > 0) {
      const inwardCap = Math.max(18, half - 18);
      const outwardCap = Math.max(10, 368 - half);
      const len = Math.min(fl, dir1 > 0 ? inwardCap : outwardCap);
      line(ctx, x1, cy - 18, x1, fy + 2, { color: 'rgba(220,38,38,.30)', width: 1.1, dash: [3, 3] });
      line(ctx, x2, cy - 18, x2, fy + 2, { color: 'rgba(220,38,38,.30)', width: 1.1, dash: [3, 3] });
      arrow(ctx, x1, fy, x1 + dir1 * len, fy, { color: COL.f, width: 3, head: 10 });
      arrow(ctx, x2, fy, x2 - dir1 * len, fy, { color: COL.f, width: 3, head: 10 });
      text(ctx, 'F₁₂', x1 + dir1 * (len * 0.5), fy - 13, { size: 12, weight: 800, color: COL.f, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
      text(ctx, 'F₂₁', x2 - dir1 * (len * 0.5), fy - 13, { size: 12, weight: 800, color: COL.f, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
      text(ctx, 'Force arrows: one lane, equal lengths, opposite directions', cx, fy - 31, { size: 10.5, weight: 700, color: COL.muted, align: 'center' });
    }

    // Neutral (q = 0) gets a grey 0 disc, never a minus sign.
    charge(ctx, x1, cy, d.q1, 16);
    charge(ctx, x2, cy, d.q2, 16);
    const col1 = d.q1 === 0 ? COL.muted : d.q1 > 0 ? COL.pos : COL.neg;
    const col2 = d.q2 === 0 ? COL.muted : d.q2 > 0 ? COL.pos : COL.neg;
    const tight = half < 78; // labels would collide at r = 2–5 cm
    text(ctx, `q₁ = ${fmt(d.q1 * 1e6, 3)} µC`, tight ? x1 - 20 : x1, cy + 100, { size: 12, weight: 800, color: col1, align: tight ? 'right' : 'center' });
    text(ctx, `q₂ = ${fmt(d.q2 * 1e6, 3)} µC`, tight ? x2 + 20 : x2, cy + 100, { size: 12, weight: 800, color: col2, align: tight ? 'left' : 'center' });
    if (d.zero) note(ctx, 'One charge is zero — no force acts.', cx, cy + 140, { align: 'center', color: COL.muted });

    // Live inverse-square curve (same charges, r from 2 to 20 cm).
    miniPlot(ctx, 568, 52, 164, 62, {
      xMin: 2, xMax: 20, fn: (rr) => Math.abs(C2.coulombMagnitude(d.q1, d.q2, rr / 100)),
      curX: rcm, xLabel: 'r (cm)', yLabel: '|F| (N)', title: '|F| ∝ 1/r²', color: COL.b, curColor: COL.f, xTicks: 3, yTicks: 3, includeZero: true,
    });

    const verdict = d.zero ? 'no force (a charge is zero)' : d.repel ? 'repulsive: the forces point away from each other' : 'attractive: the forces point toward each other';
    infoPanel(ctx, 16, 14, 330, "Coulomb's law",
      [[`F = k|q₁q₂| / r²`, `${fnum(d.Fabs, 3)} N`, COL.f], verdict],
      { h: 76 });
    text(ctx, 'Fixed scale: 1 cm = 26 px. Arrow lengths are schematic; |F| follows 1/r².', 16, H - 16, { size: 10.5, weight: 600, color: COL.muted });
    void dot; void DEG;
  },
  readouts(p, d) {
    return [
      ro('Force magnitude |F| = k|q₁q₂|/r²', fnum(d.Fabs, 3), 'N', COL.f),
      ro('Direction', d.zero ? 'no force' : d.repel ? 'repulsive' : 'attractive', '', d.zero ? COL.muted : (d.repel ? COL.pos : COL.neg)),
      ro('Separation r', fnum(p.r, 3), 'cm', COL.b),
      ro('Force magnitude at separation 2r', fnum(d.Fdouble, 3), 'N', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Coulomb force magnitude', tex: String.raw`F=k\,\frac{|q_1q_2|}{r^2}=k\,\frac{(${fmt(Math.abs(p.q1), 3)}\times10^{-6})\,(${fmt(Math.abs(p.q2), 3)}\times10^{-6})}{(${fmt(d.r, 4)})^2}=${fnum(d.Fabs, 3)}\ \text{N}` },
    { tag: 'Direction along the line joining the charges', tex: String.raw`\vF_{21}=-\vF_{12},\qquad \vF_{21}\parallel(\vr_2-\vr_1)` },
    { tag: 'Charges with their actual signs', tex: String.raw`q_1=${p.q1}\ \mu\text{C},\quad q_2=${p.q2}\ \mu\text{C}\quad\Rightarrow\quad q_1q_2=${p.q1 * p.q2}\ (\mu\text{C})^2` },
    { tag: 'Inverse-square check: doubling r quarters the force', tex: String.raw`F(2r)=\frac{1}{4}F(r)=${fnum(d.Fdouble, 3)}\ \text{N}` },
  ],
  presets: [
    { label: 'Opposite charges (q₁ = 3 µC, q₂ = −4 µC, r = 6 cm)', params: { q1: 3, q2: -4, r: 6 } },
    { label: 'Both positive (q₁ = 2 µC, q₂ = 2 µC, r = 5 cm)', params: { q1: 2, q2: 2, r: 5 } },
    { label: 'Both negative, farther apart (r = 10 cm)', params: { q1: -3, q2: -3, r: 10 } },
    { label: 'One neutral charge (q₁ = 0)', params: { q1: 0, q2: 4, r: 4 } },
  ],
  steps: [
    { title: 'The force law', params: { q1: 3, q2: -4, r: 6 }, text: 'Coulomb’s law gives the force between two point charges: \\(F=\\dfrac{1}{4\\pi\\varepsilon_0}\\dfrac{|q_1q_2|}{r^2}\\). With \\(q_1=3\\) µC, \\(q_2=-4\\) µC and \\(r=6\\) cm the magnitude is about \\(30.0\\) N.' },
    { title: 'Like charges repel', params: { q1: 2, q2: 2, r: 5 }, text: 'Make both charges positive. The product \\(q_1q_2\\) is positive, so the force is repulsive: the arrow on each charge points away from the other one. Both arrows have the same length because the two forces are a Newton’s-third-law pair.' },
    { title: 'Opposite charges attract', params: { q1: 3, q2: -4, r: 6 }, text: 'With one positive and one negative charge the product \\(q_1q_2\\) is negative and the arrows reverse: the charges pull toward each other. Only the magnitudes \\(|q_1|\\) and \\(|q_2|\\) enter \\(F\\).' },
    { title: 'Doubling the distance', params: { q1: 3, q2: -4, r: 12 }, text: 'Move the charges twice as far apart. The force drops to one quarter of its former value — the inverse-square part of Coulomb’s law. Look at the “Force magnitude at separation 2r” readout at the original separation to see the same factor 4. Because it is a magnitude, it is positive for attractive charges too.' },
    { title: 'No charge, no force', params: { q1: 0, q2: 4, r: 4 }, text: 'Set \\(q_1=0\\). The product \\(q_1q_2\\) vanishes, so the force is exactly zero and no arrows are drawn. Setting \\(r\\to0\\) is different: the formula would diverge because real point charges are never at zero separation.' },
  ],
});