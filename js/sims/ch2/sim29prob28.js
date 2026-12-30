// 2.9 Problem 28 - capacitance of two concentric spherical shells.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, charge, W, clamp } from './_shared.js';

const derive = (p) => {
  const a = p.a / 100, b = p.b / 100, Q = p.q * 1e-9;
  const C = C2.capSpherical(a, b);
  const Cp = C * 1e12;
  const dV = Q / C;
  const Ea = C2.KE * Q / (a * a);
  const Eb = C2.KE * Q / (b * b);
  const U = 0.5 * Q * dV;
  const Ciso = 4 * Math.PI * C2.EPS0 * a;
  const Uiso = Q * Q / (2 * Ciso);
  const Vcheck = C2.KE * Q * (1 / a - 1 / b);
  return { a, b, Q, C, Cp, dV, Ea, Eb, U, Uiso, Ciso, Vcheck, dVn: dV, Un: U * 1e9 };
};

export default defineSim({
  id: 'sim29prob28', title: 'Problem 28: capacitance of two concentric spherical shells',
  kicker: 'Worked problem · §2.9',
  sub: 'Two concentric conducting spherical shells, inner radius a carrying +q and outer radius b carrying −q, form a spherical capacitor. Gauss’s law gives E = kq/r² only between the shells, so ΔV = (q/4πε₀)(1/a − 1/b) and C = q/ΔV = 4πε₀ab/(b − a). Letting b → ∞ leaves an isolated sphere of radius a with C = 4πε₀a.',
  hint: 'Drag horizontally to move the outer shell radius b; the inner radius a and the charge q are separate controls',
  params: [
    { key: 'a', label: 'Inner shell radius <span class="sym">a</span>', min: 1, max: 3.5, step: 0.1, value: 2, unit: 'cm' },
    { key: 'b', label: 'Outer shell radius <span class="sym">b</span>', min: 4, max: 8, step: 0.1, value: 5, unit: 'cm' },
    { key: 'q', label: 'Charge <span class="sym">q</span> on the inner shell', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC' },
  ],
  drag: { x: 'b' },
  legend: [
    { color: COL.pos, label: 'Inner shell: +q at radius a' }, { color: COL.b, label: 'Outer shell: −q at radius b' }, { color: COL.e, label: 'Field E = kq/r² only in the gap' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 186, cy = 232, sc = 18;
    const rb = p.b * sc, ra = p.a * sc;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, rb, 0, TAU); ctx.arc(cx, cy, ra, 0, TAU, true);
    ctx.fillStyle = 'rgba(249,115,22,.09)'; ctx.fill('evenodd');
    ctx.restore();
    if (rb - ra > 16) for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * TAU + 0.2, c = Math.cos(ang), s = Math.sin(ang);
      arrow(ctx, cx + c * (ra + 4), cy + s * (ra + 4), cx + c * (rb - 4), cy + s * (rb - 4), { color: 'rgba(249,115,22,.6)', width: 1.8, head: 6 });
    }
    circle(ctx, cx, cy, rb, { color: COL.b, width: 3 });
    circle(ctx, cx, cy, ra, { color: COL.pos, width: 3, fill: 'rgba(249,115,22,.14)' });
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * TAU + 0.17;
      charge(ctx, cx + Math.cos(ang) * ra, cy + Math.sin(ang) * ra, true, 6);
      charge(ctx, cx + Math.cos(ang) * rb, cy + Math.sin(ang) * rb, false, 6);
    }
    text(ctx, '+q', cx, cy + 4, { size: 11.5, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    dimension(ctx, cx, cy, cx + ra, cy, `a = ${fnum(p.a, 3)} cm`, { off: -12, color: COL.pos });
    dimension(ctx, cx, cy, cx + rb * 0.72, cy + rb * 0.69, `b = ${fnum(p.b, 3)} cm`, { off: 16, color: COL.b });
    text(ctx, 'E = 0', cx - 22, cy - 22, { size: 10.6, weight: 800, color: COL.j, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, `C = ${fnum(d.Cp, 4)} pF`, cx, Math.min(cy + rb + 30, 440), { size: 11.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Capacitance C = 4πε₀ab/(b − a)', `${fnum(d.Cp, 4)} pF`, COL.a],
      ['Voltage ΔV = q/C', `${fnum(d.dV, 4)} V`, COL.b],
      ['Energy U = q²/2C = ½qΔV', `${fnum(d.Un, 4)} nJ`, COL.f],
      ['Field at the inner shell a: kq/a²', `${fnum(d.Ea / 1000, 4)} kV/m`, COL.pos],
      ['Field at the outer shell b: kq/b²', `${fnum(d.Eb / 1000, 4)} kV/m`, COL.b],
      ['Isolated sphere limit b → ∞: 4πε₀a', `${fnum(d.Ciso * 1e12, 4)} pF`, COL.muted],
    ];
    infoPanel(ctx, 438, 22, 306, 'Spherical capacitor', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'E = 0 for r < a and r > b; E = kq/r² in the gap.', 438, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'ΔV = ∫a→b (kq/r²) dr = kq(1/a − 1/b) = q/C.', 438, 205, { size: 10.5, color: COL.e });
    note(ctx, 'C = q/ΔV = 4πε₀ab/(b − a):', 438, 226, { size: 10.5, color: COL.ink2 });
    note(ctx, 'it grows with a and with how close the shells are.', 438, 241, { size: 10.5, color: COL.ink2 });
    note(ctx, 'b → ∞ gives C = 4πε₀a: an isolated sphere.', 438, 262, { size: 10.5, color: COL.j });
    note(ctx, 'Doubling q doubles ΔV and quadruples U: U = q²/2C.', 438, 283, { size: 10.5, color: COL.f });
    text(ctx, 'Drag the outer shell b: C falls as the shells separate, and ΔV rises in step with it.', 16, H - 10, { size: 10.3, weight: 600, color: COL.muted });
    void line; void W; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Capacitance C = 4πε₀ab/(b − a)', fnum(d.Cp, 4), 'pF', COL.a),
      ro('Voltage ΔV = q/C', fnum(d.dV, 4), 'V', COL.b),
      ro('Energy U = q²/2C = ½qΔV', fnum(d.Un, 4), 'nJ', COL.f),
      ro('Field at the inner shell a: kq/a²', fnum(d.Ea / 1000, 4), 'kV/m', COL.pos),
      ro('Field at the outer shell b: kq/b²', fnum(d.Eb / 1000, 4), 'kV/m', COL.b),
      ro('Isolated sphere limit b → ∞: 4πε₀a', fnum(d.Ciso * 1e12, 4), 'pF', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Field between the shells only', tex: String.raw`E=\frac{kq}{r^2}\qquad (a<r<b)` },
    { tag: 'Integrate to get the potential difference', tex: String.raw`\Delta V=\frac{q}{4\pi\varepsilon_0}\left(\frac{1}{a}-\frac{1}{b}\right)` },
    { tag: 'Capacitance C = q/ΔV', tex: String.raw`C=\frac{q}{\Delta V}=\frac{4\pi\varepsilon_0 ab}{b-a}=${fnum(d.Cp, 4)}\ \text{pF}` },
    { tag: 'Limit b → ∞: an isolated conducting sphere', tex: String.raw`C\to4\pi\varepsilon_0 a=${fnum(d.Ciso * 1e12, 4)}\ \text{pF}` },
    { tag: 'Current voltage and stored energy', tex: String.raw`\Delta V=${fnum(d.dV, 4)}\ \text{V},\qquad U=\frac{q^2}{2C}=${fnum(d.Un, 4)}\ \text{nJ}` },
  ],
  presets: [
    { label: 'Default: a = 2 cm, b = 5 cm, q = 5 nC', params: { a: 2, b: 5, q: 5 } },
    { label: 'Outer shell farther (b = 8 cm)', params: { a: 2, b: 8, q: 5 } },
    { label: 'Small inner shell (a = 1 cm, b = 4 cm)', params: { a: 1, b: 4, q: 5 } },
    { label: 'Thin gap, big charge (a = 3.5 cm, b = 4 cm, q = 20 nC)', params: { a: 3.5, b: 4, q: 20 } },
    { label: 'Same shells, more charge (q = 15 nC)', params: { a: 2, b: 5, q: 15 } },
  ],
  steps: [
    { title: 'Find the field with Gauss’s law', params: { a: 2, b: 5, q: 5 }, text: 'A Gaussian sphere of radius \\(r\\) between the shells encloses only the inner charge \\(+q\\), so \\(E=kq/r^2\\) radially. Inside \\(a\\) and outside \\(b\\) the enclosed charge is zero. With \\(a=2\\) cm, \\(b=5\\) cm and \\(q=5\\) nC the capacitance comes out at \\(C\\approx3.709\\) pF.' },
    { title: 'Integrate E to get ΔV', params: { a: 2, b: 5, q: 5 }, text: 'The potential difference between the shells is \\(\\Delta V=\\int_a^b(kq/r^2)\\,dr=kq(1/a-1/b)\\). Numerically \\(\\Delta V\\approx1348\\) V: the inner shell sits at the higher potential. Notice that \\(\\Delta V\\propto q\\), with the constant of proportionality depending only on the radii.' },
    { title: 'C = q/ΔV', params: { a: 2, b: 5, q: 5 }, text: 'Dividing \\(q\\) by \\(\\Delta V\\) gives \\(C=4\\pi\\varepsilon_0ab/(b-a)\\approx3.709\\) pF. Checking with the numbers: \\(5\\ \\text{nC}/1348\\ \\text{V}=3.71\\ \\text{pF}\\). The charge cancels out of \\(C\\) — capacitance is purely geometric. The stored energy is \\(U=\\tfrac12q\\Delta V\\approx3370\\) nJ.' },
    { title: 'The isolated sphere limit', params: { a: 2, b: 8, q: 5 }, text: 'Move the outer shell out to \\(b=8\\) cm: \\(C\\) falls to about \\(2.97\\) pF because \\(ab/(b-a)\\) decreases, and \\(\\Delta V\\) rises. Letting \\(b\\to\\infty\\) removes the outer shell completely and \\(C\\to4\\pi\\varepsilon_0a=2.226\\) pF, the capacitance of an isolated conducting sphere of radius \\(a\\) — the reference readout shows this limit for any \\(b\\).' },
    { title: 'A thin gap is a big capacitor', params: { a: 3.5, b: 4, q: 20 }, text: 'Bring the shells to within 0.5 cm (\\(a=3.5\\) cm, \\(b=4\\) cm). The capacitance jumps to about 31.15 pF, so \\(q=20\\) nC needs only \\(\\Delta V\\approx642\\) V and stores \\(U\\approx6.42\\) µJ. The gap is small compared with the radius, and the field is almost uniform between the shells — just like a parallel-plate capacitor wrapped into a sphere.' },
  ],
});