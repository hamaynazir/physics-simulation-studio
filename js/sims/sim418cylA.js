// Problem 18 (§4.13) — uniform current cylinder J = J0 ẑ, radius a:
//   inside  (ρ < a):  B = μ0 J0 ρ/2 φ̂ ,  A_z = −¼ μ0 J0 ρ²   (handout result, gauge A_z(0) = 0).
//   outside (ρ > a):  B = μ0 J0 a²/(2ρ) φ̂ ,  A_z = −(μ0 J0 a²/2) ln(ρ/a) − μ0 J0 a²/4  (gauge continuation).
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, clamp, drawGraph } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { cylinderAinside, cylinderAoutside, MU0 } from '../core/physics.js';

export default {
  id: 'sim418cylA', title: 'Problem 18 · Vector potential inside a current-carrying cylinder', kicker: 'Worked problem · §4.13',
  sub: 'Uniform current J₀ ẑ flows through a cylinder of radius a. Ampère’s law gives B = μ₀J₀ρ/2 φ̂ inside; then B_φ = −∂A_z/∂ρ integrates straight to A_z = −¼μ₀J₀ρ². The logarithmic continuation outside (same gauge) is added for completeness.',
  aspect: 1.62, animate: false, hint: 'Orange dashed circle: Amperian loop / probe radius ρ  ·  ⊗: A points into the page',
  params: [
    { key: 'J0', label: 'Current density <span class="sym">J₀</span>', min: 0.5, max: 10, step: 0.5, value: 2, unit: 'MA/m²' },
    { key: 'a', label: 'Conductor radius <span class="sym">a</span>', min: 2, max: 10, step: 0.5, value: 5, unit: 'mm' },
    { key: 'x', label: 'Probe radius <span class="sym">ρ</span> / a', min: 0.05, max: 2.2, step: 0.05, value: 0.6 },
  ],
  legend: [
    { color: COL.j, label: 'Uniform current J = J₀ ẑ out of the page ⊙' },
    { color: COL.b, label: 'B = μ₀J₀ρ/2 φ̂ inside, μ₀J₀a²/2ρ φ̂ outside (circles)' },
    { color: COL.e, label: 'Amperian loop / probe radius ρ' },
    { color: COL.a, label: 'A_z = −¼μ₀J₀ρ² (into the page ⊗) inside' },
  ],
  presets: [
    { label: 'Probe inside, ρ = 0.6a', params: { J0: 2, a: 5, x: 0.6 } },
    { label: 'On the surface, ρ = a', params: { J0: 2, a: 5, x: 1.0 } },
    { label: 'Outside, ρ = 1.6a (log continuation)', params: { J0: 2, a: 5, x: 1.6 } },
    { label: 'Near the axis, ρ = 0.2a', params: { J0: 2, a: 5, x: 0.2 } },
    { label: 'Thicker wire, a = 9 mm', params: { J0: 2, a: 9, x: 0.6 } },
  ],
  derive(p) {
    const J0 = p.J0 * 1e6, a = p.a / 1000, rho = p.x * a;
    const inside = rho <= a;
    const k = MU0 * J0;                                // T/m
    const Bsurf = k * a / 2;
    const B = inside ? k * rho / 2 : (k * a * a) / (2 * rho);
    const Ain = cylinderAinside(J0, rho);
    const Aout = cylinderAoutside(J0, a, rho);
    const A = inside ? Ain : Aout;
    const Aedge = -k * a * a / 4;
    const I = J0 * Math.PI * a * a;
    // finite-difference check: B_φ = −∂A_z/∂ρ
    const h = 1e-7;
    const Ad = (r) => (r <= a ? cylinderAinside(J0, r) : cylinderAoutside(J0, a, r));
    const BfromA = -(Ad(rho + h) - Ad(Math.max(rho - h, 1e-9))) / (rho + h - Math.max(rho - h, 1e-9));
    // A at the far edge of the graph
    const Afar = cylinderAoutside(J0, a, 2.2 * a);
    return { J0, J0Disp: p.J0, a, rho, x: p.x, inside, k, Bsurf, B, Ain, Aout, A, Aedge, I, BfromA, Afar, ratio: BfromA / B, muJ: MU0 * J0 };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const Rv = Math.min(leftW * 0.42, H * 0.42);
    const cx = leftW * 0.48, cy = H * 0.52;
    const viewR = 2.25 * d.a, sc = Rv / viewR;
    const Ra = d.a * sc, Rr = clamp(d.rho * sc, 5, Rv * 0.99);

    // outside guide circle
    circle(ctx, cx, cy, Rv, { color: 'rgba(147,161,184,.25)', width: 1, dash: [2, 5] });
    // conductor disk
    circle(ctx, cx, cy, Ra, { fill: 'rgba(22,163,74,.07)', color: COL.j, width: 2.6, stroke: true });
    // uniform J symbols
    const syms = [[-0.55, -0.45], [0.1, -0.62], [0.58, -0.3], [-0.62, 0.2], [0, 0.02], [0.55, 0.42], [-0.25, 0.58], [0.2, 0.62]];
    for (const [fx, fy] of syms) currentSymbol(ctx, cx + fx * Ra, cy + fy * Ra, 6.2, true, { color: COL.jDark, width: 1.7 });

    // field circles (blue) with arrows: sizes show relative B
    const bRels = [0.45, 0.72, 1.0, 1.35, 1.75, 2.1];
    for (const fr of bRels) {
      const rr0 = fr * d.a * sc;
      const rel = fr <= 1 ? fr : 1 / fr;               // B relative to B(a)
      circle(ctx, cx, cy, rr0, { color: 'rgba(37,99,235,.3)', width: 1.3, dash: [4, 4] });
      for (let k = 0; k < 4; k++) {
        const a2 = (k / 4) * TAU + fr * 1.3;
        const px = cx + rr0 * Math.cos(a2), py = cy - rr0 * Math.sin(a2);
        const tx = -Math.sin(a2), ty = -Math.cos(a2), L = 5 + 6 * rel;
        arrow(ctx, px - tx * L, py - ty * L, px + tx * L, py + ty * L, { color: 'rgba(37,99,235,.75)', width: 1.9, head: 6.5 });
      }
    }
    // probe (Amperian) loop
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.2)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke(); ctx.restore();
    circle(ctx, cx, cy, Rr, { color: COL.e, width: 2.6, dash: [7, 4] });
    // radius line
    const aR = -0.58;
    arrow(ctx, cx, cy, cx + Rr * Math.cos(aR), cy - Rr * Math.sin(aR), { color: COL.ink, width: 1.9, head: 8 });
    text(ctx, `ρ = ${fmt(d.x, 3)}a = ${fmt(d.rho * 1000, 3)} mm`, cx + Rr * 0.55 * Math.cos(aR) - 6, cy - Rr * 0.55 * Math.sin(aR) + 14, { size: 11, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)' });
    text(ctx, 'a', cx + Ra * Math.cos(0.62) + 8, cy - Ra * Math.sin(0.62) - 2, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, bg: 'rgba(255,255,255,.85)' });
    dot(ctx, cx, cy, 3.4, COL.ink2);

    // A symbol at the probe
    const aP = 0.35;
    const qx = cx + Rr * Math.cos(aP), qy = cy - Rr * Math.sin(aP);
    currentSymbol(ctx, qx, qy, 7, false, { color: COL.aDark, width: 2 });
    // flip the A label to the left of the probe when the probe is near the right edge
    const flipA = qx > 320;
    text(ctx, `A(${fmt(d.x, 2)}a) = ${fmt(d.A * 1e6, 4)} µWb/m`, flipA ? qx - 12 : qx + 12, qy + 2, { size: 10.3, weight: 800, color: COL.aDark, align: flipA ? 'right' : 'left', bg: 'rgba(255,255,255,.9)' });

    // headline
    text(ctx, d.inside ? 'Inside:  B = μ₀J₀ρ/2 φ̂,   A = −¼μ₀J₀ρ² ẑ  (⊗)' : 'Outside:  B = μ₀J₀a²/2ρ φ̂,   A = −(μ₀J₀a²/2) ln(ρ/a) − μ₀J₀a²/4', 14, 24, { size: 11.2, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, `J₀ = ${fmt(d.J0 / 1e6, 3)} MA/m² ⊙   ·   a = ${fmt(d.a * 1000, 3)} mm   ·   total current I = J₀πa² = ${fmt(d.I, 4)} A`, 14, H - 18, { size: 10.5, weight: 600, color: COL.jDark, bg: 'rgba(255,255,255,.86)' });

    // ---- right panel ----
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'PROBLEM 18 · FROM B TO A INSIDE THE WIRE', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 50;
    text(ctx, `B(ρ) = μ₀J₀ρ/2 = ${fmt(d.B, 4)} T  (${d.inside ? 'inside' : 'outside'})`, gx + 12, y, { size: 11.2, weight: 800, color: COL.b }); y += 18;
    text(ctx, `A_z(ρ) = ${fmt(d.A, 4)} Wb/m   (B = −∂A_z/∂ρ ✓ ${fmt(d.ratio, 3)})`, gx + 12, y, { size: 10, weight: 600, color: COL.aDark }); y += 12;

    const gx0 = gx + 6, gwG = gw - 12;
    const avail = H - 26 - 34 - (y + 6);
    const g1h = Math.max(70, Math.round(avail * 0.42)), g2h = Math.max(84, avail - g1h - 8);
    const aM = d.a, J0 = d.J0, Bs = d.Bsurf * 1e3; // mT
    drawGraph(ctx, {
      x: gx0, y: y + 4, w: gwG, h: g1h, title: 'B(ρ)  (mT): linear inside, 1/ρ outside', xmin: 0, xmax: 2.2 * aM, ymin: 0, ymax: Bs * 1.22,
      samples: 420, padL: 38, padR: 8, padT: 22, padB: 22,
      xticks: [0, aM, 2 * aM], yticks: [0, Bs * 0.5, Bs], xfmt: (v) => (v * 1000).toFixed(0), yfmt: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)), xlabel: 'ρ (mm)',
      curves: [{ fn: (r) => (r <= aM ? (MU0 * J0 * r / 2) * 1e3 : (MU0 * J0 * aM * aM / (2 * r)) * 1e3), color: COL.b, width: 2.5 }],
      vlines: [{ x: aM, label: 'a', color: COL.j, dash: [3, 3] }],
      points: [{ x: clamp(d.rho, 0, 2.2 * aM), y: d.B * 1e3, color: COL.e, r: 4 }],
    });
    y += 4 + g1h + 6;
    const Af0 = 1e6; // µWb/m
    const yminA = d.Afar * Af0 * 1.1, ymaxA = Math.abs(d.Afar * Af0) * 0.12;
    drawGraph(ctx, {
      x: gx0, y, w: gwG, h: g2h, title: 'A_z (µWb/m): parabolic → logarithmic', xmin: 0, xmax: 2.2 * aM, ymin: yminA, ymax: ymaxA,
      samples: 420, padL: 40, padR: 8, padT: 22, padB: 24,
      xticks: [0, aM, 2 * aM], yticks: [yminA * 0.5, 0], xfmt: (v) => (v * 1000).toFixed(0), yfmt: (v) => (v >= 0 ? '0' : v.toFixed(0)), xlabel: 'ρ (mm)',
      curves: [{ fn: (r) => (r <= aM ? cylinderAinside(J0, r) : cylinderAoutside(J0, aM, r)) * Af0, color: COL.a, width: 2.6 }],
      hlines: [{ y: 0, color: '#c7d3e6', dash: [0, 0], width: 1.2 }],
      vlines: [{ x: aM, label: 'a', color: COL.j, dash: [3, 3] }],
      points: [{ x: clamp(d.rho, 0, 2.2 * aM), y: d.A * Af0, color: COL.e, r: 4.2 }],
    });
    const ny = Math.min(y + g2h + 10, H - 38);
    text(ctx, 'Inside: A_z = −¼μ₀J₀ρ² (handout, A_z(0)=0)', gx + 12, ny, { size: 10, weight: 600, color: COL.muted });
    text(ctx, 'Outside: gauge choice; only B is observable', gx + 12, ny + 15, { size: 10, weight: 700, color: COL.amber });
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    const leftW = W * 0.60, Rv = Math.min(leftW * 0.42, H * 0.42), cx = leftW * 0.48, cy = H * 0.52;
    const aM = p.a / 1000, rm = Math.hypot(x - cx, y - cy) / Rv * 2.25 * aM;
    p.x = Math.round(clamp(rm / aM, 0.05, 2.2) * 20) / 20;
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    return [
      { label: 'Current density J₀', value: fmt(d.J0Disp, 4), unit: 'MA/m² (⊙)', color: COL.j },
      { label: 'Total current I = J₀πa²', value: fmt(d.I, 4), unit: 'A', color: COL.j },
      { label: 'Probe radius ρ', value: fmt(d.rho * 1000, 3), unit: 'mm', color: COL.ink2 },
      { label: 'Region', value: d.inside ? 'inside the conductor (ρ < a)' : 'outside the conductor (ρ > a)', color: d.inside ? COL.b : COL.aDark },
      { label: 'B_φ(ρ)', value: fmt(d.B, 4), unit: 'T', color: COL.b },
      { label: 'A_z(ρ)', value: fmt(d.A, 4), unit: 'Wb/m', color: COL.a },
      { label: 'Check: −∂A_z/∂ρ (finite difference)', value: fmt(d.BfromA, 4), unit: 'T', color: COL.teal },
      { label: 'B at the surface B(a) = μ₀J₀a/2', value: fmt(d.Bsurf, 4), unit: 'T', color: COL.muted },
    ];
  },
  equations: (p, d) => [
    { tag: 'Ampère’s law inside the wire (Problem 18): I_enc = J₀ πρ²', tex: String.raw`B(2\pi\rho)=\mu_0 J_0\,\pi\rho^2\quad\Longrightarrow\quad \vB=\frac{\mu_0 J_0\,\rho}{2}\,\aphi` },
    { tag: 'Relate B to A in cylindrical coordinates (A = A_z(ρ) ẑ)', tex: String.raw`B_\phi=-\frac{\partial A_z}{\partial\rho}=\frac{\mu_0 J_0\,\rho}{2}\quad\Longrightarrow\quad A_z=-\frac14\mu_0 J_0\,\rho^2+\text{const}` },
    { tag: 'Handout choice of gauge: constant = 0', tex: String.raw`\vA=-\frac14\mu_0 J_0\,\rho^2\,\az\qquad(\rho<a)` },
    { tag: 'Field at the probe radius (inside the wire)', tex: String.raw`B_\phi=\frac{\mu_0 J_0\,\rho}{2}=${texNum(d.B, 3)}\ \text{T}` },
    { tag: 'Vector potential at the probe radius (handout gauge, inside)', tex: String.raw`A_z=-\tfrac14\mu_0J_0\rho^2=${texNum(d.A, 3)}\ \text{Wb/m}` },
    { tag: 'Outside the wire — gauge continuation, not in the handout', tex: String.raw`\rho>a:\quad A_z=-\frac{\mu_0J_0a^2}{2}\ln\frac{\rho}{a}-\frac{\mu_0J_0a^2}{4}` },
    { tag: 'Outside — the field is that of the whole current on the axis', tex: String.raw`\vA=A_z\,\az,\qquad B_\phi=\frac{\mu_0J_0a^2}{2\rho}` },
  ],
  steps: [
    { title: 'Step 1 — Ampère’s law inside the conductor', params: { J0: 2, a: 5, x: 0.6 },
      text: 'With uniform current density \\(\\vJ=J_0\\hat{\\mathbf{z}}\\) (out of the page ⊙), a circle of radius \\(\\rho<a\\) encloses \\(I_{\\rm enc}=J_0\\pi\\rho^2\\). Ampère’s law: \\(B\\,2\\pi\\rho=\\mu_0J_0\\pi\\rho^2\\), so \\(B=\\mu_0J_0\\rho/2\\) along \\(\\hat{\\boldsymbol{\\phi}}\\) — zero on the axis, growing linearly to \\(\\mu_0J_0a/2\\) at the surface.' },
    { title: 'Step 2 — integrate B = −∂A_z/∂ρ', params: { J0: 2, a: 5, x: 0.6 },
      text: 'For \\(\\vA=A_z(\\rho)\\hat{\\mathbf{z}}\\), the curl has a single component \\(B_\\phi=-\\partial A_z/\\partial\\rho\\). Setting \\(-\\partial A_z/\\partial\\rho=\\mu_0J_0\\rho/2\\) and integrating gives \\(A_z=-\\tfrac14\\mu_0J_0\\rho^2+\\text{const}\\). The handout chooses the constant to be zero, so \\(\\vA=-\\tfrac14\\mu_0J_0\\rho^2\\hat{\\mathbf{z}}\\) — pointing <em>into</em> the page (⊗), opposite to J. At \\(\\rho=0.6a\\): \\(B=3.77\\) mT, \\(A_z=-5.65\\ \\mu\\)Wb/m.' },
    { title: 'Step 3 — Why A points opposite to J', params: { J0: 2, a: 5, x: 1.0 },
      text: 'The sign is fixed by the right-hand rule: current out of the page makes B circulate anticlockwise, and an anticlockwise \\(\\vB\\) is produced by an \\(A_z\\) that becomes more negative as \\(\\rho\\) grows. So inside the wire A points along \\(-\\hat{\\mathbf{z}}\\) (⊗). The gauge constant dropped in the handout is not physical: adding any constant to \\(A_z\\) leaves \\(\\vB=\\nabla\\times\\vA\\) unchanged.' },
    { title: 'Step 4 — Outside (extension): a logarithm', params: { J0: 2, a: 5, x: 1.6 },
      text: 'Outside, Ampère’s law gives \\(B=\\mu_0J_0a^2/2\\rho\\) (same 1/ρ as a thin wire carrying \\(I=J_0\\pi a^2\\)). Integrating \\(-\\partial A_z/\\partial\\rho=B\\) and matching \\(A_z\\) continuously at \\(\\rho=a\\) gives \\(A_z=-\\tfrac12\\mu_0J_0a^2\\ln(\\rho/a)-\\tfrac14\\mu_0J_0a^2\\). This is one of infinitely many valid gauges (we chose \\(A_z(0)=0\\) inside); the handout stops at the inside result because only B is observable. Note A now keeps decreasing in magnitude — slowly, logarithmically.' },
  ],
  quiz: [
    { q: 'A cylinder of radius a carries uniform current J₀ ẑ. Inside the wire (ρ < a) the magnetic field is', options: ['μ₀J₀a²/2ρ φ̂', 'μ₀J₀ρ/2 φ̂', 'μ₀J₀ρ ẑ', 'Zero'], answer: 1, explain: 'B·2πρ = μ0 J0 πρ² ⇒ B = μ0 J0 ρ/2 along φ̂. It grows linearly from zero on the axis.' },
    { q: 'With A = A_z(ρ) ẑ, the relation between A_z and B_φ is', options: ['B_φ = ∂A_z/∂ρ', 'B_φ = −∂A_z/∂ρ', 'B_φ = A_z/ρ', 'B_φ = ∂A_z/∂z'], answer: 1, explain: 'For A = A_z(ρ) ẑ, ∇×A = −(∂A_z/∂ρ) φ̂, so B_φ = −∂A_z/∂ρ.' },
    { q: 'The vector potential inside the wire (handout gauge) is', options: ['+¼μ₀J₀ρ² ẑ', '−¼μ₀J₀ρ² ẑ', '−½μ₀J₀ρ φ̂', '−(μ₀J₀/2) ln ρ ẑ'], answer: 1, explain: 'Integrating ∂A_z/∂ρ = −μ0J0ρ/2 gives A_z = −μ0J0ρ²/4 + const; the handout sets const = 0.' },
    { q: 'If a constant C is added to A_z, the magnetic field B', options: ['Changes by C', 'Changes by C/μ₀', 'Is unchanged', 'Becomes zero'], answer: 2, explain: 'B = ∇×A and the curl of a constant vector is zero, so the constant is pure gauge and unobservable.' },
  ],
};
