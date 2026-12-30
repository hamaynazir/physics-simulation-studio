// §4.14 — Multipole expansion of the vector potential: monopole = 0, dipole A ∝ 1/r²,
// B ∝ 1/r³; quadrupole A ∝ 1/r³; octopole A ∝ 1/r⁴.  The picture shows the exact dipole field
// of a small current loop (m along +z) with the observation point P at distance r = ρa, angle θ.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, rr, clamp } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { dipoleA, dipoleB, MU0 } from '../core/physics.js';

const A_SRC = 0.05;            // source size a = 5 cm
const K = MU0 / (4 * Math.PI);

/** Dipole field in the xz-plane (m along +z), unnormalised. */
function dipB(x, z) {
  const r2 = x * x + z * z, r = Math.sqrt(r2), r5 = r2 * r2 * r;
  return [3 * z * x / r5, (3 * z * z / r5) - 1 / (r2 * r)];
}
/** Trace one field line from a seed near the north pole, in units of a. */
function traceLine2D(th0) {
  let x = 0.105 * Math.sin(th0), z = 0.105 * Math.cos(th0);
  const pts = [[x, z]];
  for (let i = 0; i < 1400; i++) {
    const b1 = dipB(x, z); let n = Math.hypot(b1[0], b1[1]); if (!(n > 0)) break;
    const h = 0.028;
    const xm = x + (b1[0] / n) * h * 0.5, zm = z + (b1[1] / n) * h * 0.5;
    const b2 = dipB(xm, zm); n = Math.hypot(b2[0], b2[1]); if (!(n > 0)) break;
    x += (b2[0] / n) * h; z += (b2[1] / n) * h;
    const r = Math.hypot(x, z);
    if (r < 0.085) break;
    pts.push([x, z]);
    if (r > 3.2) break;
  }
  return pts;
}

export default {
  id: 'sim414multipole', title: '§4.14 · Multipole expansion: the dipole leads', kicker: 'Exploration · §4.14',
  sub: 'Far from any localized current loop the vector potential is dominated by the dipole term A = (μ0/4π) m×r̂/r², whose curl falls as 1/r³. The monopole term vanishes (no magnetic monopoles); quadrupole and octopole terms die faster, as 1/r³ and 1/r⁴. Drag P to change r and θ.',
  aspect: 1.62, animate: false, hint: 'Drag P: distance r = ρa from the loop and polar angle θ from the dipole axis',
  params: [
    { key: 'm', label: 'Dipole moment <span class="sym">m</span> = I·area', min: 1, max: 10, step: 0.5, value: 5, unit: 'A·m²' },
    { key: 'rho', label: 'Distance <span class="sym">r</span> / a', min: 1.3, max: 40, step: 0.1, value: 5 },
    { key: 'theta', label: 'Polar angle <span class="sym">θ</span> from the dipole axis', min: 10, max: 170, step: 1, value: 55, unit: '°' },
  ],
  legend: [
    { color: COL.b, label: 'Dipole field lines (exact field of a small loop)' },
    { color: COL.a, label: 'A = (μ0/4π) m sinθ / r² φ̂ at P: ⊗ into the page on the right, ⊙ out on the left' },
    { color: COL.b, label: 'B_dip = (μ0/4π)(m/r³)(2cosθ r̂ + sinθ θ̂) at P' },
    { color: COL.e, label: 'P: distance r = ρa, polar angle θ from +z' },
  ],
  presets: [
    { label: 'Mid-distance, θ = 55° (ρ = 5)', params: { m: 5, rho: 5, theta: 55 } },
    { label: 'On the axis, θ = 10° (ρ = 5)', params: { m: 5, rho: 5, theta: 10 } },
    { label: 'In the equatorial plane, θ = 90° (ρ = 5)', params: { m: 5, rho: 5, theta: 90 } },
    { label: 'Near the loop (ρ = 1.3): multipoles matter', params: { m: 5, rho: 1.3, theta: 55 } },
    { label: 'Far field (ρ = 30): pure dipole', params: { m: 5, rho: 30, theta: 55 } },
  ],
  derive(p) {
    const m = p.m, rho = p.rho, th = p.theta * Math.PI / 180;
    const r = rho * A_SRC;                              // metres
    const R = [r * Math.sin(th), 0, r * Math.cos(th)];
    const mv = [0, 0, m];
    const A = dipoleA(mv, R), B = dipoleB(mv, R);
    const Aphi = A[1];                                  // only the φ (y) component
    const Br = (K * m / r ** 3) * 2 * Math.cos(th), Bt = (K * m / r ** 3) * Math.sin(th);
    const Bmag = Math.hypot(B[0], B[2]);
    return { m, rho, th, r, Aphi, Br, Bt, Bmag, Bx: B[0], Bz: B[2], aOverR: 1 / rho, quadRatio: 1 / rho, octRatio: 1 / (rho * rho) };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.58;
    const Rv = Math.min(leftW * 0.44, H * 0.43);
    const cx = leftW * 0.5, cy = H * 0.52;
    const Rview = Math.max(2.05, d.rho * 1.14);         // view radius in units of a
    const ppa = Rv / Rview;                             // px per unit a

    // dashed circle of radius r and z-axis
    circle(ctx, cx, cy, d.rho * ppa, { color: 'rgba(249,115,22,.35)', width: 1.3, dash: [4, 5] });
    ctx.save(); ctx.strokeStyle = 'rgba(147,161,184,.65)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(cx, cy - Rv); ctx.lineTo(cx, cy + Rv); ctx.stroke(); ctx.restore();
    text(ctx, 'z (dipole axis)', cx + 7, Math.max(46, cy - Rv + 18), { size: 10, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.8)' });

    // field lines of the dipole (mirrored)
    for (const deg of [14, 30, 47, 64, 80]) {
      const pts = traceLine2D(deg * Math.PI / 180);
      for (const sgn of [1, -1]) {
        ctx.save(); ctx.strokeStyle = 'rgba(37,99,235,.55)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath();
        pts.forEach((q, i) => { const px = cx + sgn * q[0] * ppa, py = cy - q[1] * ppa; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
        ctx.stroke(); ctx.restore();
        // a few direction arrowheads along the line
        for (const idx of [Math.floor(pts.length * 0.12), Math.floor(pts.length * 0.42), Math.floor(pts.length * 0.72)]) {
          if (idx < 1 || idx >= pts.length - 1) continue;
          const q0 = pts[idx - 1], q1 = pts[idx + 1];
          const x0 = cx + sgn * q0[0] * ppa, y0 = cy - q0[1] * ppa, x1 = cx + sgn * q1[0] * ppa, y1 = cy - q1[1] * ppa;
          const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) continue;
          arrow(ctx, (x0 + x1) / 2 - ((x1 - x0) / L) * 5, (y0 + y1) / 2 - ((y1 - y0) / L) * 5, (x0 + x1) / 2 + ((x1 - x0) / L) * 5, (y0 + y1) / 2 + ((y1 - y0) / L) * 5, { color: 'rgba(37,99,235,.85)', width: 1.6, head: 6 });
        }
      }
    }
    // source glyph (small magnet / loop): red N on top, blue S below
    const gs = clamp(0.16 * ppa, 9, 18);
    if (gs > 11.5) {
      ctx.save(); rr(ctx, cx - gs * 0.42, cy - gs, gs * 0.84, gs * 2, gs * 0.42); ctx.fillStyle = '#ef4444'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, cx - gs * 0.42, cy - gs, gs * 0.84, gs, gs * 0.42); ctx.fillStyle = '#ef4444'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, cx - gs * 0.42, cy, gs * 0.84, gs, gs * 0.42); ctx.fillStyle = '#2f6fed'; ctx.fill(); ctx.restore();
      ctx.fillStyle = '#2f6fed'; ctx.fillRect(cx - gs * 0.42, cy - 1, gs * 0.84, 2);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(cx - gs * 0.42, cy - 2, gs * 0.84, 2);
      if (gs > 14) {
        text(ctx, 'N', cx, cy - gs * 0.5, { size: gs * 0.62, weight: 800, color: '#fff', align: 'center', family: FONT.sans });
        text(ctx, 'S', cx, cy + gs * 0.5, { size: gs * 0.62, weight: 800, color: '#fff', align: 'center', family: FONT.sans });
      }
    } else { dot(ctx, cx, cy, 4, COL.m, { ring: '#fff', ringW: 1.5 }); }
    text(ctx, 'm', cx - gs - 8, cy - 2, { size: 13, weight: 800, italic: true, family: FONT.serif, color: COL.m, align: 'right', bg: 'rgba(255,255,255,.8)' });

    // observation point P
    const th = d.th;
    const Px = cx + d.rho * Math.sin(th) * ppa, Py = cy - d.rho * Math.cos(th) * ppa;
    // radial dashed line from origin to P
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.5)'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(Px, Py); ctx.stroke(); ctx.restore();
    // angle arc θ from +z axis toward P
    const rad = Math.min(46, Math.max(22, d.rho * ppa * 0.42));
    ctx.save(); ctx.strokeStyle = COL.eDark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + th, false); ctx.stroke(); ctx.restore();
    const midA = -Math.PI / 2 + th / 2;
    text(ctx, `θ = ${Math.round(p_theta(s))}°`, cx + (rad + 20) * Math.cos(midA), cy + (rad + 20) * Math.sin(midA), { size: 11.5, weight: 800, color: COL.eDark, align: 'center', bg: 'rgba(255,255,255,.86)' });

    // B arrow at P
    const Bn = Math.hypot(d.Bx, d.Bz) || 1;
    const bl = 30;
    arrow(ctx, Px, Py, Px + (d.Bx / Bn) * bl, Py - (d.Bz / Bn) * bl, { color: COL.b, width: 2.6, head: 9 });
    text(ctx, 'B', Px + (d.Bx / Bn) * (bl + 13), Py - (d.Bz / Bn) * (bl + 13), { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.84)' });
    // A symbol at P.  In this x–z view (x right, z up, right-handed) +y points INTO the page, and φ̂ = +y at P.
    const asize = clamp(4.5 + 5 * Math.sqrt(Math.abs(d.Aphi) / (K * 5 / (0.25 * 0.25))), 5, 10);
    // keep the A symbol and its label clear of the right-hand panel when P is near the right edge
    const flipA = Px > leftW - 96;
    const ax = flipA ? Px - 20 : Px + 20;
    currentSymbol2(ctx, ax, Py - 16, asize, !(d.Aphi >= 0));
    text(ctx, 'A (φ̂)', flipA ? ax - asize - 6 : ax + asize + 6, Py - 16, { size: 11, weight: 800, color: COL.aDark, align: flipA ? 'right' : 'left', bg: 'rgba(255,255,255,.84)' });
    dot(ctx, Px, Py, 6, COL.ink, { ring: '#fff', ringW: 2.2 });
    text(ctx, 'P', Px + 11, Py + 14, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.ink, bg: 'rgba(255,255,255,.8)' });
    text(ctx, `r = ${fmt(d.rho, 3)} a = ${fmt(d.r * 100, 3)} cm`, cx + d.rho * 0.52 * Math.sin(th) - 10, cy - d.rho * 0.52 * Math.cos(th) + 14, { size: 11, weight: 800, color: COL.ink2, align: 'center', bg: 'rgba(255,255,255,.88)' });

    text(ctx, 'A_dip = (μ₀/4π) m sinθ / r²  φ̂', 14, 22, { size: 11, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, 'B_dip = (μ₀/4π)(m/r³)(2cosθ r̂ + sinθ θ̂)', 14, 40, { size: 11, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, `view radius ${fmt(Rview, 3)} a — the field map zooms with r`, 14, H - 16, { size: 10, weight: 600, color: COL.muted });

    // ---------- right panel: log–log multipole ladder ----------
    const gx = W * 0.595, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'MULTIPOLE LADDER: |A| vs DISTANCE', gx + 12, 28, { size: 10, weight: 800, color: COL.faint });
    const px0 = gx + 42, pw = gw - 54, py0 = 72, ph = H - 26 - py0 - 86;
    const lxMax = Math.log10(50), lyMin = -7.6, lyMax = 1.0;
    const X = (lx) => px0 + (lx / lxMax) * pw;
    const Y = (ly) => py0 + ph - ((ly - lyMin) / (lyMax - lyMin)) * ph;
    // frame and grid
    ctx.save(); rr(ctx, px0, py0, pw, ph, 6); ctx.fillStyle = '#fbfdff'; ctx.fill(); ctx.strokeStyle = COL.line; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(px0, py0, pw, ph); ctx.clip();
    ctx.strokeStyle = COL.grid; ctx.lineWidth = 1;
    for (const v of [2, 5, 10, 20, 50]) { const xx = X(Math.log10(v)); ctx.beginPath(); ctx.moveTo(xx, py0); ctx.lineTo(xx, py0 + ph); ctx.stroke(); }
    for (const v of [1, -2, -4, -6]) { const yy = Y(v); ctx.beginPath(); ctx.moveTo(px0, yy); ctx.lineTo(px0 + pw, yy); ctx.stroke(); }
    ctx.restore();
    // axes ticks
    ctx.fillStyle = COL.muted; ctx.font = `500 10px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const v of [1, 2, 5, 10, 20, 50]) ctx.fillText(String(v), X(Math.log10(v)), py0 + ph + 4);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const v of [1, -2, -4, -6]) ctx.fillText(v === 1 ? '1' : '10' + supMinus(v), px0 - 4, Y(v));
    text(ctx, 'r / a  (log scale)', px0 + pw, py0 + ph + 20, { size: 10, color: COL.muted, align: 'right', italic: true, family: FONT.serif });
    text(ctx, '|A| (log)', px0, py0 - 8, { size: 10, color: COL.muted, italic: true, family: FONT.serif });

    // curves: log10 |A| = −(n+1) log10 ρ  (normalised to 1 at r = a)
    const lines = [
      { p: 1, col: COL.f, dash: [4, 3], w: 1.8, label: 'monopole  r⁻¹  = 0 for B' },
      { p: 4, col: '#94a3b8', dash: null, w: 2, label: 'octopole  r⁻⁴' },
      { p: 3, col: '#64748b', dash: null, w: 2, label: 'quadrupole  r⁻³' },
      { p: 2, col: COL.a, dash: null, w: 3, label: 'dipole  r⁻²  (dominant)' },
    ];
    for (const L of lines) {
      ctx.save(); ctx.strokeStyle = L.col; ctx.lineWidth = L.w; if (L.dash) ctx.setLineDash(L.dash);
      ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(lxMax), Y(-L.p * lxMax)); ctx.stroke(); ctx.restore();
    }
    // probe on the dipole line
    const lxP = Math.log10(d.rho), lyP = -2 * lxP;
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.6)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(lxP), Y(lyP)); ctx.lineTo(X(lxP), py0 + ph); ctx.stroke(); ctx.restore();
    dot(ctx, X(lxP), Y(lyP), 4.6, COL.e, { ring: '#fff', ringW: 1.8 });
    // labels placed above the right end of each line (clamped inside)
    const labs = [
      { ly: -1 * lxMax, t: 'monopole r⁻¹ (zero!)', col: COL.f },
      { ly: -2 * lxMax, t: 'dipole r⁻²', col: COL.aDark },
      { ly: -3 * lxMax, t: 'quadrupole r⁻³', col: '#475569' },
      { ly: -4 * lxMax, t: 'octopole r⁻⁴', col: '#64748b' },
    ];
    for (const L of labs) text(ctx, L.t, px0 + pw - 4, Y(L.ly) - 8, { size: 10, weight: 800, color: L.col, align: 'right', bg: 'rgba(255,255,255,.82)' });

    // text block under the graph (three short lines that fit inside the panel)
    let y = py0 + ph + 34;
    text(ctx, `at P: |A| = ${fmt(d.Aphi, 3)} Wb/m, |B| = ${fmt(d.Bmag * 1e6, 3)} µT`, gx + 12, y, { size: 10, weight: 800, color: COL.aDark }); y += 18;
    text(ctx, `quadrupole ≲ ${fmt(d.quadRatio, 2)}×dipole · octopole ≲ ${fmt(d.octRatio, 2)}×`, gx + 12, y, { size: 10, color: COL.muted }); y += 17;
    text(ctx, 'Each order costs ≈ a/r; slope −2 ⇒ B ∝ 1/r³', gx + 12, y, { size: 10, weight: 600, color: COL.muted });
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    const leftW = W * 0.58, Rv = Math.min(leftW * 0.44, H * 0.43), cx = leftW * 0.5, cy = H * 0.52;
    const Rview = Math.max(2.05, p.rho * 1.14), ppa = Rv / Rview;
    const dx = (x - cx) / ppa, dz = -(y - cy) / ppa;
    p.rho = Math.round(clamp(Math.hypot(dx, dz), 1.3, 40) * 10) / 10;
    p.theta = Math.round(clamp((Math.atan2(dx, dz) * 180 / Math.PI), 10, 170));
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    return [
      { label: 'Dipole moment m', value: fmt(d.m, 3), unit: 'A·m²', color: COL.m },
      { label: 'Distance r = ρa  (a = 5 cm)', value: fmt(d.r, 4), unit: 'm', color: COL.e },
      { label: 'Polar angle θ', value: fmt(p.theta, 3), unit: '°', color: COL.e },
      { label: 'A_φ = (μ₀/4π) m sinθ / r²', value: fmt(d.Aphi, 4), unit: 'Wb/m', color: COL.a },
      { label: 'B_r = (μ₀/4π) 2m cosθ / r³', value: fmt(d.Br, 4), unit: 'T', color: COL.b },
      { label: 'B_θ = (μ₀/4π) m sinθ / r³', value: fmt(d.Bt, 4), unit: 'T', color: COL.b },
      { label: '|B| at P', value: fmt(d.Bmag * 1e6, 4), unit: 'µT', color: COL.b },
      { label: 'Monopole term', value: '0  (no magnetic monopoles)', color: COL.f },
    ];
  },
  equations: (p, d) => [
    { tag: 'Exact vector potential of a localized steady current (§4.14)', tex: String.raw`\vA(\vr)=\frac{\mu_0}{4\pi}\int\frac{\vJ(\vr')}{|\vr-\vr'|}\,d\tau'` },
    { tag: 'Multipole expansion: monopole term vanishes', tex: String.raw`\vA_{\rm monopole}=0\qquad\text{(there are no magnetic monopoles)}` },
    { tag: 'Dipole term (dominant far away)', tex: String.raw`\vA_{\rm dipole}=\frac{\mu_0}{4\pi}\,\frac{\vm\times\vrhat}{r^2}=\frac{\mu_0}{4\pi}\,\frac{m\sin\theta}{r^2}\,\aphi,\qquad \vm=I\va` },
    { tag: 'Its magnetic field falls as 1/r³', tex: String.raw`\vB_{\rm dipole}=\nabla\times\vA_{\rm dipole}=\frac{\mu_0}{4\pi}\,\frac{m}{r^3}\left(2\cos\theta\,\hat{\mathbf{r}}+\sin\theta\,\hat{\boldsymbol{\theta}}\right)` },
    { tag: 'Higher multipoles fall faster', tex: String.raw`\vA_{\rm quadrupole}\propto\frac{1}{r^3},\qquad \vA_{\rm octopole}\propto\frac{1}{r^4}` },
    { tag: 'At the chosen point', tex: String.raw`A_\phi=\frac{\mu_0}{4\pi}\frac{(${texNum(d.m, 3)})\sin ${texNum(p.theta, 3)}^\circ}{(${texNum(d.r, 3)})^2}=${texNum(d.Aphi, 3)}\ \text{Wb/m},\qquad |\vB|=${texNum(d.Bmag, 3)}\ \text{T}` },
  ],
  steps: [
    { title: 'Start from the exact integral', params: { m: 5, rho: 5, theta: 55 },
      text: 'For any localized steady current, \\(\\vA(\\vr)=\\frac{\\mu_0}{4\\pi}\\int\\frac{\\vJ(\\vr\')}{|\\vr-\\vr\'|}\\,d\\tau\'\\). Far from the source \\(r\\gg a\\) we can expand \\(1/|\\vr-\\vr\'|\\) in powers of \\(a/r\\). Each order is a multipole term; for magnetostatics the first one, the monopole, is <b>identically zero</b> because \\(\\oint\\vB\\cdot d\\vda=0\\).' },
    { title: 'The dipole leads: A ∝ 1/r², B ∝ 1/r³', params: { m: 5, rho: 5, theta: 55 },
      text: 'The first non-zero term is the dipole, \\(\\vA_{\\rm dip}=\\frac{\\mu_0}{4\\pi}\\frac{\\vm\\times\\hat{\\mathbf{r}}}{r^2}=\\frac{\\mu_0}{4\\pi}\\frac{m\\sin\\theta}{r^2}\\hat{\\boldsymbol{\\phi}}\\), with \\(\\vm=I\\va\\) and \\(\\va\\) the vector area of the loop. At P on the right side of the figure its direction is \\(\\hat{\\boldsymbol{\\phi}}\\): <b>into</b> the page (⊗), because with \\(x\\) right and \\(z\\) up the \\(+y\\) axis points into the page; on the left side A points out of the page (⊙) — across the axis it reverses. Curling gives \\(\\vB_{\\rm dip}=\\frac{\\mu_0}{4\\pi}\\frac{m}{r^3}(2\\cos\\theta\\,\\hat{\\mathbf{r}}+\\sin\\theta\\,\\hat{\\boldsymbol{\\theta}})\\), which dies as \\(1/r^3\\).' },
    { title: 'Angular pattern: zero on the equator, double on the axis', params: { m: 5, rho: 5, theta: 90 },
      text: 'Slide P around the dashed circle at fixed \\(r\\): on the equatorial plane \\((\\theta=90^\\circ)\\) \\(\\sin\\theta=1\\) gives the largest \\(A\\) and \\(B=-(\\mu_0/4\\pi)m/r^3\\,\\hat{\\mathbf{z}}\\), while at the poles \\((\\theta=0)\\) \\(\\vA=0\\) and \\(B=(\\mu_0/4\\pi)\\,2m/r^3\\,\\hat{\\mathbf{z}}\\) is twice as strong. On the axis \\(\\theta=0\\), A vanishes — \\(\\vm\\times\\hat{\\mathbf{r}}=0\\) — but B does not.' },
    { title: 'Quadrupole 1/r³, octopole 1/r⁴ — and why they die', params: { m: 5, rho: 1.3, theta: 55 },
      text: 'The next terms are \\(\\vA_{\\rm quad}\\propto1/r^3\\) and \\(\\vA_{\\rm oct}\\propto1/r^4\\) (grey lines on the log–log plot). Each extra order brings another factor of roughly \\(a/r\\): near the loop (\\(r\\approx1.3a\\)) they are comparable to the dipole and the exact field lines are distorted; at \\(r=30a\\) the quadrupole is suppressed to \\(\\sim3\\%\\) of the dipole and the field is indistinguishable from a point dipole. That is why every small loop, atom or planet behaves as a pure dipole from far away.' },
  ],
  quiz: [
    { q: 'In the multipole expansion of the magnetic vector potential for a localized steady current, the monopole term is', options: ['Proportional to the total charge', 'Zero', 'Proportional to the total current', 'The dominant term at large r'], answer: 1, explain: '∇·B = 0 forbids magnetic monopoles, so the ℓ = 0 term of A vanishes identically.' },
    { q: 'For a magnetic dipole m, the vector potential at distance r is proportional to', options: ['1/r', '1/r²', '1/r³', '1/r⁴'], answer: 1, explain: 'A_dip = (μ0/4π) m×r̂ / r², so A ∝ 1/r²; its curl gives B ∝ 1/r³.' },
    { q: 'A small current loop has dipole moment m. At the same large distance r, the ratio of the quadrupole contribution to the dipole contribution is roughly of order', options: ['(a/r)²', 'a/r', '1 (equal)', '(r/a)²'], answer: 1, explain: 'A_quad ∝ 1/r³ versus A_dip ∝ 1/r², so the quadrupole is smaller by about a factor a/r where a is the source size.' },
    { q: 'On the dipole axis (θ = 0) the vector potential of the dipole is', options: ['Maximum', 'Zero, although B is maximal there', 'Equal to (μ0/4π) m/r² ẑ', 'Infinite'], answer: 1, explain: 'A_dip ∝ sinθ = 0 on the axis (m×r̂ = 0), while B_dip = (μ0/4π)(2m/r³) ẑ is twice its equatorial value.' },
  ],
};

// local helpers
function p_theta(s) { return s.d.th * 180 / Math.PI; }
function currentSymbol2(ctx, x, y, r, out) {
  ctx.save(); circle(ctx, x, y, r, { fill: '#fff', color: COL.aDark, width: 2 }); ctx.strokeStyle = COL.aDark; ctx.lineWidth = 2; ctx.lineCap = 'round';
  if (out) { ctx.fillStyle = COL.aDark; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, r * 0.32), 0, TAU); ctx.fill(); }
  else { const d = r * 0.48; ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x - d, y + d); ctx.lineTo(x + d, y - d); ctx.stroke(); }
  ctx.restore();
}
function supMinus(v) { return '⁻' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(v)]; }
