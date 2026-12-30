// §3.2 — Equivalent polarized objects: sphere, cylinder and slab.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, arcArrow, rr } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { note } from './_shared.js';

const C3EPS = 8.8541878128e-12;
const VOL = (4 / 3) * Math.PI * (0.01) ** 3; // 1 cm-radius sphere volume, m³

const SHAPES = {
  sphere: { name: 'Polarized sphere', N: 1 / 3, equiv: 'dipole p = (4/3)πR³P at the centre' },
  cylinder: { name: 'Polarized cylinder', N: 1 / 2, equiv: 'two opposite line charges on the end faces' },
  slab: { name: 'Polarized slab', N: 1, equiv: 'two infinite sheets ±σ_b = ±P' },
};

const derive = (p) => {
  const P = p.Pmag * 1e-6;
  const sh = SHAPES[p.mode] ?? SHAPES.sphere;
  const pMoment = C3.polarizedSphereDipoleMoment(P, 0.01); // p = P·V for the reference 1 cm sphere volume
  const Ein = (P / C3EPS) * sh.N;                          // V/m, magnitude
  return { P, N: sh.N, pMoment, EinMV: Ein * 1e-6, Ein, name: sh.name, equiv: sh.equiv };
};

export default {
  id: 'sim32equiv', title: 'Equivalent objects · polarized sphere, cylinder and slab', kicker: 'Exploration · §3.2',
  sub: 'A uniformly polarized body can be replaced by its bound charges. A sphere looks exactly like a point dipole at its centre, a long cylinder like two opposite line charges on its ends, and a slab like two oppositely charged sheets. Inside, each shape has a depolarizing field E_in = −N P/ε₀.',
  aspect: 1.62, animate: false, hint: 'Switch the shape and change P to compare the equivalent pictures',
  params: [
    { key: 'mode', label: 'Shape', type: 'seg', options: [{ value: 'sphere', label: 'Sphere' }, { value: 'cylinder', label: 'Cylinder' }, { value: 'slab', label: 'Slab' }], value: 'sphere' },
    { key: 'Pmag', label: 'Polarization <span class="sym">P</span>', min: 0.5, max: 10, step: 0.1, value: 5, unit: 'µC/m²' },
  ],
  simpleParams: ['mode', 'Pmag'],
  legend: [
    { color: COL.m, label: 'Polarization P' },
    { color: COL.pos, label: 'Positive bound charge' },
    { color: COL.neg, label: 'Negative bound charge' },
    { color: COL.e, label: 'Interior field E_in = −N P/ε₀' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const CX = W * 0.5, CY = 238;

    // little shape picker strip (mirrors the control so the canvas always shows which shape is active)
    const tabs = [['sphere', 'Sphere'], ['cylinder', 'Cylinder'], ['slab', 'Slab']];
    tabs.forEach(([id, name], i) => {
      const tx = 26 + i * 104, ty = 22;
      const on = p.mode === id;
      ctx.save(); ctx.fillStyle = on ? COL.m : 'rgba(255,255,255,.8)'; ctx.strokeStyle = on ? COL.m : COL.line; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(tx, ty, 94, 26, 13); ctx.fill(); ctx.stroke(); ctx.restore();
      text(ctx, name, tx + 47, ty + 13.5, { size: 11.5, weight: 800, color: on ? '#fff' : COL.ink2, align: 'center' });
    });

    const eLen = clamp(30 + 44 * (d.EinMV / 1.13), 28, 104);

    if (p.mode === 'sphere') {
      const R = 104;
      ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.18)'; ctx.shadowBlur = 20;
      circle(ctx, CX, CY, R, { fill: 'rgba(219,39,119,.07)', color: COL.m, width: 2.4 });
      ctx.restore();
      // exterior field: arrows tangent to the dipole field of p at the centre (not radial)
      ctx.save(); ctx.globalAlpha = 0.8;
      const rim = R + 34;
      const dipoleArrow = (a) => {
        const qx = CX + Math.cos(a) * rim, qy = CY + Math.sin(a) * rim;
        if (qy < 58 || qy > H - 112 || qx < 34 || qx > W - 34) return;
        const sn = Math.sin(a), cs = Math.cos(a);                 // r̂ = (cs, sn) on screen, p = (0, −1)
        let ex = -3 * sn * cs, ey = -3 * sn * sn + 1;             // E ∝ 3(p·r̂)r̂ − p
        const em = Math.hypot(ex, ey); if (!(em > 1e-6)) return;
        ex /= em; ey /= em;
        arrow(ctx, qx - ex * 14, qy - ey * 14, qx + ex * 14, qy + ey * 14, { color: COL.b, width: 2, head: 7 });
      };
      for (const t of [-1.25, -0.82, -0.36, 0.36, 0.82, 1.25]) dipoleArrow(-Math.PI / 2 + t);
      dipoleArrow(0); dipoleArrow(Math.PI);
      ctx.restore();
      for (let a = 0; a < 22; a++) {
        const ang = (a / 22) * TAU;
        const cs = -Math.sin(ang);
        if (Math.abs(cs) < 0.18) continue;
        dot(ctx, CX + Math.cos(ang) * (R + 12), CY + Math.sin(ang) * (R + 12), 3.2 + 4 * Math.abs(cs), cs > 0 ? COL.pos : COL.neg, { alpha: 0.25 + 0.65 * Math.abs(cs) });
      }
      arrow(ctx, CX, CY + 58, CX, CY - 104, { color: COL.m, width: 3.4, head: 11 });
      text(ctx, 'P', CX + 16, CY - 100, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,255,255,.9)' });
      arrow(ctx, CX, CY - eLen * 0.3, CX, CY + eLen * 0.7, { color: COL.e, width: 2.6, head: 9 });
      text(ctx, 'E_in = −P/(3ε₀)', CX + 16, CY + 36, { size: 11, weight: 700, color: COL.e, bg: 'rgba(255,255,255,.88)' });
      // equivalent dipole at centre
      dot(ctx, CX, CY, 4, COL.b);
      text(ctx, '≡ point dipole p = (4/3)πR³P at the centre', CX, H - 108, { size: 11.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)' });
    } else if (p.mode === 'cylinder') {
      const cw = 118, chh = 196, x0 = CX - cw / 2, y0 = CY - chh / 2;
      ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(219,39,119,.07)'; ctx.strokeStyle = COL.m; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(x0, y0, cw, chh, 16); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(CX, y0 + 6, cw / 2, 12, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(CX, y0 + chh - 6, cw / 2, 12, 0, 0, TAU); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 5; i++) {
        const x = x0 + 22 + i * ((cw - 44) / 4);
        dot(ctx, x, y0 - 10, 5, COL.pos);
        dot(ctx, x, y0 + chh + 10, 5, COL.neg);
      }
      text(ctx, '+λ', x0 - 14, y0 - 10, { size: 12.5, weight: 800, color: COL.pos, align: 'right' });
      text(ctx, '−λ', x0 - 14, y0 + chh + 10, { size: 12.5, weight: 800, color: COL.neg, align: 'right' });
      arrow(ctx, CX, CY + 64, CX, CY - 96, { color: COL.m, width: 3.4, head: 11 });
      text(ctx, 'P', CX + 16, CY - 90, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,255,255,.9)' });
      arrow(ctx, CX, CY - eLen * 0.3, CX, CY + eLen * 0.7, { color: COL.e, width: 2.6, head: 9 });
      text(ctx, 'E_in = −P/(2ε₀)', CX + 16, CY + 44, { size: 11, weight: 700, color: COL.e, bg: 'rgba(255,255,255,.88)' });
      text(ctx, '≡ ±λ line charges on the end faces', CX, H - 108, { size: 11.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)' });
    } else {
      const bw = 430, bh = 118, x0 = CX - bw / 2, y0 = CY - bh / 2;
      ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(219,39,119,.07)'; ctx.strokeStyle = COL.m; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 10); ctx.fill(); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 16; i++) {
        const x = x0 + 16 + i * ((bw - 32) / 15);
        ctx.save(); ctx.globalAlpha = 0.72;
        ctx.fillStyle = COL.pos; ctx.fillRect(x - 8, y0 - 9, 16, 7);
        ctx.fillStyle = COL.neg; ctx.fillRect(x - 8, y0 + bh + 2, 16, 7);
        ctx.restore();
      }
      // infinite-sheet hint: dashed lines extending left/right
      ctx.save(); ctx.strokeStyle = 'rgba(225,29,72,.45)'; ctx.setLineDash([9, 7]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(24, y0 - 5); ctx.lineTo(x0, y0 - 5); ctx.moveTo(x0 + bw, y0 - 5); ctx.lineTo(W - 24, y0 - 5); ctx.stroke();
      ctx.strokeStyle = 'rgba(2,132,199,.45)';
      ctx.beginPath(); ctx.moveTo(24, y0 + bh + 5); ctx.lineTo(x0, y0 + bh + 5); ctx.moveTo(x0 + bw, y0 + bh + 5); ctx.lineTo(W - 24, y0 + bh + 5); ctx.stroke();
      ctx.restore();
      arrow(ctx, CX, CY + 34, CX, CY - 84, { color: COL.m, width: 3.4, head: 11 });
      text(ctx, 'P', CX + 16, CY - 78, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,255,255,.9)' });
      arrow(ctx, CX, CY - eLen * 0.25, CX, CY + Math.min(eLen * 0.55, bh / 2 - 12), { color: COL.e, width: 2.6, head: 9 });
      text(ctx, 'E_in = −P/ε₀', CX + 16, CY + 40, { size: 11, weight: 700, color: COL.e, bg: 'rgba(255,255,255,.88)' });
      text(ctx, '≡ two infinite sheets ±σ_b = ±P', CX, H - 108, { size: 11.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)' });
    }

    // info panel
    panel(ctx, 16, H - 84, 336, 68);
    text(ctx, `${d.name}: depolarization factor N = ${fmt(d.N, 3)}`, 28, H - 64, { size: 12, weight: 800, color: COL.ink2 });
    text(ctx, `E_in = −N P/ε₀ → |E_in| = ${fmt(d.EinMV, 3)} MV/m`, 28, H - 44, { size: 12, weight: 800, color: COL.e });
    note(ctx, 'p = P × volume (reference volume 4/3π(1 cm)³)', 28, H - 26, { size: 10, color: COL.muted });

    // all three shapes at the current P: depolarization factor and interior field
    const CMP = [['sphere', 'Sphere', 1 / 3, '1/3'], ['cylinder', 'Cylinder', 1 / 2, '1/2'], ['slab', 'Slab', 1, '1']];
    const eSlab = (d.P / C3EPS);                       // V/m for N = 1
    panel(ctx, W - 300, H - 92, 284, 76);
    text(ctx, 'Interior field |E_in| at this P (MV/m)', W - 288, H - 77, { size: 11, weight: 800, color: COL.ink2 });
    CMP.forEach(([mid, nm, N, nf], i) => {
      const y = H - 59 + i * 15;
      const on = p.mode === mid;
      text(ctx, nm, W - 288, y, { size: 10.5, weight: on ? 800 : 600, color: on ? COL.m : COL.ink2 });
      text(ctx, 'N = ' + nf, W - 234, y, { size: 10, weight: on ? 800 : 600, color: on ? COL.m : COL.muted });
      rr(ctx, W - 174, y - 4, 84 * N, 8, 3); ctx.fillStyle = on ? COL.e : 'rgba(249,115,22,.28)'; ctx.fill();
      text(ctx, fmt(eSlab * N * 1e-6, 3), W - 16, y, { size: 10, weight: on ? 800 : 600, color: on ? COL.ink : COL.muted, align: 'right' });
    });
    void line; void arcArrow;
  },
  readouts(p, d) {
    return [
      { label: 'Shape', value: d.name.replace('Polarized ', ''), unit: '', color: COL.m },
      { label: 'Dipole moment p = P·V', value: fmt(d.pMoment, 3), unit: 'C·m', color: COL.b },
      { label: 'Interior field |E_in| = N P/ε₀', value: fmt(d.EinMV, 3), unit: 'MV/m', color: COL.e },
      { label: 'Depolarization factor N', value: fmt(d.N, 3), unit: '', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Bound charge is all on the surface', tex: String.raw`\sigma_b=\vP\cdot\hat{\mathbf n},\qquad \rho_b=-\nabla\cdot\vP=0` },
    { tag: 'Interior (depolarizing) field', tex: String.raw`\vE_{\text{in}}=-\frac{N\vP}{\epso},\qquad N=\tfrac13\ (\text{sphere}),\ \tfrac12\ (\text{cylinder}),\ 1\ (\text{slab})` },
    { tag: 'With the chosen shape and P', tex: String.raw`P=${texNum(d.P, 3)}\ \text{C/m}^2,\quad N=${texNum(d.N, 3)}\ \Rightarrow\ |E_{\text{in}}|=${texNum(d.Ein, 3)}\ \text{V/m}` },
    { tag: 'Equivalent dipole of the polarized sphere', tex: String.raw`\pvec=\int\vP\,d\tau=\tfrac43\pi R^3\vP=${texNum(d.pMoment, 3)}\ \text{C m}` },
  ],
  presets: [
    { label: 'Polarized sphere (N = 1/3)', params: { mode: 'sphere', Pmag: 5 } },
    { label: 'Polarized cylinder (N = 1/2)', params: { mode: 'cylinder', Pmag: 5 } },
    { label: 'Polarized slab (N = 1)', params: { mode: 'slab', Pmag: 5 } },
    { label: 'Strongly polarized slab (P = 10 µC/m²)', params: { mode: 'slab', Pmag: 10 } },
  ],
  steps: [
    { title: 'Every polarized body reduces to its bound charges', params: { mode: 'sphere', Pmag: 5 }, text: 'For uniform \\(\\vP\\) the volume bound charge vanishes, leaving only \\(\\sigma_b=\\vP\\cdot\\hat{\\mathbf n}\\) on the surface. Different shapes give different surface charge patterns — and different equivalent sources.' },
    { title: 'The polarized sphere is a dipole', params: { mode: 'sphere', Pmag: 5 }, text: 'A sphere with \\(\\sigma_b=P\\cos\\theta\\) produces outside exactly the field of a point dipole \\(\\pvec=(4/3)\\pi R^3\\vP\\) at its centre. Inside the field is uniform and opposes \\(\\vP\\), with \\(\\vE_{\\text{in}}=-\\vP/(3\\varepsilon_0)\\).' },
    { title: 'The long cylinder is two line charges', params: { mode: 'cylinder', Pmag: 5 }, text: 'On a long cylinder the bound charge sits on the end caps as \\(+\\lambda\\) and \\(-\\lambda\\). Inside, the depolarizing field is \\(\\vE_{\\text{in}}=-\\vP/(2\\varepsilon_0)\\) — twice as strong as in the sphere because \\(N=1/2\\).' },
    { title: 'The slab is two charged sheets', params: { mode: 'slab', Pmag: 5 }, text: 'A slab has two flat faces with \\(\\pm\\sigma_b=\\pm P\\). Between two infinite sheets the field is \\(P/\\varepsilon_0\\) pointing from + to −, opposite to \\(\\vP\\): \\(N=1\\) is the largest possible depolarization.' },
    { title: 'Scale up the polarization', params: { mode: 'slab', Pmag: 10 }, text: 'Doubling \\(P\\) doubles every bound charge and doubles \\(|E_{\\text{in}}|\\) for all three shapes. The depolarization factor \\(N\\) depends only on geometry, never on \\(P\\).' },
  ],
};