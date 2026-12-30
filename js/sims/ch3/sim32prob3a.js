// Problem 3A (§3.2) — a radially polarized sphere P = k r⃗.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { DEG, probe, note } from './_shared.js';

const CX = 380, CY = 238, RPX = 142, RM = 0.02; // core radius 2 cm (drawing radius RPX px)

const derive = (p) => {
  const kC = p.k * 1e-3;            // mC/m³ → C/m³
  const r = p.rho * RM;             // m
  const sp = C3.polarizedSphereRadial(kC, RM);
  const Er = C3.polarizedSphereField(kC, RM, r) * 1e-6; // MV/m (negative inside, 0 outside)
  return {
    kC, r, sigmaB: sp.sigmaB * 1e6, rhoB: sp.rhoB * 1e3, Er, Ein: -(kC * r) / 8.8541878128e-12 * 1e-6, Qtot: 0,
  };
};

export default {
  id: 'sim32prob3a', title: 'Problem 3A · A radially polarized sphere', kicker: 'Worked problem · §3.2',
  sub: 'A sphere of radius R = 2 cm is polarized radially, P = k r⃗. The bound surface charge is σ_b = kR and the bound volume charge is ρ_b = −3k; they cancel exactly. With no free charge D = 0, so E_in = −k r⃗/ε₀ (radial, pointing inward) and E_out = 0. Drag the probe to change r/R.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe to change r/R',
  params: [
    { key: 'k', label: 'Polarization slope <span class="sym">k</span>', min: 0.1, max: 3, step: 0.1, value: 1, unit: 'mC/m³' },
    { key: 'rho', label: 'Probe radius <span class="sym">r/R</span>', min: 0, max: 1.25, step: 0.01, value: 0.6, unit: '' },
  ],
  simpleParams: ['k', 'rho'],
  legend: [
    { color: COL.m, label: 'P(r) = k r⃗' },
    { color: COL.e, label: 'Field E_r (inward inside)' },
    { color: COL.pos, label: 'Bound surface charge σ_b = kR' },
    { color: COL.neg, label: 'Bound volume charge ρ_b = −3k' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rho = clamp(Math.hypot(dx, dy) / RPX, 0, 1.25);
    S.p.rho = Math.round(rho * 100) / 100;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.6;

    // sphere
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.20)'; ctx.shadowBlur = 22;
    circle(ctx, CX, CY, RPX, { fill: 'rgba(219,39,119,.06)', color: COL.m, width: 2.4 });
    ctx.restore();
    // radial P arrows inside (length ∝ r)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.1;
      for (let j = 0; j < 3; j++) {
        const r0 = RPX * (0.14 + j * 0.27), r1 = r0 + RPX * 0.12 * (0.4 + j * 0.35);
        arrow(ctx, CX + Math.cos(a) * r0, CY + Math.sin(a) * r0, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1, { color: COL.m, width: 1.6 + 0.3 * (p.k / 3), head: 5, alpha: 0.75 - 0.12 * j });
      }
    }
    // radial charge markers: + on the rim, − inside
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + 0.05;
      dot(ctx, CX + Math.cos(a) * (RPX + 9), CY + Math.sin(a) * (RPX + 9), 3.3, COL.pos, { alpha: 0.3 + 0.6 * (p.k / 3) });
    }
    for (let i = 9; i < 16; i++) for (let j = 0; j < 2; j++) {
      const a = (i / 16) * TAU + 0.1, rr2 = RPX * (0.22 + j * 0.3);
      dot(ctx, CX + Math.cos(a) * rr2, CY + Math.sin(a) * rr2, 2.6, COL.neg, { alpha: 0.25 + 0.5 * (p.k / 3) });
    }

    // probe point at radius rho·R
    const pxr = d.r / RM * RPX;
    const pxp = CX + Math.cos(ang) * pxr, pyp = CY + Math.sin(ang) * pxr;
    // radial indicator line from centre
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.28)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    // E arrow at the probe (inward when inside)
    if (Math.abs(d.Er) > 1e-9) {
      const len = clamp(18 + 42 * Math.abs(d.Er) / Math.max(0.5, (p.k * 8.854) * 0.6), 22, 96);
      // inward = towards the centre (E_r negative)
      arrow(ctx, pxp, pyp, pxp - Math.cos(ang) * len, pyp - Math.sin(ang) * len, { color: COL.e, width: 2.8, head: 9 });
    }
    text(ctx, `r/R = ${fmt(p.rho, 3)}`, pxp + 14, pyp - 16, { size: 11.5, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.88)' });
    text(ctx, `R = 2 cm`, CX, CY + RPX + 30, { size: 11, weight: 700, color: COL.m, align: 'center' });
    probe(ctx, pxp, pyp, 'P', COL.e, 7);

    // readout cards on canvas
    panel(ctx, 16, 16, 250, 96);
    text(ctx, `σ_b = kR = ${fmt(d.sigmaB, 3)} µC/m²`, 28, 38, { size: 12, weight: 800, color: COL.pos });
    text(ctx, `ρ_b = −3k = ${fmt(d.rhoB, 3)} mC/m³`, 28, 60, { size: 12, weight: 800, color: COL.neg });
    text(ctx, `Q_tot = Q_surf + Q_vol = 0`, 28, 82, { size: 11.5, weight: 700, color: COL.muted });
    // field nameplate
    text(ctx, Math.abs(d.Er) < 1e-9 ? 'outside: E_out = 0' : `inside: E_r = −k r/ε₀ = ${fmt(d.Er, 3)} MV/m`, W - 24, 40, { size: 13, weight: 800, color: COL.e, align: 'right', bg: 'rgba(255,255,255,.9)' });
    text(ctx, Math.abs(d.Er) < 1e-9 ? 'D = 0, so E = 0 outside the bound charges' : 'D = 0 inside ⇒ E = −P/ε₀ (points inward)', W - 24, 62, { size: 10.5, weight: 600, color: COL.muted, align: 'right', bg: 'rgba(255,255,255,.86)' });
    note(ctx, 'total bound charge cancels; there is no free charge anywhere', 28, H - 26, { size: 10, color: COL.muted });
    void dot; void FONT; void line;
  },
  readouts(p, d) {
    return [
      { label: 'Bound surface charge σ_b = kR', value: fmt(d.sigmaB, 3), unit: 'µC/m²', color: COL.pos },
      { label: 'Bound volume charge ρ_b = −3k', value: fmt(d.rhoB, 3), unit: 'mC/m³', color: COL.neg },
      { label: 'Radial field E_r at the probe', value: fmt(d.Er, 3), unit: 'MV/m', color: COL.e },
      { label: 'Probe radius r/R', value: fmt(p.rho, 3), unit: '', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Bound surface and volume charge', tex: String.raw`\sigma_b=\vP\cdot\hat{\mathbf r}\big|_{R}=kR=${texNum(d.sigmaB * 1e-6, 3)}\ \text{C/m}^2,\qquad \rho_b=-\nabla\cdot\vP=-3k=${texNum(d.rhoB * 1e-3, 3)}\ \text{C/m}^3` },
    { tag: 'Surface and volume charge totals cancel', tex: String.raw`Q_{\text{surf}}=4\pi R^2(kR),\quad Q_{\text{vol}}=(-3k)\tfrac43\pi R^3\ \Rightarrow\ Q_{\text{tot}}=0` },
    { tag: 'No free charge ⇒ D = 0 inside', tex: String.raw`\oint\vD\cdot d\mathbf a=Q_{f,\text{encl}}=0\ \Rightarrow\ \vD=0\ \Rightarrow\ \vE_{\text{in}}=-\frac{\vP}{\epso}=-\frac{k\v r}{\epso}` },
    { tag: 'Outside the sphere', tex: String.raw`r>R:\quad Q_{\text{tot}}=0\ \Rightarrow\ \vE_{\text{out}}=0` },
  ],
  presets: [
    { label: 'k = 1 mC/m³, probe at r = 0.6R', params: { k: 1, rho: 0.6 } },
    { label: 'Probe just inside the surface (r = 0.98R)', params: { k: 1, rho: 0.98 } },
    { label: 'Probe outside the sphere (r = 1.2R)', params: { k: 1, rho: 1.2 } },
    { label: 'Stronger polarization (k = 2.5 mC/m³)', params: { k: 2.5, rho: 0.6 } },
    { label: 'At the centre (r = 0)', params: { k: 1, rho: 0 } },
  ],
  steps: [
    { title: 'Read off the bound charges', params: { k: 1, rho: 0.6 }, text: 'For \\(\\vP=k\\v r\\): the surface charge is \\(\\sigma_b=\\vP(R)\\cdot\\hat{\\mathbf r}=kR=20\\,\\mu\\text{C/m}^2\\) and the volume divergence is \\(\\rho_b=-\\nabla\\cdot\\vP=-3k\\).' },
    { title: 'Check the total charge', params: { k: 1, rho: 0.6 }, text: '\\(Q_{\\text{surf}}=4\\pi R^2\\sigma_b=4\\pi kR^3\\) and \\(Q_{\\text{vol}}=\\rho_b\\tfrac43\\pi R^3=-4\\pi kR^3\\). They cancel exactly: \\(Q_{\\text{tot}}=0\\). A polarized object with no free charge is neutral.' },
    { title: 'Find the field inside', params: { k: 1, rho: 0.6 }, text: 'No free charge is enclosed, so \\(\\vD=0\\) inside, which gives \\(\\vE=-\\vP/\\varepsilon_0=-k\\v r/\\varepsilon_0\\). The field is radial and points inward; its magnitude grows linearly with \\(r\\).' },
    { title: 'Find the field outside', params: { k: 1, rho: 1.2 }, text: 'Outside, the Gaussian surface encloses \\(Q_{\\text{tot}}=0\\), so \\(\\vE_{\\text{out}}=0\\). The probe outside shows zero field — the bound surface and volume charges screen each other completely.' },
    { title: 'Probe the field profile', params: { k: 1, rho: 0.98 }, text: 'Just inside the surface the inward field is strongest: \\(|E_r|=kr/\\varepsilon_0\\) grows linearly from 0 at the centre to \\(kR/\\varepsilon_0\\) just inside \\(r=R\\), then drops abruptly to 0 outside. Drag the probe from the centre outwards and across the surface to see the jump.' },
  ],
};