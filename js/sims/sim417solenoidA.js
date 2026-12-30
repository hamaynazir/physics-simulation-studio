// Problem 17 (§4.13) — vector potential of an infinite solenoid (n turns/m, radius R, current I):
//   r < R:  A = μ0 n I r/2 φ̂ ;   r > R:  A = μ0 n I R²/(2r) φ̂.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, clamp, drawGraph } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { solenoidA, MU0 } from '../core/physics.js';

const VIEW_R = 0.25; // metres, edge of drawing

export default {
  id: 'sim417solenoidA', title: 'Problem 17 · Vector potential of a solenoid', kicker: 'Worked problem · §4.13',
  sub: 'B is uniform inside the solenoid and zero outside — yet the vector potential A is non-zero everywhere. Stokes’ theorem (flux of B = circulation of A) fixes A from the enclosed flux: it rises linearly inside, and falls as 1/r outside, always circling the axis in the same sense as the current.',
  aspect: 1.62, animate: false, hint: 'Purple ring: A at the probe radius r  ·  blue ⊙: B inside the solenoid only',
  params: [
    { key: 'n', label: 'Turns per metre <span class="sym">n</span>', min: 100, max: 1000, step: 50, value: 400, unit: '/m' },
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 1, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'Rcm', label: 'Solenoid radius <span class="sym">R</span>', min: 2, max: 12, step: 0.5, value: 6, unit: 'cm' },
    { key: 'rcm', label: 'Probe radius <span class="sym">r</span>', min: 0.5, max: 24, step: 0.5, value: 9, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Solenoid windings: current out of page ⊙ (anticlockwise)' },
    { color: COL.b, label: 'B = μ0 n I inside, B = 0 outside' },
    { color: COL.a, label: 'A(r) circles the axis (same sense as the current)' },
  ],
  presets: [
    { label: 'Probe inside (r = 0.5 R)', params: { n: 400, I: 5, Rcm: 6, rcm: 3 } },
    { label: 'Probe at the winding (r = R)', params: { n: 400, I: 5, Rcm: 6, rcm: 6 } },
    { label: 'Probe outside (r = 1.5 R)', params: { n: 400, I: 5, Rcm: 6, rcm: 9 } },
    { label: 'Far outside (r = 4 R)', params: { n: 400, I: 5, Rcm: 6, rcm: 24 } },
    { label: 'Tighter winding (n = 900 /m)', params: { n: 900, I: 5, Rcm: 6, rcm: 9 } },
  ],
  derive(p) {
    const n = Math.round(p.n), I = p.I, R = p.Rcm / 100, r = p.rcm / 100;
    const k = MU0 * n * I;                       // B inside (T)
    const A = solenoidA(n, I, R, r);             // Wb/m
    const inside = r <= R;
    const atEdge = Math.abs(r - R) < 1e-12;
    const B = inside ? k : 0;
    const flux = A * 2 * Math.PI * r;            // = ∮A·dl = enclosed flux
    const fluxCore = k * Math.PI * Math.min(r, R) ** 2; // μ0 n I π r² (r<R) or μ0 n I π R² (r>R)
    return { n, I, R, r, k, A, inside, atEdge, B, flux, fluxCore, ratio: flux / fluxCore, Aedge: k * R / 2, BmT: k * 1e3 };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const Rv = Math.min(leftW * 0.44, H * 0.43);
    const cx = leftW * 0.48, cy = H * 0.52;
    const sc = Rv / VIEW_R;
    const Ra = d.R * sc, Rr = clamp(d.r * sc, 5, Rv * 0.99);

    // inside of solenoid: soft blue tint and ⊙ symbols for B
    circle(ctx, cx, cy, Ra, { fill: 'rgba(37,99,235,.07)', color: 'rgba(37,99,235,0)', stroke: false });
    for (const [fx, fy] of [[-0.45, -0.35], [0.4, -0.4], [-0.4, 0.4], [0.42, 0.38], [0, 0.05], [-0.1, -0.6], [0.6, 0.02]]) {
      const px = cx + fx * Ra, py = cy + fy * Ra;
      if (Math.hypot(px - cx, py - cy) < Ra - 9) currentSymbol(ctx, px, py, 5.4, true, { color: COL.b, width: 1.6 });
    }
    // windings on the rim
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.2)'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(cx, cy, Ra, 0, TAU); ctx.stroke(); ctx.restore();
    circle(ctx, cx, cy, Ra, { color: COL.j, width: 2.2 });
    const nW = 16;
    for (let k = 0; k < nW; k++) { const a = (k / nW) * TAU + 0.1; currentSymbol(ctx, cx + Ra * Math.cos(a), cy - Ra * Math.sin(a), 5.4, true, { color: COL.jDark, width: 1.5 }); }

    // faint A circles
    for (const f of [0.35, 0.7]) {
      if (Math.abs(Rr - f * Rv) < 20) continue;
      circle(ctx, cx, cy, f * Rv, { color: 'rgba(124,58,237,.25)', width: 1.4, dash: [5, 4] });
    }
    // probe A ring
    ctx.save(); ctx.strokeStyle = 'rgba(124,58,237,.18)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke(); ctx.restore();
    circle(ctx, cx, cy, Rr, { color: COL.a, width: 2.8 });
    const alen = clamp(5 + 7 * (d.A / d.Aedge), 6, 15);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + 0.35;
      const px = cx + Rr * Math.cos(a), py = cy - Rr * Math.sin(a);
      const tx = -Math.sin(a), ty = -Math.cos(a);
      arrow(ctx, px - tx * alen * 0.6, py - ty * alen * 0.6, px + tx * alen * 0.6, py + ty * alen * 0.6, { color: COL.aDark, width: 2.4, head: 7.5 });
    }
    // radius line
    const aR = -0.62;
    arrow(ctx, cx, cy, cx + Rr * Math.cos(aR), cy - Rr * Math.sin(aR), { color: COL.ink, width: 1.9, head: 8 });
    text(ctx, `r = ${fmt(d.r * 100, 3)} cm`, cx + Rr * 0.55 * Math.cos(aR) - 6, cy - Rr * 0.55 * Math.sin(aR) + 14, { size: 11.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)' });
    text(ctx, 'R', cx - Ra * 0.74 + 4, cy + Ra * 0.72 + 8, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, bg: 'rgba(255,255,255,.85)' });
    dot(ctx, cx, cy, 3.4, COL.ink2);

    // headlines
    text(ctx, d.atEdge ? 'At the winding (r = R):  A = μ₀ n I R / 2   (continuous)' : d.inside ? 'Inside (r < R):  A = μ₀ n I r / 2   (grows linearly)' : 'Outside (r > R):  A = μ₀ n I R² / 2r   (B = 0, but A ≠ 0)', 14, 24, { size: 11.5, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, `A = ${fmt(d.A, 4)} Wb/m   ·   B = ${d.atEdge ? 'jumps from μ₀nI to 0' : d.inside ? fmt(d.BmT, 4) + ' mT (⊙)' : '0 outside'}`, 14, H - 18, { size: 11, weight: 700, color: COL.aDark, bg: 'rgba(255,255,255,.86)' });
    text(ctx, 'B = 0 outside', cx + Rv * 0.72, cy + Rv * 0.86, { size: 10, weight: 700, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.8)' });

    // ---- right panel ----
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'PROBLEM 17 · STOKES’ THEOREM', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 50;
    text(ctx, `B inside = μ₀nI = ${fmt(d.BmT, 4)} mT,  B outside = 0`, gx + 12, y, { size: 10.8, weight: 700, color: COL.b }); y += 16;
    text(ctx, d.atEdge ? `r = R = ${fmt(d.R * 100, 3)} cm (surface):  flux = μ₀nI πR²` : d.inside ? `r = ${fmt(d.r * 100, 3)} cm < R = ${fmt(d.R * 100, 3)} cm:  flux = μ₀nI πr²` : `r = ${fmt(d.r * 100, 3)} cm > R = ${fmt(d.R * 100, 3)} cm:  flux = μ₀nI πR²`, gx + 12, y, { size: 10, weight: 600, color: COL.muted }); y += 8;

    // graph 1: B(r)
    const g1h = Math.max(84, Math.round((H - 150) * 0.42));
    const gx0 = gx + 6, gwG = gw - 12;
    const Bmax = d.BmT, Rmax = 0.25, RC = d.R;
    drawGraph(ctx, {
      x: gx0, y: y, w: gwG, h: g1h, title: 'B(r)  (mT)', xmin: 0, xmax: Rmax, ymin: 0, ymax: Bmax * 1.28,
      samples: 320, padL: 38, padR: 8, padT: 22, padB: 22,
      xticks: [0, 0.05, 0.10, 0.15, 0.20, 0.25], yticks: [0, Bmax * 0.5, Bmax], xfmt: (v) => (v * 100).toFixed(0), yfmt: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(2)), xlabel: 'r (cm)',
      curves: [{ fn: (r) => (r < RC ? Bmax : 0), color: COL.b, width: 2.5 }],
      vlines: [{ x: RC, label: 'R', color: COL.j, dash: [3, 3] }],
      points: [{ x: clamp(d.r, 0.002, Rmax), y: d.inside ? Bmax : 0, color: COL.e, r: 4 }],
    });
    y += g1h + 6;
    // graph 2: A(r)
    const g2h = Math.max(90, Math.round((H - 150) * 0.46));
    const Amax = d.Aedge * 1e3; // mWb/m
    drawGraph(ctx, {
      x: gx0, y, w: gwG, h: g2h, title: 'A(r)  (mWb/m)', xmin: 0, xmax: Rmax, ymin: 0, ymax: Amax * 1.22,
      samples: 420, padL: 38, padR: 8, padT: 22, padB: 24,
      xticks: [0, 0.05, 0.10, 0.15, 0.20, 0.25], yticks: [0, Amax * 0.5, Amax], xfmt: (v) => (v * 100).toFixed(0), yfmt: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)), xlabel: 'r (cm)',
      curves: [{ fn: (r) => solenoidA(d.n, d.I, RC, r) * 1e3, color: COL.a, width: 2.6 }],
      vlines: [{ x: RC, label: 'R', color: COL.j, dash: [3, 3] }],
      points: [{ x: clamp(d.r, 0.002, Rmax), y: d.A * 1e3, color: COL.e, r: 4.2 }],
    });
    y += g2h + 4;
    text(ctx, `peak at r = R:  A = μ₀nIR/2 = ${fmt(d.Aedge * 1e3, 3)} mWb/m`, gx + 12, Math.min(y + 8, H - 40), { size: 10, weight: 600, color: COL.muted });
    text(ctx, `2πrA = ${fmt(d.flux * 1e6, 4)} µWb = enclosed flux`, gx + 12, Math.min(y + 24, H - 24), { size: 10, weight: 700, color: COL.teal });
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    const leftW = W * 0.60, Rv = Math.min(leftW * 0.44, H * 0.43), cx = leftW * 0.48, cy = H * 0.52;
    const rm = Math.hypot(x - cx, y - cy) / Rv * VIEW_R;
    p.rcm = Math.round(clamp(rm * 100, 0.5, 24) * 2) / 2;
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    return [
      { label: 'B inside = μ₀ n I', value: fmt(d.BmT, 4), unit: 'mT', color: COL.b },
      { label: 'Probe radius r', value: fmt(d.r * 100, 3), unit: 'cm', color: COL.ink2 },
      { label: 'Region', value: d.atEdge ? 'at the winding surface (r = R)' : d.inside ? 'inside the solenoid (r < R)' : 'outside the solenoid (r > R)', color: d.inside ? COL.b : COL.aDark },
      { label: 'A_φ(r)', value: fmt(d.A, 4), unit: 'Wb/m', color: COL.a },
      { label: 'Circulation ∮A·dl = 2πrA', value: fmt(d.flux, 4), unit: 'Wb', color: COL.teal },
      { label: 'Enclosed flux (μ₀nIπr² or μ₀nIπR²)', value: fmt(d.fluxCore, 4), unit: 'Wb', color: COL.j },
      { label: 'Ratio circulation / flux', value: fmt(d.ratio, 4), color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Stokes’ theorem (Problem 17)', tex: String.raw`\int \vB\cdot d\vda=\oint \vA\cdot d\vdl=A\,(2\pi r)` },
    { tag: 'Inside the solenoid (r < R): flux = B π r²', tex: String.raw`\mu_0 n I\,\pi r^2=A\,2\pi r\quad\Longrightarrow\quad \vA=\frac{\mu_0 n I\,r}{2}\,\aphi` },
    { tag: 'Outside the solenoid (r > R): only the core flux πR² threads the loop', tex: String.raw`\mu_0 n I\,\pi R^2=A\,2\pi r\quad\Longrightarrow\quad \vA=\frac{\mu_0 n I\,R^2}{2r}\,\aphi` },
    { tag: 'At the chosen probe radius — inside the solenoid', tex: d.inside
        ? String.raw`A=\frac{(4\pi\times10^{-7})(${texNum(d.n, 4)})(${texNum(p.I, 3)})(${texNum(d.r, 3)})}{2}=${texNum(d.A, 3)}\ \text{Wb/m}`
        : String.raw`A=\frac{(4\pi\times10^{-7})(${texNum(d.n, 4)})(${texNum(p.I, 3)})(${texNum(d.R, 3)})^2}{2(${texNum(d.r, 3)})}=${texNum(d.A, 3)}\ \text{Wb/m}` },
  ],
  steps: [
    { title: 'Why not integrate directly? Use Stokes’ theorem', params: { n: 400, I: 5, Rcm: 6, rcm: 3 },
      text: 'The integral formula \\(\\vA=\\frac{\\mu_0I}{4\\pi}\\int d\\vdl\'/|\\vr-\\vr\'|\\) is awkward for an infinite solenoid (the current extends to infinity). Instead use \\(\\int\\vB\\cdot d\\vda=\\oint\\vA\\cdot d\\vdl\\): the flux of B through a circular loop of radius \\(r\\) equals \\(A\\) times its circumference \\(2\\pi r\\). By symmetry \\(\\vA=A_\\phi(r)\\hat{\\boldsymbol{\\phi}}\\) circles the axis.' },
    { title: 'Inside the solenoid: A grows linearly', params: { n: 400, I: 5, Rcm: 6, rcm: 3 },
      text: 'For a loop inside the windings \\((r<R\\)): the field is uniform, \\(B=\\mu_0nI\\), so the flux is \\(\\mu_0nI\\,\\pi r^2\\). Setting \\(A\\cdot2\\pi r=\\mu_0nI\\pi r^2\\) gives \\(A=\\tfrac12\\mu_0nIr\\). At \\(r=3\\) cm (half the 6 cm radius): \\(A=3.77\\times10^{-5}\\) Wb/m. The purple ring grows with \\(r\\), and \\(A=0\\) on the axis.' },
    { title: 'Outside: 1/r even though B = 0', params: { n: 400, I: 5, Rcm: 6, rcm: 9 },
      text: 'Now the loop lies outside the solenoid \\((r>R\\)): the field there is zero, but the flux of the core \\(\\mu_0nI\\,\\pi R^2\\) still threads the loop. So \\(A\\cdot2\\pi r=\\mu_0nI\\pi R^2\\) and \\(A=\\mu_0nIR^2/2r\\) — the field B is zero, yet A is not. At \\(r=9\\) cm: \\(A=5.03\\times10^{-5}\\) Wb/m. This is a gauge-invariant physical effect (the Aharonov–Bohm phase) and the reason the lecture warns that \\(\\vA\\) is not merely a mathematical convenience.' },
    { title: 'At the winding: A is continuous and peaks', params: { n: 400, I: 5, Rcm: 6, rcm: 6 },
      text: 'At \\(r=R\\) both formulas give \\(A=\\mu_0nIR/2=7.54\\times10^{-5}\\) Wb/m: A joins smoothly, as the graph shows. Its slope does not: \\(B=(1/r)\\partial(rA)/\\partial r\\) jumps from \\(\\mu_0nI\\) inside to 0 outside because the surface current sheet on the windings is a genuine discontinuity of B. Move the probe just inside and just outside R to see the point jump between the two blue levels.' },
  ],
  quiz: [
    { q: 'Outside an ideal infinite solenoid the magnetic field is zero. The vector potential there is', options: ['Also zero', 'Non-zero and proportional to 1/r, circling the axis', 'Constant and pointing along z', 'Proportional to r'], answer: 1, explain: 'A·2πr = enclosed flux = μ0nI πR², which is fixed for any loop outside. Hence A = μ0nIR²/2r, falling as 1/r.' },
    { q: 'Inside the solenoid (r < R) the vector potential magnitude is', options: ['Constant, μ0nIR/2', 'Zero', 'Proportional to r: μ0nIr/2', 'Proportional to r²'], answer: 2, explain: 'Flux through a radius-r loop is μ0nI πr² = A·2πr, so A = μ0nIr/2 — linear in r and zero on the axis.' },
    { q: 'At r = R (on the windings), the vector potential A is', options: ['Discontinuous: it jumps to zero', 'Continuous, with magnitude μ0nIR/2', 'Infinite', 'Zero, because B is discontinuous'], answer: 1, explain: 'A is continuous at r = R with value μ0nIR/2. Its derivative (which gives B) is discontinuous because B jumps from μ0nI to 0.' },
  ],
};
