// 2.4 Problem 18 - hollow shell a <= r <= b with rho = k/r^2.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const k = p.k * 1e-6, a = p.a / 100, b = p.b / 100, r = p.r / 100;
  const Emag = C2.prob18Field(k, a, b, r);
  const inCavity = r < a - 1e-12;
  const inShell = r >= a - 1e-12 && r <= b + 1e-12;
  const region = r < a - 1e-12 ? 'cavity (r < a)' : r <= b + 1e-12 ? 'in the shell (a ≤ r ≤ b)' : 'outside (r > b)';
  const Qenc = inCavity ? 0 : inShell ? 4 * Math.PI * k * (r - a) : 4 * Math.PI * k * (b - a);
  const Qtot = 4 * Math.PI * k * (b - a);
  const rhoHere = inShell ? k / (r * r) : 0;   // C/m^3 at radius r (0 outside the charged shell)
  return { k, a, b, r, Emag, region, Qenc, Qtot, rhoHere, inCavity, inShell };
};

export default defineSim({
  id: 'sim24prob18', title: 'Problem 18: a hollow shell with ρ = k/r²',
  kicker: 'Worked problem · §2.4',
  sub: 'Charge fills the region a ≤ r ≤ b of a sphere with density ρ(r) = k/r² and the cavity r < a is empty. For r between a and b a Gaussian sphere encloses Q_enc = ∫ₐʳ (k/r′²)4πr′² dr′ = 4πk(r − a), so E = k(r − a)/(ε₀r²). In the cavity Q_enc = 0 so E = 0; outside r > b the field is k(b − a)/(ε₀r²), the same as a point charge Q = 4πk(b − a) at the centre.',
  hint: 'Drag horizontally to move the Gaussian sphere from the cavity through the shell to the outside',
  params: [
    { key: 'k', label: 'Density constant <span class="sym">k</span> (ρ = k/r²)', min: 0.05, max: 1, step: 0.01, value: 0.2, unit: 'µC/m' },
    { key: 'a', label: 'Inner radius <span class="sym">a</span>', min: 1, max: 3, step: 0.1, value: 2, unit: 'cm' },
    { key: 'b', label: 'Outer radius <span class="sym">b</span>', min: 3.5, max: 8, step: 0.1, value: 5, unit: 'cm' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 0.1, max: 10, step: 0.1, value: 3.5, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Charged shell a ≤ r ≤ b, ρ = k/r²' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 196, cy = 240, sc = 17.5;
    const apx = p.a * sc, bpx = p.b * sc, rpx = p.r * sc;
    // filled shell (ring) = outer disc minus inner disc
    circle(ctx, cx, cy, bpx, { color: COL.b, width: 2.6, fill: 'rgba(37,99,235,.16)' });
    circle(ctx, cx, cy, apx, { color: COL.b, width: 2, dash: [5, 4], fill: COL.bg });
    // density marks in the shell: denser near the inner edge (rho = k/r^2)
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const dx = i * 21, dy = j * 21, rad = Math.hypot(dx, dy);
      if (rad < apx + 5 || rad > bpx - 5) continue;
      const u = (rad - apx) / Math.max(1, bpx - apx);
      text(ctx, '+', cx + dx, cy + dy + 4, { size: 12 - 3 * u, weight: 800, color: COL.b, align: 'center', alpha: 0.35 + 0.6 * (1 - u) });
    }
    text(ctx, 'empty cavity', cx, cy + 4, { size: 10.5, weight: 700, color: COL.muted, align: 'center' });
    gaussCircle(ctx, cx, cy, rpx, `Gaussian sphere r = ${fnum(p.r, 3)} cm`, { color: COL.a });
    const px = cx + rpx, py = cy;
    if (d.Emag > 0) {
      const len = 16 + 60 * (d.Emag / (d.Emag + 700));
      arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
      text(ctx, 'E', px + len + 9, py - 10, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    } else {
      text(ctx, 'E = 0', px + 22, py + 8, { size: 11.5, weight: 800, color: COL.j, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    }
    probe(ctx, px, py, 'P', d.Emag > 0 ? COL.e : COL.j, 7);
    text(ctx, `a = ${fnum(p.a, 3)} cm`, cx - 12, cy - 12, { size: 10.5, weight: 800, color: COL.b, align: 'right', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, `b = ${fnum(p.b, 3)} cm`, cx - 12, cy + 12, { size: 10.5, weight: 800, color: COL.b, align: 'right', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    dimension(ctx, cx, cy + 20, px, cy + 20, `r = ${fnum(p.r, 3)} cm`, { off: 14, color: COL.a });
    // panel
    const lines = [
      ['Field at r: |E|', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Region', d.region, d.inCavity ? COL.j : COL.a],
      ['Charge enclosed Q_enc', `${fnum(d.Qenc * 1e9, 4)} nC`, COL.b],
      ['Total charge Q = 4πk(b − a)', `${fnum(d.Qtot * 1e9, 4)} nC`, COL.b],
      ['Density at radius r: ρ = k/r²', `${fnum(d.rhoHere * 1e9, 4)} nC/m³`, COL.b],
    ];
    infoPanel(ctx, 446, 22, 298, 'Hollow shell with ρ = k/r²', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Cavity: Q_enc = 0 → E = 0.', 446, 160, { size: 10.5, color: COL.j });
    note(ctx, 'Shell: Q_enc = 4πk(r − a) → E = k(r − a)/(ε₀r²).', 446, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Outside: E = k(b − a)/(ε₀r²), the field', 446, 208, { size: 10.5, color: COL.ink2 });
    note(ctx, 'of a point charge Q at the centre.', 446, 223, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Even though ρ blows up as r → 0, the', 446, 246, { size: 10.5, color: COL.muted });
    note(ctx, 'cavity keeps r ≥ a > 0, so the charge', 446, 261, { size: 10.5, color: COL.muted });
    note(ctx, 'and field stay finite everywhere.', 446, 276, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the Gaussian sphere from the cavity, through the shell, to the outside.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void line; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at the Gaussian radius |E|', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Region of the Gaussian sphere', d.region, '', d.inCavity ? COL.j : COL.a),
      ro('Charge enclosed Q_enc', fnum(d.Qenc * 1e9, 4), 'nC', COL.b),
      ro('Total charge Q = 4πk(b − a)', fnum(d.Qtot * 1e9, 4), 'nC', COL.b),
      ro('Density at radius r: ρ(r) = k/r²', fnum(d.rhoHere * 1e9, 4), 'nC/m³', COL.b),
      ro('Gaussian radius r', fnum(p.r, 3), 'cm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Charge enclosed between a and r (a < r < b): the r′² in ρ cancels the r′² in the volume element', tex: String.raw`Q_{\text{enc}}(r)=\int_a^r \frac{k}{r'^2}\,4\pi r'^2\,dr'=4\pi k\int_a^r dr'=4\pi k\,(r-a)` },
    { tag: 'Gauss’s law for r between a and b', tex: String.raw`E\,(4\pi r^2)=\frac{4\pi k(r-a)}{\varepsilon_0}\quad\Rightarrow\quad E(r)=\frac{k(r-a)}{\varepsilon_0 r^2}\qquad(a<r<b)` },
    { tag: 'Cavity and exterior', tex: String.raw`E=0\ \ (r<a),\qquad E(r)=\frac{k(b-a)}{\varepsilon_0 r^2}\ \ (r>b)` },
    { tag: 'Total charge of the shell', tex: String.raw`Q=4\pi k(b-a)=4\pi(${fnum(d.k, 4)})(${fnum(d.b - d.a, 4)})=${fnum(d.Qtot, 4)}\ \text{C}` },
    { tag: 'Field at the current Gaussian radius', tex: String.raw`r=${fnum(d.r, 4)}\ \text{m}\quad\Rightarrow\quad E=${fnum(d.Emag, 4)}\ \text{V/m}` },
  ],
  presets: [
    { label: 'Default: k = 0.2 µC/m, a = 2 cm, b = 5 cm, r = 3.5 cm (inside the shell)', params: { k: 0.2, a: 2, b: 5, r: 3.5 } },
    { label: 'Gaussian sphere in the cavity (r = 1 cm)', params: { k: 0.2, a: 2, b: 5, r: 1 } },
    { label: 'Gaussian sphere outside (r = 7 cm)', params: { k: 0.2, a: 2, b: 5, r: 7 } },
    { label: 'Thicker, denser shell (k = 0.6 µC/m, a = 1.5 cm, b = 6 cm, r = 4 cm)', params: { k: 0.6, a: 1.5, b: 6, r: 4 } },
    { label: 'Thin shell (k = 0.5 µC/m, a = 3 cm, b = 4 cm, r = 3.4 cm)', params: { k: 0.5, a: 3, b: 4, r: 3.4 } },
  ],
  steps: [
    { title: 'Where is the charge?', params: { k: 0.2, a: 2, b: 5, r: 3.5 }, text: 'Charge sits only in the shell \\(a\\le r\\le b\\), with density \\(\\rho=k/r^2\\). The cavity \\(r&lt;a\\) is empty. With \\(a=2\\) cm, \\(b=5\\) cm and \\(k=0.2\\) µC/m the density falls from \\(k/a^2\\) at the inner wall to \\(k/b^2\\) at the outer wall.' },
    { title: 'Cavity: no enclosed charge', params: { k: 0.2, a: 2, b: 5, r: 1 }, text: 'For a Gaussian sphere of radius \\(r&lt;a\\), no charge is enclosed: \\(Q_{\\text{enc}}=0\\) and therefore \\(E=0\\) throughout the cavity. Drag \\(r\\) below \\(a\\) and the orange arrow disappears.' },
    { title: 'Inside the shell', params: { k: 0.2, a: 2, b: 5, r: 3.5 }, text: 'For \\(a&lt;r&lt;b\\) the enclosed charge is \\(\\int_a^r (k/r\'^2)4\\pi r\'^2dr\'=4\\pi k(r-a)\\). The \\(r\'^2\\) in the density cancels the \\(r\'^2\\) in the volume element, so the integral is trivial. Gauss gives \\(E=k(r-a)/(\\varepsilon_0r^2)\\), about 276 V/m at \\(r=3.5\\) cm.' },
    { title: 'Outside the shell', params: { k: 0.2, a: 2, b: 5, r: 7 }, text: 'For \\(r>b\\) the whole charge \\(Q=4\\pi k(b-a)\\approx75.4\\) nC is enclosed, so \\(E=Q/(4\\pi\\varepsilon_0r^2)=k(b-a)/(\\varepsilon_0r^2)\\). The shell looks like a point charge at its centre. At \\(r=b\\) the inside and outside formulas agree: the field is continuous there.' },
    { title: 'Change the geometry', params: { k: 0.6, a: 1.5, b: 6, r: 4 }, text: 'A thicker shell with larger \\(k\\) holds much more charge and the field inside the shell is stronger. Notice that at fixed \\(r\\) the field depends on \\(k\\) and on how much shell lies inside \\(r\\), not on the density at \\(r\\) itself.' },
  ],
});