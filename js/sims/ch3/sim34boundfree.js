// §3.4 — Free and bound charge in a homogeneous linear dielectric: ρ_b = −χ_e/(1+χ_e) ρ_f.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { bars, note } from './_shared.js';

const derive = (p) => {
  const chi = p.epsR - 1;
  const ratio = C3.boundFreeRatio(chi);              // ρ_b/ρ_f ≤ 0
  const rhoB = C3.boundChargeDensity(p.rhoF * 1e-6, chi) * 1e6; // µC/m³
  const rhoEff = p.rhoF + rhoB;                       // = ρ_f/ε_r
  return { chi, ratio, rhoB, rhoBu: Math.abs(rhoB), rhoEff, rhoF: p.rhoF, epsR: p.epsR };
};

export default {
  id: 'sim34boundfree', title: 'Free and bound charge in a homogeneous dielectric', kicker: 'Exploration · §3.4',
  sub: 'Put free charge of density ρ_f inside a homogeneous linear dielectric. The medium polarizes and a bound charge density ρ_b = −χ_e/(1+χ_e) ρ_f appears. So ρ_b always has the opposite sign, |ρ_b| < |ρ_f|, and Gauss’s law in the form ε₀∇·E = ρ_f + ρ_b sees only the reduced effective density ρ_f/ε_r.',
  aspect: 1.62, animate: false, hint: 'Change the free-charge density and ε_r; the bars show how the charge splits',
  params: [
    { key: 'rhoF', label: 'Free charge density <span class="sym">ρ_f</span>', min: 1, max: 50, step: 1, value: 20, unit: 'µC/m³' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
  ],
  simpleParams: ['rhoF', 'epsR'],
  legend: [
    { color: COL.pos, label: 'Free charge ρ_f' },
    { color: COL.m, label: 'Bound charge |ρ_b| = χ_e/(1+χ_e) ρ_f' },
    { color: COL.j, label: 'Effective charge ρ_f + ρ_b = ρ_f/ε_r' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);

    // dielectric block
    const bx = 70, by = 68, bw = W - 140, bh = 176;
    ctx.save(); ctx.fillStyle = 'rgba(37,99,235,.07)'; ctx.strokeStyle = 'rgba(37,99,235,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill(); ctx.stroke(); ctx.restore();
    text(ctx, `homogeneous linear dielectric, ε_r = ${fmt(p.epsR, 3)}`, bx + 14, by + 18, { size: 11.5, weight: 800, color: COL.b });

    // free charges (+): count scales gently with ρ_f
    const nFree = 7;
    const pcols = 7, prows = 4;
    for (let r = 0; r < prows; r++) for (let c = 0; c < pcols; c++) {
      const x = bx + 44 + c * ((bw - 88) / (pcols - 1)), y = by + 52 + r * 36;
      const rad = 6 + 3 * (p.rhoF / 50);
      dot(ctx, x, y, rad, COL.pos, { alpha: 0.85 });
      text(ctx, '+', x, y + 0.5, { size: 12, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
      // bound − haze around each free charge; size ∝ |ratio|
      const br = rad * (1.1 + 4.2 * Math.abs(d.ratio) * 0.55);
      if (Math.abs(d.ratio) > 0.01) {
        ctx.save(); ctx.globalAlpha = clamp(0.2 + 0.65 * Math.abs(d.ratio), 0, 0.9);
        circle(ctx, x, y, br, { color: COL.neg, width: 1.8, dash: [3, 3] });
        ctx.restore();
      }
    }
    text(ctx, `free + charges: ρ_f = ${fmt(p.rhoF, 3)} µC/m³`, bx + 14, by + bh - 14, { size: 11, weight: 800, color: COL.pos });
    text(ctx, `bound − cloud: |ρ_b| = ${fmt(d.rhoBu, 3)} µC/m³`, bx + bw - 14, by + bh - 14, { size: 11, weight: 800, color: COL.m, align: 'right' });

    // bars
    panel(ctx, 22, 264, W - 44, 146);
    text(ctx, 'Charge densities inside the dielectric', 38, 284, { size: 11.5, weight: 800, color: COL.ink2 });
    bars(ctx, 36, 298, W - 74, 98, [
      { label: 'ρ_f (free)', value: p.rhoF, color: COL.pos, valueText: `${fmt(p.rhoF, 3)} µC/m³` },
      { label: '|ρ_b| (bound)', value: d.rhoBu, color: COL.m, valueText: `${fmt(d.rhoBu, 3)} µC/m³` },
      { label: 'ρ_eff = ρ_f + ρ_b', value: d.rhoEff, color: COL.j, valueText: `${fmt(d.rhoEff, 3)} µC/m³` },
    ], { barH: 22, labelW: 120 });

    note(ctx, `ρ_b/ρ_f = −χ_e/(1+χ_e) = −${fmt(Math.abs(d.ratio), 3)}   (always opposite sign, smaller magnitude)`, 26, H - 64, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Effective density ρ_f + ρ_b = ρ_f/ε_r: this is what Gauss’s law for E in the medium sees.', 26, H - 42, { size: 10.5, color: COL.muted });
    note(ctx, 'For a homogeneous dielectric the bound charge is spread through the volume; it never exceeds the free charge.', 26, H - 20, { size: 10.5, color: COL.muted });
    void arrow; void circle; void FONT; void TAU; void line; void nFree;
  },
  readouts(p, d) {
    return [
      { label: 'Bound charge density ρ_b = −χ_e/(1+χ_e) ρ_f', value: fmt(d.rhoB, 3), unit: 'µC/m³', color: COL.m },
      { label: 'Ratio ρ_b/ρ_f = −χ_e/(1+χ_e)', value: fmt(d.ratio, 3), unit: '', color: COL.ink2 },
      { label: 'Effective charge density ρ_f + ρ_b = ρ_f/ε_r', value: fmt(d.rhoEff, 3), unit: 'µC/m³', color: COL.j },
      { label: 'Free charge density ρ_f', value: fmt(p.rhoF, 3), unit: 'µC/m³', color: COL.pos },
    ];
  },
  equations: (p, d) => [
    { tag: 'Bound charge in a homogeneous linear dielectric', tex: String.raw`\rho_b=-\nabla\cdot\vP=-\nabla\cdot(\epso\chi_e\vE)=-\frac{\chi_e}{1+\chi_e}\rho_f` },
    { tag: 'Ratio of bound to free charge', tex: String.raw`\frac{\rho_b}{\rho_f}=-\frac{\chi_e}{1+\chi_e}=-\frac{${texNum(d.chi, 3)}}{${texNum(1 + d.chi, 3)}}=${texNum(d.ratio, 3)}` },
    { tag: 'With the chosen free charge density', tex: String.raw`\rho_f=${texNum(p.rhoF * 1e-6, 3)}\ \text{C/m}^3\ \Rightarrow\ \rho_b=${texNum(d.rhoB * 1e-6, 3)}\ \text{C/m}^3` },
    { tag: 'Effective charge seen by E', tex: String.raw`\rho_f+\rho_b=\frac{\rho_f}{\eps_r}=${texNum(d.rhoEff * 1e-6, 3)}\ \text{C/m}^3` },
  ],
  presets: [
    { label: 'ρ_f = 20 µC/m³, ε_r = 3', params: { rhoF: 20, epsR: 3 } },
    { label: 'Vacuum (ε_r = 1): no bound charge', params: { rhoF: 20, epsR: 1 } },
    { label: 'Strong dielectric (ε_r = 10): almost all charge is bound', params: { rhoF: 20, epsR: 10 } },
    { label: 'More free charge (ρ_f = 50 µC/m³)', params: { rhoF: 50, epsR: 3 } },
  ],
  steps: [
    { title: 'Free charge polarizes the medium', params: { rhoF: 20, epsR: 3 }, text: 'Free charge of density \\(\\rho_f\\) polarizes the dielectric around it. The induced bound charge is \\(\\rho_b=-\\nabla\\cdot\\vP\\), and for a homogeneous linear medium it is proportional to \\(\\rho_f\\).' },
    { title: 'Derive the ratio', params: { rhoF: 20, epsR: 3 }, text: 'Using \\(\\vP=\\varepsilon_0\\chi_e\\vE\\), \\(\\varepsilon_0\\nabla\\cdot\\vE=\\rho_f+\\rho_b\\) and \\(\\vD=\\varepsilon\\vE\\) with \\(\\nabla\\cdot\\vD=\\rho_f\\), one finds \\(\\rho_b=-\\frac{\\chi_e}{1+\\chi_e}\\rho_f\\). With \\(\\varepsilon_r=3\\), \\(\\chi_e=2\\), so \\(\\rho_b=-\\tfrac23\\rho_f\\).' },
    { title: 'The bound charge opposes the free charge', params: { rhoF: 20, epsR: 3 }, text: 'Notice \\(\\rho_b\\) is always negative when \\(\\rho_f\\) is positive, and always smaller in magnitude: \\(|\\rho_b|/|\\rho_f|=\\chi_e/(1+\\chi_e)\\lt 1\\). The dielectric partially screens free charge but can never cancel it.' },
    { title: 'What the field actually sees', params: { rhoF: 20, epsR: 3 }, text: 'The effective charge density is \\(\\rho_f+\\rho_b=\\rho_f/\\varepsilon_r\\). This is why inside a dielectric the field of a given free charge is reduced by \\(\\varepsilon_r\\): \\(\\vE=\\vD/(\\varepsilon_0\\varepsilon_r)\\).' },
    { title: 'Strong dielectric', params: { rhoF: 20, epsR: 10 }, text: 'At \\(\\varepsilon_r=10\\), \\(\\chi_e/(1+\\chi_e)=9/10\\): 90 % of the effective charge is bound charge. In vacuum (\\(\\varepsilon_r=1\\)) the bound bar disappears entirely.' },
  ],
};