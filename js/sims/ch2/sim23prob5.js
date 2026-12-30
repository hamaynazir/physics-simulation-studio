// 2.3 Problem 5 - square loop on its axis.
import { COL, bg, text, arrow, line, circle, polyline, FONT } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const lambda = p.lambda * 1e-9, a = p.a, z = p.z;
  const E = C2.squareLoopField(lambda, a, z);
  const Emag = C2.vecMag(E);
  const Q = 4 * a * lambda;
  const pointEst = C2.KE * Q / (z * z);
  return { lambda, a, z, E, Emag, Ez: E[2], Q, pointEst };
};

export default defineSim({
  id: 'sim23prob5', title: 'Problem 5: a square loop on its axis',
  kicker: 'Worked problem · §2.3',
  sub: 'Four straight sides of length a, each with line density λ, form a square loop. On the axis through its centre each side contributes equally and the sideways parts cancel: E = 4kλza / ((z² + a²/4)√(z² + a²/2)).',
  hint: 'Drag horizontally to move P along the axis of the square loop',
  params: [
    { key: 'lambda', label: 'Line density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'a', label: 'Side <span class="sym">a</span>', min: 0.1, max: 1.5, step: 0.05, value: 0.5, unit: 'm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the centre', min: 0.05, max: 2, step: 0.05, value: 0.4, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Square loop of charged wire' }, { color: COL.m, label: 'Charged element dq on one side' }, { color: COL.e, label: 'Total axial field E' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 262, y0 = 356;
    const h = 30 + (p.a / 1.5) * 104;
    const zpx = 44 + Math.sqrt(p.z / 2) * 262;
    const px = cx, py = y0 - zpx;
    const P = (u, v) => [cx + u + 0.52 * v, y0 + 0.26 * v];
    const c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)];
    // back half of axis (under the loop) faint, then loop
    line(ctx, cx, y0, cx, 26, { color: COL.line, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', cx + 10, 32, { size: 11.5, weight: 800, color: COL.muted });
    // soft underlay + wire
    polyline(ctx, [...c, c[0]], { color: COL.bSoft, width: 10, close: false });
    polyline(ctx, [...c, c[0]], { color: COL.b, width: 2.4, close: false });
    // corner charges (+ marks)
    for (const k of c) { circle(ctx, k[0], k[1], 5, { color: COL.pos, width: 2.4, fill: '#fff' }); }
    // dq element on the right-hand side midpoint
    const ex = (c[1][0] + c[2][0]) / 2, ey = (c[1][1] + c[2][1]) / 2;
    circle(ctx, ex, ey, 7, { color: COL.m, width: 3 });
    line(ctx, ex, ey, px, py, { color: 'rgba(219,39,119,.55)', width: 1.3, dash: [4, 4] });
    line(ctx, ex, ey, ex + 34, ey + 26, { color: 'rgba(219,39,119,.65)', width: 1.1, dash: [3, 3] });
    text(ctx, 'dq = λ dl', ex + 38, ey + 34, { size: 10.5, weight: 800, color: COL.m, bg: 'rgba(255,255,255,.85)', bgStroke: false });
    // field at P
    const len = 14 + 102 * d.Emag / (d.Emag + 1500);
    arrow(ctx, px, py, px, py - len, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + 12, py - len - 8, { size: 12.5, weight: 800, color: COL.e });
    // dimensions
    dimension(ctx, c[3][0] + 8, c[3][1] + 14, c[2][0] + 8, c[2][1] + 14, `a = ${fnum(p.a, 3)} m`, { off: 14 });
    dimension(ctx, cx - 22, y0, cx - 22, py, `z = ${fnum(p.z, 3)} m`, { off: 44, color: COL.e });
    text(ctx, 'Four sides, each at the same distance from P', cx, y0 + 128, { size: 10.5, weight: 700, color: COL.muted, align: 'center' });
    infoPanel(ctx, 456, 22, 290, 'Field on the axis of a square loop', [
      ['E = 4kλza / ((z²+a²/4)√(z²+a²/2))', `${fnum(d.Emag / 1000, 4)} kV/m`, COL.e],
      ['Total charge Q = 4aλ', `${fnum(d.Q * 1e9, 4)} nC`, COL.b],
      ['Point-charge estimate kQ/z²', `${fnum(d.pointEst / 1000, 4)} kV/m`, COL.muted],
    ], { h: 96 });
    note(ctx, 'One side contributes a quarter of the total field on the axis.', 456, 146, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At the centre z = 0 the field is zero by symmetry.', 456, 172, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Far away (z ≫ a) the loop acts like a point charge Q = 4aλ.', 456, 198, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag to slide P up or down the axis through the centre of the square.', 16, H - 16, { size: 10.3, weight: 600, color: COL.muted, family: FONT.sans });
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Axial field |E|', fnum(d.Emag / 1000, 4), 'kV/m', COL.e),
      ro('Axial component E_z', fnum(d.Ez / 1000, 4), 'kV/m', COL.j),
      ro('Total charge Q = 4aλ', fnum(d.Q * 1e9, 4), 'nC', COL.b),
      ro('Point-charge estimate kQ/z²', fnum(d.pointEst / 1000, 4), 'kV/m', COL.muted),
      ro('Side a', fnum(p.a, 3), 'm', COL.a),
      ro('Height z', fnum(p.z, 3), 'm', COL.v),
    ];
  },
  equations: (p, d) => [
    { tag: 'One side of length a at distance z² + a²/4 from P, then four identical sides', tex: String.raw`E=4\cdot\frac{k\lambda\,a\,z}{\left(z^2+\frac{a^2}{4}\right)\sqrt{z^2+\frac{a^2}{2}}}` },
    { tag: 'With the current λ, a and z', tex: String.raw`E=4\cdot\frac{k\,(${fnum(d.lambda, 3)})\,(${fnum(d.a, 3)})\,(${fnum(d.z, 3)})}{\left((${fnum(d.z, 3)})^2+\frac{(${fnum(d.a, 3)})^2}{4}\right)\sqrt{(${fnum(d.z, 3)})^2+\frac{(${fnum(d.a, 3)})^2}{2}}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'At the centre of the square', tex: String.raw`E(z=0)=0` },
    { tag: 'Far away (z much greater than a): a point charge Q = 4aλ', tex: String.raw`E\to\frac{kQ}{z^2},\qquad Q=4a\lambda=${fnum(d.Q, 4)}\ \text{C}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, a = 0.5 m, z = 0.4 m', params: { lambda: 5, a: 0.5, z: 0.4 } },
    { label: 'Close to the centre (z = 0.1 m)', params: { lambda: 5, a: 0.5, z: 0.1 } },
    { label: 'Far away (z = 1.8 m): point-charge behaviour', params: { lambda: 5, a: 0.5, z: 1.8 } },
    { label: 'Large loop (a = 1.2 m) at z = 0.5 m', params: { lambda: 12, a: 1.2, z: 0.5 } },
  ],
  steps: [
    { title: 'Four identical sides', params: { lambda: 5, a: 0.5, z: 0.4 }, text: 'The square has four sides of length \\(a\\) carrying the same \\(\\lambda\\). The axis through the centre is equally far from every side, so each side contributes the same axial field and one quarter of the total. Sideways components from opposite sides cancel.' },
    { title: 'Field of one side, then add four', params: { lambda: 5, a: 0.5, z: 0.4 }, text: 'For one side the perpendicular distance from the axis is \\(a/2\\), so the effective length is \\(a\\) with \\(l=a/2\\) in the finite-line formula: \\(E_{\\text{side}}=k\\lambda a z/[(z^2+a^2/4)\\sqrt{z^2+a^2/2}]\\). Four sides give \\(E=4E_{\\text{side}}\\).' },
    { title: 'At the centre: zero field', params: { lambda: 5, a: 0.5, z: 0.1 }, text: 'Bring P down toward the centre of the square. The four sides pull equally in four directions around the axis, so the field shrinks toward zero as \\(z\\to0\\). Slide \\(z\\) to its minimum and compare with the large value you got at \\(z=0.4\\) m.' },
    { title: 'A bigger loop', params: { lambda: 12, a: 1.2, z: 0.5 }, text: 'Increase both \\(a\\) and \\(\\lambda\\). A larger side puts more charge on the loop (\\(Q=4a\\lambda\\) grows) but moves the charged wire farther from P. The formula balances these two effects; read the new field and compare it with the point-charge estimate \\(kQ/z^2\\).' },
    { title: 'Far above the loop', params: { lambda: 5, a: 0.5, z: 1.8 }, text: 'At \\(z=1.8\\) m, \\(z\\gg a\\), so the denominator is close to \\(z^3\\) and \\(E\\approx 4k\\lambda a z/z^3=k(4a\\lambda)/z^2=kQ/z^2\\). The loop looks just like a point charge at its centre.' },
  ],
});