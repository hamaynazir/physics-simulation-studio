// 2.3 Problem 6 - circular ring on its axis.
import { COL, bg, text, arrow, line, circle, FONT } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp, TAU } from './_shared.js';

const derive = (p) => {
  const lambda = p.lambda * 1e-9, R = p.R, z = p.z;
  const E = C2.circularLoopField(lambda, R, z);
  const Emag = C2.vecMag(E);
  const Q = 2 * Math.PI * R * lambda;
  const pointEst = z > 0 ? C2.KE * Q / (z * z) : NaN;
  const zmax = R / Math.SQRT2;
  const Emax = C2.vecMag(C2.circularLoopField(lambda, R, zmax));
  return { lambda, R, z, E, Emag, Ez: E[2], Q, pointEst, zmax, Emax, atCentre: z === 0 };
};

export default defineSim({
  id: 'sim23prob6', title: 'Problem 6: a circular ring on its axis',
  kicker: 'Worked problem · §2.3',
  sub: 'A thin ring of radius R with uniform line density λ carries total charge q = 2πRλ. Every element of the ring is the same distance √(R² + z²) from a point on the axis, so the field is E = kqz/(R² + z²)^{3/2}, pointing along the axis.',
  hint: 'Drag horizontally to move P along the ring axis',
  params: [
    { key: 'lambda', label: 'Line density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'R', label: 'Ring radius <span class="sym">R</span>', min: 0.05, max: 1, step: 0.05, value: 0.2, unit: 'm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the centre', min: 0, max: 2, step: 0.05, value: 0.3, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Charged ring' }, { color: COL.m, label: 'Element dq and its field dE' }, { color: COL.e, label: 'Total axial field E' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 262, y0 = 372;
    const Rpx = 36 + (p.R) * 170;
    const ry = Rpx * 0.24;
    const zpx = 24 + Math.sqrt(p.z / 2) * 292;
    const px = cx, py = y0 - zpx;
    // axis
    line(ctx, cx, y0 + ry + 14, cx, 26, { color: COL.line, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', cx + 10, 32, { size: 11.5, weight: 800, color: COL.muted });
    // ring (perspective ellipse)
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.fillStyle = 'rgba(37,99,235,.08)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.strokeStyle = COL.bSoft; ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    // centre mark
    line(ctx, cx - 6, y0, cx + 6, y0, { color: COL.muted, width: 1.4 }); line(ctx, cx, y0 - 6, cx, y0 + 6, { color: COL.muted, width: 1.4 });
    line(ctx, cx, y0, cx + Rpx, y0, { color: COL.muted, width: 1.3, dash: [5, 4], alpha: 0.9 });
    for (const xx of [cx, cx + Rpx]) line(ctx, xx, y0 - 5, xx, y0 + 5, { color: COL.muted, width: 1.3 });
    text(ctx, `R = ${fnum(p.R, 3)} m`, cx + Rpx + 12, y0 + 18, { size: 11, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.9)', bgStroke: false });
    // two symmetric elements with their dE arrows from P
    for (const s of [-1, 1]) {
      const ex = cx + s * Rpx, ey = y0;
      circle(ctx, ex, ey, 6.5, { color: COL.m, width: 3 });
      line(ctx, ex, ey, px, py, { color: 'rgba(219,39,119,.42)', width: 1.2, dash: [4, 4] });
      const dx = px - ex, dy = py - ey, m = Math.hypot(dx, dy) || 1;
      arrow(ctx, px, py, px + dx / m * 44, py + dy / m * 44, { color: COL.m, width: 2.2, head: 8, alpha: 0.9 });
    }
    text(ctx, 'dq', cx - Rpx - 12, y0 - 12, { size: 10.5, weight: 800, color: COL.m, align: 'right' });
    text(ctx, 'dq', cx + Rpx + 12, y0 - 12, { size: 10.5, weight: 800, color: COL.m });
    // total field
    const len = 14 + 104 * d.Emag / (d.Emag + 1500);
    if (d.Emag > 1e-9) {
      arrow(ctx, px, py, px, py - len, { color: COL.e, width: 3.6, head: 12, glow: 6 });
      text(ctx, 'E (axial)', px + 50, py - 6, { size: 12, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.86)', bgStroke: false });
    }
    probe(ctx, px, py, 'P', COL.e, 7);
    dimension(ctx, cx - 24, y0, cx - 24, py, `z = ${fnum(p.z, 3)} m`, { off: 44, color: COL.e });
    if (d.atCentre) note(ctx, 'P is at the centre: the field is exactly zero.', 456, 226, { size: 10.5, color: COL.ink2 });
    infoPanel(ctx, 456, 22, 290, 'Field on the axis of a ring', [
      ['E = kqz / (R² + z²)^{3/2}', `${fnum(d.Emag / 1000, 4)} kV/m`, COL.e],
      ['Total charge q = 2πRλ', `${fnum(d.Q * 1e9, 4)} nC`, COL.b],
      ['Point-charge estimate kq/z²', `${fnum(d.pointEst / 1000, 4)} kV/m`, COL.muted],
    ], { h: 96 });
    note(ctx, `Largest on-axis field at z = R/√2 = ${fnum(d.zmax, 3)} m:`, 456, 150, { size: 10.5, color: COL.ink2 });
    note(ctx, `${fnum(d.Emax / 1000, 4)} kV/m.`, 456, 165, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At z = 0 the field is zero: opposite', 456, 186, { size: 10.5, color: COL.ink2 });
    note(ctx, 'elements cancel in pairs.', 456, 201, { size: 10.5, color: COL.ink2 });
    text(ctx, 'The pink arrows are the fields of two opposite ring elements; their axial parts add along the orange arrow.', 16, H - 16, { size: 10.3, weight: 600, color: COL.muted, family: FONT.sans });
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Axial field |E|', fnum(d.Emag / 1000, 4), 'kV/m', COL.e),
      ro('Axial component E_z', fnum(d.Ez / 1000, 4), 'kV/m', COL.j),
      ro('Total charge q = 2πRλ', fnum(d.Q * 1e9, 4), 'nC', COL.b),
      ro('Height of the largest field on the axis (z = R/√2)', fnum(d.zmax, 4), 'm', COL.a),
      ro('Largest on-axis field', fnum(d.Emax / 1000, 4), 'kV/m', COL.f),
      ro('Point-charge estimate kq/z²', fnum(d.pointEst / 1000, 4), 'kV/m', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Every ring element is √(R² + z²) from P; only axial parts survive', tex: String.raw`E_z=\int\frac{k\,dq}{R^2+z^2}\cos\theta,\qquad \cos\theta=\frac{z}{\sqrt{R^2+z^2}},\qquad q=2\pi R\lambda` },
    { tag: 'Result for a ring of radius R and charge q', tex: String.raw`E_z=\frac{kq\,z}{(R^2+z^2)^{3/2}}=\frac{2\pi k\lambda R z}{(R^2+z^2)^{3/2}}` },
    { tag: 'With the current λ, R and z', tex: String.raw`E_z=\frac{2\pi k\,(${fnum(d.lambda, 3)})\,(${fnum(d.R, 3)})\,(${fnum(d.z, 3)})}{\left((${fnum(d.R, 3)})^2+(${fnum(d.z, 3)})^2\right)^{3/2}}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'At the centre and at the maximum', tex: String.raw`E_z(0)=0,\qquad E_{\max}=E_z\!\left(\frac{R}{\sqrt2}\right)=${fnum(d.Emax, 4)}\ \text{V/m}` },
    { tag: 'Far away (z much greater than R): a point charge q', tex: String.raw`E_z\to\frac{kq}{z^2},\qquad q=2\pi R\lambda=${fnum(d.Q, 4)}\ \text{C}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, R = 0.2 m, z = 0.3 m', params: { lambda: 5, R: 0.2, z: 0.3 } },
    { label: 'At the centre (z = 0): the field vanishes', params: { lambda: 5, R: 0.2, z: 0 } },
    { label: 'Near the maximum (z = 0.15 m ≈ R/√2)', params: { lambda: 5, R: 0.2, z: 0.15 } },
    { label: 'Large charged ring (λ = 15 nC/m, R = 0.5 m, z = 0.5 m)', params: { lambda: 15, R: 0.5, z: 0.5 } },
    { label: 'Far above the ring (z = 1.8 m)', params: { lambda: 10, R: 0.3, z: 1.8 } },
  ],
  steps: [
    { title: 'One distance for every element', params: { lambda: 5, R: 0.2, z: 0.3 }, text: 'Every point of the ring is the same distance \\(r=\\sqrt{R^2+z^2}\\) from P on the axis. Each element \\(dq=\\lambda\\,dl\\) gives \\(dE=k\\,dq/r^2\\), tilted at the same angle \\(\\theta\\) to the axis.' },
    { title: 'Sideways parts cancel', params: { lambda: 5, R: 0.2, z: 0.3 }, text: 'For every element on one side there is an opposite element whose sideways field cancels it. Only \\(dE\\cos\\theta=dE\\,z/r\\) survives. The two pink arrows from opposite elements add to give the orange axial arrow.' },
    { title: 'Add them up: q = 2πRλ', params: { lambda: 5, R: 0.2, z: 0.3 }, text: 'Since \\(r\\) and \\(\\theta\\) are the same for all elements, the sum is just the number of elements times \\(dE\\cos\\theta\\): \\(E=kqz/(R^2+z^2)^{3/2}\\) with \\(q=2\\pi R\\lambda\\). Check the readout for the current values.' },
    { title: 'At the centre: zero', params: { lambda: 5, R: 0.2, z: 0 }, text: 'Slide \\(z\\) to zero. The axial factor \\(z/\\sqrt{R^2+z^2}\\) makes every contribution vanish, so \\(E=0\\). The point-charge estimate is not defined there — the readout shows a dash.' },
    { title: 'Where is the field largest?', params: { lambda: 5, R: 0.2, z: 0.15 }, text: 'Differentiate \\(E(z)\\) with respect to \\(z\\): the maximum lies at \\(z=R/\\sqrt2\\). For \\(R=0.2\\) m that is about 0.141 m, so the preset \\(z=0.15\\) m sits near the peak. At large \\(z\\gg R\\), \\(E\\to kq/z^2\\), a point charge.' },
  ],
});