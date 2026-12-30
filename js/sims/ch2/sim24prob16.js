// 2.4 Problem 16 - sphere with rho = k r: Q_enc = pi k r^4, E = k r^2 / (4 eps0).
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const k = p.k * 1e-6, r = p.r / 100;
  const Emag = C2.prob16Field(k, r);
  const rho = k * r;                       // C/m^3 at radius r
  const Qenc = Math.PI * k * Math.pow(r, 4);
  return { k, r, Emag, rho, Qenc, rhoN: rho * 1e9, QpC: Qenc * 1e12 };
};

export default defineSim({
  id: 'sim24prob16', title: 'Problem 16: a sphere with ρ = kr',
  kicker: 'Worked problem · §2.4',
  sub: 'A sphere of radius R carries a volume density ρ(r) = kr that grows in proportion to the distance from the centre. A Gaussian sphere of radius r < R encloses Q_enc = ∫₀ʳ (kr′)(4πr′²) dr′ = πkr⁴, so Gauss’s law gives E(4πr²) = πkr⁴/ε₀, i.e. E = kr²/(4ε₀), pointing radially outward.',
  hint: 'Drag horizontally to move the Gaussian sphere to a larger or smaller radius',
  params: [
    { key: 'k', label: 'Density constant <span class="sym">k</span> (ρ = kr)', min: 0.5, max: 8, step: 0.5, value: 2, unit: 'µC/m⁴' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 1, max: 10, step: 0.2, value: 4, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Charge distribution ρ = kr' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 214, cy = 240;
    const rpx = 26 + (p.r / 10) * 148;
    const Rpx = 174;
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.6, fill: 'rgba(37,99,235,.09)' });
    // density markers: more concentrated toward the edge (rho = k r)
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const dx = i * Rpx * 0.22, dy = j * Rpx * 0.22, rad = Math.hypot(dx, dy) / Rpx;
      if (rad > 0.9) continue;
      const a = 0.18 + 0.75 * rad;
      text(ctx, '+', cx + dx, cy + dy + 4, { size: 10.5 + 2.5 * rad, weight: 800, color: COL.b, align: 'center', alpha: a });
    }
    text(ctx, 'ρ(r) = kr grows outward', cx, cy + Rpx + 20, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    gaussCircle(ctx, cx, cy, rpx, `Gaussian sphere r = ${fnum(p.r, 3)} cm`, { color: COL.a });
    const px = cx + rpx, py = cy;
    const len = 16 + 66 * (d.Emag / (d.Emag + 420));
    arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + len * 0.55, py - 14, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    dimension(ctx, cx, cy, px, cy, `r = ${fnum(p.r, 3)} cm`, { off: -16, color: COL.a });
    const lines = [
      ['Field at r: E = kr²/(4ε₀)', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Density at radius r: ρ(r) = kr', `${fnum(d.rhoN, 4)} nC/m³`, COL.b],
      ['Charge enclosed Q_enc = πkr⁴', `${fnum(d.QpC, 4)} pC`, COL.a],
      ['Gaussian radius r', `${fnum(p.r, 3)} cm`, COL.a],
    ];
    infoPanel(ctx, 452, 22, 292, 'Sphere with ρ = kr', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Take a thin shell of radius r′ and', 452, 152, { size: 10.5, color: COL.ink2 });
    note(ctx, 'thickness dr′:', 452, 167, { size: 10.5, color: COL.ink2 });
    note(ctx, 'dq = ρ(r′) 4πr′² dr′ = 4πk r′³ dr′.', 452, 188, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Integrate from 0 to r: Q_enc = π k r⁴.', 452, 210, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Gauss: E(4πr²) = πkr⁴/ε₀ → E = kr²/(4ε₀).', 452, 232, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The field grows as r², faster than the', 452, 256, { size: 10.5, color: COL.muted });
    note(ctx, 'linear r of a uniform sphere.', 452, 271, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the violet Gaussian sphere outward: E grows in proportion to r².', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void line; void circle; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at radius r: E = kr²/(4ε₀)', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Charge density at radius r: ρ(r) = kr', fnum(d.rhoN, 4), 'nC/m³', COL.b),
      ro('Charge enclosed Q_enc = πkr⁴', fnum(d.QpC, 4), 'pC', COL.a),
      ro('Gaussian radius r', fnum(p.r, 3), 'cm', COL.a),
      ro('Density constant k', fnum(p.k, 3), 'µC/m⁴', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Charge in a thin shell of radius r′: dq = ρ(r′) 4πr′² dr′', tex: String.raw`dq=(kr')(4\pi r'^2\,dr')=4\pi k\,r'^3\,dr'` },
    { tag: 'Integrate from the centre to the Gaussian radius r', tex: String.raw`Q_{\text{enc}}(r)=\int_0^r 4\pi k\,r'^3\,dr'=\pi k r^4` },
    { tag: 'Gauss’s law for a sphere of radius r', tex: String.raw`E\,(4\pi r^2)=\frac{Q_{\text{enc}}}{\varepsilon_0}=\frac{\pi k r^4}{\varepsilon_0}\quad\Rightarrow\quad E=\frac{k r^2}{4\varepsilon_0}` },
    { tag: 'Current values of k and r', tex: String.raw`E=\frac{(${fnum(d.k, 4)})\times(${fnum(d.r, 4)})^2}{4(8.854\times10^{-12})}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Charge enclosed at the current radius', tex: String.raw`Q_{\text{enc}}=\pi k r^4=\pi(${fnum(d.k, 4)})(${fnum(d.r, 4)})^4=${fnum(d.Qenc, 4)}\ \text{C}` },
  ],
  presets: [
    { label: 'Default: k = 2 µC/m⁴, r = 4 cm', params: { k: 2, r: 4 } },
    { label: 'Nearer the centre (r = 2 cm)', params: { k: 2, r: 2 } },
    { label: 'Near the outer edge (r = 8 cm)', params: { k: 2, r: 8 } },
    { label: 'Steeper density profile (k = 8 µC/m⁴, r = 2 cm)', params: { k: 8, r: 2 } },
    { label: 'Deep inside the largest sphere (k = 4 µC/m⁴, r = 10 cm)', params: { k: 4, r: 10 } },
  ],
  steps: [
    { title: 'Build the charge inside r from shells', params: { k: 2, r: 4 }, text: 'The density is \\(\\rho(r)=kr\\), zero at the centre and largest at the edge. To find the charge inside a Gaussian sphere of radius \\(r=4\\) cm, slice that region into thin spherical shells of radius \\(r\'\\) and thickness \\(dr\'\\). Each shell has volume \\(4\\pi r\'^2dr\'\\) and charge \\(dq=k r\'\\cdot4\\pi r\'^2dr\'=4\\pi k\\,r\'^3dr\'\\).' },
    { title: 'Integrate', params: { k: 2, r: 4 }, text: 'Add the shells: \\(Q_{\\text{enc}}(r)=\\int_0^r 4\\pi k\\,r\'^3\\,dr\'=\\pi k r^4\\). Unlike a uniform sphere (where \\(Q\\propto r^3\\), here the charge grows as the fourth power of \\(r\\) because the outer shells are both bigger and denser.' },
    { title: 'Apply Gauss’s law', params: { k: 2, r: 4 }, text: 'Spherical symmetry makes \\(\\vE\\) radial and constant on the Gaussian sphere: \\(E\\,4\\pi r^2=\\pi k r^4/\\varepsilon_0\\). Solve: \\(E=kr^2/(4\\varepsilon_0)\\), directed outward for \\(k>0\\). With \\(k=2\\) µC/m⁴ and \\(r=4\\) cm, \\(E\\approx90.3\\) V/m.' },
    { title: 'Double the radius', params: { k: 2, r: 8 }, text: 'Move the Gaussian sphere from \\(r=4\\) cm to \\(r=8\\) cm. The enclosed charge grows sixteen-fold (since \\(Q\\propto r^4\\)) while the Gaussian area grows only four-fold, so the field quadruples — consistent with \\(E\\propto r^2\\).' },
    { title: 'Change the profile', params: { k: 8, r: 2 }, text: 'Increasing \\(k\\) multiplies the density at every radius, and therefore the enclosed charge and the field, by the same factor. At \\(k=8\\) µC/m⁴ the density at \\(r=2\\) cm is \\(\\rho=kr=160\\) nC/m³ and the field is four times that of the default \\(k\\) at the same \\(r\\).' },
  ],
});