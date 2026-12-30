// 2.3 Problem 4 - finite line, field point above its midpoint.
import { COL, bg, text, arrow, line, circle, FONT } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const lambda = p.lambda * 1e-9, l = p.l, z = p.z;
  const E = C2.lineSegmentMidField(lambda, l, z);
  const Emag = C2.vecMag(E);
  const infLine = 2 * C2.KE * lambda / z;
  const Q = 2 * lambda * l;
  const pointEst = C2.KE * Q / (z * z);
  return { lambda, l, z, E, Emag, Ez: E[2], Ex: E[0], infLine, Q, pointEst, frac: Emag / infLine };
};

export default defineSim({
  id: 'sim23prob4', title: 'Problem 4: a finite line, point above its midpoint',
  kicker: 'Worked problem · §2.3',
  sub: 'A line of half-length l (total length 2l) carries a uniform density λ. Directly above its midpoint the horizontal contributions cancel in pairs, so E = 2kλl/(z√(z²+l²)) points straight up. For l ≫ z it becomes the infinite-line field 2kλ/z.',
  hint: 'Drag horizontally to change the height z above the midpoint',
  params: [
    { key: 'lambda', label: 'Line density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'l', label: 'Half-length <span class="sym">l</span> (line runs −l to +l)', min: 0.05, max: 1, step: 0.05, value: 0.25, unit: 'm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the midpoint', min: 0.05, max: 2, step: 0.05, value: 0.3, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Charged line' }, { color: COL.m, label: 'Field dE of one element' }, { color: COL.e, label: 'Total field E (vertical)' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 268, y0 = 356;
    const lpx = 34 + p.l * 200;
    const zpx = 30 + Math.sqrt(p.z / 2) * 260;
    const px = cx, py = y0 - zpx;
    // axis
    line(ctx, cx, y0 + 12, cx, 28, { color: COL.line, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', cx + 10, 34, { size: 11.5, weight: 800, color: COL.muted });
    // line
    line(ctx, cx - lpx, y0, cx + lpx, y0, { color: COL.bSoft, width: 11 });
    line(ctx, cx - lpx, y0, cx + lpx, y0, { color: COL.b, width: 2 });
    for (let i = 0; i <= 12; i++) { const x = cx - lpx + (2 * lpx) * i / 12; line(ctx, x, y0 - 6, x, y0 + 6, { color: '#fff', width: 1.8 }); }
    text(ctx, 'λ', cx, y0 + 26, { size: 13, weight: 800, color: COL.b, align: 'center' });
    dimension(ctx, cx - lpx, y0 + 44, cx + lpx, y0 + 44, `2l = ${fnum(2 * p.l, 3)} m`, { off: 16 });
    dimension(ctx, cx - 26, y0, cx - 26, py, `z = ${fnum(p.z, 3)} m`, { off: 44, color: COL.e });
    // symmetric elements
    for (const s of [-1, 1]) {
      const ex = cx + s * lpx * 0.62;
      line(ctx, ex, y0, px, py, { color: 'rgba(219,39,119,.4)', width: 1.2, dash: [4, 4] });
      circle(ctx, ex, y0, 6.5, { color: COL.m, width: 3 });
      const dx = px - ex, dy = py - y0, m = Math.hypot(dx, dy) || 1;
      arrow(ctx, px, py, px + dx / m * 48, py + dy / m * 48, { color: COL.m, width: 2.2, head: 8, alpha: 0.9 });
    }
    text(ctx, 'dq = λ dx', cx - lpx * 0.62 - 44, y0 - 16, { size: 10.5, weight: 800, color: COL.m });
    text(ctx, 'dq', cx + lpx * 0.62 + 10, y0 - 16, { size: 10.5, weight: 800, color: COL.m });
    // total field (vertical)
    const len = 14 + 104 * d.Emag / (d.Emag + 300);
    arrow(ctx, px, py, px, py - len, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E (vertical)', px + 12, py - len - 8, { size: 12, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.86)', bgStroke: false });
    text(ctx, 'horizontal parts cancel in pairs', cx, py + 26, { size: 10.5, weight: 700, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.86)', bgStroke: false });
    infoPanel(ctx, 472, 22, 274, 'Field above the midpoint', [
      ['E_z = 2kλl / (z√(z²+l²))', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Eₓ (by symmetry)', '0', COL.muted],
      ['Infinite-line value 2kλ/z', `${fnum(d.infLine, 4)} V/m`, COL.f],
    ], { h: 96 });
    note(ctx, `${fnum(d.frac * 100, 3)} % of the infinite-line field;`, 472, 146, { size: 10.5, color: COL.ink2 });
    note(ctx, 'this fraction grows with l/z.', 472, 161, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Far away (z ≫ l) it looks like a point', 472, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'charge Q = 2λl at the midpoint.', 472, 199, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag to raise or lower P — the sideways parts of the ±x dE arrows cancel.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted, family: FONT.sans });
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field magnitude |E| (vertical)', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Vertical component E_z = |E|', fnum(d.Ez, 4), 'V/m', COL.j),
      ro('Horizontal component Eₓ (symmetry)', fnum(d.Ex, 3), 'V/m', COL.b),
      ro('Infinite-line estimate 2kλ/z', fnum(d.infLine, 4), 'V/m', COL.f),
      ro('Fraction of the infinite-line field', fnum(d.frac * 100, 3), '%', COL.a),
      ro('Total charge Q = 2λl', fnum(d.Q * 1e9, 4), 'nC', COL.pos),
    ];
  },
  equations: (p, d) => [
    { tag: 'Line of length 2l, point on the perpendicular bisector', tex: String.raw`E_x=0,\qquad E_z=2k\lambda\int_0^{l}\frac{z\,dx}{(x^2+z^2)^{3/2}}` },
    { tag: 'Carrying out the integral', tex: String.raw`E_z=\frac{2k\lambda\,l}{z\sqrt{z^2+l^2}}` },
    { tag: 'Current values of λ, l and z', tex: String.raw`E_z=\frac{2k\,(${fnum(d.lambda, 3)})\,(${fnum(d.l, 3)})}{(${fnum(d.z, 3)})\sqrt{(${fnum(d.z, 3)})^2+(${fnum(d.l, 3)})^2}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Infinite-line limit (l much greater than z)', tex: String.raw`E_z\to\frac{2k\lambda}{z}=\frac{\lambda}{2\pi\varepsilon_0 z}=${fnum(d.infLine, 4)}\ \text{V/m}` },
    { tag: 'Far-field limit (z much greater than l): a point charge Q = 2λl', tex: String.raw`E_z\to\frac{kQ}{z^2},\qquad Q=2\lambda l=${fnum(d.Q, 4)}\ \text{C}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, l = 0.25 m, z = 0.3 m', params: { lambda: 5, l: 0.25, z: 0.3 } },
    { label: 'Close to a long line: l = 1 m, z = 0.1 m', params: { lambda: 5, l: 1, z: 0.1 } },
    { label: 'Far above a short line: l = 0.1 m, z = 1.5 m', params: { lambda: 10, l: 0.1, z: 1.5 } },
    { label: 'Very close to the midpoint: z = 0.05 m', params: { lambda: 8, l: 0.6, z: 0.05 } },
  ],
  steps: [
    { title: 'Why the field is vertical', params: { lambda: 5, l: 0.25, z: 0.3 }, text: 'For every element \\(dq\\) on the right there is a mirror element on the left. Their horizontal field parts point in opposite directions and cancel; their vertical parts both point up and add. The pink arrows show one such pair: only the orange vertical arrow survives.' },
    { title: 'The integral', params: { lambda: 5, l: 0.25, z: 0.3 }, text: 'An element at \\(x\\) is \\(\\sqrt{x^2+z^2}\\) from P and contributes \\(dE=k\\lambda\\,dx/(x^2+z^2)\\) at angle \\(\\theta\\) with the vertical, so its vertical part is \\(dE\\cos\\theta\\) with \\(\\cos\\theta=z/\\sqrt{x^2+z^2}\\). Integrating over \\(-l\\) to \\(l\\) gives \\(E=2k\\lambda l/(z\\sqrt{z^2+l^2})\\).' },
    { title: 'Approach a long line', params: { lambda: 5, l: 1, z: 0.1 }, text: 'When \\(l=1\\) m and \\(z=0.1\\) m, \\(l\\gg z\\), so \\(\\sqrt{z^2+l^2}\\approx l\\) and \\(E\\to 2k\\lambda/z\\). The readout “fraction of the infinite-line field” is close to 100 %. The factor 2 is there because the line extends on both sides of P.' },
    { title: 'Very close to the line', params: { lambda: 8, l: 0.6, z: 0.05 }, text: 'Lower P toward the line and the field grows roughly as \\(1/z\\). Notice that it does not blow up like a point charge \\(1/z^2\\): the charge is spread sideways, so the nearby pieces contribute mostly sideways and cancel.' },
    { title: 'Far away: back to a point charge', params: { lambda: 10, l: 0.1, z: 1.5 }, text: 'At \\(z=1.5\\) m the whole line of length \\(0.2\\) m fits inside a small angle. Then \\(\\sqrt{z^2+l^2}\\approx z\\) and \\(E\\approx 2k\\lambda l/z^2=kQ/z^2\\) with \\(Q=2\\lambda l\\), exactly a point charge at the midpoint.' },
  ],
});