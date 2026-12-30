// 2.6 Problem 25 - potential above the centre of a uniformly charged disk.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const sigma = p.sigma * 1e-9, R = p.R, z = p.z;
  const V = C2.diskPotential(sigma, R, z);
  const E = C2.diskField(sigma, R, z)[2];
  const V0 = sigma * R / (2 * C2.EPS0);
  const Q = sigma * Math.PI * R * R;
  const Vpt = C2.KE * Q / z;
  const Ept = C2.KE * Q / (z * z);
  return { sigma, R, z, V, E, V0, Q, Vpt, Ept, ratio: V / Vpt };
};

export default defineSim({
  id: 'sim26prob25', title: 'Problem 25: potential above the centre of a disk',
  kicker: 'Worked problem · §2.6',
  sub: 'A flat disk of radius R carries uniform surface charge σ. Build it from rings of radius r′ and charge dq = σ 2πr′ dr′; every point on such a ring is at the same distance √(z² + r′²) from a point on the axis, so the rings add straight up. The result is V = (σ/2ε₀)(√(z² + R²) − z) for z ≥ 0. At z = 0 it stays finite: V(0) = σR/2ε₀.',
  hint: 'Drag horizontally to change the height z of the probe above the disk centre',
  params: [
    { key: 'sigma', label: 'Surface charge density <span class="sym">σ</span>', min: 0.5, max: 20, step: 0.5, value: 5, unit: 'nC/m²' },
    { key: 'R', label: 'Disk radius <span class="sym">R</span>', min: 0.05, max: 1, step: 0.05, value: 0.15, unit: 'm' },
    { key: 'z', label: 'Height above the centre <span class="sym">z</span>', min: 0.02, max: 1.5, step: 0.01, value: 0.2, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Charged disk of radius R' }, { color: COL.a, label: 'Probe P on the axis' }, { color: COL.e, label: 'Field E at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 186, yl = 350, zsc = 150, Rpx = 30 + p.R * 130, yP = yl - p.z * zsc;
    // disk drawn edge-on as a thin ellipse
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, yl, Rpx, 11, 0, 0, TAU);
    ctx.fillStyle = 'rgba(37,99,235,.16)'; ctx.fill();
    ctx.strokeStyle = COL.b; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 9; i++) { const x = cx - Rpx + (2 * Rpx) * (i + 0.5) / 9; text(ctx, '+', x, yl + 4, { size: 9.5, weight: 800, color: COL.b, align: 'center' }); }
    text(ctx, `R = ${fnum(p.R, 3)} m`, cx, yl + 28, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `σ = ${fnum(p.sigma, 3)} nC/m²`, cx, yl + 46, { size: 10.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `V(0) = σR/2ε₀ = ${fnum(d.V0, 4)} V`, cx, yl + 64, { size: 10.3, weight: 700, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // axis to the probe
    line(ctx, cx, yl, cx, yP, { color: 'rgba(43,58,87,.4)', width: 1.2, dash: [4, 4] });
    // height label sits just left of the probe, above the disk
    text(ctx, `z = ${fnum(p.z, 3)} m`, cx - 10, yP - 16, { size: 10.6, weight: 800, color: COL.a, align: 'right', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // field arrow at the probe (points up for z > 0, σ > 0)
    const fl = 14 + 58 * (Math.abs(d.E) / 1130);
    const s = d.E >= 0 ? 1 : -1;
    const alen = Math.max(10, Math.min(fl, yP - 36));
    if (Math.abs(d.E) > 1e-12) {
      arrow(ctx, cx, yP, cx, yP - s * alen, { color: COL.e, width: 3.6, head: 11, glow: 6 });
      text(ctx, 'E', cx + 10, yP - s * alen - 14, { size: 12, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    }
    probe(ctx, cx, yP, 'P', COL.a, 7);
    text(ctx, `V = ${fnum(d.V, 4)} V`, cx + 28, yP - 22, { size: 11.2, weight: 800, color: COL.a, align: 'left', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Potential at the probe V(z)', `${fnum(d.V, 4)} V`, COL.a],
      ['Field at the probe E_z', `${fnum(d.E, 4)} V/m`, COL.e],
      ['Centre potential V(0) = σR/2ε₀', `${fnum(d.V0, 4)} V`, COL.b],
      ['Total charge Q = σπR²', `${fnum(d.Q * 1e9, 4)} nC`, COL.b],
      ['Point-charge estimate kQ/z', `${fnum(d.Vpt, 4)} V`, COL.muted],
      ['Height z', `${fnum(p.z, 3)} m`, COL.a],
    ];
    infoPanel(ctx, 440, 22, 304, 'Potential above a charged disk', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Rings of radius r′ carry charge dq = σ 2πr′ dr′.', 440, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Every point on a ring is at distance √(z²+r′²).', 440, 199, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Integrating r′ from 0 to R gives', 440, 220, { size: 10.5, color: COL.ink2 });
    note(ctx, 'V = (σ/2ε₀)(√(z²+R²) − z) for z ≥ 0.', 440, 235, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At z = 0 the root gives R, so V(0) = σR/2ε₀:', 440, 256, { size: 10.5, color: COL.ink2 });
    note(ctx, 'finite, even though the charge sits on a surface.', 440, 271, { size: 10.5, color: COL.ink2 });
    note(ctx, `Far above (z ≫ R): V → kQ/z, like a point charge.`, 440, 292, { size: 10.5, color: COL.j });
    text(ctx, 'Drag horizontally: left lowers the probe, so V rises toward σR/2ε₀ and E approaches σ/2ε₀ from below.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void circle; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V(z)', fnum(d.V, 4), 'V', COL.a),
      ro('Field at the probe E_z', fnum(d.E, 4), 'V/m', COL.e),
      ro('Centre potential V(0) = σR/2ε₀', fnum(d.V0, 4), 'V', COL.b),
      ro('Total charge Q = σπR²', fnum(d.Q * 1e9, 4), 'nC', COL.b),
      ro('Point-charge estimate kQ/z', fnum(d.Vpt, 4), 'V', COL.muted),
      ro('Height z', fnum(p.z, 3), 'm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'A ring of radius r′ carries charge', tex: String.raw`dq=\sigma\,2\pi r'\,dr'` },
    { tag: 'Sum the rings from r′ = 0 to R (z ≥ 0)', tex: String.raw`V=\frac{\sigma}{2\varepsilon_0}\left(\sqrt{z^2+R^2}-z\right)` },
    { tag: 'Potential right at the centre of the disk', tex: String.raw`V(0)=\frac{\sigma R}{2\varepsilon_0}=${fnum(d.V0, 4)}\ \text{V}` },
    { tag: 'Field on the axis is minus the z-slope', tex: String.raw`E_z=\frac{\sigma}{2\varepsilon_0}\left(1-\frac{z}{\sqrt{z^2+R^2}}\right)` },
    { tag: 'Current values', tex: String.raw`V=${fnum(d.V, 4)}\ \text{V},\qquad E_z=${fnum(d.E, 4)}\ \text{V/m}` },
    { tag: 'Far above the disk it looks like a point charge Q = σπR²', tex: String.raw`V\to\frac{kQ}{z},\qquad Q=\sigma\pi R^2` },
  ],
  presets: [
    { label: 'Default: σ = 5 nC/m², R = 0.15 m, z = 0.2 m', params: { sigma: 5, R: 0.15, z: 0.2 } },
    { label: 'Very close to the disk (z = 0.02 m)', params: { sigma: 5, R: 0.15, z: 0.02 } },
    { label: 'Far above the disk (z = 0.5 m)', params: { sigma: 5, R: 0.15, z: 0.5 } },
    { label: 'Bigger, denser disk (σ = 20 nC/m², R = 0.5 m, z = 0.2 m)', params: { sigma: 20, R: 0.5, z: 0.2 } },
    { label: 'Almost an infinite sheet (σ = 10 nC/m², R = 1 m, z = 0.02 m)', params: { sigma: 10, R: 1, z: 0.02 } },
  ],
  steps: [
    { title: 'Add up rings of charge', params: { sigma: 5, R: 0.15, z: 0.2 }, text: 'Divide the disk into thin rings of radius \\(r\\) and width \\(dr\\). Each carries \\(dq=\\sigma\\,2\\pi r\\,dr\\) and every bit of it is at the same distance \\(\\sqrt{z^2+r^2}\\) from the axial point, so the ring contributes \\(dV=k\\,dq/\\sqrt{z^2+r^2}\\). Integrating \\(r\\) from \\(0\\) to \\(R\\) gives \\(V=(\\sigma/2\\varepsilon_0)(\\sqrt{z^2+R^2}-z)\\). At \\(z=0.2\\) m this is \\(V\\approx14.12\\) V.' },
    { title: 'Right above the centre: still finite', params: { sigma: 5, R: 0.15, z: 0.02 }, text: 'Lower the probe to \\(z=0.02\\) m, just above the surface. The formula gives \\(V\\approx37.1\\) V, closing in on the finite limit \\(V(0)=\\sigma R/2\\varepsilon_0=42.35\\) V. Nothing blows up at the centre of the disk: the charge is spread over a surface, and the nearby rings contribute less and less area as they shrink.' },
    { title: 'The field approaches σ/2ε₀', params: { sigma: 5, R: 0.15, z: 0.02 }, text: 'On the axis \\(E_z=(\\sigma/2\\varepsilon_0)(1-z/\\sqrt{z^2+R^2})\\). Very close to a large disk the bracket tends to 1, so \\(E_z\\to\\sigma/2\\varepsilon_0\\): the same value as for an infinite sheet of charge. Here \\(\\sigma/2\\varepsilon_0\\approx282.4\\) V/m and the readout shows \\(245.0\\) V/m, about 87% of the limit because \\(z/R=0.13\\) is still noticeable.' },
    { title: 'Far above: the point-charge limit', params: { sigma: 5, R: 0.15, z: 0.5 }, text: 'Raise the probe to \\(z=0.5\\) m, several radii above the disk. Expanding the square root gives \\(V\\approx(\\sigma/2\\varepsilon_0)\\,R^2/(2z)=kQ/z\\) with \\(Q=\\sigma\\pi R^2\\approx0.353\\) nC. The readout \\(V\\approx6.22\\) V is within 2% of \\(kQ/z\\approx6.35\\) V, and the field is approaching \\(kQ/z^2\\approx12.7\\) V/m.' },
    { title: 'A big, dense disk', params: { sigma: 20, R: 0.5, z: 0.2 }, text: 'With \\(\\sigma=20\\) nC/m² and \\(R=0.5\\) m the potential at \\(z=0.2\\) m reaches about 382 V and the field about 710 V/m. The centre potential \\(\\sigma R/2\\varepsilon_0\\approx565\\) V and the surface field \\(\\sigma/2\\varepsilon_0\\approx1129\\) V/m both grow linearly with the charge density: they are set locally by the sheet, not by the total charge alone.' },
  ],
});