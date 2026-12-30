// Problem 7 (§4.8) — circular loop on its axis: B(z) = μ0 I R² / [2(R²+z²)^{3/2}], centre value and 1/z³ far field.
import { COL, bg, text, arrow, dot, FONT, TAU, panel, drawGraph, clamp } from '../core/draw.js';
import { defaultOrbit, projector, axes3, arrow3, line3, label3, circle3 } from '../core/orbit.js';
import { fmt, texNum, autoUnit } from '../core/vec.js';
import { fieldLoopAxis, MU0 } from '../core/physics.js';

export default {
  id: 'sim48prob7', title: 'Problem 7 · Field on the axis of a circular loop', kicker: 'Worked problem · §4.8',
  sub: 'A loop of radius R carries current I. On the axis the horizontal components from opposite elements cancel and the axial components add. Drag the 3-D view; move the field point along the axis and watch B(z) rise to a peak at z = 0 and fall off.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.95, 0.30, 1), hint: 'Drag to rotate · scroll to zoom · double-click to reset',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'R', label: 'Loop radius <span class="sym">R</span>', min: 0.02, max: 0.2, step: 0.005, value: 0.08, fmt: (v) => `${(v * 100).toFixed(1)} cm` },
    { key: 'zeta', label: 'Axial distance <span class="sym">z / R</span>', min: 0, max: 6, step: 0.05, value: 0.8, fmt: (v) => `${v.toFixed(2)} R` },
  ],
  legend: [
    { color: COL.j, label: 'Loop current (counter-clockwise from +z)' },
    { color: COL.b, label: 'Axis and B(z) ẑ' },
    { color: COL.e, label: 'Field point on the axis' },
  ],
  presets: [
    { label: 'At the centre (z = 0)', params: { I: 5, R: 0.08, zeta: 0 } },
    { label: 'One radius above the centre', params: { I: 5, R: 0.08, zeta: 1 } },
    { label: 'Far field (z = 5R)', params: { I: 5, R: 0.08, zeta: 5 } },
    { label: 'Small loop (R = 3 cm)', params: { I: 5, R: 0.03, zeta: 1.5 } },
  ],
  derive: (p) => {
    const z = p.zeta * p.R;
    const B = fieldLoopAxis(p.I, p.R, z);
    const B0 = fieldLoopAxis(p.I, p.R, 0);
    return { z, B, B0, ratio: B / B0 };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage with a faint measuring grid.
    const paper = ctx.createLinearGradient(0, 0, W, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f1eee5');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.04)'; ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 16; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();

    const gw = W * 0.44, gl = W - gw - 14;
    const cx = gl * 0.50, cy = H * 0.53;
    const scale = Math.min(gl * 0.28, H * 0.34) / Math.max(p.R * 1.25, p.zeta * p.R * 1.02, 0.03);
    const pr = projector(s.orbit, cx, cy, scale);
    // soft light pool behind the loop
    const pool = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.min(gl, H) * 0.46);
    pool.addColorStop(0, 'rgba(28,97,90,.085)'); pool.addColorStop(1, 'rgba(28,97,90,0)');
    ctx.fillStyle = pool; ctx.fillRect(0, 0, gl + 4, H);

    // translucent plane of the loop
    const loopPts = [];
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU; loopPts.push(pr.p([p.R * Math.cos(a), p.R * Math.sin(a), 0])); }
    ctx.save(); ctx.beginPath(); loopPts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
    const planeG = ctx.createLinearGradient(cx - 120, cy - 60, cx + 120, cy + 60);
    planeG.addColorStop(0, 'rgba(28,97,90,.10)'); planeG.addColorStop(1, 'rgba(28,97,90,.025)');
    ctx.fillStyle = planeG; ctx.fill(); ctx.restore();

    // loop (xy plane, radius R) with layered halo and specular highlight
    circle3(ctx, pr, [0, 0, 0], p.R, 'xy', { color: 'rgba(22,163,74,.11)', width: 14, n: 96 });
    circle3(ctx, pr, [0, 0, 0], p.R, 'xy', { color: 'rgba(22,163,74,.18)', width: 7.5, n: 96 });
    const loopG = ctx.createLinearGradient(cx - 120, cy - 40, cx + 120, cy + 40);
    loopG.addColorStop(0, '#15803d'); loopG.addColorStop(.5, '#1f9d55'); loopG.addColorStop(1, '#166534');
    circle3(ctx, pr, [0, 0, 0], p.R, 'xy', { color: loopG, width: 3.4, n: 96 });
    // current direction arrowheads: counter-clockwise seen from +z, tangent = (-sinφ, cosφ, 0)
    for (let k = 0; k < 8; k++) {
      const ph = (k / 8) * TAU + 0.12, ph2 = ph + 0.22;
      const a = [p.R * Math.cos(ph), p.R * Math.sin(ph), 0], b = [p.R * Math.cos(ph2), p.R * Math.sin(ph2), 0];
      arrow3(ctx, pr, a, b, { color: '#f2fff6', width: 2.1, head: 7.5 });
    }
    // markers for the two opposite elements used in the construction
    for (const sg of [1, -1]) { const md = pr.p([sg * p.R, 0, 0]); dot(ctx, md[0], md[1], 3.4, '#14532d', { ring: '#fbf9f3', ringW: 1.3 }); }

    // axis with a small arrow head and z/R ticks
    const Lb = 0.62 * p.R * clamp(d.B / d.B0, 0.08, 1) + 0.16 * p.R;
    const zmax = Math.max(p.zeta * p.R + Lb * 1.35, p.zeta * p.R * 1.12, p.R * 0.9);
    line3(ctx, pr, [0, 0, -zmax * 0.35], [0, 0, zmax * 1.04], { color: 'rgba(37,99,235,.55)', width: 1.7, dash: [6, 5] });
    arrow3(ctx, pr, [0, 0, zmax * 0.92], [0, 0, zmax * 1.09], { color: COL.b, width: 1.8, head: 6.5 });
    label3(ctx, pr, [0, 0, zmax * 1.09], 'z', { color: COL.bDark, size: 13.5, italic: true, family: FONT.serif, weight: 800, dx: 13, dy: -1, bg: 'rgba(251,249,243,.85)', bgStroke: false });
    for (let k = 1; k <= Math.min(6, Math.floor(zmax / p.R + 0.01)); k++) {
      line3(ctx, pr, [-p.R * 0.065, 0, k * p.R], [p.R * 0.065, 0, k * p.R], { color: 'rgba(37,99,235,.55)', width: 1.3 });
      label3(ctx, pr, [0, 0, k * p.R], k + 'R', { color: COL.muted, size: 10, weight: 600, dx: 17, dy: 0 });
    }
    // radius R arrow
    arrow3(ctx, pr, [0, 0, 0], [p.R * 0.707, p.R * 0.707, 0], { color: COL.ink2, width: 1.7, head: 6.5, alpha: 0.88 });
    label3(ctx, pr, [p.R * 0.42, p.R * 0.42, 0], 'R', { color: COL.ink, size: 13, italic: true, family: FONT.serif, weight: 800, bg: 'rgba(251,249,243,.9)', dx: 10, dy: -9 });

    // construction lines from P to two opposite elements
    const P3 = [0, 0, d.z];
    for (const sg of [1, -1]) {
      line3(ctx, pr, P3, [sg * p.R, 0, 0], { color: 'rgba(168,69,40,.62)', width: 1.4, dash: [4, 3] });
    }
    // field point P
    const Pp = pr.p(P3);
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.55)'; ctx.shadowBlur = 14; dot(ctx, Pp[0], Pp[1], 6.5, COL.e, { ring: '#fbf9f3', ringW: 2 }); ctx.restore();
    text(ctx, 'P', Pp[0] - 15, Pp[1] + 14, { size: 12.5, weight: 800, italic: true, family: FONT.serif, color: COL.ink, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: 'rgba(16,35,29,.12)' });

    // B arrow (always +z for CCW current): length scaled with B/B0 but at least small visible
    arrow3(ctx, pr, P3, [0, 0, d.z + Lb], { color: 'rgba(37,99,235,.2)', width: 9.5, head: 13, alpha: 0.75 });
    arrow3(ctx, pr, P3, [0, 0, d.z + Lb], { color: COL.b, width: 3.3, head: 10 });
    label3(ctx, pr, [0, 0, d.z + Lb], 'B(z)', { color: COL.bDark, size: 13, italic: true, family: FONT.serif, weight: 800, dx: 15, dy: -2, bg: 'rgba(251,249,243,.9)', bgStroke: 'rgba(37,99,235,.18)' });

    // axes triad in the lower-left corner
    axes3(ctx, projector(s.orbit, 54, H - 58, 26), { len: 1, alpha: 0.85 });
    text(ctx, 'drag to orbit', 86, H - 22, { size: 10, weight: 600, color: COL.faint });

    // readout card
    panel(ctx, 12, 12, 238, 66, { fill: 'rgba(255,253,248,.95)', stroke: 'rgba(16,35,29,.12)', r: 11 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, 23); ctx.lineTo(22, 42); ctx.stroke(); ctx.restore();
    text(ctx, 'ON-AXIS FIELD  B(z)', 32, 25, { size: 10, weight: 800, color: '#6b7a74' });
    text(ctx, `${fmt(d.B * 1e6, 4)} µT`, 32, 45, { size: 16, weight: 800, color: COL.bDark });
    const pct = (100 * d.ratio).toFixed(1) + ' % of B₀';
    text(ctx, pct, 236, 45, { size: 10.5, weight: 800, color: '#1c615a', align: 'right' });
    text(ctx, `B₀ = μ₀I/2R = ${fmt(d.B0 * 1e6, 4)} µT at z = 0`, 32, 63, { size: 10.2, weight: 600, color: '#51625c' });

    // ---------- right: graph B(z)/B0 ----------
    const graphY = 14, graphH = H * 0.58;
    const gx = gl + 6;
    drawGraph(ctx, {
      x: gx, y: graphY, w: gw - 8, h: graphH, title: 'B(z) / B₀ along the axis', xmin: 0, xmax: 6, ymin: 0, ymax: 1.08, xlabel: 'z / R', ylabel: 'B / B₀', padL: 42, padB: 26, padT: 22, samples: 220,
      curves: [
        { fn: (u) => 1 / (1 + u * u) ** 1.5, color: COL.b, width: 2.8 },
        { fn: (u) => (u >= 2 ? 1 / (u * u * u) : NaN), color: 'rgba(147,161,184,.9)', width: 1.7, dash: [5, 4] },
      ],
      points: [{ x: p.zeta, y: d.ratio, color: COL.e }],
      vlines: [{ x: p.zeta, color: 'rgba(249,115,22,.55)' }],
    });

    // formula and interpretation card under the graph
    const cardY = graphY + graphH + 9, cardH = H - 14 - cardY;
    panel(ctx, gx, cardY, gw - 8, cardH, { fill: 'rgba(255,253,248,.95)', stroke: 'rgba(16,35,29,.12)', r: 11 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx + 10, cardY + 12); ctx.lineTo(gx + 10, cardY + 30); ctx.stroke(); ctx.restore();
    text(ctx, 'B(z) = μ₀ I R² / [2(R² + z²) · √(R² + z²)]', gx + 20, cardY + 21, { size: 11.4, weight: 800, color: '#10231d' });
    // curve key
    ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx + 20, cardY + 45); ctx.lineTo(gx + 44, cardY + 45); ctx.stroke(); ctx.restore();
    text(ctx, 'exact axial field', gx + 50, cardY + 45, { size: 10, weight: 600, color: '#51625c' });
    ctx.save(); ctx.strokeStyle = 'rgba(147,161,184,.95)'; ctx.lineWidth = 1.7; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(gx + 142, cardY + 45); ctx.lineTo(gx + 166, cardY + 45); ctx.stroke(); ctx.restore();
    text(ctx, 'dipole approx.', gx + 172, cardY + 45, { size: 10, weight: 600, color: '#51625c' });
    text(ctx, `At z = 0:  B₀ = μ₀ I / 2R = ${fmt(d.B0 * 1e6, 4)} µT  (peak)`, gx + 20, cardY + 69, { size: 10.3, weight: 700, color: '#10231d' });
    text(ctx, 'Far away (z ≳ 2R):  B ≈ μ₀ I R² / 2z³  →  the dashed curve', gx + 20, cardY + 91, { size: 10.2, weight: 600, color: '#51625c' });
    text(ctx, `Probe at z = ${p.zeta.toFixed(2)} R:  B = ${fmt(d.B * 1e6, 4)} µT  (${pct})`, gx + 20, cardY + 113, { size: 10.2, weight: 700, color: '#a84528' });
  },
  readouts(p, d) {
    const u = autoUnit(d.B, 'T');
    return [
      { label: 'Distance on axis z', value: fmt(d.z * 100, 3), unit: 'cm', color: COL.e },
      { label: 'Field on axis B(z)', value: fmt(d.B * u.k, 4), unit: u.label + ', +z', color: COL.b },
      { label: 'Centre field B₀ = μ₀I/2R', value: fmt(d.B0 * 1e6, 4), unit: 'µT', color: COL.ink2 },
      { label: 'Ratio B(z) / B₀ = (1 + (z/R)²)^(−3/2)', value: fmt(d.ratio, 4), color: COL.teal },
      { label: 'z / R', value: p.zeta.toFixed(2), color: COL.muted },
      { label: 'Far-field dipole approx. μ₀ I R² / 2z³ (z ≥ 2R)', value: p.zeta >= 2 ? fmt((MU0 * p.I * p.R * p.R) / (2 * d.z ** 3) * 1e6, 4) : '—', unit: p.zeta >= 2 ? 'µT' : '', color: COL.faint },
    ];
  },
  equations: (p, d) => [
    { tag: 'Biot–Savart on the axis (horizontal components cancel)', tex: String.raw`dB_z=\frac{\mu_0 I}{4\pi}\frac{dl\,\sin90^\circ}{r^2}\cos\theta,\qquad r=\sqrt{R^2+z^2},\qquad \cos\theta=\frac{R}{r}` },
    { tag: 'Integrate around the loop (∮ dl = 2πR)', tex: String.raw`B=\frac{\mu_0 I}{4\pi}\frac{R}{r^3}(2\pi R)=\frac{\mu_0 I R^2}{2\left(R^2+z^2\right)^{3/2}}=${texNum(d.B, 3)}\ \text{T}` },
    { tag: 'At the centre z = 0 (Problem 7 result)', tex: String.raw`B_0=\frac{\mu_0 I}{2R}=${texNum(d.B0, 3)}\ \text{T},\qquad \frac{B(z)}{B_0}=\frac{1}{\left(1+(z/R)^2\right)^{3/2}}=${texNum(d.ratio, 3)}` },
    { tag: 'Far field z ≫ R: a magnetic dipole', tex: String.raw`B\approx\frac{\mu_0 I R^2}{2z^3}=\frac{\mu_0 m}{2\pi z^3}\qquad(m=I\pi R^2)` },
  ],
  steps: [
    { title: 'Cancel horizontal, add vertical', params: { I: 5, R: 0.08, zeta: 0.8 },
      text: 'Take two opposite elements of the loop (red lines). Each produces \\(d\\vB\\) perpendicular to its own \\(\\vr\\). Their horizontal (radial) parts point in opposite directions and cancel; their \\(z\\)-components both point along \\(+\\hat{\\mathbf{z}}\\) and add. Only the cosine factor \\(\\cos\\theta=R/r\\) survives.' },
    { title: 'Do the integral', params: { I: 5, R: 0.08, zeta: 0.8 },
      text: 'Every element has the same \\(r=\\sqrt{R^2+z^2}\\) and the same \\(\\cos\\theta=R/r\\), so \\(\\oint dl=2\\pi R\\) is all that remains: \\(B=\\mu_0 I R^2/2(R^2+z^2)^{3/2}\\). At \\(z=0.8R\\) this is 47.6 % of the centre value.' },
    { title: 'At the centre: B₀ = μ₀I/2R', params: { I: 5, R: 0.08, zeta: 0 },
      text: 'Put \\(z=0\\): \\(B_0=\\mu_0 I/2R\\). With 5 A and 8 cm this is 39.3 µT. The field is perpendicular to the plane of the loop, in the sense given by the right-hand rule (fingers follow I, thumb points along B) — here counter-clockwise seen from \\(+z\\) gives \\(+\\hat{\\mathbf{z}}\\).' },
    { title: 'Far away it becomes a dipole', params: { I: 5, R: 0.08, zeta: 5 },
      text: 'For \\(z\\gg R\\), \\((R^2+z^2)^{3/2}\\approx z^3\\), so \\(B\\approx\\mu_0 I R^2/2z^3=\\mu_0 m/2\\pi z^3\\) with \\(m=I\\pi R^2\\). The dashed curve on the graph is this dipole approximation: it is indistinguishable from the exact curve by \\(z=5R\\). Compare with the bar magnet of §4.1 and the dipole term of §4.14.' },
    { title: 'Shrink the loop: B₀ grows as 1/R', params: { I: 5, R: 0.03, zeta: 1.5 },
      text: 'Reducing \\(R\\) at fixed \\(I\\) raises the field at the centre (\\(B_0\\propto1/R\\)), but the dipole moment \\(m=I\\pi R^2\\) drops rapidly — far away a small loop is a weaker source. Near a small loop you are close to the wire; far away you only see its dipole moment.' },
  ],
  quiz: [
    { q: 'The magnetic field at the centre of a circular loop of radius R carrying current I is',
      options: ['μ₀I/(2R)', 'μ₀I/(2πR)', 'μ₀I/(4R)', 'μ₀I R²/2'], answer: 0,
      explain: 'B = μ0 I R²/[2(R²+z²)^{3/2}] at z = 0 gives B₀ = μ0 I/(2R).' },
    { q: 'On the axis of a circular loop, the field at z = R is what fraction of its value at the centre?',
      options: ['1/2', '1/4', '1/(2√2) ≈ 0.354', '1/8'], answer: 2,
      explain: 'B(R)/B₀ = (1 + 1²)^(−3/2) = 1/(2√2) ≈ 0.354.' },
    { q: 'Very far from a current loop (z ≫ R), the axial field falls off as',
      options: ['1/z', '1/z²', '1/z³', '1/z⁴'], answer: 2,
      explain: 'B ≈ μ0 I R²/(2z³) = μ0 m/(2πz³): the dipole field. This 1/z³ behaviour is the multipole expansion’s leading term (§4.14).' },
  ],
};

