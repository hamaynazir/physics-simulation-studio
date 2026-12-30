// 2.6 Problem 23 - potential of an infinite line of charge: infinity cannot be the zero.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const lam = p.lambda * 1e-9;
  const V = C2.wirePotential(lam, p.r, p.a);
  const E = C2.infiniteLineField(lam, p.r);
  const drop = 2 * C2.KE * lam * Math.LN2;      // V(r) - V(2r)
  return { lam, V, E, drop };
};

export default defineSim({
  id: 'sim26prob23', title: 'Problem 23: an infinite wire — infinity cannot be the zero of potential',
  kicker: 'Worked problem · §2.6',
  sub: 'An infinite line of charge with density λ has field E = λ/(2πε₀r) = 2kλ/r, pointing radially away when λ > 0. Integrating E from infinity gives ln R, which diverges as R → ∞, so the potential of an infinite wire cannot be zero at infinity. Instead pick a reference radius a and set V(a) = 0: then V(r) = −2kλ ln(r/a). Changing a only shifts V by a constant; the field is untouched.',
  hint: 'Drag horizontally to move the probe radius r; use the a control to move the reference radius',
  params: [
    { key: 'lambda', label: 'Line charge density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0.1, max: 2, step: 0.02, value: 0.4, unit: 'm' },
    { key: 'a', label: 'Reference radius <span class="sym">a</span> (where V = 0)', min: 0.1, max: 1, step: 0.05, value: 0.2, unit: 'm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.b, label: 'Infinite line of charge (end-on view of the wire)' }, { color: COL.a, label: 'Reference radius a and probe radius r' }, { color: COL.e, label: 'Field E = 2kλ/r at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const xw = 132, cy = 236, sc = 102;
    const xa = xw + p.a * sc, xp = xw + p.r * sc;
    line(ctx, xw, 46, xw, 428, { color: COL.b, width: 4 });
    text(ctx, '∞', xw, 36, { size: 16, weight: 800, color: COL.b, align: 'center' });
    text(ctx, '∞', xw, 446, { size: 15, weight: 800, color: COL.b, align: 'center' });
    text(ctx, `λ = ${fnum(p.lambda, 3)} nC/m`, xw + 12, 66, { size: 10.8, weight: 800, color: COL.b, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // reference radius a: V = 0
    line(ctx, xa, 84, xa, 384, { color: COL.a, width: 1.8, dash: [6, 5] });
    text(ctx, `r = a = ${fnum(p.a, 3)} m`, xa + 4, 398, { size: 10.4, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, '(here V ≡ 0)', xa + 4, 414, { size: 10, weight: 700, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // probe
    line(ctx, xw, cy, xp, cy, { color: 'rgba(43,58,87,.4)', width: 1.2, dash: [4, 4] });
    const len = 12 + 46 * (d.E / (d.E + 800));
    const s = p.lambda >= 0 ? 1 : -1;
    arrow(ctx, xp, cy, xp + s * len, cy, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    text(ctx, 'E', xp + s * (len + 8), cy - 11, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    probe(ctx, xp, cy, 'P', COL.a, 7);
    text(ctx, `r = ${fnum(p.r, 3)} m`, (xw + xp) / 2 + 4, cy + 22, { size: 10.6, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `V(r) = ${fnum(d.V, 4)} V`, Math.min(xp, 360), cy - 34, { size: 11.2, weight: 800, color: COL.a, align: 'left', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Potential relative to r = a: V(r)', `${fnum(d.V, 4)} V`, COL.a],
      ['Field at the probe: E = 2kλ/r', `${fnum(d.E, 4)} V/m`, COL.e],
      ['Probe radius r', `${fnum(p.r, 3)} m`, COL.a],
      ['Reference radius a (set to V = 0)', `${fnum(p.a, 3)} m`, COL.a],
      ['Line charge density λ', `${fnum(p.lambda, 3)} nC/m`, COL.b],
      ['Potential at infinity', 'diverges (ln R)', COL.f],
    ];
    infoPanel(ctx, 440, 22, 304, 'Reference radius instead of infinity', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'E = λ/(2πε₀r) = 2kλ/r, radially away from a', 440, 180, { size: 10.5, color: COL.ink2 });
    note(ctx, 'positive wire.', 440, 195, { size: 10.5, color: COL.ink2 });
    note(ctx, 'V is defined only up to a constant: pick', 440, 216, { size: 10.5, color: COL.ink2 });
    note(ctx, 'V = 0 at r = a.', 440, 231, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Moving a shifts V everywhere by the same', 440, 252, { size: 10.5, color: COL.ink2 });
    note(ctx, 'constant; the field E is not affected at all.', 440, 267, { size: 10.5, color: COL.ink2 });
    note(ctx, `Each doubling of r lowers V by`, 440, 289, { size: 10.5, color: COL.j });
    note(ctx, `2kλ ln 2 = ${fnum(d.drop, 4)} V.`, 440, 304, { size: 10.5, color: COL.j });
    text(ctx, 'Drag the probe outward: V falls logarithmically, E falls as 1/r, and the reference line only sets the zero.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void circle; void TAU; void dimension; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential relative to r = a: V(r)', fnum(d.V, 4), 'V', COL.a),
      ro('Field at the probe: E = 2kλ/r', fnum(d.E, 4), 'V/m', COL.e),
      ro('Probe radius r', fnum(p.r, 3), 'm', COL.a),
      ro('Reference radius a (where V = 0)', fnum(p.a, 3), 'm', COL.a),
      ro('Line charge density λ', fnum(p.lambda, 3), 'nC/m', COL.b),
      ro('Potential at infinity', 'diverges', '', COL.f),
    ];
  },
  equations: (p, d) => [
    { tag: 'Field of an infinite line of charge', tex: String.raw`E(r)=\frac{\lambda}{2\pi\varepsilon_0 r}=\frac{2k\lambda}{r}` },
    { tag: 'Integrate from the reference radius a', tex: String.raw`V(r)-V(a)=-\int_a^r\frac{2k\lambda}{r'}\,dr'` },
    { tag: 'With V(a) = 0 the answer is a logarithm', tex: String.raw`V(r)=-2k\lambda\ln\frac{r}{a}` },
    { tag: 'Why R → ∞ fails: the logarithm diverges', tex: String.raw`\int_a^R\frac{dr'}{r'}=\ln\frac{R}{a}\ \longrightarrow\ \infty` },
    { tag: 'Current values with the zero placed at r = a', tex: String.raw`V(r)=${fnum(d.V, 4)}\ \text{V},\qquad E(r)=${fnum(d.E, 4)}\ \text{V/m}` },
    { tag: 'Doubling the distance subtracts a fixed amount', tex: String.raw`V(2r)-V(r)=-2k\lambda\ln 2=${fnum(-d.drop, 4)}\ \text{V}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, r = 0.4 m, reference a = 0.2 m', params: { lambda: 5, r: 0.4, a: 0.2 } },
    { label: 'Closer to the wire (r = 0.16 m)', params: { lambda: 5, r: 0.16, a: 0.2 } },
    { label: 'Farther from the wire (r = 0.8 m)', params: { lambda: 5, r: 0.8, a: 0.2 } },
    { label: 'Reference moved out to a = 0.5 m', params: { lambda: 5, r: 0.4, a: 0.5 } },
    { label: 'Denser wire: λ = 15 nC/m, r = 1.2 m, reference a = 1 m', params: { lambda: 15, r: 1.2, a: 1 } },
  ],
  steps: [
    { title: 'Why infinity cannot be the zero', params: { lambda: 5, r: 0.4, a: 0.2 }, text: 'To find \\(V(r)\\) you would integrate \\(E=2k\\lambda/r\\) inward from infinity. Each decade of distance adds the same amount and the integral grows like \\(\\ln R\\), without bound. An infinite wire carries infinite charge, so no finite answer exists for \\(V(\\infty)=0\\). We must give up that convention.' },
    { title: 'Choose a reference radius a', params: { lambda: 5, r: 0.4, a: 0.2 }, text: 'Pick any radius \\(a\\) and declare \\(V(a)=0\\). Integrating from \\(a\\) to \\(r\\) gives \\(V(r)=-2k\\lambda\\ln(r/a)\\). With \\(\\lambda=5\\) nC/m, \\(a=0.2\\) m and \\(r=0.4\\) m: \\(\\ln(r/a)=\\ln 2\\), so \\(V\\approx-62.3\\) V. The potential is negative beyond the reference circle because the outward field pushes a positive test charge there.' },
    { title: 'The field does not care about the reference', params: { lambda: 5, r: 0.4, a: 0.5 }, text: 'Move the reference to \\(a=0.5\\) m. The probe is now inside the reference circle, so \\(V=+20.0\\) V; at \\(r=0.4\\) m the number changed from \\(-62.3\\) V to \\(+20.0\\) V. But the field at the probe is still \\(E=2k\\lambda/r\\approx224.7\\) V/m — a constant shift of \\(V\\) leaves \\(E=-dV/dr\\) unchanged, and only differences of \\(V\\) are physical.' },
    { title: 'Closer to the wire', params: { lambda: 5, r: 0.16, a: 0.2 }, text: 'At \\(r=0.16\\) m (inside the reference circle), \\(\\ln(r/a)=\\ln 0.8&lt;0\\), so \\(V\\approx+20.0\\) V, and the field has grown to \\(E\\approx561.7\\) V/m. Approaching the wire, the potential rises without limit: the model of a line with zero thickness breaks down very close to it.' },
    { title: 'Doubling r subtracts a constant', params: { lambda: 15, r: 1.2, a: 1 }, text: 'Because \\(\\ln(2r/a)=\\ln(r/a)+\\ln 2\\), doubling the distance always changes \\(V\\) by the same amount \\(-2k\\lambda\\ln 2\\), whatever \\(r\\) is. With \\(\\lambda=15\\) nC/m that step is about \\(-186.9\\) V. Here \\(V(1.2\\,\\text{m})\\approx-49.2\\) V relative to \\(a=1\\) m, while \\(E=2k\\lambda/r\\) is still \\(224.7\\) V/m — equal steps in the logarithm for equal multiplications of \\(r\\).' },
  ],
});