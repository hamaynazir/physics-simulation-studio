// 2.4 Problem 11 - spherical shell: E = 0 inside, kq/r^2 outside, jump at the surface.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, charge, gaussCircle, W, clamp } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100, rho = p.rho, r = rho * R;
  const raw = C2.sphericalShellField(q, R, r);
  const Emag = Number.isNaN(raw) ? NaN : Math.abs(raw);
  const onShell = Math.abs(rho - 1) < 1e-9;
  const inside = rho < 1 && !onShell;
  const region = onShell ? 'on the shell: E jumps' : inside ? 'inside the shell' : 'outside the shell';
  const flux = onShell ? NaN : inside ? 0 : q / C2.EPS0;
  const Qenc = onShell ? NaN : inside ? 0 : q;
  const surfaceE = C2.KE * Math.abs(q) / (R * R);
  return { q, R, rho, r, Emag, onShell, inside, region, flux, Qenc, surfaceE, zero: q === 0 };
};

export default defineSim({
  id: 'sim24prob11', title: 'Problem 11: inside and outside a spherical shell',
  kicker: 'Worked problem · §2.4',
  sub: 'A thin spherical shell of radius R carries charge q spread evenly over its surface. A concentric Gaussian sphere of radius r < R encloses nothing, so E = 0 inside. For r > R it encloses all of q, so E = kq/r² outside — the shell acts like a point charge at its centre. Right at r = R the field jumps from 0 to kq/R² = σ/ε₀.',
  hint: 'Drag horizontally to grow or shrink the Gaussian sphere through the shell',
  params: [
    { key: 'q', label: 'Shell charge <span class="sym">q</span>', min: -10, max: 10, step: 0.5, value: 4, unit: 'nC' },
    { key: 'R', label: 'Shell radius <span class="sym">R</span>', min: 1, max: 8, step: 0.5, value: 3, unit: 'cm' },
    { key: 'rho', label: 'Gaussian radius ratio <span class="sym">r/R</span>', min: 0.2, max: 2.4, step: 0.05, value: 0.5 },
  ],
  drag: { x: 'rho' },
  legend: [
    { color: COL.b, label: 'Charged shell (radius R)' }, { color: COL.a, label: 'Gaussian sphere (radius r)' }, { color: COL.e, label: 'Field E at radius r' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 198, cy = 224;
    const Rpx = 30 + (p.R / 8) * 36;
    const rpx = Rpx * p.rho;
    const pos = p.q >= 0;
    // radial field arrows outside the shell (true field exists for every r > R)
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + 0.1;
      if (d.zero) break;
      const rIn = Rpx + 11, rOut = Rpx + 29;
      const ra = pos ? rIn : rOut, rb = pos ? rOut : rIn;
      arrow(ctx, cx + Math.cos(a) * ra, cy + Math.sin(a) * ra, cx + Math.cos(a) * rb, cy + Math.sin(a) * rb, { color: 'rgba(249,115,22,.55)', width: 1.7, head: 6 });
    }
    // shell
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 3, fill: 'rgba(37,99,235,.13)' });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + 0.2;
      charge(ctx, cx + Math.cos(a) * Rpx, cy + Math.sin(a) * Rpx, pos, 6, pos ? COL.pos : COL.neg);
    }
    // Gaussian sphere
    gaussCircle(ctx, cx, cy, rpx, `Gaussian sphere r = ${fnum(d.r * 100, 3)} cm`, { color: COL.a });
    // probe at the Gaussian radius on the right
    const px = cx + rpx, py = cy;
    if (!d.zero && !Number.isNaN(d.Emag) && d.Emag > 1e-12) {
      const len = 14 + 66 * (d.Emag / (d.Emag + 12000));
      const s = d.q >= 0 ? 1 : -1;
      arrow(ctx, px, py, px + s * len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
      text(ctx, 'E', px + s * (len + 9), py - 10, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    } else if (d.inside) {
      text(ctx, 'E = 0', px + 10, py + 18, { size: 11.5, weight: 800, color: COL.j, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    }
    probe(ctx, px, py, 'P', d.inside ? COL.j : COL.e, 7);
    const yR = cy + Rpx + 8; const yr = Math.max(cy + rpx + 18, yR + 24);
    dimension(ctx, cx, yR, cx + Rpx, yR, `R = ${fnum(p.R, 3)} cm`, { off: 14 });
    dimension(ctx, cx, yr, px, yr, `r = ${fnum(d.r * 100, 3)} cm`, { off: 14, color: COL.a });
    // panel
    const lines = [
      ['Field at r: |E|', Number.isNaN(d.Emag) ? 'discontinuous at r = R' : `${fnum(d.Emag / 1000, 4)} kV/m`, COL.e],
      ['Gaussian sphere', d.region, d.inside ? COL.j : d.onShell ? COL.f : COL.a],
      ['Charge enclosed Q_enc', Number.isNaN(d.Qenc) ? 'ambiguous on the shell' : `${fnum(d.Qenc * 1e9, 3)} nC`, COL.b],
      ['Net flux Φ_E = Q_enc/ε₀', Number.isNaN(d.flux) ? 'ambiguous on the shell' : `${fnum(d.flux, 4)} V·m`, COL.a],
      ['Field just outside (r → R⁺)', `${fnum(d.surfaceE / 1000, 4)} kV/m`, COL.f],
    ];
    infoPanel(ctx, 452, 22, 292, 'Spherical shell of charge', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Inside: Q_enc = 0 → E = 0.', 452, 170, { size: 10.5, color: COL.j });
    note(ctx, 'Outside: Q_enc = q → E = kq/r²,', 452, 190, { size: 10.5, color: COL.ink2 });
    note(ctx, 'as if q sat at the centre.', 452, 205, { size: 10.5, color: COL.ink2 });
    note(ctx, 'On the shell the surface charge sheet', 452, 225, { size: 10.5, color: COL.f });
    note(ctx, 'makes E jump by σ/ε₀.', 452, 240, { size: 10.5, color: COL.f });
    note(ctx, 'Put r = R exactly to see the readouts', 452, 260, { size: 10.5, color: COL.muted });
    note(ctx, 'flag the discontinuity.', 452, 275, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the violet Gaussian sphere outward; watch the orange field arrow appear only after it crosses the shell.', 16, H - 12, { size: 10.3, weight: 600, color: COL.muted });
    void line; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at the Gaussian radius |E|', Number.isNaN(d.Emag) ? 'undefined (jump)' : fnum(d.Emag / 1000, 4), Number.isNaN(d.Emag) ? '' : 'kV/m', COL.e),
      ro('Region of the Gaussian sphere', d.region, '', d.inside ? COL.j : d.onShell ? COL.f : COL.a),
      ro('Charge enclosed Q_enc', Number.isNaN(d.Qenc) ? 'ambiguous' : fnum(d.Qenc * 1e9, 3), Number.isNaN(d.Qenc) ? '' : 'nC', COL.b),
      ro('Net flux Φ_E = Q_enc/ε₀', Number.isNaN(d.flux) ? 'ambiguous' : fnum(d.flux, 4), Number.isNaN(d.flux) ? '' : 'V·m', COL.a),
      ro('Field just outside the surface k|q|/R²', fnum(d.surfaceE / 1000, 4), 'kV/m', COL.f),
      ro('Gaussian radius r', fnum(d.r * 100, 3), 'cm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Inside the shell (r < R): the Gaussian sphere encloses no charge', tex: String.raw`\oint\vE\cdot d\vA=E\,(4\pi r^2)=\frac{Q_{\text{enc}}}{\varepsilon_0}=0\quad\Rightarrow\quad E=0` },
    { tag: 'Outside the shell (r > R): the Gaussian sphere encloses the whole charge q', tex: String.raw`E\,(4\pi r^2)=\frac{q}{\varepsilon_0}\quad\Rightarrow\quad E=\frac{kq}{r^2}\qquad(r>R)` },
    { tag: 'Current values: q and the chosen radius r', tex: String.raw`r=${fnum(d.r * 100, 3)}\ \text{cm},\quad ${d.inside ? 'r<R:\\ E=0' : d.onShell ? 'r=R:\\ E\\text{ jumps}' : `r>R:\\ E=${fnum(d.Emag, 4)}\\ \\text{V/m}`}` },
    { tag: 'At the surface the field jumps by σ/ε₀ (but the potential is continuous)', tex: String.raw`\sigma=\frac{q}{4\pi R^2},\qquad E(R^+)-E(R^-)=\frac{\sigma}{\varepsilon_0}=\frac{k|q|}{R^2}=${fnum(d.surfaceE, 4)}\ \text{V/m}` },
    { tag: 'Flux: zero inside, q/ε₀ outside', tex: String.raw`\Phi_E(r<R)=0,\qquad \Phi_E(r>R)=\frac{q}{\varepsilon_0}` },
  ],
  presets: [
    { label: 'Gaussian sphere inside the shell (q = 4 nC, R = 3 cm, r = 0.5 R)', params: { q: 4, R: 3, rho: 0.5 } },
    { label: 'Gaussian sphere outside the shell (r = 2 R)', params: { q: 4, R: 3, rho: 2 } },
    { label: 'Larger shell, same inside position (q = 8 nC, R = 5 cm, r = 0.75 R)', params: { q: 8, R: 5, rho: 0.75 } },
    { label: 'Negative shell charge (q = −4 nC, R = 4 cm, r = 1.5 R)', params: { q: -4, R: 4, rho: 1.5 } },
    { label: 'Just outside the surface (q = 4 nC, R = 6 cm, r = 1.2 R)', params: { q: 4, R: 6, rho: 1.2 } },
  ],
  steps: [
    { title: 'Gaussian sphere inside the shell', params: { q: 4, R: 3, rho: 0.5 }, text: 'The shell of radius \\(R=3\\) cm carries \\(q=4\\) nC on its surface. Draw a concentric Gaussian sphere with \\(r=0.5R=1.5\\) cm. No charge lies inside it: \\(Q_{\\text{enc}}=0\\). By spherical symmetry \\(\\vE\\) is radial and equal all over the sphere, so \\(E\\,4\\pi r^2=0\\) and \\(E=0\\) everywhere inside.' },
    { title: 'Cross the shell', params: { q: 4, R: 3, rho: 1.5 }, text: 'Grow the Gaussian sphere to \\(r=1.5R=4.5\\) cm. It now encloses the whole shell, \\(Q_{\\text{enc}}=q\\), so \\(E=kq/r^2\\). With the current numbers \\(E\\approx17.8\\) kV/m and the flux is \\(q/\\varepsilon_0\\approx452\\) V·m.' },
    { title: 'Exactly on the shell', params: { q: 4, R: 3, rho: 1 }, text: 'At \\(r=R\\) the Gaussian sphere lies in the charge sheet itself. The field is discontinuous there: it jumps from \\(0\\) just inside to \\(k|q|/R^2=\\sigma/\\varepsilon_0\\approx39.9\\) kV/m just outside. The readouts show “undefined” and “ambiguous” because the value at the sheet is not defined.' },
    { title: 'A negative shell', params: { q: -4, R: 4, rho: 1.5 }, text: 'Flip the sign of the charge: inside, \\(E\\) is still zero; outside, the field points radially inward (toward the shell) with magnitude \\(k|q|/r^2\\). The flux outside is negative, \\(-|q|/\\varepsilon_0\\), because field lines enter the Gaussian sphere.' },
    { title: 'Far away the shell looks like a point charge', params: { q: 4, R: 6, rho: 2.4 }, text: 'However large the shell, once \\(r>R\\) the only thing that matters is the total charge \\(q\\) and the distance \\(r\\) from the centre. The radius \\(R\\) sets where the field starts, not how it falls off.' },
  ],
});