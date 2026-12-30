// Problem 15 (§4.13) — A = k φ̂  ⇒  B = (k/ρ) ẑ,  J = k/(μ0 ρ²) φ̂.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, clamp, drawGraph } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { AphiToJ, MU0 } from '../core/physics.js';

const VIEW_R = 0.34; // metres from axis to edge of the view

export default {
  id: 'sim415jfroma', title: 'Problem 15 · From A = k φ̂ to B and J', kicker: 'Worked problem · §4.13',
  sub: 'The vector potential winds around the z-axis in circles. Taking its curl turns it into a magnetic field pointing out of the page with magnitude k/ρ; a second curl gives the current density needed to produce it, J = k/(μ0ρ²) φ̂ — also in circles, but falling off much faster.',
  aspect: 1.62, animate: false, hint: 'Purple circles: A = k φ̂  ·  blue ⊙: B = (k/ρ) ẑ  ·  green ring: J at the probe',
  params: [
    { key: 'k', label: '<span class="sym">k</span> in A = k φ̂', min: 1, max: 20, step: 0.5, value: 5, unit: 'mT·m' },
    { key: 'rho', label: 'Probe radius <span class="sym">ρ</span>', min: 2, max: 30, step: 0.5, value: 10, unit: 'cm' },
  ],
  legend: [
    { color: COL.a, label: 'Vector potential A = k φ̂: circles about the z-axis' },
    { color: COL.b, label: 'Magnetic field B = (k/ρ) ẑ: out of the page ⊙' },
    { color: COL.j, label: 'Current density J = k/(μ0ρ²) φ̂: circles at the probe' },
  ],
  presets: [
    { label: 'Reference probe (ρ = 10 cm)', params: { k: 5, rho: 10 } },
    { label: 'Closer to the axis (ρ = 5 cm)', params: { k: 5, rho: 5 } },
    { label: 'Far from the axis (ρ = 25 cm)', params: { k: 5, rho: 25 } },
    { label: 'Stronger k (k = 12 mT·m)', params: { k: 12, rho: 10 } },
  ],
  derive(p) {
    const k = p.k * 1e-3;                 // T·m
    const rho = p.rho / 100;              // m
    const { B, J } = AphiToJ(k, rho);
    const Bz = B[2], Jphi = J[1];
    const Aphi = k;                       // Wb/m = T·m; A = k φ̂ has constant magnitude
    const J0 = k / (MU0 * 0.1 * 0.1);     // J at the 10 cm reference radius
    return { k, kDisp: p.k, rho, Aphi, Bz, Jphi, J0, checkB: (rho * Bz) / k, checkJ: (MU0 * rho * rho * Jphi) / k };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const Rv = Math.min(leftW * 0.44, H * 0.43);
    const cx = leftW * 0.48, cy = H * 0.52;
    const pxPerM = Rv / VIEW_R;
    const Rr = clamp(d.rho * pxPerM, 5, Rv * 0.99);

    // faint radial guide circles
    for (const f of [0.25, 0.5, 0.75, 1.0]) circle(ctx, cx, cy, Rv * f, { color: 'rgba(147,161,184,.25)', width: 1, dash: [2, 5] });

    // A circles (purple) with arrowheads: |A| = k is the same on every circle
    const fracs = [0.13, 0.27, 0.43, 0.61, 0.81];
    for (const f of fracs) {
      const rr0 = Rv * f;
      circle(ctx, cx, cy, rr0, { color: 'rgba(124,58,237,.38)', width: 1.5, dash: [5, 4] });
      const alen = 10;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + f * 2.1;
        const px = cx + rr0 * Math.cos(a), py = cy - rr0 * Math.sin(a);
        const tx = -Math.sin(a), ty = -Math.cos(a);
        arrow(ctx, px - tx * alen * 0.6, py - ty * alen * 0.6, px + tx * alen * 0.6, py + ty * alen * 0.6, { color: 'rgba(124,58,237,.85)', width: 1.9, head: 6 });
      }
    }
    // B symbols ⊙ out of the page, larger near the axis (B ∝ 1/ρ)
    for (const f of [0.13, 0.27, 0.43, 0.61, 0.81]) {
      const rr0 = Rv * f, rhoF = f * VIEW_R;
      const sz = clamp(1.6 + 4.6 * Math.sqrt((d.rho > 0.02 ? d.rho : 0.02) / rhoF) * 0.55, 2.2, 9.5);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + f * 2.1 + 0.8;
        currentSymbol(ctx, cx + rr0 * Math.cos(a), cy - rr0 * Math.sin(a), sz, true, { color: COL.b, width: 1.3 + sz * 0.12 });
      }
    }

    // J ring at the probe radius (circles in +φ, anticlockwise)
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.22)'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke(); ctx.restore();
    circle(ctx, cx, cy, Rr, { color: COL.j, width: 2.8 });
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + 0.3;
      const px = cx + Rr * Math.cos(a), py = cy - Rr * Math.sin(a);
      const tx = -Math.sin(a), ty = -Math.cos(a);
      arrow(ctx, px - tx * 8, py - ty * 8, px + tx * 8, py + ty * 8, { color: COL.jDark, width: 2.4, head: 7.5 });
    }
    // radius ρ
    const aR = -0.6;
    arrow(ctx, cx, cy, cx + Rr * Math.cos(aR), cy - Rr * Math.sin(aR), { color: COL.ink, width: 2, head: 8 });
    text(ctx, `ρ = ${fmt(d.rho * 100, 3)} cm`, cx + Rr * 0.56 * Math.cos(aR) - 8, cy - Rr * 0.56 * Math.sin(aR) + 15, { size: 12, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)' });
    dot(ctx, cx, cy, 3.6, COL.ink2);
    text(ctx, 'z-axis (singular)', cx + 8, cy + 14, { size: 10.5, weight: 700, color: COL.f, bg: 'rgba(255,255,255,.82)' });

    // headlines
    text(ctx, 'A = k φ̂   →   B = (k/ρ) ẑ  ⊙   →   J = (k/μ₀ρ²) φ̂', 14, 24, { size: 12, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, `at ρ:  B = ${fmt(d.Bz * 1e3, 3)} mT out of page   ·   J = ${fmt(d.Jphi, 3)} A/m² circling`, 14, H - 18, { size: 10.6, weight: 600, color: COL.b, bg: 'rgba(255,255,255,.86)' });

    // ---- right panel ----
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'TWO CURLS:  A → B → J', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 56;
    text(ctx, 'A = k φ̂   (k = ' + fmt(d.kDisp, 3) + ' mT·m)', gx + 12, y, { size: 12.5, weight: 800, color: COL.a, family: FONT.serif, italic: true }); y += 24;
    text(ctx, 'B = ∇×A = (1/ρ) ∂(ρA_φ)/∂ρ  ẑ', gx + 12, y, { size: 11.5, weight: 700, color: COL.ink2 }); y += 20;
    text(ctx, `B = (k/ρ) ẑ = ${fmt(d.Bz, 3)} T  ⊙`, gx + 12, y, { size: 13.5, weight: 800, color: COL.b }); y += 19;
    text(ctx, `A_φ = k (constant) = ${fmt(d.Aphi, 3)} Wb/m`, gx + 12, y, { size: 10.6, weight: 600, color: COL.aDark }); y += 24;
    text(ctx, 'J = (1/μ₀) ∇×B = (1/μ₀)(−∂B_z/∂ρ) φ̂', gx + 12, y, { size: 11.5, weight: 700, color: COL.ink2 }); y += 20;
    text(ctx, `J = k/(μ₀ρ²) φ̂ = ${fmt(d.Jphi, 3)} A/m²`, gx + 12, y, { size: 13.5, weight: 800, color: COL.jDark }); y += 19;
    text(ctx, `checks:  ρB/k = ${fmt(d.checkB, 4)}  ·  μ₀ρ²J/k = ${fmt(d.checkJ, 4)}`, gx + 12, y, { size: 10, weight: 600, color: COL.teal }); y += 14;
    // graph: normalised B and J vs ρ
    const gy0 = y + 4, gh = H - 30 - gy0 - 52, gx0 = gx + 6, gwG = gw - 12;
    if (gh > 70) {
      const r0 = 0.10, pr = d.rho;
      drawGraph(ctx, {
        x: gx0, y: gy0, w: gwG, h: gh, title: 'B and J relative to their values at 10 cm', xmin: 0.02, xmax: 0.30, ymin: 0, ymax: 3.3,
        samples: 300, padL: 36, padR: 8, padT: 24, padB: 26,
        xticks: [0.05, 0.10, 0.15, 0.20, 0.25, 0.30], yticks: [0, 1, 2, 3], xfmt: (v) => v.toFixed(2), yfmt: (v) => v.toFixed(0),
        xlabel: 'ρ (m)', ylabel: 'ratio',
        curves: [
          { fn: (r) => r0 / r, color: COL.b, width: 2.4 },
          { fn: (r) => (r0 / r) * (r0 / r), color: COL.jDark, width: 2.4 },
        ],
        points: [
          { x: pr, y: r0 / pr, color: COL.b, r: 4.2 },
          { x: pr, y: (r0 / pr) * (r0 / pr), color: COL.jDark, r: 4.2 },
        ],
      });
      text(ctx, 'blue: B ∝ 1/ρ   ·   green: J ∝ 1/ρ²', gx + 12, H - 42, { size: 10, weight: 600, color: COL.muted });
      text(ctx, 'Both diverge on the axis: an idealised model.', gx + 12, H - 27, { size: 10, weight: 700, color: COL.amber });
    }
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    const leftW = W * 0.60, Rv = Math.min(leftW * 0.44, H * 0.43), cx = leftW * 0.48, cy = H * 0.52;
    const rhoM = Math.hypot(x - cx, y - cy) / Rv * VIEW_R;
    p.rho = Math.round(clamp(rhoM * 100, 2, 30) * 2) / 2;
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    return [
      { label: 'Constant k (in A = k φ̂)', value: fmt(d.kDisp, 3), unit: 'mT·m', color: COL.a },
      { label: 'Probe radius ρ', value: fmt(d.rho * 100, 3), unit: 'cm', color: COL.ink2 },
      { label: 'A_φ = k (A = k φ̂)', value: fmt(d.Aphi, 4), unit: 'Wb/m', color: COL.a },
      { label: 'B_z = k/ρ (out of page)', value: fmt(d.Bz, 4), unit: 'T', color: COL.b },
      { label: 'J_φ = k/(μ₀ρ²)', value: fmt(d.Jphi, 4), unit: 'A/m²', color: COL.jDark },
      { label: 'J compared with its value at 10 cm', value: fmt(Math.pow(0.1 / d.rho, 2), 4), unit: '×', color: COL.muted },
    ];
  },
  equations: (p, d) => [
    { tag: 'Given vector potential (Problem 15)', tex: String.raw`\vA=k\,\aphi` },
    { tag: 'Curl in cylindrical coordinates (only φ component non-zero, independent of φ and z)', tex: String.raw`\vB=\nabla\times\vA=\frac{1}{\rho}\frac{\partial(\rho A_\phi)}{\partial\rho}\,\az=\frac{1}{\rho}\frac{\partial(k\rho)}{\partial\rho}\,\az=\frac{k}{\rho}\,\az` },
    { tag: 'Second curl gives the current density', tex: String.raw`\mu_0\vJ=\nabla\times\vB=-\frac{\partial B_z}{\partial\rho}\,\aphi=\frac{k}{\rho^2}\,\aphi\quad\Longrightarrow\quad \vJ=\frac{k}{\mu_0\rho^2}\,\aphi` },
    { tag: 'Field at the probe', tex: String.raw`B_z=\frac{k}{\rho}=\frac{${texNum(d.k, 3)}}{${texNum(d.rho, 3)}}=${texNum(d.Bz, 3)}\ \text{T}` },
    { tag: 'Current density at the probe', tex: String.raw`J_\phi=\frac{k}{\mu_0\rho^2}=\frac{${texNum(d.k, 3)}}{(4\pi\times10^{-7})(${texNum(d.rho, 3)})^2}=${texNum(d.Jphi, 3)}\ \text{A/m}^2` },
  ],
  steps: [
    { title: 'A winds around the axis', params: { k: 5, rho: 10 },
      text: 'The given potential \\(\\vA=k\\,\\hat{\\boldsymbol{\\phi}}\\) points in the azimuthal direction: purple circles around the \\(z\\)-axis. Its magnitude is the constant \\(k\\) everywhere (equal-length arrows); only the direction turns as you go around the axis, and that shear is what the curl detects.' },
    { title: 'First curl: B points out of the page', params: { k: 5, rho: 10 },
      text: 'Only \\(A_\\phi\\) is non-zero, so \\(\\vB=\\nabla\\times\\vA=\\frac{1}{\\rho}\\frac{\\partial(\\rho A_\\phi)}{\\partial\\rho}\\hat{\\mathbf{z}}=\\frac{k}{\\rho}\\hat{\\mathbf{z}}\\). At \\(\\rho=10\\) cm, \\(B=50\\) mT out of the page (blue ⊙). Notice it is the <em>circulation</em> of A around a circle that produces the flux of B through it.' },
    { title: 'Second curl: the current J also circles the axis', params: { k: 5, rho: 10 },
      text: 'Ampère’s law in differential form: \\(\\mu_0\\vJ=\\nabla\\times\\vB=-\\partial B_z/\\partial\\rho\\,\\hat{\\boldsymbol{\\phi}}=(k/\\rho^2)\\hat{\\boldsymbol{\\phi}}\\). So the source is a current density circulating anticlockwise, rising steeply toward the axis: \\(J\\propto1/\\rho^2\\) (green ring). Compare with \\(B\\propto1/\\rho\\): move the probe and watch which curve on the graph drops faster.' },
    { title: 'Move the probe: 1/ρ versus 1/ρ²', params: { k: 5, rho: 5 },
      text: 'Halve the radius to \\(\\rho=5\\) cm: \\(B\\) doubles to 100 mT, but \\(J\\) quadruples to \\(1.59\\times10^{6}\\) A/m². Double the radius to 20 cm instead: \\(B\\) halves, \\(J\\) falls to a quarter. The 1/ρ² divergence makes the model singular on the axis — an idealised field configuration, not a realisable steady current without a source or sink on the axis.' },
  ],
  quiz: [
    { q: 'If A = k φ̂ (independent of φ and z), the magnetic field B is', options: ['(k/ρ) ρ̂', '(k/ρ) φ̂', '(k/ρ) ẑ', 'Zero'], answer: 2, explain: 'B = ∇×A = (1/ρ)∂(ρA_φ)/∂ρ ẑ = (1/ρ)∂(ρk)/∂ρ ẑ = (k/ρ) ẑ.' },
    { q: 'For this same A, the current density J (away from the axis) is', options: ['k/(μ₀ρ²) φ̂', 'k/(μ₀ρ) φ̂', 'k ρ/μ₀ ẑ', 'Zero'], answer: 0, explain: 'μ₀J = ∇×B = −∂B_z/∂ρ φ̂ = (k/ρ²) φ̂, so J = k/(μ₀ρ²) φ̂.' },
    { q: 'Tripling ρ (moving the probe from 5 cm to 15 cm) changes B and J by factors of', options: ['1/3 and 1/3', '1/3 and 1/9', '1/9 and 1/3', '3 and 9'], answer: 1, explain: 'B ∝ 1/ρ falls by 3; J ∝ 1/ρ² falls by 3² = 9.' },
  ],
};
