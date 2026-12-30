// §3.1 — Atomic polarization: an electron cloud displaced by a uniform field.
// Model: uniform negative cloud of radius R, polarizability α = 4πε₀R³.
// Static equilibrium picture (no motion simulated); the nucleus–cloud separation
// is stretched by a fixed visual factor so the tiny physical d is visible (SCI-07).
import { COL, bg, text, arrow, dot, circle, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { QC, fieldArrows, note } from './_shared.js';

// The physical d/R is only ~10⁻⁵–10⁻⁴.  The drawing multiplies it by VIS_SEP
// (and clips at SEP_MAX) so the off-centre nucleus can be seen; labels say so.
const VIS_SEP = 6000;
const SEP_MAX = 0.55;

const derive = (p) => {
  const R = p.Rpm * 1e-12;
  const E = p.E * 1e6;
  const alpha = C3.sphereAtomPolarizability(R);
  const pC = C3.atomicDipole(alpha, E);          // signed with E
  const d = C3.atomicDisplacement(alpha, E, QC); // signed with E
  const Ecloud = C3.cloudFieldInside(QC, R, d);  // signed with d; opposes the applied field
  return {
    R, E, alpha, pC, d, dpm: d * 1e12, ratio: d / R,
    Ecloud, Erest: Math.abs(Ecloud) / 1e6, pE: pC * 1e33,
    sgn: Math.sign(p.E), zeroE: p.E === 0,
  };
};

export default {
  id: 'sim31atom', title: 'Atomic polarization · electron cloud pulled off-centre', kicker: 'Exploration · §3.1',
  sub: 'A uniform field E pushes the positive nucleus along the field and drags the negative electron cloud the other way. The cloud’s own field pulls back, and the two balance at a tiny displacement d = αE/q. Set E negative to reverse the field, the displacement and the induced dipole. The drawing magnifies the separation and shows the static equilibrium only — no motion is simulated.',
  aspect: 1.62, animate: false, hint: 'Change E (negative values reverse the field) and R to compare the separation and induced dipole',
  params: [
    { key: 'E', label: 'Applied field <span class="sym">E</span>', min: -100, max: 100, step: 1, value: 20, unit: 'MV/m' },
    { key: 'Rpm', label: 'Atom radius <span class="sym">R</span>', min: 30, max: 90, step: 1, value: 53, unit: 'pm' },
  ],
  legend: [
    { color: COL.pos, label: 'Nucleus (+q)' },
    { color: COL.neg, label: 'Electron cloud (−q)' },
    { color: COL.e, label: 'Applied field E and forces ±qE (hidden when E = 0)' },
    { color: COL.m, label: 'Induced dipole p = αE (hidden when E = 0)' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);

    // Applied field: arrows point along +E; a negative E reverses them.  At E = 0
    // there is no field: no arrows and no field label.
    if (!d.zeroE) {
      fieldArrows(ctx, 40, 70, W - 40, H - 95, 74, d.sgn > 0 ? 0 : Math.PI, COL.e, 0.28 + 0.35 * (Math.abs(p.E) / 100), 24);
      text(ctx, d.sgn > 0 ? 'uniform applied field E →' : '← uniform applied field E (reversed)', 26, 46, { size: 11.5, weight: 700, color: COL.e, align: 'left' });
    } else {
      text(ctx, 'E = 0: no applied field', 26, 46, { size: 11.5, weight: 700, color: COL.muted, align: 'left' });
    }

    const cx = W * 0.5, cy = H * 0.42;
    const rad = 38 + 78 * ((p.Rpm - 30) / 60); // px radius scales with R
    // Signed displacement: nucleus moves along E, cloud centre moves against E.
    // The drawing stretches |d|/R by VIS_SEP so the tiny separation is visible.
    const sep = clamp(Math.abs(d.ratio) * VIS_SEP, 0, SEP_MAX) * rad;
    const nx = cx + d.sgn * sep * 0.55, cloudX = cx - d.sgn * sep * 0.45;
    const ey = cy;

    ctx.save(); ctx.shadowColor = 'rgba(2,132,199,.28)'; ctx.shadowBlur = 22;
    circle(ctx, cloudX, ey, rad, { fill: 'rgba(56,189,248,.22)', color: COL.neg, width: 2 });
    ctx.restore();
    circle(ctx, cloudX, ey, rad * 0.72, { color: 'rgba(2,132,199,.25)', width: 1.2, dash: [4, 5] });
    // Cloud label sits just outside the right edge of the cloud, clear of the p arrow below.
    text(ctx, 'electron cloud (−q)', cloudX + rad + 10, ey + rad * 0.5, { size: 11.5, weight: 700, color: COL.neg, align: 'left', bg: 'rgba(255,255,255,.85)' });

    // nucleus
    ctx.save(); ctx.shadowColor = 'rgba(225,29,72,.35)'; ctx.shadowBlur = 12;
    dot(ctx, nx, ey, 12, COL.pos, { ring: '#ffffff', ringW: 2.5 });
    ctx.restore();
    text(ctx, '+', nx, ey + 0.5, { size: 17, weight: 800, color: '#ffffff', align: 'center', baseline: 'middle' });
    text(ctx, 'nucleus (+q)', nx, ey - rad - 12, { size: 11.5, weight: 700, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.86)' });
    // cloud centre mark
    dot(ctx, cloudX, ey, 2.4, COL.neg);

    // Forces on nucleus (+qE, along E) and cloud (−qE, against E).  Hidden at E = 0.
    if (!d.zeroE) {
      const F = clamp(Math.abs(p.E) * 0.55, 18, 58);
      arrow(ctx, nx, ey - 30, nx + d.sgn * F, ey - 30, { color: COL.e, width: 2.4, head: 8 });
      arrow(ctx, cloudX, ey - 30, cloudX - d.sgn * F, ey - 30, { color: COL.e, width: 2.4, head: 8, alpha: 0.85 });
      text(ctx, 'F = +qE', nx + d.sgn * (F + 6), ey - 44, { size: 10.5, weight: 700, color: COL.e, align: d.sgn > 0 ? 'left' : 'right', bg: 'rgba(255,255,255,.85)' });
      text(ctx, 'F = −qE', cloudX - d.sgn * (F + 6), ey - 44, { size: 10.5, weight: 700, color: COL.e, align: d.sgn > 0 ? 'right' : 'left', bg: 'rgba(255,255,255,.85)' });
    }

    // Induced dipole p: from the negative cloud centre to the positive nucleus.
    // p = 0 at E = 0, so no arrow or label is drawn then.
    if (!d.zeroE) {
      arrow(ctx, cloudX, ey + rad + 8, nx, ey + rad + 8, { color: COL.m, width: 3, head: 9 });
      text(ctx, 'p = αE', (cloudX + nx) / 2, cy + rad + 26, { size: 12, weight: 800, color: COL.m, align: 'center', bg: 'rgba(255,255,255,.9)' });
    } else {
      // zero field: show explicitly that the cloud and the nucleus share one centre
      line(ctx, cx, ey - rad - 12, cx, ey + rad + 12, { color: COL.faint, width: 1.2, dash: [4, 5], alpha: 0.8 });
      text(ctx, 'p = 0 (E = 0, cloud centred)', cx, cy + rad + 26, { size: 11.5, weight: 800, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.9)' });
    }

    // balance panel: applied vs cloud restoring field
    panel(ctx, 18, H - 120, 352, 104);
    text(ctx, 'Balance at equilibrium', 32, H - 101, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, d.zeroE ? 'applied field E = 0 (no field on the atom)' : `applied field E = ${fmt(p.E, 3)} MV/m`, 32, H - 82, { size: 11.5, color: d.zeroE ? COL.muted : COL.e, weight: 700 });
    text(ctx, `cloud field |E_c| = |q d|/(4πε₀R³) = ${fmt(d.Erest, 3)} MV/m`, 32, H - 63, { size: 11.5, color: d.zeroE ? COL.muted : COL.v, weight: 700 });
    text(ctx, d.zeroE ? 'net field inside: E − E_c = 0 → unpolarized, p = 0' : `net field inside: E − E_c = ${fmt(p.E - d.Ecloud / 1e6, 3)} MV/m → forces balance`, 32, H - 44, { size: 11.5, color: d.zeroE ? COL.muted : COL.pos, weight: 800 });
    note(ctx, `separation magnified ≈${VIS_SEP}× for visibility (physically d ≪ R)`, 32, H - 25, { size: 10, color: COL.muted });

    text(ctx, `d = ${fmt(d.dpm, 2)} pm`, W - 24, H - 92, { size: 13, weight: 800, color: COL.ink, align: 'right' });
    note(ctx, `cloud radius R = ${p.Rpm} pm`, W - 24, H - 68, { align: 'right' });
    note(ctx, 'Static equilibrium picture: no motion or damping is simulated.', W - 24, H - 28, { size: 10, align: 'right' });
    void TAU;
  },
  readouts(p, d) {
    return [
      { label: 'Induced dipole p = αE (signed)', value: fmt(d.pC * 1e33, 3), unit: '10⁻³³ C·m', color: COL.m },
      { label: 'Charge separation d (nucleus − cloud centre)', value: fmt(d.dpm, 3), unit: 'pm', color: COL.e },
      { label: 'Polarizability α = 4πε₀R³', value: fmt(d.alpha * 1e41, 3), unit: '10⁻⁴¹ C·m²/V', color: COL.b },
      { label: 'Cloud restoring field |E_c| = |q d|/(4πε₀R³)', value: fmt(d.Erest, 3), unit: 'MV/m', color: COL.v },
    ];
  },
  equations: (p, d) => [
    { tag: 'Induced dipole moment of the atom', tex: String.raw`\alpha=4\pi\epso R^3,\qquad \pvec=\alpha\vE` },
    { tag: 'With the chosen numbers', tex: String.raw`R=${texNum(d.R, 3)}\ \text{m}\ \Rightarrow\ \alpha=${texNum(d.alpha, 3)}\ \text{C m}^2/\text{V}\ \Rightarrow\ p=${texNum(d.pC, 3)}\ \text{C m}` },
    { tag: 'Force balance: cloud field cancels the applied field', tex: String.raw`\vE_{\text{cloud}}=-\frac{q\,\mathbf d}{4\pi\epso R^3},\qquad qd=\alpha E\ \Rightarrow\ d=\frac{\alpha E}{q}` },
    { tag: 'Equilibrium displacement (signed with E)', tex: String.raw`d=${texNum(d.d, 3)}\ \text{m}=${texNum(d.dpm, 3)}\ \text{pm}\quad(\ll R)` },
  ],
  presets: [
    { label: 'Hydrogen-like atom (R = 53 pm, E = 20 MV/m)', params: { E: 20, Rpm: 53 } },
    { label: 'Strong reversed field (E = −90 MV/m): cloud, forces and dipole flip', params: { E: -90, Rpm: 53 } },
    { label: 'Larger atom (R = 85 pm)', params: { E: 20, Rpm: 85 } },
    { label: 'Zero applied field: no field, forces or dipole', params: { E: 0, Rpm: 53 } },
  ],
  steps: [
    { title: 'Start with no field', params: { E: 0, Rpm: 53 }, text: 'With \\(E=0\\) the cloud is centred on the nucleus: no field arrows, no forces and no dipole arrow are drawn. The atom has no dipole moment, \\(p=0\\) and \\(d=0\\), while \\(\\alpha=4\\pi\\varepsilon_0R^3\\) is still a property of the atom alone.' },
    { title: 'Switch on a field and separate the charges', params: { E: 20, Rpm: 53 }, text: 'The field pushes the nucleus along \\(\\vE\\) (force \\(+qE\\)) and the electron cloud against it (force \\(-qE\\)). A dipole moment \\(\\pvec=\\alpha\\vE\\) appears, pointing from the negative cloud to the positive nucleus, i.e. along \\(\\vE\\). The drawing magnifies the tiny separation so the off-centre nucleus is visible; the picture is a static equilibrium.' },
    { title: 'The cloud pulls back', params: { E: 20, Rpm: 53 }, text: 'A uniformly charged sphere of radius \\(R\\) produces the restoring field \\(E_{\\text{cloud}}=qd/(4\\pi\\varepsilon_0R^3)\\) at a small displacement \\(d\\). Equilibrium needs \\(|E_{\\text{cloud}}|=|E|\\), so the net field inside the cloud is zero and \\(d=\\alpha E/q\\). Compare \\(d\\) with \\(R\\): it is tiny.' },
    { title: 'Reverse the field: displacement and dipole flip sign', params: { E: -90, Rpm: 53 }, text: 'At \\(E=-90\\) MV/m the applied field arrows reverse, the nucleus is pulled to the left and the cloud to the right. Both \\(p=\\alpha E\\) and \\(d=\\alpha E/q\\) are negative, with magnitudes proportional to \\(|E|\\). The polarizability \\(\\alpha\\) does not change because it depends only on \\(R\\).' },
    { title: 'Change the size of the atom', params: { E: 20, Rpm: 85 }, text: 'A larger cloud (bigger \\(R\\)) is much easier to polarize: \\(\\alpha\\propto R^3\\), so increasing \\(R\\) from 53 pm to 85 pm raises \\(\\alpha\\) by a factor \\((85/53)^3\\approx4.1\\).' },
  ],
};
