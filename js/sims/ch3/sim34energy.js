// §3.4 — Energy stored in a dielectric-filled capacitor: u = ½εE² = ½D·E.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, rr } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { bars, fieldArrows, note } from './_shared.js';

const EPS0 = 8.8541878128e-12;

const derive = (p) => {
  const epsR = p.epsR, eps = EPS0 * epsR;
  const E = p.E * 1e6;                       // MV/m → V/m
  const u = C3.energyDensity(eps, E);        // J/m³
  const u0 = C3.energyDensity(EPS0, E);
  const D = eps * E;
  const uDE = C3.energyDensityDE(D, E);
  const vol = p.vol * 1e-6;                  // cm³ → m³
  const U = u * vol;
  return { epsR, eps, E, u, u0, D, Dmu: D * 1e6, uDE, vol, U, Umj: U * 1e3, ratio: u / u0, U0mj: u0 * vol * 1e3 };
};

export default {
  id: 'sim34energy', title: 'Energy stored in a dielectric-filled capacitor', kicker: 'Exploration · §3.4',
  sub: 'A charged capacitor stores energy in its electric field. In a linear dielectric the energy density is u = ½εE² = ½ε₀ε_r E² = ½D·E, and the total energy is U = u × volume = ½CV². For the same field E the dielectric stores ε_r times as much energy as vacuum; for the same free charge (fixed D) it stores 1/ε_r as much.',
  aspect: 1.62, animate: false, hint: 'Change ε_r and E; compare the energy density with vacuum and check ½εE² = ½DE',
  params: [
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'E', label: 'Field in the dielectric <span class="sym">E</span>', min: 0.5, max: 50, step: 0.5, value: 10, unit: 'MV/m' },
    { key: 'vol', label: 'Volume between the plates <span class="sym">V</span>', min: 0.1, max: 10, step: 0.1, value: 1, unit: 'cm³' },
  ],
  simpleParams: ['epsR', 'E'],
  legend: [
    { color: COL.e, label: 'Field E in the gap' },
    { color: COL.m, label: 'Dielectric (polarization P)' },
    { color: COL.a, label: 'Energy density u = ½D·E' },
    { color: COL.b, label: 'Vacuum energy density u₀ = ½ε₀E²' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);

    // capacitor with field and dielectric
    const x0 = 120, x1 = W - 120, y0 = 74, y1 = 208;
    fieldArrows(ctx, x0 + 10, y0 + 6, x1 - 10, 158, 62, -Math.PI / 2, COL.e, 0.22 + 0.55 * (p.E / 50), 16 + 12 * (p.E / 50));
    ctx.save();
    ctx.fillStyle = `rgba(219,39,119,${clamp(0.04 + 0.05 * d.epsR, 0.04, 0.26)})`;
    rr(ctx, x0 + 6, y0, x1 - x0 - 12, y1 - y0, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(219,39,119,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.fillStyle = COL.pos; ctx.fillRect(x0, y0 - 9, x1 - x0, 8); ctx.fillStyle = COL.neg; ctx.fillRect(x0, y1 + 1, x1 - x0, 8); ctx.restore();
    text(ctx, '+', x0 + 10, y0 - 20, { size: 12, weight: 800, color: COL.pos });
    text(ctx, '−', x0 + 10, y1 + 22, { size: 13, weight: 800, color: COL.neg });
    text(ctx, `dielectric ε_r = ${fmt(p.epsR, 3)}  ·  volume ${fmt(p.vol, 3)} cm³`, (x0 + x1) / 2, 44, { size: 12, weight: 800, color: COL.ink2, align: 'center' });
    // energy density shown as lit cells along the bottom of the slab (log scaled)
    const glow = clamp(Math.log10(1 + d.u / 500) / 2, 0, 1);
    const nCell = 12, lit = Math.round(nCell * glow);
    const cxL = (x0 + x1) / 2 - (nCell * 34 - 8) / 2;
    for (let i = 0; i < nCell; i++) {
      const cx0 = cxL + i * 34;
      ctx.save();
      rr(ctx, cx0, 177, 26, 14, 4);
      ctx.fillStyle = i < lit ? COL.a : '#eef3fb'; ctx.globalAlpha = i < lit ? 0.55 + 0.4 * ((i + 1) / nCell) : 0.9; ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = i < lit ? 'rgba(91,33,182,.55)' : 'rgba(147,161,184,.45)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();
    }
    text(ctx, 'u = ' + fmt(d.u, 4) + ' J/m³', (x0 + x1) / 2, (y0 + y1) / 2 - 7, { size: 15, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.86)' });
    text(ctx, 'stored energy U = u·V = ' + fmt(d.Umj, 4) + ' mJ', (x0 + x1) / 2, (y0 + y1) / 2 + 15, { size: 11.5, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.8)' });
    text(ctx, 'energy density as lit cells (log scale)', (x0 + x1) / 2, 200, { size: 10, weight: 600, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.72)' });

    // bars: u0, u, check ½DE
    panel(ctx, 20, 240, W - 40, 132);
    text(ctx, 'Energy density comparison', 34, 257, { size: 11.5, weight: 800, color: COL.ink2 });
    bars(ctx, 32, 268, W - 64, 88, [
      { label: 'vacuum ½ε₀E²', value: d.u0, color: COL.b, valueText: `${fmt(d.u0, 4)} J/m³` },
      { label: 'dielectric ½εE²', value: d.u, color: COL.a, valueText: `${fmt(d.u, 4)} J/m³` },
      { label: '½D·E (check)', value: d.uDE, color: COL.j, valueText: `${fmt(d.uDE, 4)} J/m³` },
    ], { barH: 20, labelW: 128 });
    text(ctx, `u / u₀ = ε_r = ${fmt(d.ratio, 3)}  (for the same E)`, W - 34, 257, { size: 11.5, weight: 800, color: COL.a, align: 'right' });
    note(ctx, '½εE² and ½D·E give the same number: the two ways of writing the energy density agree.', 34, 363, { size: 10, color: COL.muted });

    // the other boundary condition: fixed D (isolated plates, same free charge)
    panel(ctx, 20, 378, W - 40, 78);
    text(ctx, `Fixed D (isolated plates, free charge Q unchanged):  D = ${fmt(d.Dmu, 3)} µC/m²`, 34, 394, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `Vacuum at this D:  u = ½D²/ε₀ = ${fmt(d.epsR * d.u, 4)} J/m³,  U = ${fmt(d.epsR * d.Umj, 4)} mJ`, 34, 415, { size: 11, weight: 700, color: COL.b });
    text(ctx, `With the dielectric:  u = ½D·E = ${fmt(d.u, 4)} J/m³,  U = ${fmt(d.Umj, 4)} mJ   (both ÷ ε_r = ${fmt(1 / d.epsR, 3)})`, 34, 436, { size: 11, weight: 700, color: COL.a });
    void arrow; void dot; void circle; void FONT; void TAU; void line;
  },
  readouts(p, d) {
    return [
      { label: 'Energy density u = ½εE² = ½D·E', value: fmt(d.u, 4), unit: 'J/m³', color: COL.a },
      { label: 'Ratio u/u₀ = ε_r for the same E', value: fmt(d.ratio, 3), unit: '', color: COL.b },
      { label: 'Stored energy U = u × volume', value: fmt(d.Umj, 4), unit: 'mJ', color: COL.j },
      { label: 'Displacement D = ε₀ε_rE', value: fmt(d.Dmu, 3), unit: 'µC/m²', color: COL.e },
    ];
  },
  equations: (p, d) => [
    { tag: 'Energy density in a linear dielectric', tex: String.raw`u=\tfrac12\eps E^2=\tfrac12\epso\eps_r E^2=\tfrac12\vD\cdot\vE` },
    { tag: 'With the chosen field and dielectric', tex: String.raw`u=\tfrac12(${texNum(d.eps, 3)})(${texNum(d.E, 3)})^2=${texNum(d.u, 4)}\ \text{J/m}^3` },
    { tag: 'Vacuum at the same field', tex: String.raw`u_0=\tfrac12\epso E^2=${texNum(d.u0, 4)}\ \text{J/m}^3\quad\Rightarrow\quad \frac{u}{u_0}=\eps_r=${texNum(p.epsR, 3)}` },
    { tag: 'Total stored energy', tex: String.raw`U=u\,(A d)=u\,V=${texNum(d.u, 4)}\times${texNum(d.vol, 3)}=${texNum(d.U, 5)}\ \text{J}=${texNum(d.Umj, 4)}\ \text{mJ}` },
  ],
  presets: [
    { label: 'ε_r = 3, E = 10 MV/m, volume 1 cm³', params: { epsR: 3, E: 10, vol: 1 } },
    { label: 'Vacuum (ε_r = 1) at the same field', params: { epsR: 1, E: 10, vol: 1 } },
    { label: 'Strong field E = 40 MV/m', params: { epsR: 3, E: 40, vol: 1 } },
    { label: 'Strong dielectric ε_r = 8, larger volume 5 cm³', params: { epsR: 8, E: 10, vol: 5 } },
    { label: 'Weak field E = 2 MV/m', params: { epsR: 3, E: 2, vol: 1 } },
  ],
  steps: [
    { title: 'Start with the vacuum energy density', params: { epsR: 1, E: 10, vol: 1 }, text: 'In vacuum the energy per unit volume is \\(u_0=\\tfrac12\\varepsilon_0E^2\\). At \\(E=10\\) MV/m this is about 443 J/m³. Over \\(1\\ \\text{cm}^3=10^{-6}\\ \\text{m}^3\\) that is only 0.44 mJ.' },
    { title: 'Fill the gap with a dielectric', params: { epsR: 3, E: 10, vol: 1 }, text: 'With the same field \\(E\\), the energy density becomes \\(u=\\tfrac12\\varepsilon_0\\varepsilon_rE^2=\\varepsilon_r u_0\\). The purple bar is three times the blue one, and the stored energy is three times larger too.' },
    { title: 'The two formulas agree', params: { epsR: 3, E: 10, vol: 1 }, text: 'With \\(D=\\varepsilon_0\\varepsilon_rE\\), the product \\(\\tfrac12DE\\) equals \\(\\tfrac12\\varepsilon_0\\varepsilon_rE^2\\). The green “check” bar always matches the dielectric bar — \\(u=\\tfrac12\\vD\\cdot\\vE\\) is the same statement in terms of \\(D\\) and \\(E\\).' },
    { title: 'Energy grows with the square of E', params: { epsR: 3, E: 40, vol: 1 }, text: 'Quadrupling the field raises the energy density by \\(4^2=16\\). This quadratic dependence is why high-field capacitors store so much energy — and why dielectrics break down at large \\(E\\).' },
    { title: 'More volume, more energy', params: { epsR: 8, E: 10, vol: 5 }, text: '\\(U=u\\,V=\\tfrac12CV^2\\): the total energy is the density times the volume between the plates. Raising \\(\\varepsilon_r\\) to 8 multiplies both the density and the stored energy, while the volume scales it linearly.' },
  ],
};