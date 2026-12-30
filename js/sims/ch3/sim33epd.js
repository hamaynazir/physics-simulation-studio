// §3.3 — E, P and D in a linear dielectric: D = ε₀E + P = ε₀ε_r E.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, rr } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { bars, fieldArrows, note, clamp as cl } from './_shared.js';

const EPS0 = 8.8541878128e-12;

const MATERIALS = [
  { value: '1', label: 'Vacuum (ε_r = 1)' },
  { value: '1.0006', label: 'Air (ε_r = 1.0006)' },
  { value: '3.7', label: 'Paper (ε_r = 3.7)' },
  { value: '5', label: 'Glass (ε_r = 5)' },
  { value: '80', label: 'Water (ε_r = 80)' },
];

const derive = (p) => {
  const epsR = parseFloat(p.mat) || 1;
  const chi = epsR - 1;
  const E = p.E * 1e3;                      // kV/m → V/m
  const P = C3.linearP(chi, E);             // C/m²
  const D = C3.linearD(chi, E);             // C/m²
  const e0E = EPS0 * E;
  return { epsR, chi, E, P, D, Pmicro: P * 1e6, Dmicro: D * 1e6, e0Emicro: e0E * 1e6 };
};

export default {
  id: 'sim33epd', title: 'E, P and D in a linear dielectric', kicker: 'Exploration · §3.3',
  sub: 'Inside a linear dielectric the applied field polarizes the atoms, giving P = ε₀χ_e E. The electric displacement D = ε₀E + P therefore equals ε₀(1 + χ_e)E = ε₀ε_r E. Choose a material and vary E to compare the three quantities.',
  aspect: 1.62, animate: false, hint: 'Choose a material and change E; the bars compare ε₀E, P and D',
  params: [
    { key: 'mat', label: 'Material', type: 'select', options: MATERIALS, value: '5' },
    { key: 'E', label: 'Applied field <span class="sym">E</span>', min: 0, max: 500, step: 5, value: 100, unit: 'kV/m' },
  ],
  simpleParams: ['mat', 'E'],
  legend: [
    { color: COL.b, label: 'ε₀E' },
    { color: COL.m, label: 'Polarization P = ε₀χ_e E' },
    { color: COL.a, label: 'Displacement D = ε₀E + P' },
    { color: COL.e, label: 'Field E' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const epsR = d.epsR;
    const matName = (MATERIALS.find((m) => m.value === p.mat) || MATERIALS[3]).label;

    // capacitor with dielectric slab between two plates
    const x0 = 96, x1 = W - 96, y0 = 104, y1 = 260;
    const hasE = p.E > 0;
    if (hasE) fieldArrows(ctx, x0, y0 - 14, x1, y1 + 16, 46, 0, COL.e, 0.2 + 0.45 * (p.E / 500), 24);
    // plates
    ctx.save();
    ctx.fillStyle = COL.pos; ctx.fillRect(x0, y0 - 20, x1 - x0, 9);
    ctx.fillStyle = COL.neg; ctx.fillRect(x0, y1 + 8, x1 - x0, 9);
    ctx.restore();
    text(ctx, '+σ_f', x0 - 8, y0 - 15, { size: 11, weight: 800, color: COL.pos, align: 'right' });
    text(ctx, '−σ_f', x0 - 8, y1 + 13, { size: 11, weight: 800, color: COL.neg, align: 'right' });
    // dielectric slab
    ctx.save();
    const alpha = clamp(0.05 + 0.12 * Math.log10(epsR + 1), 0.05, 0.2);
    ctx.fillStyle = `rgba(37,99,235,${alpha})`; rr(ctx, x0 + 8, y0, x1 - x0 - 16, y1 - y0, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(37,99,235,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    text(ctx, matName + '  ·  dielectric fills the gap', (x0 + x1) / 2, y0 - 36, { size: 12, weight: 800, color: COL.ink2, align: 'center' });

    // dipoles inside (aligned more when χ_e E is larger; visual only; muted at E = 0)
    const strength = hasE ? clamp(Math.log10(1 + d.Pmicro * 4), 0.04, 1.2) : 0;
    let k = 0;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++, k++) {
      const x = x0 + 50 + c * ((x1 - x0 - 100) / 7), y = y0 + 32 + r * 46;
      const L = 11 + 9 * strength;
      ctx.save(); ctx.strokeStyle = COL.m; ctx.globalAlpha = 0.25 + 0.65 * strength; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.stroke(); ctx.restore();
      dot(ctx, x - L, y, 3.8, COL.neg, { alpha: 0.35 + 0.6 * strength });
      dot(ctx, x + L, y, 3.8, COL.m, { alpha: 0.35 + 0.6 * strength });
    }

    // three stacked vectors in the lower gap: E (kV/m) beside P and D (shared µC/m² scale)
    const strip = { x: x0 + 16, y: 196, w: x1 - x0 - 32, h: 58 };
    ctx.save();
    rr(ctx, strip.x, strip.y, strip.w, strip.h, 9); ctx.fillStyle = 'rgba(251,253,255,.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(37,99,235,.26)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    const ax = 262, lE = (p.E / 500) * 232;
    const lPD = (v) => 240 * Math.sqrt(clamp(v / 360, 0, 1));   // √-scale shared by P and D keeps short arrows visible for small ε_r − 1
    const vecRow = (y, sym, color, len, valText, showArrow) => {
      text(ctx, sym, 244, y, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: hasE ? color : COL.muted, align: 'right' });
      if (showArrow && len > 1e-6) {
        arrow(ctx, ax, y, ax + Math.max(5, len), y, { color, width: 2.8, head: 8 });
        text(ctx, valText, ax + Math.max(5, len) + 8, y, { size: 10, weight: 700, color, bg: 'rgba(255,255,255,.82)' });
      } else {
        text(ctx, valText, ax + 2, y, { size: 10, weight: 700, color: COL.muted });
      }
    };
    const rE = strip.y + 11, rP = strip.y + 29, rD = strip.y + 47;
    vecRow(rE, 'E', COL.e, lE, hasE ? fmt(p.E, 3) + ' kV/m' : '0 kV/m (no applied field)', hasE);
    vecRow(rP, 'P', COL.m, lPD(d.Pmicro), hasE && d.Pmicro > 1e-9 ? fmt(d.Pmicro, 3) + ' µC/m²' : (hasE ? '0 (vacuum: no polarization)' : '0'), hasE && d.Pmicro > 1e-9);
    vecRow(rD, 'D', COL.a, lPD(d.Dmicro), hasE ? fmt(d.Dmicro, 3) + ' µC/m²' : '0', hasE && d.Dmicro > 1e-9);

    // bar chart: ε₀E, P, D
    panel(ctx, 20, H - 148, W - 40, 132);
    text(ctx, 'What makes up D', 34, H - 128, { size: 11.5, weight: 800, color: COL.ink2 });
    bars(ctx, 30, H - 118, W - 76, 96, [
      { label: 'ε₀E', value: d.e0Emicro, color: COL.b, valueText: `${fmt(d.e0Emicro, 3)} µC/m²` },
      { label: 'P = ε₀χ_e E', value: d.Pmicro, color: COL.m, valueText: `${fmt(d.Pmicro, 3)} µC/m²` },
      { label: 'D = ε₀E + P', value: d.Dmicro, color: COL.a, valueText: `${fmt(d.Dmicro, 3)} µC/m²` },
    ], { barH: 20, labelW: 100 });
    text(ctx, `χ_e = ε_r − 1 = ${fmt(d.chi, 3)}`, W - 34, H - 128, { size: 12, weight: 800, color: COL.ink, align: 'right' });
    if (hasE) note(ctx, 'D is set by free charge; P is the medium’s response to E.', 34, 44, { size: 10.5, color: COL.muted });
    else note(ctx, 'E = 0: no applied field → P = 0 and D = 0', 34, 44, { size: 10.5, weight: 700, color: COL.muted });
    note(ctx, 'Arrow lengths are schematic: E is linear in E; P and D share a √-scale (µC/m²). The bars below show the exact ratios.', 34, 298, { size: 10, color: COL.muted });
    void cl; void circle; void line; void FONT; void TAU;
  },
  readouts(p, d) {
    return [
      { label: 'Polarization P = ε₀χ_e E', value: fmt(d.Pmicro, 3), unit: 'µC/m²', color: COL.m },
      { label: 'Displacement D = ε₀E + P', value: fmt(d.Dmicro, 3), unit: 'µC/m²', color: COL.a },
      { label: 'Susceptibility χ_e = ε_r − 1', value: fmt(d.chi, 3), unit: '', color: COL.b },
      { label: 'Dielectric constant ε_r', value: fmt(d.epsR, 3), unit: '', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Polarization of a linear dielectric', tex: String.raw`\vP=\epso\chi_e\vE=\epso(\eps_r-1)\vE=${texNum(d.P, 3)}\ \text{C/m}^2` },
    { tag: 'Displacement', tex: String.raw`\vD=\epso\vE+\vP=\epso(1+\chi_e)\vE=\epso\eps_r\vE=${texNum(d.D, 3)}\ \text{C/m}^2` },
    { tag: 'Susceptibility and dielectric constant', tex: String.raw`\eps_r=1+\chi_e=${texNum(d.epsR, 3)}\quad\Longrightarrow\quad\chi_e=${texNum(d.chi, 3)}` },
    { tag: 'Relative sizes', tex: String.raw`D=\underbrace{\epso E}_{${texNum(d.e0Emicro, 3)}\,\mu\text{C/m}^2}+\underbrace{P}_{${texNum(d.Pmicro, 3)}\,\mu\text{C/m}^2}=${texNum(d.Dmicro, 3)}\,\mu\text{C/m}^2` },
  ],
  presets: [
    { label: 'Glass (ε_r = 5) at E = 100 kV/m', params: { mat: '5', E: 100 } },
    { label: 'Paper (ε_r = 3.7) at E = 100 kV/m', params: { mat: '3.7', E: 100 } },
    { label: 'Water (ε_r = 80) at E = 100 kV/m', params: { mat: '80', E: 100 } },
    { label: 'Vacuum (ε_r = 1): P = 0 and D = ε₀E', params: { mat: '1', E: 100 } },
    { label: 'Glass at a stronger field (E = 400 kV/m)', params: { mat: '5', E: 400 } },
  ],
  steps: [
    { title: 'Start with vacuum', params: { mat: '1', E: 100 }, text: 'In vacuum \\(\\chi_e=0\\), so \\(\\vP=0\\) and \\(\\vD=\\varepsilon_0\\vE\\). The polarization bar vanishes and \\(D\\) is just \\(\\varepsilon_0E\\).' },
    { title: 'Put a dielectric in the gap', params: { mat: '5', E: 100 }, text: 'For glass \\(\\varepsilon_r=5\\), so \\(\\chi_e=4\\). The same field now polarizes the medium: \\(P=\\varepsilon_0\\chi_eE\\) is four times larger than \\(\\varepsilon_0E\\), and \\(D=\\varepsilon_0E+P\\) becomes five times \\(\\varepsilon_0E\\).' },
    { title: 'A very polarizable medium', params: { mat: '80', E: 100 }, text: 'Water has \\(\\varepsilon_r\\approx80\\). Almost all of \\(D\\) is now polarization \\(P\\); the \\(\\varepsilon_0E\\) part is tiny. Keep \\(E\\) fixed: \\(D\\) grows in direct proportion to \\(\\varepsilon_r\\).' },
    { title: 'Raise the field', params: { mat: '5', E: 400 }, text: 'In a linear dielectric both \\(P\\) and \\(D\\) scale linearly with \\(E\\): \\(P=\\varepsilon_0\\chi_eE\\), \\(D=\\varepsilon_0\\varepsilon_rE\\). Four times the field gives four times both bars.' },
    { title: 'Paper between the plates', params: { mat: '3.7', E: 100 }, text: 'Paper has \\(\\varepsilon_r=3.7\\) (\\(\\chi_e=2.7\\)). Compared with vacuum at the same \\(E\\), \\(D\\) is \\(3.7\\times\\) larger — this is exactly the factor by which the capacitance of a filled capacitor increases.' },
  ],
};