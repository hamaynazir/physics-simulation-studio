// Problem 8A (§4.8) — field at the centre of a square loop: one side B = μ0 I √2/(4πR), four sides B = √2 μ0 I/(πR).
import { COL, bg, text, arrow, dot, FONT, TAU, panel, currentSymbol, clamp, rr } from '../core/draw.js';
import { fmt, texNum, autoUnit, deg } from '../core/vec.js';
import { fieldSquareCenter, MU0 } from '../core/physics.js';

export default {
  id: 'sim48prob8a', title: 'Problem 8 (A) · Field at the centre of a square loop', kicker: 'Worked problem · §4.8',
  sub: 'Each side of the square is a finite straight wire seen from the centre at angles θ₁ = −45° and θ₂ = +45°. The four sides contribute equally and in the same direction.',
  aspect: 1.62, animate: true, hint: 'R = distance from centre to a side',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'R', label: 'Centre-to-side distance <span class="sym">R</span>', min: 2, max: 20, step: 0.5, value: 8, fmt: (v) => `${v.toFixed(1)} cm` },
  ],
  legend: [
    { color: COL.j, label: 'Square loop current (counter-clockwise from above)' },
    { color: COL.b, label: 'Field from each side ⊙ out of the page' },
    { color: COL.f, label: 'Geometry of one side: 45° half-angles' },
  ],
  presets: [
    { label: 'Reference square (R = 8 cm)', params: { I: 5, R: 8 } },
    { label: 'Double the side (R = 16 cm)', params: { I: 5, R: 16 } },
    { label: 'Higher current (I = 10 A)', params: { I: 10, R: 8 } },
  ],
  derive: (p) => {
    const R = p.R / 100, I = p.I;
    const B1 = fieldSquareCenter(I, R) / 4;
    const B = fieldSquareCenter(I, R);
    const side = 2 * R;
    return { R, I, B1, B, side, rDiag: Math.SQRT2 * R };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const cx = W * 0.30, cy = H * 0.52;
    const Rp = Math.min(W * 0.20, H * 0.30);
    // background out-of-page symbols faint
    for (let gx = 26; gx < W * 0.60; gx += 52) for (let gy = 26; gy < H - 10; gy += 52) currentSymbol(ctx, gx, gy, 3.6, true, { color: 'rgba(37,99,235,.12)', width: 1.1 });
    // square loop
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.2)'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.strokeRect(cx - Rp, cy - Rp, 2 * Rp, 2 * Rp); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.j; ctx.lineWidth = 3.6; ctx.lineJoin = 'round'; ctx.strokeRect(cx - Rp, cy - Rp, 2 * Rp, 2 * Rp); ctx.restore();
    // moving current dots, counter-clockwise in screen (start bottom-left, go right along bottom, up right side, ...)
    const per = 8 * Rp;
    for (let k = 0; k < 16; k++) {
      let u = (((s.t * 0.05 + k / 16) % 1) + 1) % 1 * per;
      let x, y;
      if (u < 2 * Rp) { x = cx - Rp + u; y = cy + Rp; } else if (u < 4 * Rp) { x = cx + Rp; y = cy + Rp - (u - 2 * Rp); } else if (u < 6 * Rp) { x = cx + Rp - (u - 4 * Rp); y = cy - Rp; } else { x = cx - Rp; y = cy - Rp + (u - 6 * Rp); }
      dot(ctx, x, y, 3.4, '#dcfce7', { alpha: 0.95 });
      dot(ctx, x, y, 2, '#166534');
    }
    // direction arrows at side midpoints
    const ar = (x, y, ang) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#bbf7d0'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, 5.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, -5.5); ctx.closePath(); ctx.fill(); ctx.restore(); };
    ar(cx, cy + Rp, 0); ar(cx + Rp, cy, -Math.PI / 2); ar(cx, cy - Rp, Math.PI); ar(cx - Rp, cy, Math.PI / 2);
    // R arrow to right side midpoint
    arrow(ctx, cx, cy, cx + Rp - 2, cy, { color: COL.ink, width: 2, head: 8 });
    text(ctx, 'R', cx + Rp * 0.5, cy - 11, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.8)' });
    // centre P
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.4)'; ctx.shadowBlur = 10; dot(ctx, cx, cy, 5.5, COL.ink, { ring: '#fff', ringW: 2 }); ctx.restore();
    text(ctx, 'P', cx - 14, cy - 12, { size: 15, weight: 800, italic: true, family: FONT.serif });
    currentSymbol(ctx, cx + 20, cy - 20, 10.5, true, { color: COL.b, width: 2.5 });
    text(ctx, 'B (out of page)', cx + 37, cy - 20, { size: 11, weight: 700, color: COL.b, bg: 'rgba(255,255,255,.86)' });
    // side contribution badges
    const posBadge = [[cx + 44, cy + Rp - 20, 'B₁'], [cx + Rp + 12, cy - 40, 'B₁'], [cx - 74, cy - Rp + 20, 'B₁'], [cx - Rp - 12, cy + 40, 'B₁']];
    for (const [bx, by, t] of posBadge) text(ctx, t, bx, by, { size: 11.5, weight: 800, color: COL.b, bg: 'rgba(255,255,255,.86)', align: 'center' });

    // ---------- right: one-side geometry ----------
    const gx0 = W * 0.60, gw = W * 0.40 - 14;
    panel(ctx, gx0, 12, gw, H - 26, { fill: 'rgba(255,255,255,.92)' });
    text(ctx, 'ONE SIDE (say, the right side)', gx0 + 12, 30, { size: 10, weight: 800, color: COL.faint });
    const ox = gx0 + 44, oy = H * 0.50, Rp2 = Math.min(gw * 0.28, H * 0.24);
    // side line at x = ox + Rp2, from y = oy - Rp2 to oy + Rp2
    ctx.save(); ctx.strokeStyle = COL.j; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ox + Rp2, oy - Rp2); ctx.lineTo(ox + Rp2, oy + Rp2); ctx.stroke(); ctx.restore();
    // current arrow up
    arrow(ctx, ox + Rp2, oy + Rp2 * 0.25, ox + Rp2, oy - Rp2 * 0.35, { color: '#bbf7d0', width: 2.4, head: 9 });
    text(ctx, 'I', ox + Rp2 + 14, oy, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.jDark });
    // centre P and horizontal R, diagonals to the ends
    ctx.save(); ctx.strokeStyle = '#9aa7bd'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Rp2, oy); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(220,38,38,.7)';
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Rp2, oy - Rp2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Rp2, oy + Rp2); ctx.stroke(); ctx.restore();
    // 45 degree arcs
    ctx.save(); ctx.strokeStyle = COL.f; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, 26, -Math.PI / 4, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(ox, oy, 26, 0, Math.PI / 4); ctx.stroke(); ctx.restore();
    text(ctx, '45°', ox + 38, oy - 15, { size: 10.5, weight: 800, color: COL.f, align: 'center' });
    text(ctx, '45°', ox + 38, oy + 17, { size: 10.5, weight: 800, color: COL.f, align: 'center' });
    dot(ctx, ox, oy, 4.5, COL.ink, { ring: '#fff', ringW: 1.6 });
    text(ctx, 'P', ox - 13, oy - 10, { size: 13.5, weight: 800, italic: true, family: FONT.serif });
    text(ctx, 'R', ox + Rp2 - 10, oy - 8, { size: 12.5, weight: 800, italic: true, family: FONT.serif, align: 'right', color: COL.ink2 });
    text(ctx, '√2 R', ox + Rp2 * 0.5 - 6, oy - Rp2 * 0.5 - 12, { size: 12, weight: 800, italic: true, family: FONT.serif, color: COL.f, align: 'center' });
    text(ctx, 'θ₁ = −45°', ox - 4, oy + Rp2 + 20, { size: 11, weight: 700, color: COL.f });
    text(ctx, 'θ₂ = +45°', ox + Rp2 + 4, oy - Rp2 - 16, { size: 11, weight: 700, color: COL.f, align: 'right' });
    // numeric summary
    const sy = oy + Rp2 + 52;
    text(ctx, `one side:  B₁ = μ₀I√2/(4πR) = ${fmt(d.B1 * 1e6, 4)} µT`, gx0 + 14, sy, { size: 11, weight: 700, color: COL.b });
    text(ctx, `four sides: B = 4B₁ = √2 μ₀I/(πR)`, gx0 + 14, sy + 20, { size: 11, weight: 700, color: COL.b });
    text(ctx, `= ${fmt(d.B * 1e6, 4)} µT  (⊙ out of page)`, gx0 + 14, sy + 39, { size: 11.5, weight: 800, color: COL.ink });
    text(ctx, `side length a = 2R = ${(2 * p.R).toFixed(1)} cm`, gx0 + 14, sy + 58, { size: 10.5, color: COL.muted });
    void clamp; void rr; void deg; void autoUnit; void TAU; void MU0;
  },
  readouts(p, d) {
    return [
      { label: 'Angles for one side', value: 'θ₁ = −45°, θ₂ = +45°', color: COL.f },
      { label: 'sinθ₂ − sinθ₁', value: fmt(Math.SQRT2, 4), color: COL.ink2 },
      { label: 'Field of one side B₁', value: fmt(d.B1 * 1e6, 4), unit: 'µT (⊙)', color: COL.b },
      { label: 'Total field at the centre B = 4B₁', value: fmt(d.B * 1e6, 4), unit: 'µT (⊙)', color: COL.b },
      { label: 'Side length a = 2R', value: fmt(d.side * 100, 3), unit: 'cm', color: COL.muted },
      { label: '√2 μ₀ I / (π R)', value: fmt((Math.SQRT2 * MU0 * p.I) / (Math.PI * d.R) * 1e6, 4), unit: 'µT ✓', color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'One side viewed from the centre: z = R, θ₁ = −45°, θ₂ = +45°', tex: String.raw`B_1=\frac{\mu_0 I}{4\pi R}\left(\sin\theta_2-\sin\theta_1\right)=\frac{\mu_0 I}{4\pi R}\left(\frac{1}{\sqrt2}+\frac{1}{\sqrt2}\right)` },
    { tag: 'One side, simplified', tex: String.raw`B_1=\frac{\sqrt2\,\mu_0 I}{4\pi R}` },
    { tag: 'Numbers for one side', tex: String.raw`B_1=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})\sqrt2}{4\pi\,(${texNum(d.R, 3)})}=${texNum(d.B1, 3)}\\ \text{T}` },
    { tag: 'All four sides add (same direction, ⊙)', tex: String.raw`B=4B_1=\frac{\sqrt2\,\mu_0 I}{\pi R}=${texNum(d.B, 3)}\\ \text{T}\qquad\left(\text{with }a=2R:\ B=\frac{2\sqrt2\,\mu_0 I}{\pi a}\right)` },
  ],
  steps: [
    { title: 'One side is a finite wire at distance R', params: { I: 5, R: 8 },
      text: 'Look at the right side from the centre \\(P\\). It lies a distance \\(R\\) away and extends from \\(\\theta_1=-45^\\circ\\) to \\(\\theta_2=+45^\\circ\\), because the half-side equals \\(R\\). The diagonal distance to each corner is \\(\\sqrt2 R\\), as the triangle shows.' },
    { title: 'Apply the finite-wire formula', params: { I: 5, R: 8 },
      text: '\\(B_1=\\frac{\\mu_0 I}{4\\pi R}(\\sin45^\\circ-\\sin(-45^\\circ))=\\frac{\\mu_0 I}{4\\pi R}\\sqrt2\\). With 5 A and 8 cm: \\(B_1=8.83\\;\\mu\\)T. Check the intermediate step in the lecture: the bracket (1/√2 + 1/1) should read (1/√2 + 1/√2) = √2; the final result is correct.' },
    { title: 'Four equal contributions', params: { I: 5, R: 8 },
      text: 'By symmetry every side gives the same magnitude and, for a counter-clockwise current, the same direction (out of the page, ⊙). So \\(B=4B_1=\\sqrt2\\,\\mu_0 I/\\pi R=35.3\\;\\mu\\)T. In terms of the side length \\(a=2R\\) this is the familiar \\(2\\sqrt2\\,\\mu_0 I/\\pi a\\).' },
    { title: 'Scaling: B ∝ I / R', params: { I: 10, R: 16 },
      text: 'Doubling \\(I\\) doubles \\(B\\); doubling \\(R\\) halves it. The two changes together cancel, so the field returns to 35.3 µT. Compare with the circular loop: \\(B_0=\\mu_0 I/2R=39.3\\;\\mu\\)T for the same \\(I\\) and the same centre-to-wire distance — a circle wraps slightly more wire around the centre.' },
  ],
  quiz: [
    { q: 'For one side of the square loop seen from the centre, the angles θ₁ and θ₂ in B = μ₀I/(4πz)(sinθ₂ − sinθ₁) are',
      options: ['0° and 90°', '−45° and +45°', '−90° and +90°', '−30° and +30°'], answer: 1,
      explain: 'The perpendicular distance equals the half-side R, so each half of the side subtends 45° at the centre.' },
    { q: 'The magnetic field at the centre of a square loop of side a carrying current I is',
      options: ['μ₀I/(2a)', '√2 μ₀I/(πa)', '2√2 μ₀I/(πa)', 'μ₀I/(πa)'], answer: 2,
      explain: 'B = √2 μ0 I/(πR) with R = a/2 gives B = 2√2 μ0 I/(πa). Equivalently 4 × μ0 I √2/(4π(a/2)).' },
    { q: 'If the current in the square loop is reversed, the field at the centre',
      options: ['Becomes zero', 'Keeps the same magnitude and reverses direction', 'Keeps the same magnitude and direction', 'Drops by a factor of 4'], answer: 1,
      explain: 'All four contributions are proportional to I; reversing I reverses the direction (⊙ ↔ ⊗) but leaves the magnitude √2 μ0 I/(πR) unchanged.' },
  ],
};

