// 2.7 Problem 27 - energy of two concentric charged shells (+q at a, -q at b).
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, charge, W, clamp } from './_shared.js';

const derive = (p) => {
  const Q = p.q * 1e-9, a = p.a / 100, b = p.b / 100;
  const Wtot = C2.energyConcentricShells(Q, a, b);
  const WN = Wtot * 1e9;
  const C = C2.capSpherical(a, b);
  const Cp = C * 1e12;
  const dV = Q / C;
  const Ea = C2.KE * Q / (a * a);
  const Eb = C2.KE * Q / (b * b);
  return { Q, a, b, Wtot, WN, C, Cp, dV, Ea, Eb, halfQV: 0.5 * Q * dV };
};

export default defineSim({
  id: 'sim27prob27', title: 'Problem 27: energy of two concentric charged shells',
  kicker: 'Worked problem · §2.7',
  sub: 'Two thin concentric shells: +q at radius a, −q at radius b. Gauss’s law gives E = 0 inside a, E = kq/r² between the shells, and E = 0 outside b (the charges cancel). All the field energy therefore sits in the gap: W = (ε₀/2)∫E² dV = (q²/8πε₀)(1/a − 1/b). Equivalently W = ½qΔV = q²/2C with the spherical capacitance C = 4πε₀ab/(b − a).',
  hint: 'Drag horizontally to move the outer shell radius b; the inner radius a is a separate control',
  params: [
    { key: 'q', label: 'Charge on the inner shell <span class="sym">+q</span>', min: 1, max: 10, step: 0.5, value: 5, unit: 'nC' },
    { key: 'a', label: 'Inner shell radius <span class="sym">a</span>', min: 1, max: 3.5, step: 0.1, value: 3, unit: 'cm' },
    { key: 'b', label: 'Outer shell radius <span class="sym">b</span>', min: 4, max: 10, step: 0.1, value: 6, unit: 'cm' },
  ],
  drag: { x: 'b' },
  legend: [
    { color: COL.pos, label: 'Inner shell: +q at radius a' }, { color: COL.b, label: 'Outer shell: −q at radius b' }, { color: COL.e, label: 'Field E = kq/r² only between the shells' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 186, cy = 232, sc = 17;
    const rb = p.b * sc, ra = p.a * sc;
    // annulus fill between a and b
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, rb, 0, TAU); ctx.arc(cx, cy, ra, 0, TAU, true);
    ctx.fillStyle = 'rgba(249,115,22,.09)'; ctx.fill('evenodd');
    ctx.restore();
    // field arrows in the gap
    if (rb - ra > 16) for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * TAU + 0.2, c = Math.cos(ang), s = Math.sin(ang);
      const r1 = ra + 4, r2 = rb - 4;
      arrow(ctx, cx + c * r1, cy + s * r1, cx + c * r2, cy + s * r2, { color: 'rgba(249,115,22,.6)', width: 1.8, head: 6 });
    }
    // shells
    circle(ctx, cx, cy, rb, { color: COL.b, width: 3 });
    circle(ctx, cx, cy, ra, { color: COL.pos, width: 3, fill: 'rgba(249,115,22,.14)' });
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * TAU + 0.17;
      charge(ctx, cx + Math.cos(ang) * ra, cy + Math.sin(ang) * ra, true, 6);
      charge(ctx, cx + Math.cos(ang) * rb, cy + Math.sin(ang) * rb, false, 6);
    }
    text(ctx, '+q', cx, cy + 4, { size: 11.5, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    // dimensions
    dimension(ctx, cx, cy, cx + ra, cy, `a = ${fnum(p.a, 3)} cm`, { off: -12, color: COL.pos });
    dimension(ctx, cx, cy, cx + rb * 0.72, cy + rb * 0.69, `b = ${fnum(p.b, 3)} cm`, { off: 16, color: COL.b });
    text(ctx, 'E = 0', cx - 22, cy - 22, { size: 10.6, weight: 800, color: COL.j, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, 'E = 0 outside', cx, Math.max(16, cy - rb - 14), { size: 10.4, weight: 800, color: COL.j, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, `W = ${fnum(d.WN, 4)} nJ`, cx, Math.min(cy + rb + 28, 424), { size: 11.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Field energy W = q²/(8πε₀)(1/a − 1/b)', `${fnum(d.WN, 4)} nJ`, COL.a],
      ['Potential difference ΔV = q/C', `${fnum(d.dV, 4)} V`, COL.b],
      ['Spherical capacitance C = 4πε₀ab/(b − a)', `${fnum(d.Cp, 4)} pF`, COL.f],
      ['Check: ½qΔV', `${fnum(d.halfQV * 1e9, 4)} nJ`, COL.muted],
      ['Field at the inner shell a: kq/a²', `${fnum(d.Ea / 1000, 4)} kV/m`, COL.pos],
      ['Field at the outer shell b: kq/b²', `${fnum(d.Eb / 1000, 4)} kV/m`, COL.b],
    ];
    infoPanel(ctx, 438, 22, 306, 'Energy between concentric shells', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'r < a: enclosed charge 0 → E = 0.', 438, 184, { size: 10.5, color: COL.ink2 });
    note(ctx, 'a < r < b: E = kq/r² is the only nonzero field.', 438, 205, { size: 10.5, color: COL.e });
    note(ctx, 'r > b: the charges cancel → E = 0, no energy.', 438, 226, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Integrate (ε₀/2)E² 4πr² dr from a to b:', 438, 247, { size: 10.5, color: COL.ink2 });
    note(ctx, 'W = q²/(8πε₀)(1/a − 1/b).', 438, 262, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Moving b outward enlarges the field region, so', 438, 283, { size: 10.5, color: COL.j });
    note(ctx, 'W ∝ (1/a − 1/b) rises.', 438, 298, { size: 10.5, color: COL.j });
    text(ctx, 'Drag the outer shell b: the energy approaches q²/(8πε₀a) as b → ∞, the energy of a charged sphere of radius a.', 16, H - 10, { size: 10.3, weight: 600, color: COL.muted });
    void line; void W; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field energy W = q²/(8πε₀)(1/a − 1/b)', fnum(d.WN, 4), 'nJ', COL.a),
      ro('Potential difference ΔV = q/C', fnum(d.dV, 4), 'V', COL.b),
      ro('Capacitance C = 4πε₀ab/(b − a)', fnum(d.Cp, 4), 'pF', COL.f),
      ro('Check: ½qΔV', fnum(d.halfQV * 1e9, 4), 'nJ', COL.muted),
      ro('Field at the inner shell a: kq/a²', fnum(d.Ea / 1000, 4), 'kV/m', COL.pos),
      ro('Field at the outer shell b: kq/b²', fnum(d.Eb / 1000, 4), 'kV/m', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Gauss’s law: the field exists only between the shells', tex: String.raw`E=\frac{kq}{r^2}\quad(a<r<b),\qquad E=0\ \text{elsewhere}` },
    { tag: 'Integrate the field energy over the gap', tex: String.raw`W=\frac{\varepsilon_0}{2}\int E^2\,dV=\frac{q^2}{8\pi\varepsilon_0}\left(\frac{1}{a}-\frac{1}{b}\right)` },
    { tag: 'Spherical capacitance of the two shells', tex: String.raw`C=\frac{4\pi\varepsilon_0 ab}{b-a}` },
    { tag: 'Same energy from charge and potential difference', tex: String.raw`W=\frac{q^2}{2C}=\frac{1}{2}q\,\Delta V` },
    { tag: 'Current values', tex: String.raw`W=${fnum(d.WN, 4)}\ \text{nJ},\quad \Delta V=${fnum(d.dV, 4)}\ \text{V},\quad C=${fnum(d.Cp, 4)}\ \text{pF}` },
  ],
  presets: [
    { label: 'Default: q = 5 nC, a = 3 cm, b = 6 cm', params: { q: 5, a: 3, b: 6 } },
    { label: 'Outer shell far away (b = 10 cm)', params: { q: 5, a: 3, b: 10 } },
    { label: 'Small inner shell (a = 1 cm, b = 4 cm)', params: { q: 5, a: 1, b: 4 } },
    { label: 'Doubled charge (q = 10 nC, a = 2.5 cm, b = 8 cm)', params: { q: 10, a: 2.5, b: 8 } },
    { label: 'Thin gap (q = 2 nC, a = 3.5 cm, b = 4 cm)', params: { q: 2, a: 3.5, b: 4 } },
  ],
  steps: [
    { title: 'Only the gap holds field', params: { q: 5, a: 3, b: 6 }, text: 'Inside the inner shell there is no enclosed charge, so \\(E=0\\). Outside the outer shell the enclosed charge is \\(+q-q=0\\), so again \\(E=0\\). Between the shells a Gaussian sphere encloses only \\(+q\\), so \\(E=kq/r^2\\) — just like a point charge at the centre. All the field energy sits in that gap, and the readouts give \\(W\\approx1872\\) nJ, \\(\\Delta V\\approx749.0\\) V and \\(C\\approx6.676\\) pF.' },
    { title: 'Integrate the energy density', params: { q: 5, a: 3, b: 6 }, text: 'The energy density is \\((\\varepsilon_0/2)E^2\\) with \\(E=kq/r^2\\), so each thin shell of volume \\(4\\pi r^2dr\\) contributes \\((q^2/8\\pi\\varepsilon_0)\\,dr/r^2\\). Integrating \\(r\\) from \\(a\\) to \\(b\\) gives \\(q^2/(8\\pi\\varepsilon_0)(1/a-1/b)\\), and with a sphere of radius \\(a\\) alone it would be \\(q^2/(8\\pi\\varepsilon_0a)\\) — the outer shell removes the field beyond \\(b\\), saving the part that would have lived outside.' },
    { title: 'Same answer from ½qΔV', params: { q: 5, a: 3, b: 6 }, text: 'The potential difference is \\(\\Delta V=kq(1/a-1/b)\\approx749.0\\) V, and the capacitance \\(C=4\\pi\\varepsilon_0ab/(b-a)\\approx6.676\\) pF. Then \\(W=\\tfrac12q\\Delta V=\\tfrac12(5\\ \\text{nC})(749.0\\ \\text{V})\\approx1872\\) nJ, same number as the field integral. Charging a capacitor and building up its field are two views of the same energy.' },
    { title: 'Move the outer shell outward', params: { q: 5, a: 3, b: 10 }, text: 'Increasing \\(b\\) from 6 cm to 10 cm leaves more room where the field is nonzero, so the energy rises to \\(W\\approx2622\\) nJ. The potential difference grows to \\(\\Delta V\\approx1049\\) V and the capacitance drops to \\(C\\approx4.768\\) pF. As \\(b\\to\\infty\\) the energy approaches \\(q^2/(8\\pi\\varepsilon_0a)\\), the energy of the inner sphere alone.' },
    { title: 'A thin gap makes a strong capacitor', params: { q: 2, a: 3.5, b: 4 }, text: 'Put the outer shell just 0.5 cm from the inner one: \\(a=3.5\\) cm, \\(b=4\\) cm. The capacitance jumps to about 31.15 pF because the plates are close and \\(C\\propto ab/(b-a)\\). With \\(q=2\\) nC the voltage is only \\(\\Delta V\\approx64.2\\) V and the stored energy \\(W\\approx64.2\\) nJ; the field at the inner shell is \\(kq/a^2\\approx14.7\\) kV/m, almost uniform across the narrow gap.' },
  ],
});