// §3.1 — From microscopic dipoles to the macroscopic polarization P = n p.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import { QC, DEBYE, fieldArrows, note } from './_shared.js';

const derive = (p) => {
  const pCm = p.pD * DEBYE;
  const n = p.n * 1e28;
  const P = n * p.f * pCm;
  const uAlign = pCm * p.E * 1e6;
  return { pCm, n, P, Pm: P * 1e3, uAlign, uf: uAlign * 1e23, nAlign: n * p.f };
};

export default {
  id: 'sim31polarization', title: 'From microscopic dipoles to the polarization P', kicker: 'Exploration · §3.1',
  sub: 'Each polar molecule has a dipole moment p. If dipoles are aligned (fully or partly) along the field, their moments add: a small volume contains N dipoles and carries Np, so the dipole moment per unit volume is P = np. Here f is the fraction aligned, so P = n f p.',
  aspect: 1.62, animate: false, hint: 'Change the aligned fraction f and watch P grow',
  params: [
    { key: 'E', label: 'Field <span class="sym">E</span>', min: 0, max: 100, step: 1, value: 40, unit: 'MV/m' },
    { key: 'f', label: 'Aligned fraction <span class="sym">f</span>', min: 0, max: 1, step: 0.01, value: 0.35, unit: '' },
    { key: 'pD', label: 'Molecular dipole <span class="sym">p</span>', min: 0.5, max: 4, step: 0.1, value: 1.8, unit: 'D' },
    { key: 'n', label: 'Number density <span class="sym">n</span>', min: 0.5, max: 5, step: 0.1, value: 2, unit: '10²⁸ m⁻³' },
  ],
  simpleParams: ['E', 'f'],
  legend: [
    { color: COL.e, label: 'Field E' },
    { color: COL.m, label: 'Aligned dipoles (along E)' },
    { color: COL.neg, label: 'Unaligned dipoles (random directions)' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    if (p.E > 0) {
      fieldArrows(ctx, 48, 84, W - 48, 330, 88, 0, COL.e, 0.16 + 0.34 * (p.E / 100), 24);
      text(ctx, `applied field E = ${fmt(p.E, 3)} MV/m →`, 26, 44, { size: 11.5, weight: 700, color: COL.e });
    } else {
      text(ctx, 'E = 0: no applied field', 26, 44, { size: 11.5, weight: 700, color: COL.muted });
    }

    // box of molecules: 6 × 4 = 24 sites
    const cols = 6, rows = 4, gx = 104, gy = 62, x0 = 96, y0 = 118;
    panel(ctx, x0 - 34, y0 - 40, (cols - 1) * gx + 68, (rows - 1) * gy + 84, { fill: 'rgba(255,255,255,.66)' });
    const naligned = Math.round(p.f * cols * rows);
    let k = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
      const x = x0 + c * gx, y = y0 + r * gy;
      const aligned = k < naligned;
      // deterministic pseudo-random tilt for unaligned dipoles
      const seed = ((k * 73) % 29) / 29;
      const ang = aligned ? ((k % 3) - 1) * 0.06 : (seed - 0.5) * 2.2 + ((k % 2) ? Math.PI : 0);
      const L = 19 * (0.85 + 0.15 * (p.pD / 4));
      const dx = Math.cos(ang) * L, dy = Math.sin(ang) * L;
      ctx.save(); ctx.strokeStyle = aligned ? COL.m : '#8fa3c4'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke(); ctx.restore();
      dot(ctx, x - dx, y - dy, 4.6, COL.neg, { ring: '#fff', ringW: 1.2 });
      dot(ctx, x + dx, y + dy, 4.6, aligned ? COL.pos : '#7d8ba3', { ring: '#fff', ringW: 1.2 });
    }

    // dipole sum inside the sampled volume: aligned dipoles add up, random ones cancel
    const sumLen = clamp((d.Pm / 66.7) * 228, 0, 228);
    text(ctx, 'Σp', 68, 331, { size: 12, weight: 800, color: d.P > 0 ? COL.m : COL.muted });
    if (d.P > 0) {
      arrow(ctx, x0 + 12, 331, x0 + 12 + Math.max(8, sumLen), 331, { color: COL.m, width: 3.4, head: 10 });
      text(ctx, 'dipoles add inside ΔV', x0 + 24 + Math.max(8, sumLen), 331, { size: 10, weight: 600, color: COL.muted });
    } else {
      line(ctx, x0 + 12, 331, x0 + 62, 331, { color: COL.faint, width: 2, dash: [4, 4] });
      text(ctx, 'no net dipole moment: random orientations cancel', x0 + 72, 331, { size: 10, weight: 600, color: COL.muted });
    }

    // net polarization arrow (length ∝ P)
    const len = clamp((d.Pm / 66.7) * 220, 8, 230);
    if (d.P > 0) {
      arrow(ctx, W - 50 - len, 52, W - 50, 52, { color: COL.m, width: 4, head: 11 });
      text(ctx, `P = n f p = ${fmt(d.Pm, 3)} mC/m²`, W - 50, 26, { size: 12.5, weight: 800, color: COL.m, align: 'right', bg: 'rgba(255,255,255,.9)' });
    } else {
      text(ctx, 'P = 0 (no net alignment)', W - 50, 26, { size: 12.5, weight: 800, color: COL.muted, align: 'right', bg: 'rgba(255,255,255,.9)' });
    }

    panel(ctx, 18, H - 92, 316, 74);
    text(ctx, `f = ${fmt(p.f, 3)}  →  ${naligned} of 24 dipoles aligned`, 32, H - 71, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `n = ${fmt(p.n, 3)} × 10²⁸ m⁻³,  p = ${fmt(p.pD, 3)} D`, 32, H - 51, { size: 11, weight: 600, color: COL.muted });
    note(ctx, 'Aligned dipoles add; random ones cancel.', 32, H - 31, { size: 10, color: COL.muted });
    void QC; void circle; void FONT; void TAU;
  },
  readouts(p, d) {
    return [
      { label: 'Polarization P = n f p', value: fmt(d.Pm, 3), unit: 'mC/m²', color: COL.m },
      { label: 'Molecular dipole p', value: fmt(p.pD, 3), unit: 'D', color: COL.neg },
      { label: 'Alignment energy pE (one dipole)', value: fmt(d.uf, 3), unit: '10⁻²³ J', color: COL.e },
      { label: 'Aligned dipoles per volume n f', value: fmt(d.nAlign / 1e28, 3), unit: '10²⁸ m⁻³', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Dipole moment of one molecule', tex: String.raw`p=(${texNum(p.pD, 3)})(3.33564\times10^{-30})=${texNum(d.pCm, 3)}\ \text{C m}` },
    { tag: 'Macroscopic polarization', tex: String.raw`\vP=\frac{1}{\Delta V}\sum_i \pvec_i\quad\longrightarrow\quad P=n\,f\,p` },
    { tag: 'With the chosen numbers', tex: String.raw`P=(${texNum(d.n, 3)})(${texNum(p.f, 3)})(${texNum(d.pCm, 3)})=${texNum(d.P, 3)}\ \text{C/m}^2` },
    { tag: 'Energy of one dipole in the field', tex: String.raw`U=-pE\cos\theta\ \Rightarrow\ |U|\sim pE=${texNum(d.uAlign, 3)}\ \text{J}` },
  ],
  presets: [
    { label: 'Partly aligned (f = 0.35)', params: { E: 40, f: 0.35, pD: 1.8, n: 2 } },
    { label: 'Fully aligned (f = 1)', params: { E: 40, f: 1, pD: 1.8, n: 2 } },
    { label: 'Random orientations (f = 0): P = 0', params: { E: 0, f: 0, pD: 1.8, n: 2 } },
    { label: 'Denser gas (n = 4 × 10²⁸ m⁻³, strong field)', params: { E: 90, f: 0.7, pD: 2.4, n: 4 } },
  ],
  steps: [
    { title: 'No alignment, no net polarization', params: { E: 0, f: 0, pD: 1.8, n: 2 }, text: 'With \\(f=0\\) the molecular dipoles point in random directions. Their vector sum over any small volume cancels, so \\(P=nfp=0\\) even though every molecule is polar.' },
    { title: 'Turn on alignment', params: { E: 40, f: 0.35, pD: 1.8, n: 2 }, text: 'The field aligns a fraction \\(f\\) of the molecules along \\(\\vE\\) (the rest average out here for simplicity). The surviving dipoles add coherently: \\(\\vP=nf\\pvec\\), pointing along \\(\\vE\\).' },
    { title: 'Double the aligned fraction', params: { E: 40, f: 0.7, pD: 1.8, n: 2 }, text: 'Doubling \\(f\\) doubles \\(P\\). In a real linear dielectric the alignment grows with \\(E\\) and the resulting relation is \\(P=\\varepsilon_0\\chi_eE\\), but the microscopic idea is always “more aligned dipoles per unit volume = larger P”.' },
    { title: 'Bigger molecules or more of them', params: { E: 40, f: 0.7, pD: 2.4, n: 4 }, text: 'A larger molecular dipole \\(p\\) (more debye) and a larger number density \\(n\\) both raise \\(P\\) in direct proportion. Try moving the advanced sliders \\(p\\) and \\(n\\) one at a time to see this.' },
  ],
};