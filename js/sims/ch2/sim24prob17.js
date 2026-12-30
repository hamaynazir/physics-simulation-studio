// 2.4 Problem 17 - long cylinder with rho = k r: E = k r^2 / (3 eps0).
import { COL, bg, text, arrow, line, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const k = p.k * 1e-6, r = p.r / 100;
  const Emag = C2.prob17Field(k, r);
  const rho = k * r;
  const lamEnc = 2 * Math.PI * k * Math.pow(r, 3) / 3;
  return { k, r, Emag, rho, lamEnc, rhoN: rho * 1e9, lamN: lamEnc * 1e9 };
};

export default defineSim({
  id: 'sim24prob17', title: 'Problem 17: a cylinder with ρ = kr',
  kicker: 'Worked problem · §2.4',
  sub: 'A very long cylinder carries volume density ρ(r) = kr. A coaxial cylindrical Gaussian surface of radius r and length L encloses charge per unit length λ_enc = ∫₀ʳ (kr′)(2πr′ dr′) = 2πkr³/3. Gauss’s law gives E(2πrL) = λ_enc L/ε₀, so E = kr²/(3ε₀), pointing radially outward from the axis.',
  hint: 'Drag horizontally to move the Gaussian cylinder in or out from the axis',
  params: [
    { key: 'k', label: 'Density constant <span class="sym">k</span> (ρ = kr)', min: 0.5, max: 8, step: 0.5, value: 2, unit: 'µC/m⁴' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 1, max: 8, step: 0.2, value: 3, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Charged cylinder ρ = kr (side view)' }, { color: COL.a, label: 'Gaussian cylinder (radius r)' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 204, cy = 224, yT = 48, yB = 400, half = 160, ry = 13;
    const rpx = 22 + (p.r / 8) * 130;
    // charged cylinder (side view, wide enough that every r lies inside)
    ctx.save(); ctx.fillStyle = 'rgba(37,99,235,.08)'; ctx.fillRect(cx - half, yT, half * 2, yB - yT);
    ctx.strokeStyle = COL.b; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx - half, yT); ctx.lineTo(cx - half, yB); ctx.moveTo(cx + half, yT); ctx.lineTo(cx + half, yB); ctx.stroke(); ctx.restore();
    for (let x = cx - half + 22; x <= cx + half - 18; x += 30) {
      const rel = Math.abs(x - cx) / half;
      for (let y = yT + 26 + ((Math.round((x - cx) / 30) % 2) ? 15 : 0); y <= yB - 18; y += 30) text(ctx, '+', x, y, { size: 10 + 3 * rel, weight: 800, color: COL.b, align: 'center', alpha: 0.22 + 0.6 * rel });
    }
    text(ctx, 'long charged cylinder (side view, ρ = kr)', cx, yT - 14, { size: 11, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // Gaussian cylinder
    ctx.save(); ctx.strokeStyle = 'rgba(124,58,237,.78)'; ctx.lineWidth = 1.9; ctx.setLineDash([6, 5]);
    for (const yy of [yT, yB]) { ctx.beginPath(); ctx.ellipse(cx, yy, rpx, ry, 0, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - rpx, yT); ctx.lineTo(cx - rpx, yB); ctx.moveTo(cx + rpx, yT); ctx.lineTo(cx + rpx, yB); ctx.stroke(); ctx.restore();
    // radial arrows on both sides of the Gaussian cylinder
    for (let i = 0; i < 6; i++) {
      const yy = yT + 34 + i * ((yB - yT - 68) / 5);
      if (Math.abs(yy - cy) < 12) continue;
      arrow(ctx, cx - rpx - 2, yy, cx - rpx - 30, yy, { color: COL.e, width: 2.1, head: 8, alpha: 0.85 });
      arrow(ctx, cx + rpx + 2, yy, cx + rpx + 30, yy, { color: COL.e, width: 2.1, head: 8, alpha: 0.85 });
    }
    const px = cx + rpx, py = cy;
    const len = 16 + 70 * (d.Emag / (d.Emag + 250));
    arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'E', px + len + 9, py - 10, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    dimension(ctx, cx, yB + 22, cx + rpx, yB + 22, `r = ${fnum(p.r, 3)} cm`, { off: 14, color: COL.a });
    const lines = [
      ['Field at r: E = kr²/(3ε₀)', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Density at radius r: ρ(r) = kr', `${fnum(d.rhoN, 4)} nC/m³`, COL.b],
      ['Enclosed λ_enc = 2πkr³/3', `${fnum(d.lamN, 4)} nC/m`, COL.a],
      ['Gaussian radius r', `${fnum(p.r, 3)} cm`, COL.a],
    ];
    infoPanel(ctx, 452, 22, 292, 'Long cylinder with ρ = kr', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Enclosed charge per unit length:', 452, 152, { size: 10.5, color: COL.ink2 });
    note(ctx, 'λ_enc = ∫₀ʳ (kr′)(2πr′ dr′) = 2πkr³/3.', 452, 174, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Gauss: E(2πrL) = λ_enc L/ε₀ → E = kr²/(3ε₀).', 452, 198, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The length L and the ends of the cylinder never contribute.', 452, 222, { size: 10.5, color: COL.muted });
    note(ctx, 'Compare the sphere (Problem 16): there E = kr²/(4ε₀).', 452, 246, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the violet Gaussian cylinder outward: the orange arrow grows as r².', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void line; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at radius r: E = kr²/(3ε₀)', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Charge density at radius r: ρ(r) = kr', fnum(d.rhoN, 4), 'nC/m³', COL.b),
      ro('Charge per unit length enclosed λ_enc = 2πkr³/3', fnum(d.lamN, 4), 'nC/m', COL.a),
      ro('Gaussian radius r', fnum(p.r, 3), 'cm', COL.a),
      ro('Density constant k', fnum(p.k, 3), 'µC/m⁴', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Charge per unit length inside radius r comes from cylindrical shells', tex: String.raw`\lambda_{\text{enc}}(r)=\int_0^r (kr')(2\pi r'\,dr')=2\pi k\int_0^r r'^2\,dr'=\frac{2\pi k r^3}{3}` },
    { tag: 'Gauss’s law for a coaxial cylinder of radius r and length L', tex: String.raw`\oint\vE\cdot d\vA=E\,(2\pi rL)=\frac{\lambda_{\text{enc}}L}{\varepsilon_0}` },
    { tag: 'Substitute λ_enc and cancel L', tex: String.raw`E=\frac{\lambda_{\text{enc}}}{2\pi\varepsilon_0 r}=\frac{kr^2}{3\varepsilon_0}` },
    { tag: 'Current values of k and r', tex: String.raw`E=\frac{(${fnum(d.k, 4)})\times(${fnum(d.r, 4)})^2}{3(8.854\times10^{-12})}=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Charge per unit length inside the current Gaussian cylinder', tex: String.raw`\lambda_{\text{enc}}=\frac{2\pi k r^3}{3}=${fnum(d.lamEnc, 4)}\ \text{C/m}=${fnum(d.lamN, 4)}\ \text{nC/m}` },
  ],
  presets: [
    { label: 'Default: k = 2 µC/m⁴, r = 3 cm', params: { k: 2, r: 3 } },
    { label: 'Close to the axis (r = 1.4 cm)', params: { k: 2, r: 1.4 } },
    { label: 'Twice as far out (r = 6 cm)', params: { k: 2, r: 6 } },
    { label: 'Steeper profile (k = 8 µC/m⁴, r = 1.4 cm)', params: { k: 8, r: 1.4 } },
    { label: 'Large Gaussian cylinder (k = 4 µC/m⁴, r = 8 cm)', params: { k: 4, r: 8 } },
  ],
  steps: [
    { title: 'Choose a coaxial Gaussian cylinder', params: { k: 2, r: 3 }, text: 'The charged cylinder is very long and its density \\(\\rho=kr\\) grows with distance from the axis. Wrap a coaxial Gaussian cylinder of radius \\(r=3\\) cm and length \\(L\\) around the axis. Symmetry makes \\(\\vE\\) radial and constant on the curved wall; the two end caps get no flux.' },
    { title: 'Find the charge per unit length inside r', params: { k: 2, r: 3 }, text: 'Slice the region \\(r\'&lt;r\\) into cylindrical shells: a shell of radius \\(r\'\\) and thickness \\(dr\'\\) has volume \\(2\\pi r\'L\\,dr\'\\) and charge \\((kr\')(2\\pi r\'L\\,dr\')\\). Integrating to \\(r\\) gives \\(\\lambda_{\\text{enc}}=2\\pi kr^3/3\\) — about 0.113 nC per metre here.' },
    { title: 'Apply Gauss’s law', params: { k: 2, r: 3 }, text: 'The flux is \\(E\\,2\\pi rL\\) and the enclosed charge is \\(\\lambda_{\\text{enc}}L\\). Gauss’s law gives \\(E\\,2\\pi rL=\\lambda_{\\text{enc}}L/\\varepsilon_0\\), so \\(E=\\lambda_{\\text{enc}}/(2\\pi\\varepsilon_0r)=kr^2/(3\\varepsilon_0)\\). At \\(k=2\\) µC/m⁴ and \\(r=3\\) cm this is about 67.8 V/m, pointing radially outward.' },
    { title: 'Double the radius', params: { k: 2, r: 6 }, text: 'At \\(r=6\\) cm the enclosed charge per metre is eight times larger (\\(\\lambda_{\\text{enc}}\\propto r^3\\)) while the Gaussian circumference is only twice as long, so the field quadruples: \\(E\\propto r^2\\). The arrow on the probe becomes noticeably longer, and the field itself is four times larger.' },
    { title: 'Denser charge everywhere', params: { k: 4, r: 8 }, text: 'Changing \\(k\\) scales the density, the enclosed charge and the field by the same factor. Compare with Problem 16: for the sphere the result was \\(kr^2/(4\\varepsilon_0)\\); for the long cylinder it is \\(kr^2/(3\\varepsilon_0)\\), because the Gaussian surface is a cylinder rather than a sphere.' },
  ],
});