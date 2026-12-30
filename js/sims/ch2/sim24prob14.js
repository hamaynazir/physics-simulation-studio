// 2.4 Problem 14 - inside a uniformly charged solid sphere: E = rho r / (3 eps0).
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const rho = p.rhoV * 1e-6, R = p.R / 100, rr = p.rr, r = rr * R;
  const Emag = C2.prob14SphereField(rho, R, r);
  const inside = rr <= 1;
  const volR = 4 * Math.PI * R * R * R / 3;
  const Qtotal = rho * volR;
  const Qenc = inside ? rho * 4 * Math.PI * r * r * r / 3 : Qtotal;
  const surfaceE = rho * R / (3 * C2.EPS0);
  const region = rr < 1 ? 'inside the sphere' : rr === 1 ? 'at the surface' : 'outside the sphere';
  return { rho, R, rr, r, Emag, inside, Qtotal, Qenc, surfaceE, region };
};

export default defineSim({
  id: 'sim24prob14', title: 'Problem 14: inside a uniformly charged solid sphere',
  kicker: 'Worked problem · §2.4',
  sub: 'A solid sphere of radius R carries charge uniformly through its volume with density ρ. A Gaussian sphere of radius r < R encloses Q_enc = ρ(4/3)πr³, so Gauss’s law gives E(4πr²) = ρ(4/3)πr³/ε₀ and E = ρr/(3ε₀): the field grows linearly from zero at the centre to ρR/(3ε₀) at the surface. Outside (r > R) it falls as kq/r² with q = ρ(4/3)πR³.',
  hint: 'Drag horizontally to grow the Gaussian sphere from the centre out past the surface',
  params: [
    { key: 'rhoV', label: 'Volume density <span class="sym">ρ</span>', min: 0.1, max: 5, step: 0.1, value: 1, unit: 'µC/m³' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 2, max: 8, step: 0.5, value: 4, unit: 'cm' },
    { key: 'rr', label: 'Gaussian radius ratio <span class="sym">r/R</span>', min: 0.05, max: 1.5, step: 0.05, value: 0.6 },
  ],
  drag: { x: 'rr' },
  legend: [
    { color: COL.b, label: 'Uniformly charged solid sphere' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 190, cy = 226;
    const Rpx = 34 + (p.R / 8) * 78;
    const rpx = Rpx * p.rr;
    // radial field arrows outside the sphere
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + 0.08;
      arrow(ctx, cx + Math.cos(a) * (Rpx + 4), cy + Math.sin(a) * (Rpx + 4), cx + Math.cos(a) * (Rpx + 22), cy + Math.sin(a) * (Rpx + 22), { color: 'rgba(249,115,22,.5)', width: 1.6, head: 6 });
    }
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.6, fill: 'rgba(37,99,235,.14)' });
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const dx = i * Rpx * 0.27, dy = j * Rpx * 0.27;
      if (Math.hypot(dx, dy) < Rpx * 0.86) text(ctx, '+', cx + dx, cy + dy + 4, { size: 11, weight: 800, color: COL.b, align: 'center', alpha: 0.8 });
    }
    gaussCircle(ctx, cx, cy, rpx, `Gaussian sphere r = ${fnum(d.r * 100, 3)} cm`, { color: COL.a });
    const px = cx + rpx, py = cy;
    const len = 16 + 66 * (d.Emag / (d.Emag + 1800));
    arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + len * 0.55, py - 14, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    const yR = cy + Rpx + 14; const yr = Math.max(cy + rpx + 14, yR + 24);
    dimension(ctx, cx, yR, cx + Rpx, yR, `R = ${fnum(p.R, 3)} cm`, { off: 14 });
    dimension(ctx, cx, yr, px, yr, `r = ${fnum(d.r * 100, 3)} cm`, { off: 14, color: COL.a });
    // panel
    const lines = [
      ['Field at r: E = ρr/(3ε₀) inside', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Region of the sphere', d.region, d.inside ? COL.j : COL.a],
      ['Charge enclosed Q_enc', `${fnum(d.Qenc * 1e9, 4)} nC`, COL.b],
      ['Total charge of the sphere Q', `${fnum(d.Qtotal * 1e9, 4)} nC`, COL.b],
      ['Field at the surface ρR/(3ε₀)', `${fnum(d.surfaceE, 4)} V/m`, COL.f],
    ];
    infoPanel(ctx, 452, 22, 292, 'Uniformly charged solid sphere', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Inside: Q_enc ∝ r³ while the area ∝ r²,', 452, 168, { size: 10.5, color: COL.ink2 });
    note(ctx, 'so E = ρr/(3ε₀) grows in proportion to r.', 452, 190, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At r = 0 the field is zero; largest at r = R.', 452, 214, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Outside: E = kQ/r², falling as 1/r² (Problem 8).', 452, 238, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag the violet Gaussian sphere outward: the orange arrow grows until r = R, then shrinks.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void line; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at the Gaussian radius |E|', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Region of the Gaussian sphere', d.region, '', d.inside ? COL.j : COL.a),
      ro('Charge enclosed Q_enc', fnum(d.Qenc * 1e9, 4), 'nC', COL.b),
      ro('Total charge of the sphere Q = ρ(4/3)πR³', fnum(d.Qtotal * 1e9, 4), 'nC', COL.b),
      ro('Field at the surface ρR/(3ε₀)', fnum(d.surfaceE, 4), 'V/m', COL.f),
      ro('Gaussian radius r', fnum(d.r * 100, 3), 'cm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Gauss’s law for a sphere of radius r inside the charge distribution', tex: String.raw`\oint\vE\cdot d\vA=E\,(4\pi r^2)=\frac{Q_{\text{enc}}}{\varepsilon_0}` },
    { tag: 'Charge enclosed grows with the volume inside radius r', tex: String.raw`Q_{\text{enc}}=\rho\cdot\frac{4}{3}\pi r^3` },
    { tag: 'Divide: the field inside a uniform sphere is proportional to r', tex: String.raw`E=\frac{\rho r}{3\varepsilon_0}\qquad(r\le R)` },
    { tag: 'Current values of ρ and r', tex: String.raw`E=\frac{(${fnum(d.rho, 4)})\cdot(${fnum(d.r, 4)})}{3(8.854\times10^{-12})}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Outside (r > R) the whole sphere acts as a point charge at its centre', tex: String.raw`E=\frac{kQ}{r^2},\qquad Q=\rho\,\frac{4}{3}\pi R^3=${fnum(d.Qtotal * 1e9, 4)}\ \text{nC}` },
  ],
  presets: [
    { label: 'Default: ρ = 1 µC/m³, R = 4 cm, r = 0.6 R', params: { rhoV: 1, R: 4, rr: 0.6 } },
    { label: 'Gaussian sphere at the surface (r = R)', params: { rhoV: 1, R: 4, rr: 1 } },
    { label: 'Deep inside, denser charge (ρ = 3 µC/m³, R = 6 cm, r = 0.3 R)', params: { rhoV: 3, R: 6, rr: 0.3 } },
    { label: 'Outside a large sphere (ρ = 2 µC/m³, R = 8 cm, r = 1.4 R)', params: { rhoV: 2, R: 8, rr: 1.4 } },
    { label: 'Small dense sphere near its surface (ρ = 5 µC/m³, R = 2 cm, r = 1.2 R)', params: { rhoV: 5, R: 2, rr: 1.2 } },
  ],
  steps: [
    { title: 'A Gaussian sphere inside the charge', params: { rhoV: 1, R: 4, rr: 0.6 }, text: 'The sphere has radius \\(R=4\\) cm and charge spread uniformly with \\(\\rho=1\\) µC/m³. Draw a concentric Gaussian sphere of radius \\(r=0.6R=2.4\\) cm, inside the charge. By symmetry \\(\\vE\\) is radial and has one magnitude on this sphere.' },
    { title: 'Only the charge inside r counts', params: { rhoV: 1, R: 4, rr: 0.6 }, text: 'The charge enclosed is the charge in the volume \\(\\tfrac43\\pi r^3\\): \\(Q_{\\text{enc}}=\\rho\\,\\tfrac43\\pi r^3\\). The charge farther out sits in shells that contribute nothing to the flux through this Gaussian sphere.' },
    { title: 'Solve for E', params: { rhoV: 1, R: 4, rr: 0.6 }, text: 'Gauss’s law: \\(E\\,4\\pi r^2=\\rho\\,\\tfrac43\\pi r^3/\\varepsilon_0\\). Cancel \\(\\pi\\) and \\(r^2\\): \\(E=\\rho r/(3\\varepsilon_0)\\). At \\(r=2.4\\) cm the readout shows about 903 V/m, growing in direct proportion to \\(r\\).' },
    { title: 'At the surface', params: { rhoV: 1, R: 4, rr: 1 }, text: 'At \\(r=R=4\\) cm the field reaches \\(\\rho R/(3\\varepsilon_0)\\approx1.51\\) kV/m. That value joins smoothly onto the outside formula \\(kQ/r^2\\) with \\(Q=\\rho\\,\\tfrac43\\pi R^3\\approx0.268\\) nC.' },
    { title: 'Step outside', params: { rhoV: 2, R: 8, rr: 1.4 }, text: 'For \\(r>R\\) the Gaussian sphere encloses all the charge, so \\(E=kQ/r^2\\) falls as \\(1/r^2\\). Double the density and double the radius and the total charge rises sixteenfold (2 × 2³), but the shape of the curve is the same: a straight rise from the centre, then a 1/r² tail.' },
  ],
});