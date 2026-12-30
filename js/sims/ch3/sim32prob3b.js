// Problem 3B (§3.2) — total bound charge of any polarized object is zero (divergence theorem).
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { probe, note, dashedCircle } from './_shared.js';

const CX = 450, CY = 240, RPX = 128, RM = 0.02; // clear of both left-hand panels

const derive = (p) => {
  const kC = p.k * 1e-3;
  const r = p.rho * RM;
  const dv = C3.divergenceCheckSphere(kC, r);   // C
  return {
    kC, r, flux: dv.flux, vol: dv.vol, fluxN: dv.flux * 1e9, volN: dv.vol * 1e9, diff: dv.diff,
    Qb: 0,
  };
};

export default {
  id: 'sim32prob3b', title: 'Problem 3B · Total bound charge is zero', kicker: 'Worked problem · §3.2',
  sub: 'The total bound charge of any polarized object is Q_b = ∮σ_b da + ∫ρ_b dτ. Using σ_b = P·n̂ and ρ_b = −∇·P, the divergence theorem turns the surface integral into ∮P·da = ∫∇·P dτ, so the two pieces cancel identically: Q_b = 0. Slide the Gaussian sphere radius r to compare both sides.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe to resize the Gaussian sphere r/R',
  params: [
    { key: 'k', label: 'Polarization slope <span class="sym">k</span>', min: 0.1, max: 3, step: 0.1, value: 1, unit: 'mC/m³' },
    { key: 'rho', label: 'Gaussian radius <span class="sym">r/R</span>', min: 0, max: 1, step: 0.01, value: 0.6, unit: '' },
  ],
  simpleParams: ['k', 'rho'],
  legend: [
    { color: COL.e, label: 'Gaussian sphere (radius r)' },
    { color: COL.b, label: '∮P·da through the sphere' },
    { color: COL.a, label: '∫∇·P dτ inside the sphere' },
    { color: COL.m, label: 'P = k r⃗' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rho = clamp(Math.hypot(dx, dy) / RPX, 0, 1);
    S.p.rho = Math.round(rho * 100) / 100;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);

    // polarized sphere (object radius R)
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 18;
    circle(ctx, CX, CY, RPX, { fill: 'rgba(219,39,119,.05)', color: 'rgba(219,39,119,.55)', width: 2 });
    ctx.restore();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + 0.08;
      for (let j = 0; j < 3; j++) {
        const r0 = RPX * (0.12 + j * 0.27), r1 = r0 + RPX * 0.10 * (0.45 + j * 0.35);
        arrow(ctx, CX + Math.cos(a) * r0, CY + Math.sin(a) * r0, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1, { color: COL.m, width: 1.5, head: 4.5, alpha: 0.55 });
      }
    }
    text(ctx, 'polarized sphere, radius R', CX, CY + RPX + 22, { size: 11, weight: 700, color: COL.m, align: 'center' });

    // Gaussian sphere radius r
    const gr = (d.r / RM) * RPX;
    if (gr > 1) {
      ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 2.6; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(CX, CY, gr, 0, TAU); ctx.stroke(); ctx.restore();
      // outward flux arrows on the Gaussian sphere ∝ P·n̂ = k r
      const nArr = 12;
      for (let i = 0; i < nArr; i++) {
        const a = (i / nArr) * TAU + 0.2;
        const len = 12 + 24 * (p.k / 3) * (d.r / RM);
        arrow(ctx, CX + Math.cos(a) * gr, CY + Math.sin(a) * gr, CX + Math.cos(a) * (gr + len), CY + Math.sin(a) * (gr + len), { color: COL.b, width: 2.1, head: 7, alpha: 0.9 });
      }
      probe(ctx, CX + gr, CY, 'r', COL.e, 6);
    } else {
      probe(ctx, CX + 4, CY, 'r ≈ 0', COL.e, 6);
    }
    text(ctx, `r/R = ${fmt(p.rho, 3)}`, W - 24, 34, { size: 13, weight: 800, color: COL.ink2, align: 'right', bg: 'rgba(255,255,255,.9)' });

    // comparison panel: two bars with equal lengths
    panel(ctx, 16, 16, 282, 150);
    text(ctx, 'Divergence theorem check', 28, 36, { size: 12, weight: 800, color: COL.ink2 });
    text(ctx, `∮P·da = 4π k r³ = ${fmt(d.fluxN, 3)} nC`, 28, 60, { size: 11.5, weight: 800, color: COL.b });
    text(ctx, `∫∇·P dτ = 3k·(4/3)πr³ = ${fmt(d.volN, 3)} nC`, 28, 80, { size: 11.5, weight: 800, color: COL.a });
    // bars
    const bw = 236, bx = 30, by1 = 98, by2 = 122;
    const maxV = Math.max(Math.abs(d.fluxN), 1e-30);
    ctx.save(); ctx.fillStyle = '#eef3fb'; ctx.beginPath(); ctx.roundRect(bx, by1, bw, 12, 5); ctx.fill(); ctx.beginPath(); ctx.roundRect(bx, by2, bw, 12, 5); ctx.fill();
    ctx.fillStyle = COL.b; ctx.beginPath(); ctx.roundRect(bx, by1, Math.max(3, bw * Math.abs(d.fluxN) / maxV), 12, 5); ctx.fill();
    ctx.fillStyle = COL.a; ctx.beginPath(); ctx.roundRect(bx, by2, Math.max(3, bw * Math.abs(d.volN) / maxV), 12, 5); ctx.fill();
    ctx.restore();
    text(ctx, 'difference = 0 exactly', 28, 152, { size: 11, weight: 800, color: COL.j });

    panel(ctx, 16, H - 96, 330, 78);
    text(ctx, 'Total bound charge of the object', 28, H - 76, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, 'Q_b = Q_surf + Q_vol = 0', 28, H - 55, { size: 13, weight: 800, color: COL.j });
    note(ctx, 'σ_b = P·n̂ and ρ_b = −∇·P cancel for any polarized body.', 28, H - 35, { size: 10, color: COL.muted });
    void dot; void FONT; void line; void dashedCircle;
  },
  readouts(p, d) {
    return [
      { label: 'Surface flux ∮P·da through Gaussian sphere', value: fmt(d.fluxN, 3), unit: 'nC', color: COL.b },
      { label: 'Volume integral ∫(∇·P) dτ inside', value: fmt(d.volN, 3), unit: 'nC', color: COL.a },
      { label: 'Total bound charge Q_b = flux − volume integral', value: fmt(d.Qb, 3), unit: 'C', color: COL.j },
      { label: 'Gaussian radius r/R', value: fmt(p.rho, 3), unit: '', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Total bound charge of an object', tex: String.raw`Q_b=\oint_S\sigma_b\,da+\int_V\rho_b\,d\tau=\oint_S\vP\cdot d\mathbf a-\int_V\nabla\cdot\vP\,d\tau` },
    { tag: 'Divergence theorem', tex: String.raw`\oint_S\vP\cdot d\mathbf a=\int_V\nabla\cdot\vP\,d\tau\quad\Longrightarrow\quad Q_b=0` },
    { tag: 'Check with P = k r⃗ on a sphere of radius r', tex: String.raw`\oint\vP\cdot d\mathbf a=4\pi r^2(kr)=4\pi kr^3=${texNum(d.fluxN * 1e-9, 3)}\ \text{C}` },
    { tag: 'The volume side gives the same value', tex: String.raw`\int(\nabla\cdot\vP)\,d\tau=(3k)\tfrac43\pi r^3=4\pi kr^3=${texNum(d.volN * 1e-9, 3)}\ \text{C}` },
  ],
  presets: [
    { label: 'k = 1 mC/m³, Gaussian sphere r = 0.6R', params: { k: 1, rho: 0.6 } },
    { label: 'Larger Gaussian sphere (r = 0.95R)', params: { k: 1, rho: 0.95 } },
    { label: 'Small Gaussian sphere (r = 0.25R)', params: { k: 1, rho: 0.25 } },
    { label: 'Stronger polarization (k = 2.5 mC/m³)', params: { k: 2.5, rho: 0.6 } },
  ],
  steps: [
    { title: 'Start from the definition', params: { k: 1, rho: 0.6 }, text: 'The total bound charge of a polarized object is the surface term plus the volume term: \\(Q_b=\\oint\\sigma_b\\,da+\\int\\rho_b\\,d\\tau\\). Substitute \\(\\sigma_b=\\vP\\cdot\\hat{\\mathbf n}\\) and \\(\\rho_b=-\\nabla\\cdot\\vP\\).' },
    { title: 'Apply the divergence theorem', params: { k: 1, rho: 0.6 }, text: 'The surface integral becomes \\(\\oint\\vP\\cdot d\\mathbf a=\\int\\nabla\\cdot\\vP\\,d\\tau\\) over the same volume. The two integrals are identical with opposite signs, so \\(Q_b=0\\) for any polarized object.' },
    { title: 'Test it on P = k r⃗', params: { k: 1, rho: 0.6 }, text: 'For \\(\\vP=k\\v r\\), \\(\\oint\\vP\\cdot d\\mathbf a=4\\pi r^2(kr)=4\\pi kr^3\\), and since \\(\\nabla\\cdot\\vP=3k\\), the volume integral is \\(3k\\cdot\\tfrac43\\pi r^3=4\\pi kr^3\\). Both bars match whatever radius you choose.' },
    { title: 'Shrink the Gaussian sphere', params: { k: 1, rho: 0.25 }, text: 'A smaller sphere encloses less flux, but both sides shrink by the same factor \\(r^3\\). The equality holds at every radius — including the whole object, where it says the total bound charge is zero.' },
    { title: 'Change the polarization strength', params: { k: 2.5, rho: 0.6 }, text: 'Multiplying \\(k\\) scales both flux and volume integral equally. The difference stays exactly zero: polarization only separates charge, it never creates net charge.' },
  ],
};