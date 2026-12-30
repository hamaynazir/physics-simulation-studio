// §3.2 — Bound surface charge σ_b = P·n̂; uniform P has no volume bound charge.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, rr } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { DEG, D2R, probe, note, charge as chargeMark, dashedCircle } from './_shared.js';

const CX = 380, CY = 246;
const C3EPS = 8.8541878128e-12;

/** Place a text pill at the first candidate anchor that stays on canvas and clear of placed boxes. */
function placeTag(ctx, str, color, size, cands, placed, opt = {}) {
  const wt = opt.weight ?? 800, serif = !!opt.serif, fam = serif ? FONT.serif : FONT.sans, italic = opt.italic ? 'italic ' : '';
  ctx.save(); ctx.font = italic + wt + ' ' + size + 'px ' + fam; const tw = ctx.measureText(str).width; ctx.restore();
  const mk = (c) => {
    const x0 = c.al === 'center' ? c.x - tw / 2 - 5 : c.al === 'right' ? c.x - tw - 5 : c.x - 5;
    return { x: c.x, y: c.y, al: c.al, x0, x1: x0 + tw + 10, y0: c.y - size / 2 - 4, y1: c.y + size / 2 + 4 };
  };
  const maxX = opt.maxX ?? 752, maxY = opt.maxY ?? 463;
  const bad = (b) => b.x0 < 6 || b.x1 > maxX || b.y0 < 6 || b.y1 > maxY || placed.some((q) => Math.min(b.x1, q.x1) - Math.max(b.x0, q.x0) > 2 && Math.min(b.y1, q.y1) - Math.max(b.y0, q.y0) > 2);
  let pick = null;
  for (const c of cands) { const b = mk(c); if (!bad(b)) { pick = b; break; } }
  if (!pick) {
    const b = mk(cands[0]);
    const dx = b.x0 < 6 ? 6 - b.x0 : b.x1 > maxX ? maxX - b.x1 : 0;
    const dy = b.y0 < 6 ? 6 - b.y0 : b.y1 > maxY ? maxY - b.y1 : 0;
    pick = mk({ ...cands[0], x: cands[0].x + dx, y: cands[0].y + dy });
  }
  placed.push(pick);
  text(ctx, str, pick.x, pick.y, { size, weight: wt, italic: serif || !!opt.italic, family: fam, color, align: pick.al, bg: 'rgba(255,255,255,.88)' });
}

const derive = (p) => {
  const P = p.Pmag * 1e-6;                 // µC/m² → C/m²
  const th = p.theta * D2R;
  const sigma = C3.boundSurfaceCharge(P * Math.cos(th)) * 1e6; // µC/m²
  const factor = p.mode === 'sphere' ? 1 / 3 : 1;              // depolarization
  const Ein = (P / C3EPS) * 1e-6 * factor;                     // MV/m (opposite P)
  return { P, th, sigma, sigmaMax: p.Pmag, Ein, factor };
};

export default {
  id: 'sim32bound', title: 'Bound charges · where polarization meets a surface', kicker: 'Exploration · §3.2',
  sub: 'For a uniformly polarized object P is constant, so ρ_b = −∇·P = 0 in the interior and all bound charge sits on the surface: σ_b = P·n̂ = P cosθ, where θ is the angle between P and the outward normal. Drag the marked point around the surface to see σ_b change sign.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the marked surface point (or switch slab / sphere in Advanced)',
  params: [
    { key: 'mode', label: 'Shape', type: 'seg', options: [{ value: 'slab', label: 'Slab' }, { value: 'sphere', label: 'Sphere' }], value: 'slab' },
    { key: 'Pmag', label: 'Polarization <span class="sym">P</span>', min: 0.5, max: 10, step: 0.1, value: 4, unit: 'µC/m²' },
    { key: 'theta', label: 'Angle <span class="sym">θ</span> between P and n̂', min: 0, max: 180, step: 1, value: 35, unit: '°' },
  ],
  simpleParams: ['Pmag', 'theta'],
  legend: [
    { color: COL.m, label: 'Polarization P' },
    { color: COL.pos, label: 'Positive bound charge' },
    { color: COL.neg, label: 'Negative bound charge' },
    { color: COL.e, label: 'Interior field E (opposes P)' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    if (Math.hypot(dx, dy) < 4) return;
    const deg = Math.abs(Math.atan2(dx, -dy) * DEG);   // 0 at the top (n̂ parallel to P)
    S.p.theta = clamp(Math.round(deg), 0, 180);
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const isSphere = p.mode === 'sphere';
    const th = d.th;
    const noCharge = Math.abs(Math.cos(th)) < 0.01;
    const sigLabel = `σ_b at M = ${fmt(d.sigma, 3)} µC/m²${noCharge ? '  (P ∥ surface: no bound charge)' : ''}`;
    // fixed text furniture: keep-out boxes for the panels, the gauge note and the top-right σ_b line
    const placed = [
      { x0: 16, x1: 332, y0: H - 106, y1: H - 2 },
      { x0: W - 252, x1: W - 24, y0: H - 106, y1: H - 2 },
      { x0: 520, x1: 740, y0: H - 124, y1: H - 104 },
    ];
    {
      ctx.save(); ctx.font = '800 13px ' + FONT.sans; const tw = ctx.measureText(sigLabel).width; ctx.restore();
      placed.push({ x0: W - 24 - tw - 5, x1: W - 19, y0: 36, y1: 52 });
    }

    // direction of P: rotated θ from the upward normal (towards the right)
    const pux = Math.sin(th) * (isSphere ? 0 : 1), puy = -Math.cos(th) * (isSphere ? 0 : 1);
    // For the slab P is fixed along the lab axis and the point moves; for the sphere the point
    // sits at polar angle θ from the top while P points straight up.

    if (isSphere) {
      const R = 118;
      ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.18)'; ctx.shadowBlur = 20;
      circle(ctx, CX, CY, R, { fill: 'rgba(219,39,119,.07)', color: COL.m, width: 2.4 });
      ctx.restore();
      dashedCircle(ctx, CX, CY, R * 0.5, 'rgba(147,161,184,.35)');
      // P arrow straight up from the centre
      arrow(ctx, CX, CY + 62, CX, CY - 116, { color: COL.m, width: 3.4, head: 11 });
      // interior field: opposite P, magnitude ∝ factor
      const eL = clamp(30 + 34 * (d.Ein / 3), 28, 90);
      arrow(ctx, CX, CY - eL * 0.35, CX, CY + eL * 0.65, { color: COL.e, width: 2.6, head: 9 });
      // surface charge signs around the rim
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * TAU;             // 0 = right, -π/2 = top
        const cs = -Math.sin(ang);              // cos of angle from top = n̂·P̂
        if (Math.abs(cs) < 0.16) continue;
        const rr = R + 15;
        const x = CX + Math.cos(ang) * rr, y = CY + Math.sin(ang) * rr;
        const col = cs > 0 ? COL.pos : COL.neg;
        dot(ctx, x, y, 3.4 + 4.2 * Math.abs(cs), col, { alpha: 0.25 + 0.65 * Math.abs(cs) });
      }
      // marked surface point at polar angle θ from the top
      const mx = CX + Math.sin(th) * R, my = CY - Math.cos(th) * R;
      const nx = Math.sin(th), ny = -Math.cos(th);
      arrow(ctx, mx, my, mx + nx * 42, my + ny * 42, { color: COL.ink2, width: 2.2, head: 8 });
      // angle arc between n̂ and P at the rim
      ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, 30, Math.atan2(ny, nx), -Math.PI / 2, th < Math.PI ? false : true); ctx.stroke(); ctx.restore();
      // P drawn at M as well: θ is the angle between n̂ and P right at the surface point
      if (th > 0.03 && th < Math.PI - 0.03) {
        arrow(ctx, mx, my, mx, my - 34, { color: COL.m, width: 2.4, head: 8, dash: [5, 4] });
      }
      probe(ctx, mx, my, '', COL.a, 7);

      // labels, widest first, each at its first clear candidate
      placeTag(ctx, 'E_in = −P/(3ε₀)', COL.e, 11, [
        { x: CX + 14, y: CY + 34, al: 'left' }, { x: CX + 14, y: CY + 50, al: 'left' },
        { x: CX - 14, y: CY + 34, al: 'right' }, { x: CX - 14, y: CY + 50, al: 'right' },
        { x: CX + 14, y: CY + 66, al: 'left' }, { x: CX - 14, y: CY + 66, al: 'right' },
        { x: CX + 14, y: CY + 18, al: 'left' }, { x: CX - 14, y: CY + 18, al: 'right' },
        { x: CX + 14, y: CY + 82, al: 'left' }, { x: CX - 14, y: CY + 82, al: 'right' },
        { x: CX, y: CY + 96, al: 'center' },
      ], placed, { weight: 700 });
      placeTag(ctx, 'P', COL.m, 15, [
        { x: CX + 16, y: CY - 110, al: 'left' }, { x: CX + 16, y: CY - 96, al: 'left' },
        { x: CX - 16, y: CY - 110, al: 'right' }, { x: CX - 16, y: CY - 96, al: 'right' },
        { x: CX + 16, y: CY - 80, al: 'left' }, { x: CX - 16, y: CY - 80, al: 'right' },
        { x: CX + 16, y: CY - 124, al: 'left' }, { x: CX - 16, y: CY - 124, al: 'right' },
        { x: CX + 18, y: CY - 62, al: 'left' }, { x: CX - 18, y: CY - 62, al: 'right' },
        { x: CX + 18, y: CY, al: 'left' }, { x: CX - 18, y: CY, al: 'right' },
      ], placed, { serif: true });
      const nlx = mx + nx * 54, nly = my + ny * 54;
      placeTag(ctx, 'n̂', COL.ink2, 13, [
        { x: nlx, y: nly, al: 'center' },
        { x: nlx + nx * 14, y: nly + ny * 14, al: 'center' },
        { x: nlx + nx * 14 - ny * 14, y: nly + ny * 14 + nx * 14, al: 'center' },
        { x: nlx + nx * 14 + ny * 14, y: nly + ny * 14 - nx * 14, al: 'center' },
        { x: nlx + 14, y: nly + 16, al: 'left' }, { x: nlx - 14, y: nly + 16, al: 'right' },
        { x: nlx + 14, y: nly - 14, al: 'left' }, { x: nlx - 14, y: nly - 14, al: 'right' },
        { x: mx + nx * 70, y: my + ny * 70, al: 'center' },
      ], placed);
      if (th > 0.03 && th < Math.PI - 0.03) {
        placeTag(ctx, 'P', COL.m, 13, [
          { x: mx - 12, y: my - 40, al: 'right' }, { x: mx + 12, y: my - 40, al: 'left' },
          { x: mx - 12, y: my - 26, al: 'right' }, { x: mx + 12, y: my - 26, al: 'left' },
          { x: mx - 22, y: my - 54, al: 'right' }, { x: mx + 22, y: my - 54, al: 'left' },
          { x: mx + 22, y: my - 12, al: 'left' }, { x: mx - 22, y: my - 12, al: 'right' },
        ], placed, { serif: true });
        const midA = th / 2 - Math.PI / 2;
        const tx = mx + Math.cos(midA) * 42, ty = my + Math.sin(midA) * 42;
        placeTag(ctx, 'θ', COL.ink2, 12.5, [
          { x: tx, y: ty, al: 'center' },
          { x: mx + Math.cos(midA) * 52, y: my + Math.sin(midA) * 52, al: 'center' },
          { x: mx + Math.cos(midA) * 64, y: my + Math.sin(midA) * 64, al: 'center' },
          { x: tx + 14, y: ty, al: 'left' }, { x: tx - 14, y: ty, al: 'right' },
          { x: tx, y: ty + 16, al: 'center' }, { x: tx, y: ty - 16, al: 'center' },
          { x: mx + Math.cos(midA) * 78, y: my + Math.sin(midA) * 78, al: 'center' },
        ], placed, { serif: true });
      }
      placeTag(ctx, 'M', COL.a, 11.5, [
        { x: mx + nx * 20, y: my + ny * 20, al: 'center' },
        { x: mx + nx * 20 + 14, y: my + ny * 20 + 12, al: 'left' }, { x: mx + nx * 20 - 14, y: my + ny * 20 + 12, al: 'right' },
        { x: mx + 16, y: my + 18, al: 'left' }, { x: mx - 16, y: my + 18, al: 'right' },
        { x: mx + 16, y: my - 18, al: 'left' }, { x: mx - 16, y: my - 18, al: 'right' },
        { x: mx - nx * 22, y: my - ny * 22, al: 'center' },
      ], placed);
      text(ctx, sigLabel, W - 24, 44, { size: 13, weight: 800, color: d.sigma >= 0 ? COL.pos : COL.neg, align: 'right', bg: 'rgba(255,255,255,.9)' });
    } else {
      // slab: top/bottom faces horizontal, normal n̂ up at the top face
      const bw = 420, bh = 150, x0 = CX - bw / 2, y0 = CY - bh / 2;
      ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(219,39,119,.07)'; ctx.strokeStyle = COL.m; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 12); ctx.fill(); ctx.stroke();
      ctx.restore();
      // P tilted θ from the upward normal
      const Lp = 112;
      arrow(ctx, CX, CY + 28, CX + pux * Lp, CY + 28 + puy * Lp, { color: COL.m, width: 3.4, head: 11 });
      // uniform charge layers on top and bottom (surface density ∝ ±P cosθ)
      const nTop = 18;
      for (let i = 0; i < nTop; i++) {
        const x = x0 + 18 + (i / (nTop - 1)) * (bw - 36);
        const mag = 0.25 + 0.75 * Math.abs(Math.cos(th));
        const topCol = Math.cos(th) >= 0 ? COL.pos : COL.neg;
        const botCol = -Math.cos(th) >= 0 ? COL.pos : COL.neg;
        ctx.save(); ctx.globalAlpha = 0.22 + 0.7 * mag;
        ctx.fillStyle = topCol; ctx.fillRect(x - 8, y0 - 9, 16, 7);
        ctx.fillStyle = botCol; ctx.fillRect(x - 8, y0 + bh + 2, 16, 7);
        ctx.restore();
      }
      // interior field: opposite to P, magnitude ∝ P/ε₀
      const eL = clamp(26 + 30 * (d.Ein / 1.13), 26, 96);
      const euy = -puy, eux = -pux;
      arrow(ctx, CX - eux * eL * 0.4, CY + 18 - euy * eL * 0.4, CX + eux * eL * 0.6, CY + 18 + euy * eL * 0.6, { color: COL.e, width: 2.6, head: 9 });
      // marked point on the top surface, displaced horizontally with θ
      const mx = CX + Math.sin(th) * 170, my = y0;
      arrow(ctx, mx, my, mx, my - 44, { color: COL.ink2, width: 2.2, head: 8 });
      // draw P at M so the angle θ between P and the surface normal n̂ is visible at the surface
      const pAngle = th - Math.PI / 2;                 // direction of P at M (θ from the normal)
      if (th > 0.03 && th < Math.PI - 0.03) {
        ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.5)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(mx, my, 22, -Math.PI / 2, pAngle); ctx.stroke(); ctx.restore();
      }
      if (th > 0.03 && th < Math.PI - 0.03) {
        arrow(ctx, mx, my, mx + pux * 30, my + puy * 30, { color: COL.m, width: 2.4, head: 8, dash: [5, 4] });
      }
      probe(ctx, mx, my, '', COL.a, 7);

      // labels, widest first, each at its first clear candidate
      placeTag(ctx, 'E_in = −P/ε₀', COL.e, 11, [
        { x: CX + 10, y: CY + 62, al: 'left' }, { x: CX + 10, y: CY + 48, al: 'left' },
        { x: CX - 10, y: CY + 62, al: 'right' }, { x: CX - 10, y: CY + 48, al: 'right' },
        { x: CX + 10, y: CY + 34, al: 'left' }, { x: CX - 10, y: CY + 34, al: 'right' },
        { x: CX - 10, y: CY + 76, al: 'right' }, { x: CX + 10, y: CY + 76, al: 'left' },
        { x: CX + 10, y: CY - 40, al: 'left' }, { x: CX - 10, y: CY - 40, al: 'right' },
        { x: CX, y: CY + 94, al: 'center' },
      ], placed, { weight: 700 });
      const plx = CX + pux * (Lp + 16), ply = CY + 28 + puy * (Lp + 16);
      placeTag(ctx, 'P', COL.m, 15, [
        { x: plx, y: ply, al: 'center' },
        { x: plx + pux * 16, y: ply + puy * 16, al: 'center' },
        { x: plx + 16, y: ply, al: 'left' }, { x: plx - 16, y: ply, al: 'right' },
        { x: plx + 16, y: ply + 16, al: 'left' }, { x: plx - 16, y: ply + 16, al: 'right' },
        { x: plx + 16, y: ply - 16, al: 'left' }, { x: plx - 16, y: ply - 16, al: 'right' },
        { x: CX + pux * (Lp - 14) + 14, y: CY + 28 + puy * (Lp - 14), al: 'left' },
        { x: CX + pux * (Lp - 14) - 14, y: CY + 28 + puy * (Lp - 14), al: 'right' },
      ], placed, { serif: true });
      placeTag(ctx, 'n̂', COL.ink2, 13, [
        { x: mx + 14, y: my - 50, al: 'left' }, { x: mx - 14, y: my - 50, al: 'right' },
        { x: mx + 14, y: my - 38, al: 'left' }, { x: mx - 14, y: my - 38, al: 'right' },
        { x: mx, y: my - 60, al: 'center' }, { x: mx + 14, y: my - 66, al: 'left' }, { x: mx - 14, y: my - 66, al: 'right' },
        { x: mx + 16, y: my - 26, al: 'left' }, { x: mx - 16, y: my - 26, al: 'right' },
      ], placed);
      if (th > 0.03 && th < Math.PI - 0.03) {
        const ptx = mx + pux * 30 + 11, pty = my + puy * 30 - 8;
        placeTag(ctx, 'P', COL.m, 13, [
          { x: ptx, y: pty, al: 'center' },
          { x: ptx + 12, y: pty - 10, al: 'left' }, { x: ptx - 12, y: pty - 10, al: 'right' },
          { x: ptx + 12, y: pty + 12, al: 'left' }, { x: ptx - 12, y: pty + 12, al: 'right' },
          { x: mx + pux * 48, y: my + puy * 48, al: 'center' },
          { x: mx - pux * 16, y: my - puy * 16 - 16, al: 'center' },
          { x: ptx, y: pty + 20, al: 'center' }, { x: ptx, y: pty - 20, al: 'center' },
        ], placed, { serif: true });
        const midA = -Math.PI / 2 + th * 0.5;
        const tx = mx + Math.cos(midA) * 34, ty = my + Math.sin(midA) * 34;
        placeTag(ctx, 'θ', COL.ink2, 12.5, [
          { x: tx, y: ty, al: 'center' },
          { x: mx + Math.cos(midA) * 44, y: my + Math.sin(midA) * 44, al: 'center' },
          { x: mx + Math.cos(midA) * 56, y: my + Math.sin(midA) * 56, al: 'center' },
          { x: tx + 13, y: ty, al: 'left' }, { x: tx - 13, y: ty, al: 'right' },
          { x: tx, y: ty + 15, al: 'center' }, { x: tx, y: ty - 15, al: 'center' },
          { x: mx + Math.cos(midA) * 70, y: my + Math.sin(midA) * 70, al: 'center' },
        ], placed, { serif: true });
      }
      placeTag(ctx, 'M', COL.a, 11.5, [
        { x: mx + 16, y: my + 18, al: 'left' }, { x: mx - 16, y: my + 18, al: 'right' },
        { x: mx + 16, y: my - 16, al: 'left' }, { x: mx - 16, y: my - 16, al: 'right' },
        { x: mx - 20, y: my - 20, al: 'right' }, { x: mx + 20, y: my - 20, al: 'left' },
        { x: mx + 42, y: my + 20, al: 'left' }, { x: mx - 42, y: my + 20, al: 'right' },
        { x: mx + 20, y: my - 42, al: 'left' }, { x: mx - 20, y: my - 42, al: 'right' },
      ], placed);
      text(ctx, sigLabel, W - 24, 44, { size: 13, weight: 800, color: d.sigma >= 0 ? COL.pos : COL.neg, align: 'right', bg: 'rgba(255,255,255,.9)' });
    }

    // panel
    panel(ctx, 16, H - 106, 316, 88);
    text(ctx, 'Uniform P: ρ_b = −∇·P = 0 inside (no volume bound charge)', 28, H - 86, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `σ_b = P cosθ = ${fmt(d.sigma, 3)} µC/m²${noCharge ? '  → 0' : ''}`, 28, H - 64, { size: 12, weight: 800, color: d.sigma >= 0 ? COL.pos : COL.neg });
    text(ctx, `all bound charge is on the surface; max |σ_b| = P = ${fmt(p.Pmag, 3)} µC/m²`, 28, H - 44, { size: 10.5, weight: 600, color: COL.muted });
    text(ctx, `interior field points opposite to P: |E_in| = ${fmt(d.Ein, 3)} MV/m`, 28, H - 26, { size: 10.5, weight: 600, color: COL.e });

    // signed σ_b gauge: from −P to +P around the surface
    const G = { x: W - 252, y: H - 106, w: 228, h: 88 };
    panel(ctx, G.x, G.y, G.w, G.h);
    text(ctx, 'σ_b around the surface', G.x + 12, G.y + 16, { size: 11, weight: 800, color: COL.ink2 });
    const ax0 = G.x + 22, ax1 = G.x + G.w - 22, ay = G.y + 42, amid = (ax0 + ax1) / 2;
    ctx.save();
    rr(ctx, amid, ay - 5, ax1 - amid, 10, 3); ctx.fillStyle = 'rgba(225,29,72,.22)'; ctx.fill();
    rr(ctx, ax0, ay - 5, amid - ax0, 10, 3); ctx.fillStyle = 'rgba(2,132,199,.22)'; ctx.fill();
    ctx.restore();
    line(ctx, amid, ay - 9, amid, ay + 9, { color: COL.faint, width: 1.2 });
    dot(ctx, amid + clamp(d.sigma / p.Pmag, -1, 1) * (ax1 - amid), ay, 6, d.sigma >= 0 ? COL.pos : COL.neg, { ring: '#fff', ringW: 2 });
    text(ctx, '−P', ax0, ay + 17, { size: 10, weight: 700, color: COL.neg, align: 'left' });
    text(ctx, '0', amid, ay + 17, { size: 10, weight: 700, color: COL.muted, align: 'center' });
    text(ctx, '+P', ax1, ay + 17, { size: 10, weight: 700, color: COL.pos, align: 'right' });
    text(ctx, `at M: ${fmt(d.sigma, 3)} µC/m²  at θ = ${fmt(p.theta, 3)}°`, amid, G.y + 78, { size: 10, weight: 700, color: d.sigma >= 0 ? COL.pos : COL.neg, align: 'center' });
    note(ctx, 'Slab: E_in = −P/ε₀ ·  Sphere: E_in = −P/(3ε₀)', W - 24, H - 114, { size: 10.5, align: 'right', color: COL.muted });
    void chargeMark; void C3;
  },

  readouts(p, d) {
    return [
      { label: 'Bound surface charge at M: σ_b = P cosθ', value: fmt(d.sigma, 3), unit: 'µC/m²', color: d.sigma >= 0 ? COL.pos : COL.neg },
      { label: 'Maximum surface charge |σ_b|max = P', value: fmt(d.sigmaMax, 3), unit: 'µC/m²', color: COL.m },
      { label: 'Interior field magnitude |E_in|', value: fmt(d.Ein, 3), unit: 'MV/m', color: COL.e },
      { label: 'Angle θ between P and n̂', value: fmt(p.theta, 3), unit: '°', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Bound surface charge density', tex: String.raw`\sigma_b=\vP\cdot\hat{\mathbf n}=P\cos\theta=(${texNum(d.P, 3)})\cos(${texNum(p.theta, 3)}^\circ)=${texNum(d.sigma * 1e-6, 3)}\ \text{C/m}^2` },
    { tag: 'No bound volume charge for uniform P', tex: String.raw`\rho_b=-\nabla\cdot\vP=0\quad(\vP\ \text{constant})` },
    { tag: 'Depolarizing field inside', tex: String.raw`\vE_{\text{in}}=-\frac{\vP}{\epso}\ \ (\text{slab}),\qquad \vE_{\text{in}}=-\frac{\vP}{3\epso}\ \ (\text{sphere})` },
    { tag: 'With the chosen numbers', tex: String.raw`|E_{\text{in}}|=${texNum(d.Ein * 1e6, 3)}\ \text{V/m},\qquad \sigma_{b,\max}=${texNum(d.sigmaMax * 1e-6, 3)}\ \text{C/m}^2` },
  ],
  presets: [
    { label: 'Slab, P = 4 µC/m², θ = 35°', params: { mode: 'slab', Pmag: 4, theta: 35 } },
    { label: 'Sphere, P = 4 µC/m², θ = 35°', params: { mode: 'sphere', Pmag: 4, theta: 35 } },
    { label: 'Normal to the surface (θ = 0°): maximum σ_b', params: { mode: 'slab', Pmag: 4, theta: 0 } },
    { label: 'P parallel to the surface (θ = 90°): σ_b = 0', params: { mode: 'slab', Pmag: 4, theta: 90 } },
    { label: 'Reversed (θ = 180°): sign flips', params: { mode: 'sphere', Pmag: 4, theta: 180 } },
  ],
  steps: [
    { title: 'Polarization is a vector field', params: { mode: 'slab', Pmag: 4, theta: 35 }, text: 'Inside a uniformly polarized slab \\(\\vP\\) is the same everywhere. The bound charge density \\(\\rho_b=-\\nabla\\cdot\\vP\\) is therefore zero in the interior.' },
    { title: 'Bound charge lives on the surface', params: { mode: 'slab', Pmag: 4, theta: 0 }, text: 'At the top face the outward normal \\(\\hat{\\mathbf n}\\) is parallel to \\(\\vP\\), so \\(\\sigma_b=\\vP\\cdot\\hat{\\mathbf n}=P\\). The bottom face has \\(\\hat{\\mathbf n}=-\\hat{\\mathbf y}\\), giving \\(-P\\). Positive and negative sheets cancel overall.' },
    { title: 'Tilt the polarization', params: { mode: 'slab', Pmag: 4, theta: 35 }, text: 'With \\(\\vP\\) at \\(\\theta=35^\\circ\\) to the normal, only the normal component matters: \\(\\sigma_b=P\\cos\\theta\\). The charge patches on both faces become weaker but keep opposite signs.' },
    { title: 'Parallel to the surface: no bound charge', params: { mode: 'slab', Pmag: 4, theta: 90 }, text: 'When \\(\\vP\\) lies in the surface, \\(\\vP\\cdot\\hat{\\mathbf n}=0\\), so no bound charge appears on the top or bottom faces. The interior field still points opposite to \\(\\vP\\).' },
    { title: 'Switch to a sphere', params: { mode: 'sphere', Pmag: 4, theta: 35 }, text: 'On a sphere the normal turns around the whole surface, so \\(\\sigma_b=P\\cos\\theta\\) is positive on the top cap, zero at the equator and negative below. The interior field is weaker: \\(\\vE_{\\text{in}}=-\\vP/(3\\varepsilon_0)\\).' },
  ],
};