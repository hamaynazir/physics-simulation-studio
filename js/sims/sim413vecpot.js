// Problems 13 & 14 (§4.13) — vector potential of a finite straight wire segment.
//  P13: wire along x from x1 to x2, P at (0,0,z):  A_x = μ0 I/4π ln[(x2+√(x2²+z²)) / (x1+√(x1²+z²))]
//  P14: wire along z from z1 to z2, P at distance ρ: A_z = μ0 I/4π ln[(z2+√(z2²+ρ²)) / (z1+√(z1²+ρ²))]
import { COL, bg, text, arrow, dot, FONT, panel, clamp, rr } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { defaultOrbit, projector, arrow3, line3, label3, axes3 } from '../core/orbit.js';
import { AsegmentX, AsegmentZ, fieldStraightSegment, MU0 } from '../core/physics.js';

const K = MU0 / (4 * Math.PI);

export default {
  id: 'sim413vecpot', title: 'Problems 13 & 14 · Vector potential of a straight segment', kicker: 'Worked problem · §4.13',
  sub: 'The vector potential of a wire element points along the current: dA = μ0 I dl / 4π r. For a straight segment only one Cartesian component survives, and summing the elements gives a logarithm. Rotate the 3-D view by dragging.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.9, 0.42, 1), hint: 'Drag to rotate the 3-D view  ·  scroll to zoom  ·  double-click to reset',
  params: [
    { key: 'mode', label: 'Problem', type: 'seg', value: 'x', options: [{ value: 'x', label: '13 · wire along x' }, { value: 'z', label: '14 · wire along z' }] },
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'p1', label: 'Lower end <span class="sym">x₁</span> (or <span class="sym">z₁</span>)', min: -0.8, max: 0.6, step: 0.02, value: -0.3, unit: 'm' },
    { key: 'p2', label: 'Upper end <span class="sym">x₂</span> (or <span class="sym">z₂</span>)', min: 0.1, max: 1.2, step: 0.02, value: 0.5, unit: 'm' },
    { key: 'dist', label: 'Distance <span class="sym">z</span> (P13) or <span class="sym">ρ</span> (P14) of P', min: 0.05, max: 0.8, step: 0.01, value: 0.2, unit: 'm' },
  ],
  legend: [
    { color: COL.j, label: 'Wire segment carrying current I' },
    { color: COL.a, label: 'Vector potential A at P (parallel to the wire)' },
    { color: COL.e, label: 'Sample source point and the distance to P' },
    { color: COL.b, label: 'Magnetic field B at P (perpendicular to the wire and to P)' },
  ],
  presets: [
    { label: 'P13 · reference segment (x₁=−0.3, x₂=0.5, z=0.2)', params: { mode: 'x', I: 5, p1: -0.3, p2: 0.5, dist: 0.2 } },
    { label: 'P13 · symmetric segment (x₁=−0.4, x₂=0.4)', params: { mode: 'x', I: 5, p1: -0.4, p2: 0.4, dist: 0.2 } },
    { label: 'P13 · far from the wire (z = 0.6 m)', params: { mode: 'x', I: 5, p1: -0.3, p2: 0.5, dist: 0.6 } },
    { label: 'P13 · very close (z = 0.05 m): A grows like ln', params: { mode: 'x', I: 5, p1: -0.3, p2: 0.5, dist: 0.05 } },
    { label: 'P14 · wire along z (z₁=−0.3, z₂=0.5, ρ=0.2)', params: { mode: 'z', I: 5, p1: -0.3, p2: 0.5, dist: 0.2 } },
    { label: 'P14 · long segment (z₁=−0.8, z₂=1.2)', params: { mode: 'z', I: 5, p1: -0.8, p2: 1.2, dist: 0.3 } },
  ],
  derive(p) {
    const I = p.I, p1 = p.p1, p2 = p.p2, dist = p.dist;
    const A = p.mode === 'x' ? AsegmentX(I, p1, p2, dist) : AsegmentZ(I, p1, p2, dist);
    // numerical midpoint integration of μ0 I/4π ∫ dt / √(t² + d²)
    const N = 2000, dt = (p2 - p1) / N;
    let sum = 0;
    for (let i = 0; i < N; i++) { const t = p1 + (i + 0.5) * dt; sum += dt / Math.hypot(t, dist); }
    const Anum = K * I * sum;
    const root1 = Math.hypot(p1, dist), root2 = Math.hypot(p2, dist);
    const numArg = p2 + root2, denArg = p1 + root1;
    const t1 = Math.atan2(p1, dist), t2 = Math.atan2(p2, dist);
    const Bsigned = fieldStraightSegment(I, dist, t1, t2);
    const sign = Bsigned >= 0 ? 1 : -1;
    // Current +x (or +z): B = current direction × separation. Reverse the wire and B flips.
    const Bdir = p.mode === 'x' ? [0, -sign, 0] : [0, sign, 0];
    return { mode: p.mode, I, p1, p2, dist, A, Anum, root1, root2, numArg, denArg, B: Math.abs(Bsigned), Bsigned, Bdir, ratio: Anum / A, t1, t2 };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    // Warm drafting-paper stage with a faint measuring grid.
    const paper = ctx.createLinearGradient(0, 0, W, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f1eee5');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.04)'; ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 16; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();

    const leftW = W * 0.60;
    const isX = d.mode === 'x';
    // Fit the diagram to the left stage, with a larger default view than before.
    const span = 2 * Math.max(Math.abs(d.p1), Math.abs(d.p2), d.dist, 0.35);
    const sc = Math.min((leftW * 0.86) / span, (H * 0.72) / span);
    const cx = leftW * 0.43, cy = H * (isX ? 0.58 : 0.62);
    const pr = projector(s.orbit, cx, cy, sc);

    // Soft light pool behind the 3-D construction.
    const pool = ctx.createRadialGradient(cx, cy - H * 0.06, 8, cx, cy - H * 0.06, 178);
    pool.addColorStop(0, 'rgba(124,58,237,.075)'); pool.addColorStop(.6, 'rgba(28,97,90,.045)'); pool.addColorStop(1, 'rgba(28,97,90,0)');
    ctx.fillStyle = pool; ctx.fillRect(0, 0, leftW, H);

    // wire endpoints in world coordinates
    const A0 = isX ? [d.p1, 0, 0] : [0, 0, d.p1];
    const B0 = isX ? [d.p2, 0, 0] : [0, 0, d.p2];
    const Ppos = isX ? [0, 0, d.dist] : [d.dist, 0, 0];
    const onWire = (t) => (isX ? [t, 0, 0] : [0, 0, t]);

    // dashed lines from sample source points to P
    const mid = d.p1 + (d.p2 - d.p1) * 0.5;
    for (const f of [0.16, 0.36, 0.64, 0.84]) {
      const t = d.p1 + (d.p2 - d.p1) * f;
      line3(ctx, pr, onWire(t), Ppos, { color: 'rgba(124,58,237,.24)', width: 1.25, dash: [4, 4] });
      const q = pr.p(onWire(t)); dot(ctx, q[0], q[1], 2.8, '#1c615a', { ring: '#fbf9f3', ringW: 1 });
    }

    // wire (layered halo, main stroke, specular highlight)
    const a = pr.p(A0), b = pr.p(B0);
    const wireLine = (color, width) => { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore(); };
    ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.35)'; ctx.shadowBlur = 12; wireLine('rgba(22,163,74,.15)', 15); ctx.restore();
    wireLine('rgba(22,163,74,.2)', 8.5);
    wireLine('#15803d', 4.8);
    wireLine('rgba(242,255,246,.6)', 1.3);
    // current arrows along the wire (pale heads sit clearly on the green wire)
    for (const f of [0.27, 0.73]) {
      const t = d.p1 + (d.p2 - d.p1) * f, dt = (d.p2 - d.p1) * 0.055;
      arrow3(ctx, pr, onWire(t - dt), onWire(t + dt), { color: '#f2fff6', width: 2.4, head: 9 });
    }
    // I label on the wire, offset along the projected normal
    const wx = b[0] - a[0], wy = b[1] - a[1], wl = Math.hypot(wx, wy) || 1;
    const Ilx = a[0] + wx * 0.68 + (-wy / wl) * 19, Ily = a[1] + wy * 0.68 + (wx / wl) * 19;
    text(ctx, 'I', Ilx, Ily, { size: 14.5, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: 'rgba(22,163,74,.2)' });

    // orange sample element at the midpoint
    const Em = pr.p(onWire(mid));
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.55)'; ctx.shadowBlur = 11; dot(ctx, Em[0], Em[1], 5.8, COL.e, { ring: '#fbf9f3', ringW: 1.9 }); ctx.restore();

    // dashed perpendicular from the origin (foot at the wire) to P
    line3(ctx, pr, [0, 0, 0], Ppos, { color: 'rgba(16,35,29,.72)', width: 1.8, dash: [6, 4] });
    const q0 = pr.p([0, 0, 0]);
    dot(ctx, q0[0], q0[1], 3.1, COL.ink, { ring: '#fbf9f3', ringW: 1.4 });
    const pMidD = pr.p(isX ? [0, 0, d.dist * 0.5] : [d.dist * 0.5, 0, 0]);
    text(ctx, isX ? `z = ${fmt(d.dist, 3)} m` : `ρ = ${fmt(d.dist, 3)} m`, pMidD[0] + 11, pMidD[1] + 13, { size: 11.2, weight: 700, color: '#10231d', bg: 'rgba(251,249,243,.92)', bgStroke: 'rgba(16,35,29,.1)' });

    // B at P (perpendicular to the wire and to the displacement)
    const pP = pr.p(Ppos);
    const bLen = 0.18 + 0.06 * clamp(Math.log10(1 + d.B * 1e6), 0.5, 2.5);
    const Btip = [Ppos[0] + d.Bdir[0] * bLen, Ppos[1] + d.Bdir[1] * bLen, Ppos[2] + d.Bdir[2] * bLen];
    arrow3(ctx, pr, Ppos, Btip, { color: 'rgba(37,99,235,.18)', width: 9, head: 12 });
    arrow3(ctx, pr, Ppos, Btip, { color: COL.b, width: 2.7, head: 9 });
    const pB = pr.p(atOr(Ppos, Btip, 1.17));
    text(ctx, 'B', pB[0], pB[1], { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.bDark, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: 'rgba(37,99,235,.22)' });

    // A at P (parallel to the wire; direction follows the sign)
    const LA = clamp(0.09 + 0.28 * Math.min(1, Math.abs(d.A) / (4 * K * d.I)), 0.09, 0.36) * Math.sign(d.A || 1);
    const Atip = isX ? [Ppos[0] + LA, 0, Ppos[2]] : [Ppos[0], 0, Ppos[2] + LA];
    arrow3(ctx, pr, Ppos, Atip, { color: 'rgba(124,58,237,.18)', width: 9.5, head: 13 });
    arrow3(ctx, pr, Ppos, Atip, { color: COL.a, width: 3.2, head: 10.5 });
    const pAt = pr.p(atOr(Ppos, Atip, 1.24));
    text(ctx, isX ? 'A = Aₓ x̂' : 'A = A_z ẑ', pAt[0], pAt[1], { size: 12.2, weight: 800, color: COL.aDark, align: 'center', bg: 'rgba(251,249,243,.93)', bgStroke: 'rgba(124,58,237,.2)' });

    // P marker and label
    ctx.save(); ctx.shadowColor = 'rgba(13,27,54,.35)'; ctx.shadowBlur = 11; dot(ctx, pP[0], pP[1], 6.3, COL.ink, { ring: '#fbf9f3', ringW: 2.2 }); ctx.restore();
    text(ctx, 'P', pP[0] + 15, pP[1] - 13, { size: 14.5, weight: 800, italic: true, family: FONT.serif, color: COL.ink, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: 'rgba(16,35,29,.12)' });

    // endpoint labels
    label3(ctx, pr, A0, isX ? 'x₁' : 'z₁', { dx: -15, dy: 14, size: 13, italic: true, family: FONT.serif, color: COL.jDark, weight: 700, bg: 'rgba(251,249,243,.88)' });
    label3(ctx, pr, B0, isX ? 'x₂' : 'z₂', { dx: 15, dy: 9, size: 13, italic: true, family: FONT.serif, color: COL.jDark, weight: 700, bg: 'rgba(251,249,243,.88)' });

    // small orientation triad, kept in the corner
    axes3(ctx, projector(s.orbit, 38, H - 46, 24), { len: 1, alpha: 0.85 });

    // headline card
    panel(ctx, 14, 10, 384, 31, { fill: 'rgba(255,253,248,.95)', stroke: 'rgba(16,35,29,.12)', r: 10 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 18); ctx.lineTo(23, 33); ctx.stroke(); ctx.restore();
    text(ctx, isX ? 'Problem 13 · wire along x, P on the z-axis at (0, 0, z)' : 'Problem 14 · wire along z, P at distance ρ from the axis', 33, 25.5, { size: 11.4, weight: 800, color: '#10231d' });

    // compact legend chip row
    const chip = (x, w, col, label) => {
      panel(ctx, x, H - 34, w, 22, { fill: 'rgba(255,253,248,.93)', stroke: 'rgba(16,35,29,.12)', r: 11 });
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 10, H - 23); ctx.lineTo(x + 25, H - 23); ctx.stroke(); ctx.restore();
      text(ctx, label, x + 31, H - 22.5, { size: 10, weight: 700, color: '#10231d' });
    };
    chip(82, 86, COL.j, 'wire + I');
    chip(174, 118, COL.a, 'A at P ∥ wire');
    chip(298, 86, COL.b, 'B at P');

    // ---- right panel ----
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,253,248,.96)', stroke: 'rgba(16,35,29,.12)', r: 12 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx + 12, 21); ctx.lineTo(gx + 12, 39); ctx.stroke(); ctx.restore();
    text(ctx, isX ? 'PROBLEM 13 · VECTOR POTENTIAL ALONG x' : 'PROBLEM 14 · VECTOR POTENTIAL ALONG z', gx + 22, 30, { size: 10, weight: 800, color: '#6b7a74' });
    let y = 57;
    const v = isX ? ['x', 'z'] : ['z', 'ρ'];
    text(ctx, `A = μ₀ I/4π ln[( ${v[0]}₂ + √(${v[0]}₂² + ${v[1]}²) ) / ( ${v[0]}₁ + √(${v[0]}₁² + ${v[1]}²) )]`, gx + 12, y, { size: 10.8, weight: 700, color: '#10231d', family: FONT.serif, italic: true }); y += 27;
    const row = (lab, val, col = COL.ink2) => {
      text(ctx, lab, gx + 14, y, { size: 10.8, weight: 600, color: '#51625c' });
      text(ctx, val, gx + gw - 12, y, { size: 11.5, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' });
      y += 20.5;
    };
    row(`√(${v[0]}₁² + ${v[1]}²)`, fmt(d.root1, 3) + ' m', '#51625c');
    row(`√(${v[0]}₂² + ${v[1]}²)`, fmt(d.root2, 3) + ' m', '#51625c');
    row(`numerator  ${v[0]}₂ + √(…)`, fmt(d.numArg, 3) + ' m', '#15803d');
    row(`denominator  ${v[0]}₁ + √(…)`, fmt(d.denArg, 3) + ' m', '#15803d');
    row('ln(ratio)', fmt(Math.log(d.numArg / d.denArg), 4), COL.ink);
    y += 5;
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.12)'; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 21;
    text(ctx, `A = ${fmt(d.A, 4)} Wb/m`, gx + 12, y, { size: 15, weight: 800, color: COL.aDark }); y += 25;
    text(ctx, 'NUMERICAL CHECK  (sum 2000 elements)', gx + 12, y, { size: 10, weight: 800, color: '#6b7a74' }); y += 19;
    row('A from line integral', fmt(d.Anum, 4) + ' Wb/m', '#1c615a');
    row('ratio analytic / numerical', fmt(d.ratio, 5), '#1c615a');
    y += 5;
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.12)'; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 21;
    text(ctx, `B at P = ${fmt(d.B * 1e6, 4)} µT`, gx + 12, y, { size: 13.2, weight: 800, color: COL.bDark }); y += 19;
    text(ctx, `direction ${d.Bdir[1] < 0 ? '−ŷ (into the page side)' : '+ŷ'} — B stays finite as ${v[1]} → 0`, gx + 12, y, { size: 10, weight: 600, color: '#51625c' }); y += 23;
    // note box: why the logarithm needs its denominator
    const bh = 62;
    const by = Math.min(y, H - 26 - bh - 8);
    panel(ctx, gx + 10, by, gw - 20, bh, { fill: '#fff8ec', stroke: '#f0d4a2', r: 9 });
    text(ctx, 'The denominator is required: as the segment', gx + 18, by + 15, { size: 10, weight: 700, color: '#9a5b12' });
    text(ctx, 'shrinks, numerator and denominator match', gx + 18, by + 29, { size: 10, weight: 700, color: '#9a5b12' });
    text(ctx, 'so A → 0. Without it the log would keep', gx + 18, by + 43, { size: 10, weight: 700, color: '#9a5b12' });
    text(ctx, 'a spurious constant offset in A.', gx + 18, by + 57, { size: 10, weight: 700, color: '#9a5b12' });
    void bg; void rr;
  },
  readouts(p, d) {
    const u = d.mode === 'x' ? 'x' : 'z';
    return [
      { label: `Segment ${u}₁ → ${u}₂`, value: `${fmt(d.p1, 3)} → ${fmt(d.p2, 3)}`, unit: 'm', color: COL.j },
      { label: `Distance ${d.mode === 'x' ? 'z' : 'ρ'} of P`, value: fmt(d.dist, 3), unit: 'm', color: COL.ink2 },
      { label: `A_${u} (closed-form logarithm)`, value: fmt(d.A, 4), unit: 'Wb/m', color: COL.a },
      { label: 'A from numerical line integral', value: fmt(d.Anum, 4), unit: 'Wb/m', color: COL.teal },
      { label: 'Ratio analytic / numerical', value: fmt(d.ratio, 5), color: COL.teal },
      { label: '|B| at P (finite segment)', value: fmt(d.B * 1e6, 4), unit: 'µT, ' + (d.Bdir[1] < 0 ? '−ŷ' : '+ŷ'), color: COL.b },
    ];
  },
  equations: (p, d) => {
    const isX = d.mode === 'x';
    const v = isX ? ['x', 'z'] : ['z', '\\rho'];
    const comp = isX ? 'A_x' : 'A_z';
    const dir = isX ? '\\hat{\\mathbf{x}}' : '\\hat{\\mathbf{z}}';
    const ld = String.raw`\ln\frac{${v[0]}_2+\sqrt{${v[0]}_2^2+${v[1]}^2}}{${v[0]}_1+\sqrt{${v[0]}_1^2+${v[1]}^2}}`;
    return [
      { tag: isX ? 'Problem 13: line current along x' : 'Problem 14: line current along z', tex: String.raw`\vA(\vr)=\frac{\mu_0 I}{4\pi}\int\frac{d\vdl'}{|\vr-\vr'|}\qquad\Longrightarrow\qquad \vA=${comp}\,${dir}` },
      { tag: 'It is just a logarithm', tex: String.raw`${comp}=\frac{\mu_0 I}{4\pi}\,\ln\frac{${v[0]}_2+\sqrt{${v[0]}_2^2+${v[1]}^2}}{${v[0]}_1+\sqrt{${v[0]}_1^2+${v[1]}^2}}=\frac{\mu_0 I}{4\pi}\,${ld}` },
      { tag: 'Substitute the chosen values', tex: String.raw`${comp}=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})}{4\pi}\ln\frac{${texNum(d.numArg, 4)}}{${texNum(d.denArg, 4)}}=${texNum(d.A, 3)}\ \text{Wb/m}` },
      { tag: 'Numerical line integral over 2000 elements', tex: String.raw`\frac{\mu_0 I}{4\pi}\sum_i\frac{\Delta ${v[0]}_i}{\sqrt{${v[0]}_i^2+${v[1]}^2}}=${texNum(d.Anum, 4)}\ \text{Wb/m}\qquad(\text{ratio }${texNum(d.ratio, 5)})` },
    ];
  },
  steps: [
    { title: 'Problem 13: direction of A by symmetry', params: { mode: 'x', I: 5, p1: -0.3, p2: 0.5, dist: 0.2 },
      text: 'Every current element of this straight wire points along \\(+\\hat{\\mathbf{x}}\\), so every contribution \\(d\\vA=\\mu_0I\\,d\\vdl\'/4\\pi|\\vr-\\vr\'|\\) also points along \\(+\\hat{\\mathbf{x}}\\). Hence \\(\\vA=A_x\\hat{\\mathbf{x}}\\): one component only. Rotate the 3-D view to see that \\(\\vA\\) at P is parallel to the wire, while \\(\\vB\\) (blue) is perpendicular to it.' },
    { title: 'Integrate the elements: a logarithm appears', params: { mode: 'x', I: 5, p1: -0.3, p2: 0.5, dist: 0.2 },
      text: 'With P at \\((0,0,z)\\), the distance to the element at \\(x\'\\) is \\(\\sqrt{x\'^2+z^2}\\). So \\(A_x=\\frac{\\mu_0I}{4\\pi}\\int_{x_1}^{x_2}\\frac{dx\'}{\\sqrt{x\'^2+z^2}}=\\frac{\\mu_0I}{4\\pi}\\ln\\frac{x_2+\\sqrt{x_2^2+z^2}}{x_1+\\sqrt{x_1^2+z^2}}\\). For \\(x_1=-0.3\\), \\(x_2=0.5\\), \\(z=0.2\\) m and \\(I=5\\) A this gives \\(A_x=1.42\\times10^{-6}\\) Wb/m, matching the sum of 2000 finite elements shown in the panel.' },
    { title: 'Symmetric segment, and the logarithmic divergence', params: { mode: 'x', I: 5, p1: -0.4, p2: 0.4, dist: 0.2 },
      text: 'For a segment centred on the foot of the perpendicular, \\(x_1=-L\\), \\(x_2=+L\\): \\(A_x=\\frac{\\mu_0I}{2\\pi}\\ln\\frac{L+\\sqrt{L^2+z^2}}{z}\\). Move P very close to the wire (small \\(z\\)) or make the segment long: \\(A\\) grows without limit, slowly, like \\(\\ln(2L/z)\\). That is harmless because only \\(\\vB=\\nabla\\times\\vA\\) is measurable — and \\(B\\), shown in blue, stays finite (\\(\\mu_0I/4\\pi z\\) for a half-infinite wire) as \\(z\\to0\\).' },
    { title: 'Problem 14: turn the wire along z', params: { mode: 'z', I: 5, p1: -0.3, p2: 0.5, dist: 0.2 },
      text: 'Now the wire runs from \\(z_1\\) to \\(z_2\\) along \\(\\hat{\\mathbf{z}}\\) and P sits at distance \\(\\rho\\) from the axis. The identical calculation gives \\(\\vA=A_z\\hat{\\mathbf{z}}\\) with \\(A_z=\\frac{\\mu_0I}{4\\pi}\\ln\\frac{z_2+\\sqrt{z_2^2+\\rho^2}}{z_1+\\sqrt{z_1^2+\\rho^2}}\\). The same numbers give the same magnitude \\(1.42\\times10^{-6}\\) Wb/m — only the direction has rotated with the current. The denominator is what makes A → 0 as the segment shrinks.' },
  ],
  quiz: [
    { q: 'A finite straight wire carries current along +x. At a point P above the wire (on the z-axis), the vector potential A points', options: ['Along +z', 'Along −y', 'Along +x', 'Radially away from the wire'], answer: 2, explain: 'Each dA ∝ dl, and every dl is along +x, so A is along +x. B, by contrast, is along −y.' },
    { q: 'As the observation distance z from a finite segment becomes very small, the vector potential of the segment', options: ['Diverges logarithmically', 'Approaches zero', 'Diverges as 1/z', 'Stays constant'], answer: 0, explain: 'A ∝ ln[(x₂+√(x₂²+z²))/(x₁+√(x₁²+z²))] → ∞ like ln(1/z) as z → 0. The field B remains finite.' },
    { q: 'For a wire along z from z₁ to z₂, the vector potential at distance ρ from the axis is proportional to', options: ['z₂ − z₁', 'ln[(z₂+√(z₂²+ρ²))/(z₁+√(z₁²+ρ²))]', '1/ρ', 'ln(z₂/z₁) only'], answer: 1, explain: 'Integrating dz′/√(z′²+ρ²) gives ln(z′+√(z′²+ρ²)) evaluated between z₁ and z₂.' },
  ],
};

function atOr(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
