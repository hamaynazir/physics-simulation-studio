// 2.3 Problem 7 - flat circular disk on its axis.
import { COL, bg, text, arrow, line, circle, FONT } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp, TAU } from './_shared.js';

const derive = (p) => {
  const sigma = p.sigma * 1e-9, R = p.R, z = p.z;
  const E = C2.diskField(sigma, R, z);
  const Emag = C2.vecMag(E);
  const limit = Math.abs(sigma) / (2 * C2.EPS0);
  const Q = Math.PI * R * R * sigma;
  const pointEst = C2.KE * Q / (z * z);
  return { sigma, R, z, E, Emag, limit, Q, pointEst, frac: Emag / limit };
};

export default defineSim({
  id: 'sim23prob7', title: 'Problem 7: a flat circular disk on its axis',
  kicker: 'Worked problem · §2.3',
  sub: 'A thin disk of radius R carries uniform surface density σ. Treated as a stack of rings it gives E = (σ/2ε₀)(1 − z/√(z² + R²)) on the axis. As R grows at fixed z the field approaches the infinite-sheet value σ/2ε₀.',
  hint: 'Drag horizontally to change the height z above the disk',
  params: [
    { key: 'sigma', label: 'Surface density <span class="sym">σ</span>', min: 0.5, max: 20, step: 0.5, value: 5, unit: 'nC/m²' },
    { key: 'R', label: 'Disk radius <span class="sym">R</span>', min: 0.05, max: 1, step: 0.05, value: 0.2, unit: 'm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the centre', min: 0.02, max: 1.5, step: 0.02, value: 0.2, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Charged disk' }, { color: COL.m, label: 'Thin ring of charge dq' }, { color: COL.e, label: 'Field E at P' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 248, y0 = 356;
    const Rpx = 40 + p.R * 160;
    const ry = Rpx * 0.26;
    const zpx = 26 + Math.sqrt(p.z / 1.5) * 290;
    const px = cx, py = y0 - zpx;
    // axis
    line(ctx, cx, y0 + ry + 10, cx, 26, { color: COL.line, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', cx + 10, 32, { size: 11.5, weight: 800, color: COL.muted });
    // disk face + rim
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.fillStyle = 'rgba(37,99,235,.16)'; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx, ry, 0, 0, TAU); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    // texture: concentric rings hint
    for (const f of [0.35, 0.68]) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, Rpx * f, ry * f, 0, 0, TAU); ctx.strokeStyle = 'rgba(37,99,235,.35)'; ctx.lineWidth = 1.1; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore(); }
    // highlighted ring of radius r0 and element dq
    const f0 = 0.72, r0x = Rpx * f0, r0y = ry * f0;
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y0, r0x, r0y, 0, 0, TAU); ctx.strokeStyle = COL.m; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore();
    const ex = cx + r0x, ey = y0;
    circle(ctx, ex, ey, 6, { color: COL.m, width: 3 });
    line(ctx, ex, ey, px, py, { color: 'rgba(219,39,119,.42)', width: 1.2, dash: [4, 4] });
    text(ctx, 'ring of charge dq = σ 2πr dr', cx - Rpx - 14, y0 - ry - 16, { size: 10.5, weight: 800, color: COL.m, align: 'left', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    dimension(ctx, cx, y0 + ry + 14, cx + Rpx, y0 + ry + 14, `R = ${fnum(p.R, 3)} m`, { off: 15 });
    // total field
    const len = 14 + 104 * d.Emag / (d.Emag + 150);
    arrow(ctx, px, py, px, py - len, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + 12, py - len - 8, { size: 12.5, weight: 800, color: COL.e });
    dimension(ctx, cx - 24, y0, cx - 24, py, `z = ${fnum(p.z, 3)} m`, { off: 44, color: COL.e });
    infoPanel(ctx, 456, 22, 290, 'Field on the axis of a disk', [
      ['E = (σ/2ε₀)(1 − z/√(z²+R²))', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Infinite-sheet limit σ/2ε₀', `${fnum(d.limit, 4)} V/m`, COL.f],
      ['Fraction of the sheet limit', `${fnum(d.frac * 100, 3)} %`, COL.a],
      ['Total charge Q = πR²σ', `${fnum(d.Q * 1e9, 4)} nC`, COL.b],
    ], { h: 112 });
    note(ctx, 'Stacking rings of charge from r = 0 to R', 456, 166, { size: 10.5, color: COL.ink2 });
    note(ctx, 'gives the formula above.', 456, 181, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Far away (z ≫ R) it looks like a point', 456, 202, { size: 10.5, color: COL.ink2 });
    note(ctx, 'charge Q = πR²σ.', 456, 217, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag to raise or lower P above the centre of the disk.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted, family: FONT.sans });
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Axial field |E|', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Infinite-sheet limit σ/2ε₀', fnum(d.limit, 4), 'V/m', COL.f),
      ro('Fraction of the sheet limit', fnum(d.frac * 100, 3), '%', COL.a),
      ro('Total charge Q = πR²σ', fnum(d.Q * 1e9, 4), 'nC', COL.b),
      ro('Far point-charge estimate kQ/z²', fnum(d.pointEst, 4), 'V/m', COL.muted),
      ro('Height z', fnum(p.z, 3), 'm', COL.v),
    ];
  },
  equations: (p, d) => [
    { tag: 'A ring of radius r carries dq = σ 2πr dr; use the ring field and integrate', tex: String.raw`dE=\frac{k\,(\sigma\,2\pi r\,dr)\,z}{(r^2+z^2)^{3/2}},\qquad E=\int_0^R dE` },
    { tag: 'Result for a disk of radius R', tex: String.raw`E=\frac{\sigma}{2\varepsilon_0}\left(1-\frac{z}{\sqrt{z^2+R^2}}\right)` },
    { tag: 'With the current σ, R and z', tex: String.raw`E=\frac{${fnum(d.sigma, 3)}}{2\varepsilon_0}\left(1-\frac{${fnum(d.z, 3)}}{\sqrt{(${fnum(d.z, 3)})^2+(${fnum(d.R, 3)})^2}}\right)=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Infinite-sheet limit (R much greater than z)', tex: String.raw`E\to\frac{\sigma}{2\varepsilon_0}=${fnum(d.limit, 4)}\ \text{V/m}` },
    { tag: 'Far away (z much greater than R): a point charge Q = πR²σ', tex: String.raw`E\to\frac{kQ}{z^2},\qquad Q=\pi R^2\sigma=${fnum(d.Q, 4)}\ \text{C}` },
  ],
  presets: [
    { label: 'Default: σ = 5 nC/m², R = 0.2 m, z = 0.2 m', params: { sigma: 5, R: 0.2, z: 0.2 } },
    { label: 'Wide disk close by (R = 1 m, z = 0.04 m): almost a sheet', params: { sigma: 5, R: 1, z: 0.04 } },
    { label: 'Far above the disk (z = 1.4 m)', params: { sigma: 10, R: 0.3, z: 1.4 } },
    { label: 'Dense small disk close by (σ = 15 nC/m², R = 0.1 m, z = 0.04 m)', params: { sigma: 15, R: 0.1, z: 0.04 } },
  ],
  steps: [
    { title: 'Build the disk from rings', params: { sigma: 5, R: 0.2, z: 0.2 }, text: 'Slice the disk into thin rings of radius \\(r\\) and width \\(dr\\). A ring carries \\(dq=\\sigma\\,2\\pi r\\,dr\\) and produces \\(dE=k\\,dq\\,z/(r^2+z^2)^{3/2}\\) at P on the axis. All rings push in the same direction along the axis.' },
    { title: 'Integrate from r = 0 to R', params: { sigma: 5, R: 0.2, z: 0.2 }, text: 'Adding the rings means integrating \\(r\\,dr/(r^2+z^2)^{3/2}\\), which gives \\(1/z-1/\\sqrt{R^2+z^2}\\). The result is \\(E=(\\sigma/2\\varepsilon_0)(1-z/\\sqrt{z^2+R^2})\\). Unlike the ring, the disk field is nonzero at \\(z=0\\): it is \\(\\sigma/2\\varepsilon_0\\).' },
    { title: 'Grow the disk: approach a sheet', params: { sigma: 5, R: 1, z: 0.04 }, text: 'With \\(R=1\\) m and \\(z=0.04\\) m the ratio \\(z/\\sqrt{z^2+R^2}\\) is about 0.04, so the bracket is 0.96 and the field is 96 % of the infinite-sheet value \\(\\sigma/2\\varepsilon_0\\). The readout shows the exact fraction.' },
    { title: 'Move far away', params: { sigma: 10, R: 0.3, z: 1.4 }, text: 'At \\(z=1.4\\) m, \\(z\\gg R\\), so the disk subtends a small angle. Starting from the formula, \\(1-z/\\sqrt{z^2+R^2}\\approx R^2/(2z^2)\\), giving \\(E\\approx \\sigma R^2/(4\\varepsilon_0z^2)=k(\\pi R^2\\sigma)/z^2\\), the field of a point charge. Compare with the far-field readout.' },
    { title: 'Same height, smaller disc', params: { sigma: 15, R: 0.1, z: 0.04 }, text: 'Now \\(R\\) is only 2.5 times \\(z\\), so the disk is far from sheet-like: the fraction of the limit drops. Increasing \\(\\sigma\\) raises both the field and the limit in the same proportion, so the fraction depends only on geometry, \\(z\\) and \\(R\\).' },
  ],
});