// 2.7 Problem 26 - energy stored in a uniformly charged solid sphere.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100;
  const Wtot = C2.energyUniformSphere(q, R);
  const WN = Wtot * 1e9;
  const Esurf = C2.KE * q / (R * R);
  const uSurf = C2.energyDensity(Esurf);          // J/m^3
  const Wshell = C2.KE * q * q / (2 * R);         // energy if all charge were on the surface
  return { q, R, Wtot, WN, Win: WN / 6, Wout: WN * 5 / 6, Esurf, uSurf, Wshell, ratio: Wtot / Wshell };
};

export default defineSim({
  id: 'sim27prob26', title: 'Problem 26: energy stored in a uniformly charged solid sphere',
  kicker: 'Worked problem · §2.7',
  sub: 'A solid sphere of radius R carries charge q spread uniformly through its volume. The energy needed to assemble it equals the energy stored in its field, (ε₀/2)∫E² dV over all space. Inside, E = kqr/R³; outside, E = kq/r². Doing the two integrals gives W = 3q²/(20πε₀R) = (6/5)·kq²/2R: one sixth of the energy lies inside the sphere and five sixths outside.',
  hint: 'Drag horizontally to change the sphere radius R; compare the total energy with its inside and outside parts',
  params: [
    { key: 'q', label: 'Sphere charge <span class="sym">q</span>', min: 1, max: 10, step: 0.5, value: 5, unit: 'nC' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 1, max: 10, step: 0.5, value: 5, unit: 'cm' },
  ],
  drag: { x: 'R' },
  legend: [
    { color: COL.b, label: 'Charged sphere (energy inside: 1/6)' }, { color: COL.a, label: 'Field region outside (energy: 5/6)' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 168, cy = 196, Rpx = 28 + ((p.R - 1) / 9) * 54;
    // outer field region hint rings
    const ringOut = 1.9;
    for (const f of [1.45, ringOut]) {
      circle(ctx, cx, cy, Rpx * f, { color: 'rgba(249,115,22,.35)', width: 1.3, dash: [5, 6] });
      if (f === 1.45) text(ctx, 'outside: 5/6 of W', cx + Rpx * f * 0.74, cy - Rpx * f * 0.74, { size: 9.8, weight: 700, color: COL.e, align: 'left', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    }
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.8, fill: 'rgba(37,99,235,.13)' });
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const dx = i * Rpx * 0.34, dy = j * Rpx * 0.34, rad = Math.hypot(dx, dy) / Rpx;
      if (rad > 0.84) continue;
      text(ctx, '+', cx + dx, cy + dy + 3.5, { size: 8.5 + 3.5 * rad, weight: 800, color: COL.b, align: 'center', alpha: 0.3 + 0.45 * rad });
    }
    text(ctx, 'inside: 1/6 of W', cx, cy + Rpx * 0.05, { size: 9.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.86)', bgStroke: false });
    // surface field arrow
    const s = 1;
    arrow(ctx, cx + Rpx, cy, cx + Rpx + 26 * s, cy, { color: COL.e, width: 3.2, head: 9, glow: 5 });
    text(ctx, `E(R) = ${fnum(d.Esurf / 1000, 4)} kV/m`, cx + Rpx + 32, cy + 13, { size: 10.2, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `R = ${fnum(p.R, 3)} cm`, cx, cy + Rpx * ringOut + 14, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // stacked bar showing where the energy lives
    const bx = 34, bw = 384, by = 398, bh = 14;
    ctx.save();
    ctx.fillStyle = '#2563eb'; ctx.fillRect(bx, by, bw / 6, bh);
    ctx.fillStyle = '#f97316'; ctx.fillRect(bx + bw / 6, by, bw * 5 / 6, bh);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(bx + .5, by + .5, bw, bh);
    ctx.restore();
    text(ctx, 'inside 1/6', bx + bw / 12, by + 26, { size: 9.8, weight: 800, color: COL.b, align: 'center' });
    text(ctx, 'outside 5/6', bx + bw / 6 + bw * 5 / 12, by + 26, { size: 9.8, weight: 800, color: COL.e, align: 'center' });
    text(ctx, `W = ${fnum(d.WN, 4)} nJ`, bx + bw / 2, by - 12, { size: 11.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Total field energy W', `${fnum(d.WN, 4)} nJ`, COL.a],
      ['Energy inside the sphere (1/6)', `${fnum(d.Win, 4)} nJ`, COL.b],
      ['Energy outside the sphere (5/6)', `${fnum(d.Wout, 4)} nJ`, COL.e],
      ['Field at the surface E(R)', `${fnum(d.Esurf / 1000, 4)} kV/m`, COL.e],
      ['Energy density at the surface u(R)', `${fnum(d.uSurf * 1000, 4)} mJ/m³`, COL.f],
      ['Same charge on a thin shell: kq²/2R', `${fnum(d.Wshell * 1e9, 4)} nJ`, COL.muted],
    ];
    infoPanel(ctx, 438, 22, 306, 'Field energy of a uniform solid sphere', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'W = 3q²/(20πε₀R) = (6/5)·kq²/2R: 20% more', 438, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'than the energy kq²/2R of a thin shell.', 438, 199, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Shell by shell: each new layer is pushed through', 438, 220, { size: 10.5, color: COL.ink2 });
    note(ctx, 'the field already there, which adds the extra 1/5.', 438, 235, { size: 10.5, color: COL.ink2 });
    note(ctx, '∫(ε₀/2)E² dV: 1/6 inside (E = kqr/R³), 5/6', 438, 256, { size: 10.5, color: COL.ink2 });
    note(ctx, 'outside (E = kq/r²), where the field reaches far.', 438, 271, { size: 10.5, color: COL.ink2 });
    note(ctx, 'W ∝ q²/R: halve R and the energy doubles.', 438, 292, { size: 10.5, color: COL.j });
    text(ctx, 'Drag R: a smaller, more concentrated sphere stores more energy for the same charge.', 16, H - 10, { size: 10.3, weight: 600, color: COL.muted });
    void line; void TAU; void probe; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Total field energy W = 3q²/(20πε₀R)', fnum(d.WN, 4), 'nJ', COL.a),
      ro('Energy inside the sphere (1/6 of W)', fnum(d.Win, 4), 'nJ', COL.b),
      ro('Energy outside the sphere (5/6 of W)', fnum(d.Wout, 4), 'nJ', COL.e),
      ro('Field at the surface E(R)', fnum(d.Esurf / 1000, 4), 'kV/m', COL.e),
      ro('Energy density at the surface u(R)', fnum(d.uSurf * 1000, 4), 'mJ/m³', COL.f),
      ro('Energy of the same charge on a thin shell kq²/2R', fnum(d.Wshell * 1e9, 4), 'nJ', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Energy is stored in the field', tex: String.raw`W=\frac{1}{2}\int\varepsilon_0 E^2\,dV` },
    { tag: 'Field inside and outside the sphere', tex: String.raw`E_{in}=\frac{kqr}{R^3},\qquad E_{out}=\frac{kq}{r^2}` },
    { tag: 'Integrate inside and outside: the result', tex: String.raw`W=\frac{3q^2}{20\pi\varepsilon_0 R}=\frac{6}{5}\cdot\frac{kq^2}{2R}` },
    { tag: 'Shares of the energy', tex: String.raw`W_{in}=\frac{1}{6}W,\qquad W_{out}=\frac{5}{6}W` },
    { tag: 'Current values of q and R', tex: String.raw`W=${fnum(d.WN, 4)}\ \text{nJ},\qquad u(R)=${fnum(d.uSurf * 1000, 4)}\ \text{mJ/m}^3` },
  ],
  presets: [
    { label: 'Default: q = 5 nC, R = 5 cm', params: { q: 5, R: 5 } },
    { label: 'Large sphere (R = 10 cm)', params: { q: 5, R: 10 } },
    { label: 'Compact sphere (R = 2 cm)', params: { q: 5, R: 2 } },
    { label: 'Twice the charge (q = 10 nC, R = 5 cm)', params: { q: 10, R: 5 } },
    { label: 'Small charge, large sphere (q = 2 nC, R = 8 cm)', params: { q: 2, R: 8 } },
  ],
  steps: [
    { title: 'Count the energy in the field', params: { q: 5, R: 5 }, text: 'Every bit of a charged sphere’s field holds energy \\((\\varepsilon_0/2)E^2\\) per unit volume. The total is the work needed to assemble the sphere from nothing. For \\(q=5\\) nC and \\(R=5\\) cm, \\(W=3q^2/(20\\pi\\varepsilon_0R)\\approx2696\\) nJ, about 2.70 µJ — and \\(W=(6/5)\\,kq^2/2R\\), exactly 20% more than if the same charge sat on a thin shell of radius \\(R\\).' },
    { title: 'Inside versus outside', params: { q: 5, R: 5 }, text: 'Inside, \\(E=kqr/R^3\\) rises linearly from zero, and \\((\\varepsilon_0/2)\\int_0^R E^2\\,4\\pi r^2dr\\) gives \\(W/6\\approx449\\) nJ. Outside, \\(E=kq/r^2\\) and the integral from \\(R\\) to infinity gives \\(5W/6\\approx2247\\) nJ — which is exactly \\(kq^2/2R\\). Most of the energy lives in the field outside the sphere, where the 1/r² field extends to infinity.' },
    { title: 'Shrink the sphere', params: { q: 5, R: 2 }, text: 'Bring the radius down to \\(R=2\\) cm. The energy jumps to \\(W\\approx5393\\) nJ because \\(W\\propto1/R\\): the same charge squeezed into a smaller volume has much stronger fields and far more field energy. The surface field rises to about \\(E(R)=kq/R^2\\approx112\\) kV/m and the surface energy density with it.' },
    { title: 'Double the charge', params: { q: 10, R: 5 }, text: 'Doubling \\(q\\) at fixed \\(R=5\\) cm multiplies the energy by four (\\(W\\propto q^2\\)): \\(W\\approx10790\\) nJ, about 10.8 µJ. The field everywhere doubles, and the energy density \\(\\propto E^2\\) quadruples at every point, both inside and outside.' },
    { title: 'Spread the charge out', params: { q: 2, R: 8 }, text: 'A small charge \\(q=2\\) nC on a large sphere \\(R=8\\) cm stores only \\(W\\approx269.6\\) nJ. The surface energy density \\((\\varepsilon_0/2)(kq/R^2)^2\\) is tiny because the field at the surface is weak. Spreading charge over more space always lowers the stored energy for a fixed amount of charge.' },
  ],
});