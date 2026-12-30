// §3.4 — Susceptibility, permittivity and the dielectric constant: ε_r = 1 + χ_e, ε = ε₀ε_r.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { bars, note } from './_shared.js';

const EPS0 = 8.8541878128e-12;

const derive = (p) => {
  const epsR = p.epsR;
  const chi = C3.susceptibilityToEpsR(epsR) - 1;
  const eps = C3.epsFromEpsR(epsR);
  const P = EPS0 * chi * 1e6; // polarization in a reference field E = 1 MV/m
  return { epsR, chi, eps, epsP: eps * 1e12, e0P: EPS0 * 1e12, Pm: P * 1e3, Pref: 1e6 };
};

export default {
  id: 'sim34chi', title: 'Susceptibility, permittivity and the dielectric constant', kicker: 'Exploration · §3.4',
  sub: 'For a linear dielectric the polarization is proportional to the field: P = ε₀χ_e E. The susceptibility χ_e measures how strongly the medium polarizes, the permittivity ε = ε₀(1 + χ_e) = ε₀ε_r collects ε₀ and the medium response, and the dielectric constant is ε_r = 1 + χ_e. Move the slider to see how they are linked.',
  aspect: 1.62, animate: false, hint: 'Move the dielectric-constant slider and watch χ_e, ε and ε_r change together',
  params: [
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
  ],
  simpleParams: ['epsR'],
  legend: [
    { color: COL.b, label: 'Vacuum permittivity ε₀' },
    { color: COL.a, label: 'Permittivity ε = ε₀ε_r' },
    { color: COL.m, label: 'Susceptibility χ_e = ε_r − 1' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const CX = W * 0.5;

    // headline relation
    panel(ctx, 22, 18, W - 44, 86);
    text(ctx, 'ε_r = 1 + χ_e     and     ε = ε₀ ε_r', CX, 46, { size: 18, weight: 800, color: COL.ink, align: 'center' });
    text(ctx, `ε_r = ${fmt(d.epsR, 3)}   →   χ_e = ${fmt(d.chi, 3)}   →   ε = ${fmt(d.eps, 3)} C²/(N·m²)`, CX, 76, { size: 13, weight: 700, color: COL.b, align: 'center' });

    // ε_r number line 1..10 with known materials
    const ax0 = 86, ax1 = W - 86, ay = 176;
    const xFor = (v) => ax0 + ((v - 1) / 9) * (ax1 - ax0);
    line(ctx, ax0, ay, ax1, ay, { color: COL.ink2, width: 2.4 });
    for (let v = 1; v <= 10; v++) {
      line(ctx, xFor(v), ay - 6, xFor(v), ay + 6, { color: COL.ink2, width: 1.8 });
      text(ctx, String(v), xFor(v), ay + 22, { size: 10.5, weight: 600, color: COL.muted, align: 'center' });
    }
    text(ctx, 'ε_r →', ax1 + 24, ay - 2, { size: 12, weight: 800, color: COL.ink2, align: 'center' });
    const mats = [['Vacuum / air', 1.0006], ['Paper', 3.7], ['Glass', 5]];
    let row = 0;
    for (const [name, v] of mats) {
      const mx = xFor(Math.max(1, v));
      dot(ctx, mx, ay, 5, COL.ink2);
      text(ctx, name, mx, ay - 22 - (row % 2) * 16, { size: 10.5, weight: 700, color: COL.ink2, align: 'center', bg: 'rgba(255,255,255,.85)' });
      row++;
    }
    text(ctx, 'water: ε_r ≈ 80 (off the scale)', ax1, ay - 22, { size: 10.5, weight: 700, color: COL.muted, align: 'right', bg: 'rgba(255,255,255,.85)' });
    // current marker
    const xc = xFor(d.epsR);
    ctx.save(); ctx.shadowColor = COL.a; ctx.shadowBlur = 12;
    circle(ctx, xc, ay, 9, { fill: COL.a, color: '#fff', width: 2.4 });
    ctx.restore();
    text(ctx, `ε_r = ${fmt(d.epsR, 3)}`, xc, ay + 44, { size: 12.5, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)' });

    // bars: ε₀ vs ε
    panel(ctx, 22, 244, W - 44, 128);
    text(ctx, 'Permittivity (pF/m)', 38, 262, { size: 11.5, weight: 800, color: COL.ink2 });
    bars(ctx, 36, 276, W - 74, 82, [
      { label: 'ε₀ (vacuum)', value: d.e0P, color: COL.b, valueText: `${fmt(d.e0P, 3)} pF/m` },
      { label: 'ε = ε₀ε_r', value: d.epsP, color: COL.a, valueText: `${fmt(d.epsP, 3)} pF/m` },
    ], { barH: 26, labelW: 104 });

    note(ctx, 'χ_e is dimensionless; ε_r = 1 + χ_e is the factor by which the medium increases the permittivity.', 26, H - 66, { size: 10.5, color: COL.muted });
    note(ctx, 'In a reference field E = 1 MV/m, P = ε₀χ_eE = ' + fmt(d.Pm, 3) + ' mC/m².', 26, H - 44, { size: 10.5, color: COL.m });
    note(ctx, 'ε is also written ε₀ε_r; both forms mean the same number.', 26, H - 22, { size: 10.5, color: COL.muted });
    void arrow; void FONT; void TAU;
  },
  readouts(p, d) {
    return [
      { label: 'Susceptibility χ_e = ε_r − 1', value: fmt(d.chi, 3), unit: '', color: COL.m },
      { label: 'Permittivity ε = ε₀ε_r', value: fmt(d.epsP, 3), unit: 'pF/m', color: COL.a },
      { label: 'Dielectric constant ε_r', value: fmt(d.epsR, 3), unit: '', color: COL.b },
      { label: 'Polarization P = ε₀χ_eE at E = 1 MV/m', value: fmt(d.Pm, 3), unit: 'mC/m²', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Susceptibility and dielectric constant', tex: String.raw`\chi_e=\eps_r-1=${texNum(d.chi, 3)},\qquad \eps_r=1+\chi_e=${texNum(d.epsR, 3)}` },
    { tag: 'Permittivity of the medium', tex: String.raw`\eps=\epso\eps_r=\epso(1+\chi_e)=(${texNum(EPS0, 3)})(${texNum(d.epsR, 3)})=${texNum(d.eps, 3)}\ \text{C}^2/(\text{N m}^2)` },
    { tag: 'Linear relation between P and E', tex: String.raw`\vP=\epso\chi_e\vE,\qquad \vD=\epso\vE+\vP=\epso(1+\chi_e)\vE=\eps\vE` },
    { tag: 'Vacuum limit', tex: String.raw`\chi_e=0,\ \eps_r=1,\ \eps=\epso=${texNum(EPS0, 3)}\ \text{pF/m}` },
  ],
  presets: [
    { label: 'Glass-like (ε_r = 5)', params: { epsR: 5 } },
    { label: 'Paper-like (ε_r = 3.7)', params: { epsR: 3.7 } },
    { label: 'Vacuum (ε_r = 1): χ_e = 0', params: { epsR: 1 } },
    { label: 'Strong dielectric (ε_r = 10)', params: { epsR: 10 } },
  ],
  steps: [
    { title: 'Vacuum: no polarization', params: { epsR: 1 }, text: 'When \\(\\varepsilon_r=1\\) there is no medium response: \\(\\chi_e=\\varepsilon_r-1=0\\), \\(\\vP=0\\) and \\(\\varepsilon=\\varepsilon_0\\approx8.85\\) pF/m.' },
    { title: 'Introduce a medium', params: { epsR: 3.7 }, text: 'Paper has \\(\\varepsilon_r=3.7\\), so \\(\\chi_e=2.7\\). Its permittivity is \\(\\varepsilon=\\varepsilon_0\\varepsilon_r\\approx32.8\\) pF/m — the factor \\(\\varepsilon_r\\) measures how much more charge the medium can store for the same field.' },
    { title: 'Susceptibility is the response coefficient', params: { epsR: 5 }, text: 'For glass \\(\\chi_e=4\\): in a field \\(E\\) the polarization is \\(P=\\varepsilon_0\\chi_eE=4\\varepsilon_0E\\). Together with the vacuum term \\(\\varepsilon_0E\\) it gives \\(D=\\varepsilon_0(1+\\chi_e)E=5\\varepsilon_0E\\).' },
    { title: 'Large dielectric constant', params: { epsR: 10 }, text: 'At \\(\\varepsilon_r=10\\) the permittivity bar is ten times the vacuum bar. Water goes much further (\\(\\varepsilon_r\\approx80\\)), which is why it is so effective inside capacitors.' },
    { title: 'One relation, three quantities', params: { epsR: 3 }, text: '\\(\\chi_e\\) is the microscopic response, \\(\\varepsilon_r=1+\\chi_e\\) is dimensionless, and \\(\\varepsilon=\\varepsilon_0\\varepsilon_r\\) carries units. Moving \\(\\varepsilon_r\\) moves all three consistently.' },
  ],
};