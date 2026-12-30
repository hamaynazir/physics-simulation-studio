// 2.6 Problem 24 - potential above the centre of a finite line of charge.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const lam = p.lambda * 1e-9, l = p.l, z = p.z;
  const V = C2.lineSegmentPotential(lam, l, z);
  const E = C2.lineSegmentMidField(lam, l, z)[2];
  const Q = 2 * lam * l;
  const Vpt = C2.KE * Q / z;                 // point-charge estimate kQ/z
  return { lam, l, z, V, E, Q, Vpt, ratio: V / Vpt };
};

export default defineSim({
  id: 'sim26prob24', title: 'Problem 24: potential above the centre of a finite line',
  kicker: 'Worked problem · §2.6',
  sub: 'A straight line of length 2l carries uniform charge density λ. On the perpendicular bisector, at height z above the centre, each element dq = λ dx sits at distance √(z² + x²) from the field point. Adding up the contributions gives V = 2kλ ln((l + √(z² + l²))/z) = 2kλ sinh⁻¹(l/z). Far away (z ≫ l) this approaches the point-charge result kQ/z with Q = 2λl.',
  hint: 'Drag horizontally to move the probe along the perpendicular bisector; change λ, l and z with the controls',
  params: [
    { key: 'lambda', label: 'Line charge density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'l', label: 'Line half-length <span class="sym">l</span> (total length 2l)', min: 0.05, max: 1, step: 0.05, value: 0.2, unit: 'm' },
    { key: 'z', label: 'Height above the centre <span class="sym">z</span>', min: 0.05, max: 2, step: 0.05, value: 0.3, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Finite line of charge (length 2l)' }, { color: COL.a, label: 'Probe P on the bisector' }, { color: COL.e, label: 'Field E at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 206, yl = 378, sc = 150;
    const lpx = p.l * sc, yP = yl - p.z * sc;
    // line of charge
    line(ctx, cx - lpx, yl, cx + lpx, yl, { color: COL.b, width: 5 });
    const marks = Math.max(3, Math.round(2 * lpx / 14));
    for (let i = 0; i < marks; i++) { const x = cx - lpx + (2 * lpx) * (i + 0.5) / marks; text(ctx, '+', x, yl + 4, { size: 9.5, weight: 800, color: '#ffffff', align: 'center' }); }
    // half-length dimension
    dimension(ctx, cx, yl + 20, cx + lpx, yl + 20, `l = ${fnum(p.l, 3)} m`, { off: 14, color: COL.b });
    // vertical dashed from centre to probe
    line(ctx, cx, yl, cx, yP, { color: 'rgba(43,58,87,.4)', width: 1.2, dash: [4, 4] });
    // height label stays between probe and line, to the right of the dashed axis
    const mid = (yl + yP) / 2;
    const zy = clamp(mid, yP + 24, yl - 12);
    text(ctx, `z = ${fnum(p.z, 3)} m`, cx + 10, zy, { size: 10.6, weight: 800, color: COL.a, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // distance to an end (illustrating r): label sits left of the dashed slant, clear of the line
    line(ctx, cx - lpx, yl, cx, yP, { color: 'rgba(124,58,237,.5)', width: 1.3, dash: [5, 4] });
    text(ctx, 'r = √(z² + x²)', cx - lpx / 2 - 10, Math.min(mid + 14, yl - 15), { size: 9.8, weight: 700, color: COL.a, align: 'right', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    // field arrow at probe (up for λ > 0)
    const fl = 14 + 58 * (d.E / (d.E + 1200));
    const alen = Math.max(10, Math.min(fl, yP - 34));
    const s = p.lambda >= 0 ? 1 : -1;
    arrow(ctx, cx, yP, cx, yP - s * alen, { color: COL.e, width: 3.6, head: 11, glow: 6 });
    // with a short arrow the E label goes to its left (clear of the P label on the right)
    text(ctx, 'E', alen < 24 ? cx - 12 : cx + 10, yP - s * alen - (alen < 24 ? 4 : 6), { size: 12, weight: 800, color: COL.e, align: alen < 24 ? 'right' : 'left', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    probe(ctx, cx, yP, 'P', COL.a, 7);
    text(ctx, `V = ${fnum(d.V, 4)} V`, cx + 28, yP + 2, { size: 11.2, weight: 800, color: COL.a, align: 'left', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    text(ctx, `2l = ${fnum(2 * p.l, 3)} m,  Q = 2λl = ${fnum(d.Q * 1e9, 3)} nC`, cx, yl + 50, { size: 10.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    const lines = [
      ['Potential at the probe V(z)', `${fnum(d.V, 4)} V`, COL.a],
      ['Field at the probe E(z)', `${fnum(d.E, 4)} V/m`, COL.e],
      ['Point-charge estimate kQ/z', `${fnum(d.Vpt, 4)} V`, COL.muted],
      ['Ratio V / (kQ/z)', `${fnum(d.ratio, 3)}`, COL.b],
      ['Height z', `${fnum(p.z, 3)} m`, COL.a],
      ['Half-length l, density λ', `${fnum(p.l, 3)} m, ${fnum(p.lambda, 3)} nC/m`, COL.b],
    ];
    infoPanel(ctx, 440, 22, 304, 'Potential above a finite line', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Each element dq = λ dx contributes kλ dx/√(z² + x²).', 440, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Add them: V = 2kλ ln((l + √(z² + l²))/z)', 440, 206, { size: 10.5, color: COL.ink2 });
    note(ctx, '= 2kλ asinh(l/z).', 440, 221, { size: 10.5, color: COL.ink2 });
    note(ctx, 'V grows only logarithmically as z → 0.', 440, 242, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Field on the axis: E = 2kλl / (z√(z² + l²)).', 440, 264, { size: 10.5, color: COL.e });
    note(ctx, 'At z ≫ l, V → k(2λl)/z: a point charge.', 440, 286, { size: 10.5, color: COL.j });
    text(ctx, 'Drag P up and down: close in, V changes slowly (logarithm); far away, it falls like 1/z.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void circle; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V(z)', fnum(d.V, 4), 'V', COL.a),
      ro('Field at the probe E(z)', fnum(d.E, 4), 'V/m', COL.e),
      ro('Point-charge estimate kQ/z', fnum(d.Vpt, 4), 'V', COL.muted),
      ro('Ratio V / (kQ/z)', fnum(d.ratio, 3), '', COL.b),
      ro('Total charge Q = 2λl', fnum(d.Q * 1e9, 3), 'nC', COL.b),
      ro('Height z', fnum(p.z, 3), 'm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Each element dq = λ dx at distance √(z² + x²)', tex: String.raw`dV=\frac{k\,dq}{r}=\frac{k\lambda\,dx}{\sqrt{z^2+x^2}}` },
    { tag: 'Integrate x from −l to +l', tex: String.raw`V=2k\lambda\ln\frac{l+\sqrt{z^2+l^2}}{z}` },
    { tag: 'Equivalent inverse-hyperbolic form', tex: String.raw`V=2k\lambda\,\text{arsinh}\frac{l}{z}` },
    { tag: 'Field on the bisector, pointing along +z for λ > 0', tex: String.raw`E_z=\frac{2k\lambda l}{z\sqrt{z^2+l^2}}` },
    { tag: 'Current values', tex: String.raw`V=${fnum(d.V, 4)}\ \text{V},\qquad E_z=${fnum(d.E, 4)}\ \text{V/m}` },
    { tag: 'Far away (z ≫ l): a point charge of Q = 2λl', tex: String.raw`V\to\frac{k(2\lambda l)}{z}=\frac{kQ}{z}\quad (z\gg l)` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, l = 0.2 m, z = 0.3 m', params: { lambda: 5, l: 0.2, z: 0.3 } },
    { label: 'Very close to the line (z = 0.05 m)', params: { lambda: 5, l: 0.2, z: 0.05 } },
    { label: 'Far above the line (z = 1.5 m)', params: { lambda: 5, l: 0.2, z: 1.5 } },
    { label: 'Long, dense line (λ = 15 nC/m, l = 0.8 m, z = 0.4 m)', params: { lambda: 15, l: 0.8, z: 0.4 } },
    { label: 'Short, weak line (λ =2 nC/m, l = 0.05 m, z = 0.5 m)', params: { lambda: 2, l: 0.05, z: 0.5 } },
  ],
  steps: [
    { title: 'Add up the charge elements', params: { lambda: 5, l: 0.2, z: 0.3 }, text: 'Cut the line into elements \\(dq=\\lambda\\,dx\\) at position \\(x\\) along the line. Each is a distance \\(r=\\sqrt{z^2+x^2}\\) from the field point, so it adds \\(dV=k\\lambda\\,dx/\\sqrt{z^2+x^2}\\). Potential is a scalar, so we add these numbers directly — no vector components to worry about.' },
    { title: 'Integrate over the whole line', params: { lambda: 5, l: 0.2, z: 0.3 }, text: 'With \\(u=x/z\\), the integral of \\(du/\\sqrt{1+u^2}\\) is \\(\\text{asinh}\\,u\\). Between \\(-l\\) and \\(+l\\) the two halves add: \\(V=2k\\lambda\\,\\text{asinh}(l/z)=2k\\lambda\\ln((l+\\sqrt{z^2+l^2})/z)\\). For \\(\\lambda=5\\) nC/m, \\(l=0.2\\) m and \\(z=0.3\\) m this gives \\(V\\approx56.2\\) V.' },
    { title: 'Very close to the line', params: { lambda: 5, l: 0.2, z: 0.05 }, text: 'Lower the probe to \\(z=0.05\\) m. Now \\(z\\ll l\\), so \\(V\\approx2k\\lambda\\ln(2l/z)\\). Dropping \\(z\\) by a factor of 6 adds \\(2k\\lambda\\ln 6\\), giving \\(V\\approx188\\) V. The rise is only logarithmic: halving the distance adds a fixed \\(2k\\lambda\\ln 2\\), never blowing up the way \\(kq/z\\) would.' },
    { title: 'Far away: the point-charge limit', params: { lambda: 5, l: 0.2, z: 1.5 }, text: 'At \\(z=1.5\\) m, much larger than \\(l=0.2\\) m, the whole line sits at almost the same distance from the probe. Expanding the logarithm for small \\(l/z\\) gives \\(V\\approx kQ/z\\) with \\(Q=2\\lambda l=2.0\\) nC. The readout \\(V\\approx11.95\\) V is close to \\(kQ/z=11.98\\) V; the ratio V/(kQ/z) moves toward 1 as you drag the probe higher.' },
    { title: 'Longer, denser line', params: { lambda: 15, l: 0.8, z: 0.4 }, text: 'Making the line longer (\\(l=0.8\\) m) and denser (\\(\\lambda=15\\) nC/m) raises \\(V\\) to about 389 V and the field to \\(E=2k\\lambda l/(z\\sqrt{z^2+l^2})\\approx603\\) V/m. Notice the field grows with the total charge as well, whereas \\(V\\) gets the extra factor of distance through the geometry.' },
  ],
});