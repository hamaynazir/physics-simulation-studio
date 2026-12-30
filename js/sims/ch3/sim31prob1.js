// Problem 1 (§3.1) — a point charge q and a neutral atom of polarizability α.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, polyline } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { QC, probe, charge, fieldArrows, note, DEG } from './_shared.js';

// Geometry chosen so the whole atom orbit, its arrows and labels stay inside 760 x 469 and below the panels.
const CX = 222, CY = 308, ATOM_R = 40;
const R_PX0 = 54, R_SPAN = 42, PAD = 58;
const pxForR = (rNm) => R_PX0 + (rNm / 5) * R_SPAN;

/** Place a text pill at the first candidate anchor that stays on canvas and clear of placed boxes. */
function placeTag(ctx, str, color, size, cands, placed, opt = {}) {
  ctx.save(); ctx.font = (opt.weight ?? 800) + ' ' + size + 'px ' + FONT.sans; const tw = ctx.measureText(str).width; ctx.restore();
  const mk = (c) => {
    const x0 = c.al === 'center' ? c.x - tw / 2 - 5 : c.al === 'right' ? c.x - tw - 5 : c.x - 5;
    return { x: c.x, y: c.y, al: c.al, x0, x1: x0 + tw + 10, y0: c.y - size / 2 - 4, y1: c.y + size / 2 + 4 };
  };
  const maxX = opt.maxX ?? 754, maxY = opt.maxY ?? 463;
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
  text(ctx, str, pick.x, pick.y, { size, weight: opt.weight ?? 800, color, align: pick.al, bg: 'rgba(255,255,255,.9)' });
}

const derive = (p) => {
  const q = p.q * QC, r = p.r * 1e-9, alpha = p.alpha * 1e-41;
  const E = C3.pointChargeField(q, r);
  const pind = C3.prob1InducedDipole(q, r, alpha);
  const F = C3.prob1Force(q, r, alpha);
  const d = pind / q;                       // cloud–nucleus separation p/q (m), used to scale the drawing
  return { q, r, alpha, E, pind, F, Ff: F / 1e-15, pm: pind * 1e32, d };
};

export default {
  id: 'sim31prob1', title: 'Problem 1 · A point charge and a neutral atom', kicker: 'Worked problem · §3.1',
  sub: 'A point charge q sits a distance r from a neutral atom of polarizability α. The charge’s field polarizes the atom, giving it an induced dipole p = αE pointing away from q. The dipole is pulled back toward the charge with force F = 2αq² / ((4πε₀)² r⁵). Drag the atom around the charge.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the atom around the charge',
  params: [
    { key: 'q', label: 'Point charge <span class="sym">q</span>', min: 1, max: 10, step: 1, value: 4, unit: 'e' },
    { key: 'r', label: 'Separation <span class="sym">r</span>', min: 0.5, max: 5, step: 0.01, value: 1.5, unit: 'nm' },
    { key: 'alpha', label: 'Polarizability <span class="sym">α</span>', min: 0.5, max: 5, step: 0.1, value: 1.7, unit: '10⁻⁴¹ C·m²/V' },
  ],
  legend: [
    { color: COL.pos, label: 'Point charge +q' },
    { color: COL.neg, label: 'Electron cloud' },
    { color: COL.e, label: 'Field E of q at the atom' },
    { color: COL.m, label: 'Induced dipole p' },
    { color: COL.f, label: 'Attractive force F' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    const rr = clamp(((Math.hypot(dx, dy) - R_PX0) / R_SPAN) * 5, 0.5, 5);
    S.local.angle = Math.atan2(dy, dx);
    S.p.r = Math.round(rr * 100) / 100;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? 0;
    const rPx = pxForR(p.r);
    const ux0 = Math.cos(ang), uy0 = Math.sin(ang);
    const ax = CX + ux0 * rPx, ay = CY + uy0 * rPx;
    // panels are fixed keep-out boxes for every scene label
    const placed = [
      { x0: 16, x1: 462, y0: 16, y1: 152 },
      { x0: 470, x1: 744, y0: 16, y1: 184 },
    ];
    // shorten an arrow so its tip stays inside the canvas
    const clipEnd = (x, y) => [clamp(x, 8, W - 8), clamp(y, 8, H - 8)];

    // radial field pattern (repelled by +q)
    ctx.save(); ctx.globalAlpha = 0.32;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU + 0.2;
      for (const r0 of [72, 112]) {
        const x0 = CX + Math.cos(a) * r0, y0 = CY + Math.sin(a) * r0;
        if (y0 < 168) continue;
        const e = clipEnd(x0 + Math.cos(a) * 22, y0 + Math.sin(a) * 22);
        arrow(ctx, x0, y0, e[0], e[1], { color: COL.e, width: 1.5, head: 5.5 });
      }
    }
    ctx.restore();

    // dashed separation line
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.35)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(ax, ay); ctx.stroke(); ctx.restore();

    // atom: cloud pulled toward +q, nucleus pushed away
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const shift = clamp((d.d / 1e-13) * 8, 11, 16);  // keep the + and − markers legible (and apart) even when d is tiny
    const clx = ax - ux * shift, cly = ay - uy * shift;
    const nx = ax + ux * shift * 0.6, ny = ay + uy * shift * 0.6;
    ctx.save(); ctx.shadowColor = 'rgba(2,132,199,.25)'; ctx.shadowBlur = 18;
    circle(ctx, clx, cly, ATOM_R, { fill: 'rgba(56,189,248,.22)', color: COL.neg, width: 2 });
    ctx.restore();
    dot(ctx, nx, ny, 10, COL.pos, { ring: '#ffffff', ringW: 2 });
    text(ctx, '+', nx, ny + 0.5, { size: 14, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
    dot(ctx, clx, cly, 10, COL.neg, { ring: '#ffffff', ringW: 2 });
    text(ctx, '−', clx, cly - 0.5, { size: 16, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });

    // induced dipole p (from cloud to nucleus, away from +q), kept on canvas
    const dEnd = clipEnd(nx + ux * 30, ny + uy * 30);
    arrow(ctx, clx, cly, dEnd[0], dEnd[1], { color: COL.m, width: 2.8, head: 9 });
    // field arrow at the atom, kept on canvas
    const eLen = clamp(26 + 9 * Math.log10(d.E / 1e8 + 1), 24, 62);
    const eEnd = clipEnd(nx + ux * (8 + eLen), ny + uy * (8 + eLen));
    arrow(ctx, nx + ux * 8, ny + uy * 8, eEnd[0], eEnd[1], { color: COL.e, width: 2.2, head: 8 });
    // attractive force arrow toward the charge: never longer than the gap to the charge
    const fLen = Math.min(clamp(24 + 13 * Math.log10(d.F / 1e-15 + 1), 22, 70), Math.max(14, rPx - 26));
    const ftx = ax - ux * (6 + fLen), fty = ay - uy * (6 + fLen);
    arrow(ctx, ax - ux * 6, ay - uy * 6, ftx, fty, { color: COL.f, width: 3, head: 10 });

    // charge
    charge(ctx, CX, CY, true, 14);
    probe(ctx, ax + ux * 3, ay + uy * 3, '', COL.m, 5);

    // scene labels: widest first, each at the first clear candidate around its anchor
    placeTag(ctx, 'F (attractive)', COL.f, 11.5, [
      { x: ftx - ux * 10 - uy * 14, y: fty - uy * 10 + ux * 14, al: 'center' },
      { x: ftx - ux * 10 + uy * 14, y: fty - uy * 10 - ux * 14, al: 'center' },
      { x: ftx - ux * 28, y: fty - uy * 28, al: 'center' },
      { x: ftx - ux * 12, y: fty - uy * 12 + 18, al: 'center' },
      { x: ftx - ux * 12, y: fty - uy * 12 - 18, al: 'center' },
      { x: ftx, y: fty - 22, al: 'center' }, { x: ftx, y: fty + 24, al: 'center' },
      { x: ftx + 40, y: fty, al: 'center' }, { x: ftx - 40, y: fty, al: 'center' },
    ], placed);
    placeTag(ctx, 'neutral atom', COL.neg, 11, [
      { x: clx, y: cly + ATOM_R + 16, al: 'center' }, { x: clx, y: cly - ATOM_R - 16, al: 'center' },
      { x: clx + ATOM_R + 24, y: cly, al: 'center' }, { x: clx - ATOM_R - 24, y: cly, al: 'center' },
      { x: clx + ATOM_R + 20, y: cly + ATOM_R + 10, al: 'center' }, { x: clx - ATOM_R - 20, y: cly + ATOM_R + 10, al: 'center' },
      { x: clx + ATOM_R + 20, y: cly - ATOM_R - 10, al: 'center' }, { x: clx - ATOM_R - 20, y: cly - ATOM_R - 10, al: 'center' },
    ], placed, { weight: 700 });
    // keep the separation label off the charge disc and the + / − markers inside the atom
    placed.push({ x0: CX - 15, x1: CX + 15, y0: CY - 15, y1: CY + 15 }, { x0: clx - 10, x1: clx + 10, y0: cly - 10, y1: cly + 10 }, { x0: nx - 10, x1: nx + 10, y0: ny - 10, y1: ny + 10 });
    const rCands = [];
    for (const t of [0.5, 0.35, 0.65]) {
      for (const side of [1, -1]) {
        for (const off of [15, 27, 40]) {
          const px = CX + (ax - CX) * t + uy0 * off * side, py = CY + (ay - CY) * t - ux0 * off * side;
          rCands.push({ x: px, y: py, al: 'center' });
        }
      }
    }
    placeTag(ctx, 'r = ' + fmt(p.r, 3) + ' nm', COL.ink2, 12, rCands, placed);
    placeTag(ctx, '+q', COL.pos, 13, [
      { x: CX - 22, y: CY - 24, al: 'left' }, { x: CX - 24, y: CY + 26, al: 'right' },
      { x: CX + 24, y: CY - 24, al: 'left' }, { x: CX + 24, y: CY + 26, al: 'left' },
      { x: CX - 24, y: CY - 28, al: 'right' }, { x: CX + 24, y: CY - 28, al: 'left' },
      { x: CX + 28, y: CY + 2, al: 'left' }, { x: CX - 28, y: CY + 2, al: 'right' },
    ], placed);

    // left panel: induced dipole numbers and model assumptions
    panel(ctx, 16, 16, 446, 136);
    text(ctx, 'Induced dipole in the charge’s field', 28, 34, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `E = q/(4πε₀r²) = ${fmt(d.E / 1e9, 3)} GV/m`, 28, 56, { size: 11.5, weight: 700, color: COL.e });
    text(ctx, `p = αE = ${fmt(d.pm, 3)} × 10⁻³² C·m`, 28, 76, { size: 11.5, weight: 700, color: COL.m });
    note(ctx, 'The force arrow scales with F; atoms are not drawn to scale.', 28, 98, { size: 10.5, color: COL.muted });
    note(ctx, 'Ideal induced dipole: r ≫ atom size, so q’s field is treated as uniform across the atom.', 28, 117, { size: 10.5, color: COL.muted });
    note(ctx, 'p points away from +q (along E); the force points back toward +q.', 28, 136, { size: 10.5, color: COL.muted });

    // log–log inset: F ∝ r⁻⁵ is a straight line of slope −5 for every q and α
    const gx0 = 516, gx1 = 728, gy0 = 84, gy1 = 148;
    const Xr = (r) => gx0 + (Math.log10(r) + 0.30103) * (gx1 - gx0);              // r = 0.5 … 5 nm
    const Yf = (f) => gy1 - ((Math.log10(clamp(f, 1e-3, 1e6)) + 3) / 9) * (gy1 - gy0); // 10⁻³ … 10⁶ ×10⁻¹⁵ N
    panel(ctx, 470, 16, 274, 168);
    text(ctx, 'Force vs distance (log–log)', 482, 34, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, 'F ∝ α q² / r⁵  →  slope −5', 482, 52, { size: 10.5, weight: 700, color: COL.f });
    text(ctx, 'F (10⁻¹⁵ N)', gx1, 52, { size: 10, weight: 700, color: COL.muted, align: 'right' });
    line(ctx, gx0, gy0, gx0, gy1, { color: COL.faint, width: 1.2 });
    line(ctx, gx0, gy1, gx1, gy1, { color: COL.faint, width: 1.2 });
    line(ctx, gx0, gy0, gx1, gy0, { color: COL.line, width: 1 });
    line(ctx, gx0, Yf(10), gx1, Yf(10), { color: COL.line, width: 1 });
    text(ctx, '10⁶', gx0 - 6, gy0, { size: 10, color: COL.muted, align: 'right' });
    text(ctx, '10¹', gx0 - 6, Yf(10), { size: 10, color: COL.muted, align: 'right' });
    text(ctx, '10⁻³', gx0 - 6, gy1, { size: 10, color: COL.muted, align: 'right' });
    text(ctx, '0.5', Xr(0.5), gy1 + 11, { size: 10, color: COL.muted, align: 'center' });
    text(ctx, '1', Xr(1), gy1 + 11, { size: 10, color: COL.muted, align: 'center' });
    text(ctx, '5', Xr(5), gy1 + 11, { size: 10, color: COL.muted, align: 'center' });
    text(ctx, 'r (nm)', gx1, gy1 + 26, { size: 10, weight: 700, color: COL.muted, align: 'right' });
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const r = 0.5 * Math.pow(10, i / 60);          // 0.5 → 5 nm, log-spaced
      const fv = d.Ff * Math.pow(p.r / r, 5);
      if (fv >= 1e-3 && fv <= 1e6) pts.push([Xr(r), Yf(fv)]);
    }
    polyline(ctx, pts, { color: COL.f, width: 2.4 });
    const dotX = Xr(p.r), dotY = Yf(d.Ff), flipLab = dotX > 680, below = dotY < 100;
    dot(ctx, dotX, dotY, 4.4, COL.f, { ring: '#ffffff', ringW: 1.6 });
    text(ctx, '● current r', dotX + (flipLab ? -8 : 8), below ? dotY + 14 : dotY - 13, { size: 10, weight: 700, color: COL.f, align: flipLab ? 'right' : 'left', bg: 'rgba(255,255,255,.85)' });
    void fieldArrows; void PAD; void DEG;
  },

  readouts(p, d) {
    return [
      { label: 'Separation r', value: fmt(p.r, 3), unit: 'nm', color: COL.e },
      { label: 'Induced dipole p = αE', value: fmt(d.pm, 3), unit: '10⁻³² C·m', color: COL.m },
      { label: 'Attractive force F', value: fmt(d.Ff, 3), unit: '10⁻¹⁵ N', color: COL.f },
      { label: 'Field of q at the atom, E', value: fmt(d.E / 1e9, 3), unit: 'GV/m', color: COL.b },
    ];
  },
  equations: (p, d) => [
    { tag: 'Field of the point charge at the atom', tex: String.raw`E=\frac{q}{4\pi\epso r^2}=\frac{${texNum(d.q, 3)}}{4\pi\epso\,(${texNum(d.r, 3)})^2}=${texNum(d.E, 3)}\ \text{V/m}` },
    { tag: 'Induced dipole moment', tex: String.raw`p=\alpha E=\alpha\frac{q}{4\pi\epso r^2}=${texNum(d.pind, 3)}\ \text{C m}` },
    { tag: 'Attractive force (dipole in the charge’s non-uniform field)', tex: String.raw`F=\frac{2\alpha q^2}{(4\pi\epso)^2 r^5}=${texNum(d.F, 3)}\ \text{N}` },
    { tag: 'Why the force is attractive', tex: String.raw`\pvec\ \text{points away from }q,\quad \vE\ \text{weakens with }r\ \Rightarrow\ F=-\frac{dU}{dr}<0` },
  ],
  presets: [
    { label: 'Textbook setup (q = 4e, r = 1.5 nm, α = 1.7)', params: { q: 4, r: 1.5, alpha: 1.7 } },
    { label: 'Closer atom (r = 1.0 nm)', params: { q: 4, r: 1.0, alpha: 1.7 } },
    { label: 'Farther atom (r = 3.5 nm)', params: { q: 4, r: 3.5, alpha: 1.7 } },
    { label: 'More polarizable atom (α = 4.0)', params: { q: 4, r: 1.5, alpha: 4.0 } },
  ],
  steps: [
    { title: 'Find the field at the atom', params: { q: 4, r: 1.5, alpha: 1.7 }, text: 'The charge \\(q\\) produces \\(E=q/(4\\pi\\varepsilon_0r^2)\\) at the atom. With \\(q=4e\\) and \\(r=1.5\\) nm this is about \\(2.56\\times10^9\\) V/m, pointing away from \\(q\\).' },
    { title: 'The atom becomes a dipole', params: { q: 4, r: 1.5, alpha: 1.7 }, text: 'The induced dipole is \\(\\pvec=\\alpha\\vE\\). It points in the direction of \\(\\vE\\), i.e. radially away from \\(q\\). The electron cloud shifts toward \\(+q\\) and the nucleus shifts away.' },
    { title: 'Why is the net force attractive?', params: { q: 4, r: 1.5, alpha: 1.7 }, text: 'Place the dipole in the charge’s field: the near (negative) end sits in a stronger field than the far (positive) end, so the pull toward \\(q\\) wins. Evaluating the force gives \\(F=2\\alpha q^2/((4\\pi\\varepsilon_0)^2r^5)\\), directed toward the charge.' },
    { title: 'The distance matters enormously', params: { q: 4, r: 3.5, alpha: 1.7 }, text: 'Move the atom from \\(r=1.5\\) nm to \\(r=3.5\\) nm. Because \\(p\\propto r^{-2}\\) and the field gradient is also smaller, the force falls as \\(r^{-5}\\): it drops by a factor \\((3.5/1.5)^5\\approx69\\).' },
    { title: 'A more polarizable atom is pulled harder', params: { q: 4, r: 1.5, alpha: 4.0 }, text: 'Doubling α roughly doubles both the induced dipole and the force, since \\(F\\propto\\alpha\\). Change \\(q\\) too: the force scales as \\(q^2\\), one power from the polarizing field and one from the charge feeling the dipole.' },
  ],
};