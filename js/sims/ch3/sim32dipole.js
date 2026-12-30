// §3.2 — The ideal dipole: potential V = p cosθ/(4πε₀r²) and field components.
import { COL, bg, text, arrow, dot, FONT, TAU, clamp, panel, polyline } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { DEG, D2R, probe, fieldArrows, note } from './_shared.js';

const CX = 380, CY = 238;
const pxForR = (rCm) => 40 + (rCm / 20) * 128;   // keeps the probe, its E arrow and label on canvas for every r
const PX_PER_M = 2500;                            // scene scale, same as the field grid and probe mapping

/** Place a text pill at the first candidate anchor that stays on canvas and clear of placed boxes. */
function placeTag(ctx, str, color, size, cands, placed, opt = {}) {
  const wt = opt.weight ?? 800;
  ctx.save(); ctx.font = wt + ' ' + size + 'px ' + FONT.sans; const tw = ctx.measureText(str).width; ctx.restore();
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
  text(ctx, str, pick.x, pick.y, { size, weight: wt, color, align: pick.al, bg: 'rgba(255,255,255,.86)' });
}

const derive = (p) => {
  const pCm = p.p * 1e-9;           // nC·m → C·m
  const r = p.r * 0.01;             // cm → m
  const th = p.theta * D2R;
  const V = C3.dipolePotential(pCm, r, th);
  const f = C3.dipoleFieldSpherical(pCm, r, th);
  return { pCm, r, th, V, Er: f.Er, Eth: f.Eth, Emag: f.mag, ErK: f.Er / 1e3, EthK: f.Eth / 1e3, EmagK: f.mag / 1e3 };
};

export default {
  id: 'sim32dipole', title: 'The ideal dipole · field and potential around p', kicker: 'Exploration · §3.2',
  sub: 'An ideal dipole p produces the potential V = p cosθ/(4πε₀r²) and the field components E_r = 2p cosθ/(4πε₀r³), E_θ = p sinθ/(4πε₀r³). Both fall rapidly with distance and change sign between the axis and the equator. Drag the field point P to explore.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the field point P around the dipole',
  params: [
    { key: 'p', label: 'Dipole moment <span class="sym">p</span>', min: 0.2, max: 5, step: 0.1, value: 1, unit: 'nC·m' },
    { key: 'r', label: 'Distance <span class="sym">r</span>', min: 1, max: 20, step: 0.5, value: 6, unit: 'cm' },
    { key: 'theta', label: 'Polar angle <span class="sym">θ</span> from p', min: 0, max: 180, step: 1, value: 40, unit: '°' },
  ],
  legend: [
    { color: COL.m, label: 'Dipole p (pointing up)' },
    { color: COL.e, label: 'Field E at P' },
    { color: COL.b, label: 'Potential V at P' },
    { color: COL.pos, label: 'Positive potential' },
    { color: COL.neg, label: 'Negative potential' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);
    S.p.r = Math.round(clamp(((dist - 40) / 128) * 20, 1, 20) * 2) / 2;
    const deg = Math.abs(Math.atan2(dx, -dy) * DEG);
    S.p.theta = clamp(Math.round(deg), 0, 180);
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const th = d.th;
    const rPx = pxForR(p.r);
    const pxp = CX + Math.sin(th) * rPx, pyp = CY - Math.cos(th) * rPx;

    // field lines of a dipole pointing up (dipoleFieldXY has p along +y)
    const pC = d.pCm * 1e-3;
    const field = (x, y) => {
      const e = C3.dipoleFieldXY(pC, x, y);
      return [e.Ex, e.Ey];
    };
    ctx.save(); ctx.globalAlpha = 0.26;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU + 0.15;
      const sx = Math.cos(a) * 0.012, sy = Math.sin(a) * 0.012;
      const pts = [];
      let x = sx, y = sy;
      for (let i = 0; i < 90; i++) {
        const e = field(x, y);
        const m = Math.hypot(e[0], e[1]) || 1e-30;
        x += (e[0] / m) * 0.003; y += (e[1] / m) * 0.003;
        const px = CX + x * 1e4 * 0.25, py = CY - y * 1e4 * 0.25;
        if (px < 20 || px > W - 20 || py < 40 || py > H - 80) break;
        pts.push([px, py]);
      }
      if (pts.length > 2) polyline(ctx, pts, { color: COL.m, width: 1.4, alpha: 0.8 });
    }
    ctx.restore();

    // Equipotential contours of the ideal point dipole: V = p cosθ/(4πε₀r²) is constant on the lobes
    // r(θ) = D·√(cos θ) (V > 0 about the +p end) and r(θ) = D·√(−cos θ) (V < 0 about the −p end),
    // where the lobe reaches r = D on the dipole axis (screen scale PX_PER_M px per metre).
    const K_E = C3.K_E;
    const lobe = (D, sign) => {
      const pts = [];
      const n = 72;
      const a0 = sign > 0 ? -Math.PI / 2 : Math.PI / 2;
      for (let i = 0; i <= n; i++) {
        const t = a0 + (i / n) * Math.PI;
        const c = sign > 0 ? Math.cos(t) : -Math.cos(t);
        if (c <= 1e-9) continue;
        const r = D * Math.sqrt(c);
        pts.push([CX + r * Math.sin(t), CY - r * Math.cos(t)]);
      }
      return pts;
    };
    for (const D of [68, 116, 160]) polyline(ctx, lobe(D, 1), { color: COL.pos, width: 1.3, dash: [6, 5], alpha: 0.55 });
    for (const D of [68, 116]) polyline(ctx, lobe(D, -1), { color: COL.neg, width: 1.3, dash: [6, 5], alpha: 0.55 });

    // fixed captions with their keep-out boxes
    const placed = [{ x0: 16, x1: 296, y0: 16, y1: 150 }];
    const boxOf = (str, x, y, size, wt, al) => {
      ctx.save(); ctx.font = wt + ' ' + size + 'px ' + FONT.sans; const tw = ctx.measureText(str).width; ctx.restore();
      const x0 = al === 'right' ? x - tw - 5 : al === 'center' ? x - tw / 2 - 5 : x - 5;
      return { x0, x1: x0 + tw + 10, y0: y - size / 2 - 4, y1: y + size / 2 + 4 };
    };
    const stat1 = 'V > 0 near the + end', stat2 = 'V < 0 near the − end', cap = 'field arrows ∝ |E|, contours = constant V';
    text(ctx, stat1, CX + 18, 40, { size: 10.5, weight: 700, color: COL.pos, bg: 'rgba(255,255,255,.82)' });
    placed.push(boxOf(stat1, CX + 18, 40, 10.5, 700, 'left'));
    text(ctx, stat2, CX - 18, H - 104, { size: 10.5, weight: 700, color: COL.neg, align: 'right', bg: 'rgba(255,255,255,.82)' });
    placed.push(boxOf(stat2, CX - 18, H - 104, 10.5, 700, 'right'));
    dot(ctx, 64, H - 40, 3.2, COL.m, { alpha: 0.7 });
    text(ctx, cap, 74, H - 40, { size: 10, weight: 600, color: COL.muted });
    placed.push(boxOf(cap, 74, H - 40, 10, 600, 'left'));
    placed.push({ x0: CX - 17, x1: CX + 17, y0: CY - 40, y1: CY + 40 });

    // computed vector field on a grid (arrow length grows with |E|)
    ctx.save();
    for (let gx = 64; gx <= W - 36; gx += 66) for (let gy = 82; gy <= H - 92; gy += 58) {
      if (Math.hypot(gx - CX, gy - CY) < 48) continue;           // dipole core
      if (Math.hypot(gx - pxp, gy - pyp) < 30) continue;         // probe marker and its E arrow
      if (gx < 300 && gy < 160) continue;                         // readout panel
      const e = field((gx - CX) / PX_PER_M, (CY - gy) / PX_PER_M);
      const mag = Math.hypot(e[0], e[1]);
      if (!(mag > 1e-9)) continue;
      const len = clamp(9 + 4.6 * Math.log10(1 + mag / 4000), 9, 24);
      const ux = e[0] / mag, uy = -e[1] / mag;                    // field y is up, screen y is down
      arrow(ctx, gx - ux * len / 2, gy - uy * len / 2, gx + ux * len / 2, gy + uy * len / 2, { color: COL.m, width: 1.8, head: 6, alpha: 0.55 });
    }
    ctx.restore();

    // dipole: − charge below, + charge above, p arrow up
    dot(ctx, CX, CY + 12, 9, COL.neg, { ring: '#fff', ringW: 2 });
    text(ctx, '−', CX, CY + 12, { size: 15, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
    dot(ctx, CX, CY - 12, 9, COL.pos, { ring: '#fff', ringW: 2 });
    text(ctx, '+', CX, CY - 11, { size: 15, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
    arrow(ctx, CX, CY + 26, CX, CY - 34, { color: COL.m, width: 3.2, head: 10 });
    text(ctx, 'p', CX + 16, CY - 36, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,255,255,.88)' });
    placed.push(boxOf('p', CX + 16, CY - 36, 15, 800, 'left'));

    // probe point
    // radial reference line
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.3)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    // angle arc from p (up) to r
    if (p.theta > 1) {
      ctx.save(); ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(CX, CY, 46, -Math.PI / 2, -Math.PI / 2 + th); ctx.stroke(); ctx.restore();
      const tx = CX + Math.sin(th / 2) * 64, ty = CY - Math.cos(th / 2) * 64;
      placeTag(ctx, `θ = ${fmt(p.theta, 3)}°`, COL.ink2, 11.5, [
        { x: tx, y: ty, al: 'center' },
        { x: tx + Math.sin(th / 2) * 17, y: ty - Math.cos(th / 2) * 17, al: 'center' },
        { x: tx + Math.sin(th / 2) * 34, y: ty - Math.cos(th / 2) * 34, al: 'center' },
        { x: tx + 38, y: ty, al: 'left' }, { x: tx - 38, y: ty, al: 'right' },
        { x: tx + 38, y: ty + 22, al: 'left' }, { x: tx - 38, y: ty + 22, al: 'right' },
        { x: tx, y: ty + 40, al: 'center' },
      ], placed);
    }
    // field components at P
    const urx = Math.sin(th), ury = -Math.cos(th);     // r̂ on screen
    const utx = Math.cos(th), uty = Math.sin(th);      // θ̂ on screen
    const eMag = Math.hypot(d.Er, d.Eth);
    const uEx = (d.Er * urx + d.Eth * utx) / (eMag || 1), uEy = (d.Er * ury + d.Eth * uty) / (eMag || 1);
    let eLen = clamp(26 + 44 * Math.log10(1 + eMag / 2e4), 20, 110);
    // keep the E arrow tip inside the scene area so it is never cut off
    if (uEx > 1e-9) eLen = Math.min(eLen, (W - 16 - pxp) / uEx); else if (uEx < -1e-9) eLen = Math.min(eLen, (10 - pxp) / uEx);
    if (uEy > 1e-9) eLen = Math.min(eLen, (H - 14 - pyp) / uEy); else if (uEy < -1e-9) eLen = Math.min(eLen, (10 - pyp) / uEy);
    eLen = Math.max(0, eLen);
    const etx = pxp + uEx * eLen, ety = pyp + uEy * eLen;
    if (eLen > 8) arrow(ctx, pxp, pyp, etx, ety, { color: COL.e, width: 2.8, head: 9 });
    // E label: try spots around the arrow tip, clear of the V labels and P
    placeTag(ctx, 'E', COL.e, 13, [
      { x: etx + uEx * 13, y: ety + uEy * 13, al: 'center' },
      { x: etx + 10, y: ety - 10, al: 'left' }, { x: etx - 10, y: ety - 10, al: 'right' },
      { x: etx + 10, y: ety + 14, al: 'left' }, { x: etx - 10, y: ety + 14, al: 'right' },
      { x: pxp + uEx * (eLen + 30), y: pyp + uEy * (eLen + 30), al: 'center' },
      { x: pxp + 14, y: pyp + 20, al: 'left' }, { x: pxp - 14, y: pyp + 20, al: 'right' },
      { x: pxp + 14, y: pyp - 20, al: 'left' }, { x: pxp - 14, y: pyp - 20, al: 'right' },
      { x: pxp, y: pyp + 30, al: 'center' }, { x: pxp, y: pyp - 30, al: 'center' },
    ], placed);
    // P label
    placeTag(ctx, 'P', COL.b, 11.5, [
      { x: pxp + 12, y: pyp - 13, al: 'left' }, { x: pxp - 12, y: pyp - 13, al: 'right' },
      { x: pxp + 12, y: pyp + 15, al: 'left' }, { x: pxp - 12, y: pyp + 15, al: 'right' },
      { x: pxp + 26, y: pyp + 4, al: 'left' }, { x: pxp - 26, y: pyp + 4, al: 'right' },
      { x: pxp, y: pyp + 26, al: 'center' }, { x: pxp, y: pyp - 26, al: 'center' },
    ], placed);
    probe(ctx, pxp, pyp, '', COL.b, 7);

    // equipotential value labels (one per sign) at the lobe tip r = D = 116 px
    const Vtip = (D) => K_E * d.pCm * PX_PER_M * PX_PER_M / (D * D);
    const Vpos = 'V = +' + fmt(Vtip(116), 3) + ' V', Vneg = 'V = −' + fmt(Vtip(116), 3) + ' V';
    placeTag(ctx, Vpos, COL.pos, 10.5, [
      { x: CX + 10, y: CY - 116, al: 'left' }, { x: CX + 10, y: CY - 102, al: 'left' }, { x: CX + 10, y: CY - 130, al: 'left' },
      { x: CX - 10, y: CY - 116, al: 'right' }, { x: CX - 10, y: CY - 130, al: 'right' }, { x: CX - 10, y: CY - 102, al: 'right' },
      { x: CX + 10, y: CY - 148, al: 'left' }, { x: CX - 10, y: CY - 148, al: 'right' },
      { x: CX + 10, y: CY - 88, al: 'left' }, { x: CX - 10, y: CY - 88, al: 'right' },
    ], placed, { weight: 700 });
    placeTag(ctx, Vneg, COL.neg, 10.5, [
      { x: CX + 10, y: CY + 116, al: 'left' }, { x: CX + 10, y: CY + 102, al: 'left' }, { x: CX + 10, y: CY + 130, al: 'left' },
      { x: CX - 10, y: CY + 116, al: 'right' }, { x: CX - 10, y: CY + 130, al: 'right' }, { x: CX - 10, y: CY + 102, al: 'right' },
      { x: CX + 10, y: CY + 146, al: 'left' }, { x: CX - 10, y: CY + 146, al: 'right' },
      { x: CX + 10, y: CY + 88, al: 'left' }, { x: CX - 10, y: CY + 88, al: 'right' },
    ], placed, { weight: 700 });

    // readout panel
    panel(ctx, 16, 16, 280, 134);
    text(ctx, 'Potential of the dipole at P', 28, 34, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `V = ${fmt(d.V, 3)} V`, 28, 56, { size: 14, weight: 800, color: COL.b });
    text(ctx, `E_r = ${fmt(d.ErK, 3)} kV/m`, 28, 78, { size: 11.5, weight: 700, color: COL.e });
    text(ctx, `E_θ = ${fmt(d.EthK, 3)} kV/m`, 28, 98, { size: 11.5, weight: 700, color: COL.e });
    note(ctx, 'Ideal dipole: point-like, so results need r ≫ d.', 28, 121, { size: 10.5, color: COL.muted });
    void fieldArrows;
  },

  readouts(p, d) {
    return [
      { label: 'Potential V = p cosθ/(4πε₀r²)', value: fmt(d.V, 3), unit: 'V', color: COL.b },
      { label: 'Radial field E_r = 2p cosθ/(4πε₀r³)', value: fmt(d.ErK, 3), unit: 'kV/m', color: COL.e },
      { label: 'Angular field E_θ = p sinθ/(4πε₀r³)', value: fmt(d.EthK, 3), unit: 'kV/m', color: COL.m },
      { label: 'Field magnitude |E|', value: fmt(d.EmagK, 3), unit: 'kV/m', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Potential of an ideal dipole', tex: String.raw`V=\frac{p\cos\theta}{4\pi\epso r^2}=\frac{(${texNum(d.pCm, 3)})\cos(${texNum(p.theta, 3)}^\circ)}{4\pi\epso\,(${texNum(d.r, 3)})^2}=${texNum(d.V, 3)}\ \text{V}` },
    { tag: 'Radial component of the field', tex: String.raw`E_r=\frac{2p\cos\theta}{4\pi\epso r^3}=\frac{2(${texNum(d.pCm, 3)})\cos(${texNum(p.theta, 3)}^\circ)}{4\pi\epso\,(${texNum(d.r, 3)})^3}=${texNum(d.Er, 3)}\ \text{V/m}` },
    { tag: 'Angular component of the field', tex: String.raw`E_\theta=\frac{p\sin\theta}{4\pi\epso r^3}=\frac{(${texNum(d.pCm, 3)})\sin(${texNum(p.theta, 3)}^\circ)}{4\pi\epso\,(${texNum(d.r, 3)})^3}=${texNum(d.Eth, 3)}\ \text{V/m}` },
    { tag: 'Field in vector form', tex: String.raw`\vE=\frac{1}{4\pi\epso r^3}\bigl[3(\pvec\cdot\hat{\mathbf r})\hat{\mathbf r}-\pvec\bigr],\qquad E\propto\frac{1}{r^3}` },
  ],
  presets: [
    { label: 'Point at θ = 40°, r = 6 cm (p = 1 nC·m)', params: { p: 1, r: 6, theta: 40 } },
    { label: 'On the axis (θ = 0°): V and E are largest', params: { p: 1, r: 6, theta: 0 } },
    { label: 'Equatorial plane (θ = 90°): V = 0, E_θ only', params: { p: 1, r: 6, theta: 90 } },
    { label: 'Close to the dipole (r = 2 cm)', params: { p: 1, r: 2, theta: 40 } },
    { label: 'Stronger dipole (p = 4 nC·m)', params: { p: 4, r: 6, theta: 40 } },
  ],
  steps: [
    { title: 'Start on the axis', params: { p: 1, r: 6, theta: 0 }, text: 'On the axis above the dipole (\\(\\theta=0\\)) the potential is largest and positive: \\(V=p/(4\\pi\\varepsilon_0r^2)\\). The field points along the axis in the same direction as \\(\\pvec\\), with \\(E_r=2p/(4\\pi\\varepsilon_0r^3)\\).' },
    { title: 'Move off the axis', params: { p: 1, r: 6, theta: 40 }, text: 'At \\(\\theta=40^\\circ\\) both \\(V\\propto\\cos\\theta\\) and the radial field weaken, while an angular component \\(E_\\theta\\propto\\sin\\theta\\) appears. Drag P and watch the arrow turn sideways.' },
    { title: 'In the equatorial plane', params: { p: 1, r: 6, theta: 90 }, text: 'At \\(\\theta=90^\\circ\\), \\(\\cos\\theta=0\\), so \\(V=0\\) and \\(E_r=0\\). The field there is purely angular, \\(E_\\theta=p/(4\\pi\\varepsilon_0r^3)\\), pointing opposite to \\(\\pvec\\).' },
    { title: 'Double the distance', params: { p: 1, r: 12, theta: 40 }, text: 'Doubling \\(r\\) cuts the potential by a factor of four (since \\(V\\propto r^{-2}\\)) and the field by a factor of eight (since \\(E\\propto r^{-3}\\)). The point moves outward and the arrow shrinks fast.' },
    { title: 'A stronger dipole scales everything', params: { p: 4, r: 6, theta: 40 }, text: 'Four times the dipole moment gives four times \\(V\\), \\(E_r\\) and \\(E_\\theta\\) at the same point. An ideal dipole has no size — only the product \\(p\\) matters.' },
  ],
};