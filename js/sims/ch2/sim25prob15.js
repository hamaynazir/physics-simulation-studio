// 2.5 Problem 15 - E = k r^3 rhat inside a sphere: rho = 5 eps0 k r^2, Q(R) = 4 pi eps0 k R^5.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const k = p.k * 1000;              // kV/m^4 -> V/m^4
  const r = p.r, R = p.R;
  const Emag = k * Math.pow(r, 3);
  const rho = C2.prob15Rho(k, r);    // C/m^3
  const QR = C2.prob15Q(k, R);       // C
  const Qenc = C2.prob15Q(k, r);
  return { k, r, R, Emag, rho, QR, Qenc, rhoN: rho * 1e9, QRn: QR * 1e9, QencN: Qenc * 1e9 };
};

export default defineSim({
  id: 'sim25prob15', title: 'Problem 15: from a radial field E = kr³ r̂ to its charge density',
  kicker: 'Worked problem · §2.5',
  sub: 'Inside a sphere the electric field is E = kr³ r̂ (radial, magnitude kr³). The differential form of Gauss’s law, ∇·E = ρ/ε₀, turns the field straight into the charge density: in spherical coordinates ∇·E = (1/r²)d(r²E)/dr = 5kr², so ρ = 5ε₀kr². Integrating ρ over the sphere of radius R gives Q(R) = 4πε₀kR⁵.',
  hint: 'Drag horizontally to move the Gaussian sphere to a different radius r inside the charged sphere',
  params: [
    { key: 'k', label: 'Field constant <span class="sym">k</span> (E = kr³)', min: 0.5, max: 5, step: 0.1, value: 2, unit: 'kV/m⁴' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 0.1, max: 0.8, step: 0.02, value: 0.4, unit: 'm' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 0.8, max: 1.2, step: 0.05, value: 1, unit: 'm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Charged sphere (radius R)' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E = kr³ r̂' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 174, cy = 238, sc = 132;
    const Rpx = p.R * sc, rpx = p.r * sc;
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.8, fill: 'rgba(37,99,235,.11)' });
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const dx = i * Rpx * 0.27, dy = j * Rpx * 0.27, rad = Math.hypot(dx, dy) / Rpx;
      if (rad > 0.86) continue;
      text(ctx, '+', cx + dx, cy + dy + 4, { size: 9.5 + 4.5 * rad, weight: 800, color: COL.b, align: 'center', alpha: 0.16 + 0.7 * rad });
    }
    // radial field arrows inside the sphere
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + 0.13;
      const r1 = Rpx * 0.42, r2 = Rpx * 0.86;
      if (r2 > Rpx - 4) arrow(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, { color: 'rgba(249,115,22,.45)', width: 1.7, head: 6 });
    }
    gaussCircle(ctx, cx, cy, rpx, `r = ${fnum(p.r, 3)} m`, { color: COL.a });
    const px = cx + rpx, py = cy;
    const len = 16 + 44 * (d.Emag / (d.Emag + 900));
    arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.a, 7);
    text(ctx, 'E', px + len * 0.55, py - 14, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    dimension(ctx, cx, cy + rpx + 12, px, cy + rpx + 12, `r = ${fnum(p.r, 3)} m`, { off: 14, color: COL.a });
    dimension(ctx, cx, cy - Rpx - 30, cx + Rpx, cy - Rpx - 30, `R = ${fnum(p.R, 3)} m`, { off: -14, color: COL.b });
    text(ctx, 'ρ = 5ε₀kr² grows outward', cx, cy + Rpx + 22, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    const lines = [
      ['Density at r: ρ = 5ε₀kr²', `${fnum(d.rhoN, 4)} nC/m³`, COL.b],
      ['Field at r: E = kr³', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Charge inside r: Q(r) = 4πε₀kr⁵', `${fnum(d.QencN, 4)} nC`, COL.a],
      ['Total charge: Q(R) = 4πε₀kR⁵', `${fnum(d.QRn, 4)} nC`, COL.b],
    ];
    infoPanel(ctx, 446, 22, 298, 'From E = kr³ r̂ to the charge', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Differential Gauss law: ∇·E = ρ/ε₀.', 446, 152, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Spherical divergence:', 446, 176, { size: 10.5, color: COL.ink2 });
    note(ctx, '(1/r²) d(r²E)/dr = (1/r²) d(kr⁵)/dr = 5kr².', 446, 191, { size: 10.5, color: COL.ink2 });
    note(ctx, 'So ρ = 5ε₀kr² — zero at the centre, largest', 446, 214, { size: 10.5, color: COL.ink2 });
    note(ctx, 'at the surface.', 446, 229, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Integrate over the sphere of radius R:', 446, 250, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Q(R) = ∫₀ᴿ 5ε₀kr² · 4πr² dr = 4πε₀kR⁵.', 446, 265, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag the violet Gaussian sphere: E grows as r³, ρ as r², and the charge inside as r⁵.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void line; void circle; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Charge density at r: ρ = 5ε₀kr²', fnum(d.rhoN, 4), 'nC/m³', COL.b),
      ro('Field at radius r: E = kr³', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Charge enclosed inside r: Q(r) = 4πε₀kr⁵', fnum(d.QencN, 4), 'nC', COL.a),
      ro('Total charge inside R: Q(R) = 4πε₀kR⁵', fnum(d.QRn, 4), 'nC', COL.b),
      ro('Sphere radius R', fnum(p.R, 3), 'm', COL.b),
      ro('Field constant k', fnum(p.k, 3), 'kV/m⁴', COL.e),
    ];
  },
  equations: (p, d) => [
    { tag: 'Differential form of Gauss’s law and the spherical divergence', tex: String.raw`\nabla\cdot\vE=\frac{\rho}{\varepsilon_0},\qquad \nabla\cdot\vE=\frac{1}{r^2}\frac{d}{dr}\!\left(r^2E_r\right)` },
    { tag: 'Insert E_r = k r³', tex: String.raw`\nabla\cdot\vE=\frac{1}{r^2}\frac{d}{dr}\!\left(k r^5\right)=\frac{1}{r^2}\left(5k r^4\right)=5k r^2\quad\Rightarrow\quad \rho=5\varepsilon_0 k r^2` },
    { tag: 'Density at the current radius r: ρ = 5ε₀kr² with the current k and r', tex: String.raw`\rho(r)=5\varepsilon_0 k r^2=${fnum(d.rho, 4)}\ \text{C/m}^3=${fnum(d.rhoN, 4)}\ \text{nC/m}^3` },
    { tag: 'Total charge: integrate the density over the sphere of radius R', tex: String.raw`Q(R)=\int_0^R \rho\,4\pi r^2\,dr=\int_0^R 20\pi\varepsilon_0 k r^4\,dr=4\pi\varepsilon_0 k R^5` },
    { tag: 'With the current k and R', tex: String.raw`Q(R)=4\pi(8.854\times10^{-12})(${fnum(d.k, 4)})(${fnum(d.R, 3)})^5=${fnum(d.QR, 4)}\ \text{C}=${fnum(d.QRn, 4)}\ \text{nC}` },
  ],
  presets: [
    { label: 'Default: k = 2 kV/m⁴, r = 0.4 m, R = 1 m', params: { k: 2, r: 0.4, R: 1 } },
    { label: 'Gaussian sphere farther out (r = 0.8 m)', params: { k: 2, r: 0.8, R: 1 } },
    { label: 'Strong field, small Gaussian sphere, large sphere (k = 5, r = 0.2, R = 1.2)', params: { k: 5, r: 0.2, R: 1.2 } },
    { label: 'Weak field, mid radius (k = 1, r = 0.6, R = 0.85)', params: { k: 1, r: 0.6, R: 0.85 } },
    { label: 'Strong field, large radius (k = 4, r = 0.7, R = 0.9)', params: { k: 4, r: 0.7, R: 0.9 } },
  ],
  steps: [
    { title: 'Use the differential form of Gauss’s law', params: { k: 2, r: 0.4, R: 1 }, text: 'Instead of drawing a Gaussian surface, use the local form \\(\\nabla\\cdot\\vE=\\rho/\\varepsilon_0\\). It says the charge density at a point is \\(\\varepsilon_0\\) times the divergence of the field there. The field is given inside a sphere: \\(\\vE=kr^3\\,\\hat r\\).' },
    { title: 'Compute the divergence in spherical coordinates', params: { k: 2, r: 0.4, R: 1 }, text: 'For a radial field \\(\\nabla\\cdot\\vE=(1/r^2)\\,d(r^2E_r)/dr\\). Here \\(r^2E_r=k r^5\\), whose derivative is \\(5kr^4\\). Dividing by \\(r^2\\) leaves \\(\\nabla\\cdot\\vE=5kr^2\\). So \\(\\rho=5\\varepsilon_0kr^2\\): the density is zero at the centre and grows with \\(r^2\\).' },
    { title: 'Evaluate at r = 0.4 m', params: { k: 2, r: 0.4, R: 1 }, text: 'With \\(k=2\\) kV/m⁴ and \\(r=0.4\\) m: \\(E=kr^3=128\\) V/m and \\(\\rho=5(8.854\\times10^{-12})(2000)(0.16)\\approx1.42\\times10^{-8}\\) C/m³, that is about 14.2 nC/m³. The orange arrow shows the field at the Gaussian radius.' },
    { title: 'Integrate to get the total charge', params: { k: 2, r: 0.4, R: 1 }, text: 'The charge in a thin shell is \\(\\rho\\,4\\pi r^2dr=20\\pi\\varepsilon_0k\\,r^4dr\\). Integrating from \\(0\\) to \\(R\\): \\(Q(R)=4\\pi\\varepsilon_0kR^5\\). With \\(k=2\\) kV/m⁴ and \\(R=1\\) m this is about 222 nC. The enclosed charge up to radius \\(r\\) follows the same law with \\(r\\) in place of \\(R\\).' },
    { title: 'Push the Gaussian radius outward', params: { k: 2, r: 0.8, R: 1 }, text: 'Moving from \\(r=0.4\\) m to \\(0.8\\) m doubles the radius. The field grows eightfold (\\(E\\propto r^3\\)), the density quadruples (\\(\\rho\\propto r^2\\)) and the enclosed charge grows thirty-two-fold (\\(Q\\propto r^5\\). Check the readouts against these ratios.' },
  ],
});