// Problem 9 (§3.4) — energy of a conducting sphere (radius a, charge Q) coated with dielectric out to b.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { probe, bars, note, dashedCircle } from './_shared.js';

const CX = 380, CY = 234, PX_PER_CM = 19; // r = 10 cm probe (190 px) stays on the canvas at every angle

const derive = (p) => {
  const Q = p.Qn * 1e-9, a = p.a * 0.01, b = p.b * 0.01, chi = p.chi, r = p.r * 0.01;
  const parts = C3.prob9EnergyParts(Q, a, b, chi);
  const closed = C3.prob9EnergyClosed(Q, a, b, chi);
  const C = C3.prob9Capacitance(a, b, chi);
  const f = C3.prob9Fields(Q, a, b, chi, r);
  return {
    Q, a, b, chi, r, epsR: 1 + chi,
    W: parts.W, Wd: parts.Wdielectric, Wo: parts.Woutside, closed,
    Wu: parts.W * 1e6, WdU: parts.Wdielectric * 1e6, WoU: parts.Woutside * 1e6,
    C, Cp: C * 1e12, Vc: Q / C, Dmu: f.D * 1e6, Ekv: f.E * 1e-3,
    region: r < a ? 'metal' : r < b ? 'dielectric' : 'outside',
    rPx: r * 100 * PX_PER_CM, aPx: a * 100 * PX_PER_CM, bPx: b * 100 * PX_PER_CM,
  };
};

export default {
  id: 'sim34prob9', title: 'Problem 9 · Energy of a dielectric-coated spherical conductor', kicker: 'Worked problem · §3.4',
  sub: 'A conducting sphere of radius a carries charge Q and is coated with a linear dielectric of susceptibility χ_e out to radius b. E = Q/(4πε₀(1+χ_e)r²) in the coating and E = Q/(4πε₀r²) outside. Integrating ½εE² over all space gives W = Q²/(8πε₀(1+χ_e))·(1/a + χ_e/b) — the susceptibility term is positive: the coating lowers the energy below the vacuum value Q²/(8πε₀a). Drag the probe and change χ_e and b.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe through the coating and outside; change χ_e and b',
  params: [
    { key: 'chi', label: 'Susceptibility <span class="sym">χ_e</span>', min: 0, max: 10, step: 0.1, value: 2, unit: '' },
    { key: 'b', label: 'Outer coating radius <span class="sym">b</span>', min: 1.6, max: 6, step: 0.1, value: 3, unit: 'cm' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0, max: 10, step: 0.1, value: 2, unit: 'cm' },
    { key: 'Qn', label: 'Charge on the conductor <span class="sym">Q</span>', min: 1, max: 20, step: 1, value: 5, unit: 'nC' },
    { key: 'a', label: 'Conductor radius <span class="sym">a</span>', min: 0.5, max: 1.5, step: 0.1, value: 1, unit: 'cm' },
  ],
  simpleParams: ['chi', 'b', 'r'],
  legend: [
    { color: COL.ink2, label: 'Conducting sphere (radius a)' },
    { color: COL.m, label: 'Dielectric coating (a < r < b)' },
    { color: COL.a, label: 'Energy stored in the coating' },
    { color: COL.b, label: 'Energy stored outside' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rcm = clamp(Math.hypot(dx, dy) / PX_PER_CM, 0, 10);
    S.p.r = Math.round(rcm * 10) / 10;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.55;

    // coating
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 14;
    circle(ctx, CX, CY, d.bPx, { fill: 'rgba(219,39,119,.09)', color: COL.m, width: 2.4 });
    ctx.restore();
    dashedCircle(ctx, CX, CY, (d.aPx + d.bPx) / 2, 'rgba(147,161,184,.3)');
    // conductor
    ctx.save(); ctx.shadowColor = 'rgba(13,27,54,.25)'; ctx.shadowBlur = 12;
    circle(ctx, CX, CY, d.aPx, { fill: '#cfd8e8', color: COL.ink2, width: 2.4 });
    ctx.restore();
    text(ctx, '+Q', CX, CY, { size: 12, weight: 800, color: COL.pos, align: 'center' });
    text(ctx, `a = ${fmt(p.a, 3)} cm`, CX, CY + d.aPx + 16, { size: 10.5, weight: 800, color: COL.ink2, align: 'center', bg: 'rgba(255,255,255,.8)' });
    // keep the outer-radius label above the bottom readout panel even at b = 6 cm
    text(ctx, `b = ${fmt(p.b, 3)} cm`, CX, Math.min(CY + d.bPx + 16, H - 124), { size: 10.5, weight: 800, color: COL.m, align: 'center', bg: 'rgba(255,255,255,.8)' });

    // probe with E arrow
    const rPx = d.rPx;
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.28)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    if (d.Ekv > 1e-6) {
      // keep the arrow tip inside the canvas when the probe is near an edge
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const edgeRoom = (u, pos, lo, hi) => (u > 1e-6 ? (hi - pos) / u : u < -1e-6 ? (lo - pos) / u : Infinity);
      const room = Math.min(edgeRoom(ux, pxp, 12, W - 12), edgeRoom(uy, pyp, 12, H - 12));
      const len = Math.max(8, Math.min(clamp(16 + 32 * Math.log10(1 + d.Ekv / 1.5), 18, 86), room));
      arrow(ctx, pxp, pyp, pxp + ux * len, pyp + uy * len, { color: COL.e, width: 2.8, head: 9 });
    } else {
      text(ctx, 'E = 0 in the conductor', pxp + 10, pyp - 14, { size: 10.5, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.86)' });
    }
    probe(ctx, pxp, pyp, 'P', COL.e, 7);
    text(ctx, `r = ${fmt(p.r, 3)} cm`, pxp + 12, pyp + 16, { size: 11.5, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.88)' });

    // energy split panel (µJ)
    panel(ctx, 16, 16, 262, 116);
    text(ctx, 'Where the energy sits (µJ)', 28, 36, { size: 11.5, weight: 800, color: COL.ink2 });
    bars(ctx, 26, 46, 244, 70, [
      { label: 'in coating', value: d.WdU, color: COL.a, valueText: `${fmt(d.WdU, 3)}` },
      { label: 'outside', value: d.WoU, color: COL.b, valueText: `${fmt(d.WoU, 3)}` },
    ], { barH: 18, labelW: 74, max: Math.max(d.WdU, d.WoU, 1e-12) });
    text(ctx, `total W = ${fmt(d.Wu, 4)} µJ  (vacuum sphere: ${fmt(d.Q * d.Q / (8 * Math.PI * 8.8541878128e-12 * d.a) * 1e6, 4)} µJ)`, 28, 122, { size: 10, weight: 800, color: COL.ink });

    // readout panel
    panel(ctx, 16, H - 108, 344, 90);
    text(ctx, d.region === 'metal' ? 'Inside the conductor: E = 0' : d.region === 'dielectric' ? 'In the coating: E = Q/(4πε₀(1+χ_e)r²)' : 'Outside: E = Q/(4πε₀r²)', 28, H - 88, { size: 11, weight: 800, color: d.region === 'dielectric' ? COL.m : COL.ink2 });
    text(ctx, `E(r) = ${fmt(d.Ekv, 3)} kV/m,   D(r) = ${fmt(d.Dmu, 3)} µC/m²`, 28, H - 66, { size: 11.5, weight: 800, color: COL.e });
    text(ctx, `W = Q²/(8πε₀(1+χ_e))·(1/a + χ_e/b) = ${fmt(d.Wu, 4)} µJ`, 28, H - 44, { size: 11.5, weight: 800, color: COL.a });
    text(ctx, `V(a) = Q/C = ${fmt(d.Vc, 3)} V,   C = ${fmt(d.Cp, 3)} pF`, 28, H - 24, { size: 11, weight: 700, color: COL.b });
    note(ctx, 'the + χ_e/b term lowers the energy: the coating reduces W below the vacuum value', W - 24, H - 88, { size: 10, align: 'right', color: COL.muted });
    void dot; void FONT; void TAU; void line; void C3;
  },
  readouts(p, d) {
    return [
      { label: 'Total energy W (corrected plus sign)', value: fmt(d.Wu, 4), unit: 'µJ', color: COL.a },
      { label: 'Energy stored in the dielectric coating', value: fmt(d.WdU, 4), unit: 'µJ', color: COL.m },
      { label: 'Energy stored outside the coating', value: fmt(d.WoU, 4), unit: 'µJ', color: COL.b },
      { label: 'Capacitance C = Q/V(a)', value: fmt(d.Cp, 3), unit: 'pF', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Field in the two regions', tex: String.raw`a<r<b:\ E=\frac{Q}{4\pi\epso(1+\chi_e)r^2};\qquad r>b:\ E=\frac{Q}{4\pi\epso r^2}` },
    { tag: 'Integrate the energy density ½εE²', tex: String.raw`W=\frac{Q^2}{8\pi\eps}\left(\frac{1}{a}-\frac{1}{b}\right)+\frac{Q^2}{8\pi\epso b}` },
    { tag: 'Closed form (corrected sign: + χ_e/b)', tex: String.raw`W=\frac{Q^2}{8\pi\epso(1+\chi_e)}\left(\frac{1}{a}+\frac{\chi_e}{b}\right)=${texNum(d.W, 4)}\ \text{J}` },
    { tag: 'Energy check and capacitance', tex: String.raw`W_{\text{closed}}=${texNum(d.closed, 4)}\ \text{J}=W;\qquad C=\frac{Q}{V(a)}=\frac{4\pi\epso(1+\chi_e)}{1/a+\chi_e/b}=${texNum(d.C, 4)}\ \text{F}` },
  ],
  presets: [
    { label: 'Textbook setup: Q = 5 nC, a = 1 cm, b = 3 cm, χ_e = 2', params: { chi: 2, b: 3, r: 2, Qn: 5, a: 1 } },
    { label: 'No coating (χ_e = 0): W = Q²/(8πε₀a)', params: { chi: 0, b: 3, r: 2, Qn: 5, a: 1 } },
    { label: 'Probe outside the coating (r = 5 cm)', params: { chi: 2, b: 3, r: 5, Qn: 5, a: 1 } },
    { label: 'Thicker, stronger coating (b = 5 cm, χ_e = 6)', params: { chi: 6, b: 5, r: 2, Qn: 5, a: 1 } },
    { label: 'Larger charge (Q = 12 nC)', params: { chi: 2, b: 3, r: 2, Qn: 12, a: 1 } },
  ],
  steps: [
    { title: 'Field in the coating', params: { chi: 2, b: 3, r: 2, Qn: 5, a: 1 }, text: 'Between \\(a\\) and \\(b\\) the medium is a linear dielectric with \\(\\varepsilon=\\varepsilon_0(1+\\chi_e)\\). Gauss’s law for \\(\\vD\\) gives \\(D=Q/(4\\pi r^2)\\), so \\(E=Q/(4\\pi\\varepsilon_0(1+\\chi_e)r^2)\\) — reduced by \\(1+\\chi_e\\).' },
    { title: 'Field outside', params: { chi: 2, b: 3, r: 5, Qn: 5, a: 1 }, text: 'Outside the coating the field is in vacuum: \\(E=Q/(4\\pi\\varepsilon_0r^2)\\), the same as from the bare charge \\(Q\\).' },
    { title: 'Energy in the two regions', params: { chi: 2, b: 3, r: 2, Qn: 5, a: 1 }, text: 'Integrate \\(\\tfrac12\\varepsilon E^2\\) over the volume: \\(W_{\\text{coat}}=\\frac{Q^2}{8\\pi\\varepsilon}\\left(\\frac1a-\\frac1b\\right)\\) and \\(W_{\\text{out}}=\\frac{Q^2}{8\\pi\\varepsilon_0b}\\). The bars show how much sits in each region.' },
    { title: 'Combine into the closed form', params: { chi: 2, b: 3, r: 2, Qn: 5, a: 1 }, text: 'Add the two pieces and simplify using \\(\\varepsilon=\\varepsilon_0(1+\\chi_e)\\): \\(W=\\frac{Q^2}{8\\pi\\varepsilon_0(1+\\chi_e)}\\left(\\frac1a+\\frac{\\chi_e}{b}\\right)\\). The sign of the \\(\\chi_e/b\\) term is plus, and the two forms agree numerically.' },
    { title: 'Check the limits', params: { chi: 0, b: 3, r: 2, Qn: 5, a: 1 }, text: 'With \\(\\chi_e=0\\) the result reduces to \\(Q^2/(8\\pi\\varepsilon_0a)\\), the energy of a charged sphere in vacuum. As \\(\\chi_e\\) grows the total energy falls (the coating screens the field) but never reaches zero: the outside region always keeps \\(Q^2/(8\\pi\\varepsilon_0b)\\).' },
  ],
};