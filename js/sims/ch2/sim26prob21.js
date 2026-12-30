// 2.6 Problem 21 - potential of a charged spherical shell.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, charge, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100, rho = p.rho, r = rho * R;
  const V = C2.shellPotential(q, R, r);
  const raw = C2.sphericalShellField(q, R, r);
  const Emag = Number.isNaN(raw) ? NaN : Math.abs(raw);
  const onShell = Math.abs(rho - 1) < 1e-9;
  const inside = rho < 1 && !onShell;
  const region = onShell ? 'on the shell' : inside ? 'inside the shell (r < R)' : 'outside the shell (r > R)';
  const Vsurf = C2.shellPotential(q, R, R);
  return { q, R, rho, r, V, Emag, onShell, inside, region, Vsurf };
};

export default defineSim({
  id: 'sim26prob21', title: 'Problem 21: potential of a charged spherical shell',
  kicker: 'Worked problem · §2.6',
  sub: 'A spherical shell of radius R carries charge q spread uniformly over its surface. Outside it behaves like a point charge: V = kq/r for r ≥ R. Inside, E = 0, so moving a test charge around costs no work and the potential stays constant at its value on the surface: V = kq/R for r ≤ R. The potential is continuous at r = R.',
  hint: 'Drag horizontally to move the probe from inside the shell to outside',
  params: [
    { key: 'q', label: 'Shell charge <span class="sym">q</span>', min: -10, max: 10, step: 0.5, value: 4, unit: 'nC' },
    { key: 'R', label: 'Shell radius <span class="sym">R</span>', min: 1, max: 8, step: 0.5, value: 3, unit: 'cm' },
    { key: 'rho', label: 'Probe radius ratio <span class="sym">r/R</span>', min: 0.2, max: 2.4, step: 0.05, value: 0.6 },
  ],
  drag: { x: 'rho' },
  legend: [
    { color: COL.b, label: 'Charged shell (radius R)' }, { color: COL.a, label: 'Probe radius r' }, { color: COL.e, label: 'Field E at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 190, cy = 244, Rpx = 36 + (p.R / 8) * 48, rpx = Rpx * p.rho;
    const pos = p.q >= 0;
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + 0.1;
      const rIn = Rpx + 11, rOut = Rpx + 28;
      const ra = pos ? rIn : rOut, rb = pos ? rOut : rIn;
      arrow(ctx, cx + Math.cos(a) * ra, cy + Math.sin(a) * ra, cx + Math.cos(a) * rb, cy + Math.sin(a) * rb, { color: 'rgba(249,115,22,.5)', width: 1.6, head: 6 });
    }
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 3, fill: 'rgba(37,99,235,.12)' });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + 0.2; charge(ctx, cx + Math.cos(a) * Rpx, cy + Math.sin(a) * Rpx, pos, 6, pos ? COL.pos : COL.neg); }
    // constant potential inside: soft fill
    circle(ctx, cx, cy, Rpx - 5, { color: 'rgba(124,58,237,.0)', width: 0.1, fill: 'rgba(124,58,237,.07)' });
    text(ctx, d.inside ? 'V = kq/R everywhere inside' : 'outside', cx, cy + 4, { size: d.inside ? 10.6 : 10, weight: 800, color: d.inside ? COL.a : COL.muted, align: 'center', bg: 'rgba(255,255,255,.82)', bgStroke: false });
    circle(ctx, cx, cy, rpx, { color: COL.a, width: 1.8, dash: [6, 5] });
    const px = cx + rpx, py = cy;
    if (!Number.isNaN(d.Emag) && d.Emag > 0) {
      const len = 14 + 58 * (d.Emag / (d.Emag + 12000)), s = pos ? 1 : -1;
      arrow(ctx, px, py, px + s * len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
      text(ctx, 'E', px + s * (len + 9), py - 10, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    } else if (d.inside) text(ctx, 'E = 0', px + 22, py + 8, { size: 11.5, weight: 800, color: COL.j, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    probe(ctx, px, py, 'P', COL.a, 7);
    dimension(ctx, cx, cy + 30, px, cy + 30, `r = ${fnum(d.r * 100, 3)} cm`, { off: 14, color: COL.a });
    text(ctx, `R = ${fnum(p.R, 3)} cm`, cx, cy - Rpx - 30, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    const lines = [
      ['Potential at the probe V(r)', `${fnum(d.V, 4)} V`, COL.a],
      ['Field at the probe |E|', Number.isNaN(d.Emag) ? 'undefined (jump)' : `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Region of the probe', d.region, COL.a],
      ['Potential at the surface kq/R', `${fnum(d.Vsurf, 4)} V`, COL.b],
      ['Probe radius r', `${fnum(d.r * 100, 3)} cm`, COL.a],
    ];
    infoPanel(ctx, 446, 22, 298, 'Potential of a charged spherical shell', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'r < R: E = 0, so V = kq/R is constant inside.', 446, 168, { size: 10.5, color: COL.ink2 });
    note(ctx, 'r ≥ R: V = kq/r, like a point charge at the centre.', 446, 192, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At r = R the two formulas agree: V is continuous.', 446, 216, { size: 10.5, color: COL.j });
    note(ctx, 'E = −dV/dr jumps from 0 to kq/R² at the surface.', 446, 240, { size: 10.5, color: COL.f });
    note(ctx, 'The zero of V is taken at infinity.', 446, 268, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the probe across the shell: the potential readout does not jump, only its slope changes.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void line; void gaussCircle; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V(r)', fnum(d.V, 4), 'V', COL.a),
      ro('Field at the probe |E|', Number.isNaN(d.Emag) ? 'undefined (jump)' : fnum(d.Emag, 4), Number.isNaN(d.Emag) ? '' : 'V/m', COL.e),
      ro('Region of the probe', d.region, '', COL.a),
      ro('Potential at the surface kq/R', fnum(d.Vsurf, 4), 'V', COL.b),
      ro('Probe radius r', fnum(d.r * 100, 3), 'cm', COL.a),
      ro('Shell charge q', fnum(p.q, 3), 'nC', d.q > 0 ? COL.pos : d.q < 0 ? COL.neg : COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Potential of a spherical shell, zero at infinity', tex: String.raw`V(r)=\begin{cases}\dfrac{kq}{R}, & r\le R\\[6pt] \dfrac{kq}{r}, & r\ge R\end{cases}` },
    { tag: 'Field is the negative slope of V', tex: String.raw`E_r=-\frac{dV}{dr}=\begin{cases}0, & r<R\\[4pt] \dfrac{kq}{r^2}, & r>R\end{cases}` },
    { tag: 'Potential at the surface and inside', tex: String.raw`V(R)=\frac{kq}{R}=\frac{(8.988\times10^9)\,(${fnum(d.q * 1e9, 3)}\times10^{-9})}{${fnum(d.R, 3)}}=${fnum(d.Vsurf, 4)}\ \text{V}` },
    { tag: 'Current probe position r', tex: String.raw`r=${fnum(d.r * 100, 3)}\ \text{cm}\ \Rightarrow\ V=${fnum(d.V, 4)}\ \text{V}` },
    { tag: 'Continuity at the shell: V agrees from both sides even though E jumps', tex: String.raw`V(R^-)=V(R^+)=\frac{kq}{R},\qquad E(R^+)-E(R^-)=\frac{\sigma}{\varepsilon_0}` },
  ],
  presets: [
    { label: 'Probe inside the shell (q = 4 nC, R = 3 cm, r = 0.6 R)', params: { q: 4, R: 3, rho: 0.6 } },
    { label: 'Probe outside the shell (r = 2 R)', params: { q: 4, R: 3, rho: 2 } },
    { label: 'Probe on the shell (r = R)', params: { q: 4, R: 3, rho: 1 } },
    { label: 'Negative shell charge (q = −4 nC, R = 4 cm, r = 1.5 R)', params: { q: -4, R: 4, rho: 1.5 } },
    { label: 'Larger, more charged shell, probe just inside (q = 8 nC, R = 6 cm, r = 0.9 R)', params: { q: 8, R: 6, rho: 0.9 } },
  ],
  steps: [
    { title: 'Outside the shell', params: { q: 4, R: 3, rho: 2 }, text: 'For \\(r\\ge R\\) the shell looks like a point charge \\(q\\) at its centre: \\(V=kq/r\\). With \\(q=4\\) nC and \\(r=2R=6\\) cm, \\(V\\approx599\\) V. The potential is continuous and falls smoothly toward zero at infinity.' },
    { title: 'On the shell', params: { q: 4, R: 3, rho: 1 }, text: 'At the surface \\(r=R=3\\) cm, \\(V=kq/R\\approx1198\\) V. This value is the bridge between the outside formula \\(kq/r\\) and the constant inside.' },
    { title: 'Inside the shell', params: { q: 4, R: 3, rho: 0.6 }, text: 'Inside a uniformly charged spherical shell \\(E=0\\), so no work is done moving a test charge from the surface to any interior point: \\(V\\) stays constant at \\(kq/R\\). The readout at \\(r=0.6R\\) shows exactly the same potential as on the shell, while the field readout is zero.' },
    { title: 'Continuity of V, jump of E', params: { q: 4, R: 3, rho: 1 }, text: 'At \\(r=R\\) the two formulas for \\(V\\) agree, so \\(V\\) is continuous. Its slope, however, jumps: \\(E=0\\) just inside and \\(E=kq/R^2=\\sigma/\\varepsilon_0\\approx39.9\\) kV/m just outside. The potential is always continuous; the field jumps wherever there is a surface charge.' },
    { title: 'Flip the charge', params: { q: -4, R: 4, rho: 1.5 }, text: 'For a negative shell the potential is negative everywhere: constant at \\(-k|q|/R\\) inside and rising toward zero as \\(-k|q|/r\\) outside. The field points inward. The shape of the curve is unchanged, flipped upside down.' },
  ],
});