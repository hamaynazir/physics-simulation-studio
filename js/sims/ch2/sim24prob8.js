// 2.4 Problem 8 - field outside a uniformly charged solid sphere.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100, rho = p.rho, r = rho * R;
  const Emag = C2.uniformSphereField(q, R, r);
  const flux = q / C2.EPS0;
  const point = C2.KE * q / (r * r);
  const surfaceE = C2.KE * q / (R * R);
  return { q, R, rho, r, Emag, flux, point, surfaceE, Qenc: q };
};

export default defineSim({
  id: 'sim24prob8', title: 'Problem 8: field outside a uniformly charged solid sphere',
  kicker: 'Worked problem · §2.4',
  sub: 'A solid sphere of radius R carries charge q uniformly through its volume. For a Gaussian sphere of radius r > R (outside), all of q is enclosed: E(4πr²) = q/ε₀, so E = kq/r² — exactly the field of a point charge q at the centre.',
  hint: 'Drag horizontally to grow the Gaussian sphere outside the charged sphere',
  params: [
    { key: 'q', label: 'Total charge <span class="sym">q</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'nC' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'cm' },
    { key: 'rho', label: 'Gaussian radius ratio <span class="sym">r/R</span> (outside: &gt; 1)', min: 1.02, max: 2.5, step: 0.02, value: 1.5 },
  ],
  drag: { x: 'rho' },
  legend: [
    { color: COL.b, label: 'Uniformly charged sphere' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E at the Gaussian surface' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 244, cy = 220;
    const Rpx = 22 + (p.R / 10) * 50;
    const rpx = Rpx * p.rho;
    // radial rays outside the charged sphere
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + 0.08;
      const r1 = Rpx + 2, r2 = 200;
      line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, { color: 'rgba(37,99,235,.28)', width: 1.3 });
      const rA = rpx + 8;
      if (rA + 14 < r2) arrow(ctx, cx + Math.cos(a) * rA, cy + Math.sin(a) * rA, cx + Math.cos(a) * (rA + 14), cy + Math.sin(a) * (rA + 14), { color: COL.e, width: 1.9, head: 6, alpha: 0.9 });
    }
    // charged sphere
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.4, fill: 'rgba(37,99,235,.16)' });
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const dx = i * Rpx * 0.32, dy = j * Rpx * 0.32; if (Math.hypot(dx, dy) < Rpx * 0.78) text(ctx, '+', cx + dx, cy + dy, { size: 11.5, weight: 800, color: COL.b, align: 'center' }); }
    // Gaussian sphere
    circle(ctx, cx, cy, rpx, { color: COL.a, width: 1.9, dash: [6, 5], fill: 'rgba(124,58,237,.05)' });
    text(ctx, `Gaussian sphere r = ${fnum(d.r * 100, 3)} cm`, cx, cy - rpx - 12, { size: 10.8, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // probe on the Gaussian sphere at right
    const px = cx + rpx, py = cy;
    const len = 22 + 70 * (d.Emag / (d.Emag + 8000));
    arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + len + 10, py - 10, { size: 12.5, weight: 800, color: COL.e });
    const yR = cy + Rpx + 14; const yr = Math.max(cy + rpx + 16, yR + 24);
    dimension(ctx, cx, yR, cx + Rpx, yR, `R = ${fnum(p.R, 3)} cm`, { off: 15 });
    dimension(ctx, cx, yr, px, yr, `r = ${fnum(d.r * 100, 3)} cm`, { off: 15, color: COL.a });
    infoPanel(ctx, 468, 22, 278, 'Outside a uniformly charged sphere', [
      ['E = kq/r² (point charge)', `${fnum(d.Emag / 1000, 4)} kV/m`, COL.e],
      ['Flux through the Gaussian sphere', `${fnum(d.flux, 4)} V·m`, COL.a],
      ['Field just outside (r = R)', `${fnum(d.surfaceE / 1000, 4)} kV/m`, COL.f],
      ['Charge enclosed', `${fnum(p.q, 3)} nC`, COL.b],
    ], { h: 112 });
    note(ctx, 'All field lines of the sphere continue radially', 468, 160, { size: 10.5, color: COL.ink2 });
    note(ctx, 'outward as if q sat at the centre.', 468, 175, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The flux q/ε₀ is the same for every', 468, 198, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Gaussian radius r > R.', 468, 213, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag to move the Gaussian sphere outward; the arrows on it show E at radius r.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field outside |E| = kq/r²', fnum(d.Emag / 1000, 4), 'kV/m', COL.e),
      ro('Flux through the Gaussian sphere Φ_E = q/ε₀', fnum(d.flux, 4), 'V·m', COL.a),
      ro('Gaussian radius r', fnum(d.r * 100, 3), 'cm', COL.b),
      ro('Identical point-charge field kq/r²', fnum(d.point / 1000, 4), 'kV/m', COL.muted),
      ro('Field just outside the sphere kq/R²', fnum(d.surfaceE / 1000, 4), 'kV/m', COL.f),
      ro('Charge enclosed by the Gaussian sphere', fnum(d.Qenc * 1e9, 3), 'nC', COL.j),
    ];
  },
  equations: (p, d) => [
    { tag: 'Gaussian sphere of radius r > R: the whole charge q is enclosed', tex: String.raw`\oint\vE\cdot d\vA=E\,(4\pi r^2)=\frac{q}{\varepsilon_0}` },
    { tag: 'Solving for the field outside the sphere', tex: String.raw`E=\frac{q}{4\pi\varepsilon_0 r^2}=\frac{kq}{r^2}\qquad(r>R)` },
    { tag: 'Current values of q and r', tex: String.raw`E=\frac{k\,(${fnum(d.q * 1e9, 3)}\times10^{-9})}{(${fnum(d.r, 4)})^2}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Flux through the Gaussian sphere: the same for every r > R', tex: String.raw`\Phi_E=\frac{q}{\varepsilon_0}=\frac{${fnum(d.q * 1e9, 3)}\times10^{-9}}{8.854\times10^{-12}}=${fnum(d.flux, 4)}\ \text{V·m}` },
    { tag: 'At the surface (r = R), where the field is largest outside', tex: String.raw`E(R^+)=\frac{kq}{R^2}=${fnum(d.surfaceE, 4)}\ \text{V/m}` },
  ],
  presets: [
    { label: 'Default: q = 4 nC, R = 4 cm, r = 1.5 R', params: { q: 4, R: 4, rho: 1.5 } },
    { label: 'Just outside the surface (r = 1.06 R)', params: { q: 4, R: 4, rho: 1.06 } },
    { label: 'Far away (r = 2.5 R) with q = 6 nC, R = 3 cm', params: { q: 6, R: 3, rho: 2.5 } },
    { label: 'Large sphere, same charge (q = 8 nC, R = 8 cm, r = 1.3 R)', params: { q: 8, R: 8, rho: 1.3 } },
  ],
  steps: [
    { title: 'Choose a Gaussian sphere of radius r > R', params: { q: 4, R: 4, rho: 1.5 }, text: 'The charged sphere has radius \\(R=4\\) cm and total charge \\(q=4\\) nC spread uniformly through its volume. Draw a concentric Gaussian sphere of radius \\(r=1.5R=6\\) cm. By spherical symmetry, \\(\\vE\\) is radial and has the same magnitude everywhere on it.' },
    { title: 'Apply Gauss’s law', params: { q: 4, R: 4, rho: 1.5 }, text: 'Every bit of the charge lies inside the Gaussian sphere, so \\(Q_{\\text{enclosed}}=q\\). The flux is \\(E\\cdot4\\pi r^2=q/\\varepsilon_0\\), giving \\(E=q/(4\\pi\\varepsilon_0r^2)=kq/r^2\\). At \\(r=6\\) cm that is about 9.99 kV/m.' },
    { title: 'The sphere masquerades as a point charge', params: { q: 4, R: 4, rho: 1.5 }, text: 'The result \\(kq/r^2\\) contains no \\(R\\): outside the sphere the field is exactly that of a point charge \\(q\\) at the centre. Compare “|E|” with the “identical point-charge field” readout — they agree to every digit.' },
    { title: 'Slide the Gaussian sphere', params: { q: 4, R: 4, rho: 2.5 }, text: 'Push the Gaussian sphere outward to \\(r=2.5R\\). The field is now about \\((1.5/2.5)^2=0.36\\) times smaller, but the flux readout \\(\\Phi_E=q/\\varepsilon_0\\approx 452\\) V·m has not moved: the field falls as \\(1/r^2\\) while the surface area grows as \\(r^2\\).' },
    { title: 'Close to the surface', params: { q: 4, R: 4, rho: 1.06 }, text: 'Just outside the surface, \\(r\\to R^+\\), the field approaches its largest outside value \\(kq/R^2\\). Inside the sphere it is different (it falls to zero at the centre, Problem 14), so the field is continuous at \\(r=R\\) but its formula changes there.' },
  ],
});