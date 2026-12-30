// 2.1 Problem 1 - field on the perpendicular bisector of two charges.
import { COL, bg, text, arrow, line, circle } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, charge, probe, ro, fnum, infoPanel, note, dimension, W, TAU } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, d = p.d / 100, z = p.z / 100;
  const eq = p.mode === 'equal';
  const E = eq ? C2.prob1EqualField(q, z, d) : C2.prob1OppositeField(q, z, d);
  const P = [0, 0, z];
  const r1 = [d / 2, 0, z], r2 = [-d / 2, 0, z];
  const q2 = eq ? q : -q;
  const E1 = C2.pointField(q, r1), E2 = C2.pointField(q2, r2);
  const Emag = C2.vecMag(E);
  const den = Math.pow(z * z + d * d / 4, 1.5);
  const far = eq ? 2 * C2.KE * q / Math.max(z * z, 1e-12) : C2.KE * q * d / Math.max(z ** 3, 1e-12);
  return {
    q, d, z, eq, E, E1, E2, Emag, Ex: E[0], Ez: E[2], q2,
    E1mag: C2.vecMag(E1), E2mag: C2.vecMag(E2), den,
    expectEqual: 2 * C2.KE * q * z / den, expectOpp: C2.KE * q * d / den, far,
    onAxis: z === 0,
  };
};

export default defineSim({
  id: 'sim21prob1', title: 'Problem 1 — field on the bisector of two charges', kicker: 'Worked problem · §2.1',
  sub: 'Two charges sit at x = ±d/2 on the x-axis, and P is a height z above the midpoint. With equal charges +q the field is vertical, E_z = 2kqz/(z² + d²/4)^{3/2}. With +q and −q it is horizontal, E_x = kqd/(z² + d²/4)^{3/2}.',
  hint: 'Drag horizontally to move P along the z-axis',
  params: [
    { key: 'mode', type: 'seg', label: 'Charge pair', options: [{ value: 'equal', label: 'Equal (+q, +q)' }, { value: 'opposite', label: 'Opposite (+q, −q)' }], value: 'equal' },
    { key: 'q', label: 'Charge magnitude <span class="sym">q</span>', min: 0.5, max: 10, step: 0.1, value: 1, unit: 'nC' },
    { key: 'd', label: 'Separation <span class="sym">d</span>', min: 1, max: 20, step: 0.1, value: 4, unit: 'cm' },
    { key: 'z', label: 'Height <span class="sym">z</span>', min: 0, max: 20, step: 0.1, value: 3, unit: 'cm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.pos, label: 'Positive charge' }, { color: COL.neg, label: 'Negative charge' },
    { color: COL.b, label: 'Field of the left charge E₁' }, { color: COL.m, label: 'Field of the right charge E₂' },
    { color: COL.e, label: 'Total field E = E₁ + E₂' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 400, yAxis = 356;
    const half = 40 + (p.d / 20) * 235;
    const zpx = (p.z / 20) * 270;
    const px = cx, py = yAxis - zpx;
    // x-axis
    line(ctx, 40, yAxis, W - 40, yAxis, { color: COL.faint, width: 1.4 });
    text(ctx, 'x', W - 34, yAxis - 12, { size: 11, weight: 800, color: COL.muted });
    line(ctx, cx, yAxis + 14, cx, 54, { color: COL.faint, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', cx + 12, 58, { size: 11, weight: 800, color: COL.muted });
    // charges
    const xL = cx - half, xR = cx + half;
    charge(ctx, xL, yAxis, true, 14);
    charge(ctx, xR, yAxis, d.eq, 14);
    text(ctx, d.eq ? '+q' : '+q', xL - 4, yAxis + 30, { size: 12, weight: 800, color: COL.pos, align: 'center' });
    text(ctx, d.eq ? '+q' : '−q', xR + 4, yAxis + 30, { size: 12, weight: 800, color: d.eq ? COL.pos : COL.neg, align: 'center' });
    dimension(ctx, xL, yAxis + 58, xR, yAxis + 58, `d = ${fmt(p.d, 3)} cm`, { off: 16 });
    // dashed lines from charges to P
    line(ctx, xL, yAxis, px, py, { color: 'rgba(13,27,54,.28)', width: 1.2, dash: [5, 5] });
    line(ctx, xR, yAxis, px, py, { color: 'rgba(13,27,54,.28)', width: 1.2, dash: [5, 5] });
    // field vectors at P (x right, z up)
    const top = Math.max(d.E1mag, d.E2mag, d.Emag, 1e-12);
    const sc = 92 / top;
    const vec = (vx, vz, color, width, head, alpha = 1) => {
      const ax = vx * sc, ay = -vz * sc;
      if (Math.hypot(ax, ay) > 1.5) arrow(ctx, px, py, px + ax, py + ay, { color, width, head, alpha });
    };
    vec(d.E1[0], d.E1[2], COL.b, 2.4, 8);
    vec(d.E2[0], d.E2[2], COL.m, 2.4, 8);
    vec(d.Ex, d.Ez, COL.e, 3.4, 11);
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, `z = ${fmt(p.z, 3)} cm`, px + 14, py + 18, { size: 11, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.85)', bgStroke: false });
    const lines = [];
    if (d.eq) {
      lines.push(['E_z = 2kqz / (z² + d²/4)^{3/2}', `${fnum(d.Ez / 1000, 3)} kV/m`, COL.e]);
      lines.push(['E_x', `0 (cancels by symmetry)`, COL.muted]);
    } else {
      lines.push(['E_x = kqd / (z² + d²/4)^{3/2}', `${fnum(d.Ex / 1000, 3)} kV/m`, COL.e]);
      lines.push(['E_z', `0 (cancels by symmetry)`, COL.muted]);
    }
    lines.push(['|E|', `${fnum(d.Emag / 1000, 3)} kV/m`, COL.b]);
    infoPanel(ctx, 16, 14, 330, d.eq ? 'Equal charges: field is vertical' : 'Opposite charges: field is horizontal', lines, { h: 112 });
    note(ctx, d.eq ? 'Far away E → 2kq/z² (like the total charge 2q).' : 'Far away E → kqd/z³: a dipole field, never zero.', 16, H - 18, { size: 10.5, color: COL.ink2 });
    if (d.onAxis) note(ctx, 'P is on the axis between the charges.', cx + 140, yAxis - 34, { color: COL.muted });
    void circle; void TAU;
  },
  readouts(p, d) {
    const main = d.eq ? d.Ez : d.Ex;
    return [
      ro('Field magnitude |E|', fnum(d.Emag / 1000, 3), 'kV/m', COL.e),
      ro(d.eq ? 'Vertical component E_z' : 'Horizontal component E_x', fnum(main / 1000, 3), 'kV/m', d.eq ? COL.e : COL.b),
      ro(d.eq ? 'Horizontal component E_x' : 'Vertical component E_z', fnum((d.eq ? d.Ex : d.Ez) / 1000, 3), 'kV/m', COL.muted),
      ro('Far-field estimate at this z', fnum(d.far / 1000, 3), 'kV/m', COL.a),
    ];
  },
  equations: (p, d) => (
    d.eq ? [
      { tag: 'Equal charges: the x components cancel, the z components add', tex: String.raw`E_z=2\,\frac{kq\,z}{\left(z^2+d^2/4\right)^{3/2}}=2\,\frac{k(${p.q}\times10^{-9})\,z}{\left(z^2+(d/2)^2\right)^{3/2}}` },
      { tag: 'Evaluated at the current height', tex: String.raw`E_z=${fnum(d.Ez, 3)}\ \text{V/m},\qquad E_x=0` },
      { tag: 'Far from the pair (z much greater than d)', tex: String.raw`E_z\to\frac{2kq}{z^2}\quad\text{(the two charges act like one charge }2q\text{)}` },
      { tag: 'At the midpoint z = 0', tex: String.raw`\vE(0)=\mathbf{0}` },
    ] : [
      { tag: 'Opposite charges: the z components cancel, the x components add', tex: String.raw`E_x=\frac{kq\,d}{\left(z^2+d^2/4\right)^{3/2}},\qquad E_z=0` },
      { tag: 'Evaluated at the current height (corrected dipole result)', tex: String.raw`E_x=${fnum(d.Ex, 3)}\ \text{V/m}` },
      { tag: 'Far away: a dipole field, E ∝ 1/z³', tex: String.raw`E_x\to\frac{kqd}{z^3}\neq 0\quad (z\gg d)` },
      { tag: 'On the axis z = 0', tex: String.raw`E_x=\frac{kqd}{(d/2)^3}=\frac{8kq}{d^2}` },
    ]
  ),
  presets: [
    { label: 'Equal charges (q = 1 nC, d = 4 cm, z = 3 cm)', params: { mode: 'equal', q: 1, d: 4, z: 3 } },
    { label: 'Opposite charges (same geometry)', params: { mode: 'opposite', q: 1, d: 4, z: 3 } },
    { label: 'Opposite charges, far point (z = 15 cm)', params: { mode: 'opposite', q: 1, d: 4, z: 15 } },
    { label: 'Equal charges, close to the pair (z = 0.5 cm)', params: { mode: 'equal', q: 2, d: 6, z: 0.5 } },
  ],
  steps: [
    { title: 'Two charges, one field point', params: { mode: 'equal', q: 1, d: 4, z: 3 }, text: 'Each charge contributes a field at P, \\(\\vE_i=kq_i\\,\\vr_i/r_i^3\\). Both contributions have the same length because P is the same distance \\(r=\\sqrt{z^2+d^2/4}\\) from each charge. Only their components along the symmetry direction survive.' },
    { title: 'Equal charges: add the vertical parts', params: { mode: 'equal', q: 1, d: 4, z: 3 }, text: 'For two \\(+q\\) charges the horizontal parts are opposite and cancel. The vertical parts both point up and add, giving \\(E_z=2kqz/(z^2+d^2/4)^{3/2}\\). At \\(z=3\\) cm this is the value shown in the panel.' },
    { title: 'Opposite charges: add the horizontal parts', params: { mode: 'opposite', q: 1, d: 4, z: 3 }, text: 'Flip the right charge to \\(-q\\). Its field at P now points toward it, so the vertical parts cancel while the horizontal parts add: \\(E_x=kqd/(z^2+d^2/4)^{3/2}>0\\) points in the \\(+x\\) direction, toward the negative charge on the right.' },
    { title: 'Where did the factor 2 go?', params: { mode: 'opposite', q: 1, d: 4, z: 3 }, text: 'Careful algebra gives one power of 2, not two: each charge puts a factor \\(\\cos\\theta=d/(2r)\\) into the horizontal sum, so the pair contributes \\(2\\times d/(2r)=d/r\\). The slide’s printed final line keeps an extra factor 2; the correct far-field limit is the dipole result \\(E_x\\approx kqd/z^3\\), which is small but not zero.' },
    { title: 'Move far away', params: { mode: 'opposite', q: 1, d: 4, z: 15 }, text: 'At \\(z=15\\) cm the field is close to the dipole estimate \\(kqd/z^3\\). The equal-charge pair, by contrast, looks like a single charge \\(2q\\) with a \\(1/z^2\\) field. Compare the readouts for the two modes at the same large \\(z\\).' },
  ],
});