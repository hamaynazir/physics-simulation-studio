// Problem 7 (§3.4) — uniformly charged dielectric sphere: D = ρr/3, corrected V(0) = ρR²/(3ε₀)(1 + 1/(2ε_r)).
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, polyline } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import { probe, note, dashedCircle } from './_shared.js';
import * as C3 from '../../core/physics-ch3.js';
import { EPS0 } from '../../core/physics.js';

const CX = 350, CY = 228, PX_PER_CM = 16;

const derive = (p) => {
  const rhoC = p.rho * 1e-6;     // µC/m³ → C/m³
  const R = p.R * 0.01, r = p.r * 0.01, epsR = p.epsR;
  const V = C3.prob7Potential(rhoC, R, epsR, r);
  const V0 = C3.prob7PotentialCenter(rhoC, R, epsR);   // V
  const VR = (rhoC * R * R) / (3 * EPS0);
  const f = C3.prob7Field(rhoC, R, epsR, r);
  return {
    rhoC, R, r, epsR, V, V0: V0 / 1000, V0V: V0, VR, Vvac: (rhoC * R * R) / (2 * EPS0),
    E: f.E, Ekv: f.E * 1e-3, D: f.D, Dmu: f.D * 1e6, region: r < R ? 'inside' : 'outside',
    rPx: r * 100 * PX_PER_CM, RPx: R * 100 * PX_PER_CM,
  };
};

export default {
  id: 'sim34prob7', title: 'Problem 7 · A uniformly charged dielectric sphere', kicker: 'Worked problem · §3.4',
  sub: 'A sphere of radius R carries a uniform free-charge density ρ and has dielectric constant ε_r. Gauss’s law for D gives D = ρr/3 inside (E = ρr/(3ε₀ε_r)) and D = ρR³/(3r²) outside (E = D/ε₀). Integrating E from infinity gives V(0) = ρR²/(3ε₀)·(1 + 1/(2ε_r)) — the dielectric term adds, so V(0) lies between ρR²/(3ε₀) and the vacuum value ρR²/(2ε₀). Drag the probe and change ε_r.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe radius r and change ε_r to see how V(r) and V(0) respond',
  params: [
    { key: 'rho', label: 'Free charge density <span class="sym">ρ</span>', min: 1, max: 50, step: 1, value: 20, unit: 'µC/m³' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0, max: 9, step: 0.1, value: 2.5, unit: 'cm' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 2, max: 8, step: 0.5, value: 5, unit: 'cm' },
  ],
  simpleParams: ['rho', 'epsR', 'r'],
  legend: [
    { color: COL.m, label: 'Charged dielectric sphere (radius R)' },
    { color: COL.e, label: 'Field E at the probe' },
    { color: COL.b, label: 'Potential V(r)' },
    { color: COL.pos, label: 'Free charge ρ throughout the volume' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rcm = clamp(Math.hypot(dx, dy) / PX_PER_CM, 0, 9);
    S.p.r = Math.round(rcm * 10) / 10;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.55;

    // sphere
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.18)'; ctx.shadowBlur = 20;
    circle(ctx, CX, CY, d.RPx, { fill: 'rgba(219,39,119,.09)', color: COL.m, width: 2.4 });
    ctx.restore();
    dashedCircle(ctx, CX, CY, d.RPx * 0.5, 'rgba(147,161,184,.35)');
    // free charge symbols inside
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU * 2.4, rr = d.RPx * (0.2 + 0.72 * ((i * 37) % 11) / 11);
      dot(ctx, CX + Math.cos(a) * rr, CY + Math.sin(a) * rr, 2.6, COL.pos, { alpha: 0.55 });
    }
    text(ctx, `R = ${fmt(p.R, 3)} cm`, CX, CY + d.RPx + 20, { size: 11.5, weight: 800, color: COL.m, align: 'center' });

    // probe
    const rPx = d.rPx;
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.28)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    if (d.E > 1e-6) {
      const len = clamp(18 + 34 * Math.log10(1 + d.Ekv / 3), 20, 92);
      arrow(ctx, pxp, pyp, pxp + Math.cos(ang) * len, pyp + Math.sin(ang) * len, { color: COL.e, width: 2.8, head: 9 });
    }
    probe(ctx, pxp, pyp, 'P', COL.e, 7);
    const labLeft = pxp > CX + 110;      // keep the probe label clear of the V(r) panel on the right
    text(ctx, `r = ${fmt(p.r, 3)} cm`, labLeft ? pxp - 12 : pxp + 12, pyp + 16, { size: 11.5, weight: 800, color: COL.ink2, align: labLeft ? 'right' : 'left', bg: 'rgba(255,255,255,.88)' });

    // potential ladder: V(R) vs V(0) and the vacuum reference
    const px0 = 14, py0 = 12, pw = 232, ph = 124;
    panel(ctx, px0, py0, pw, ph);
    text(ctx, 'Potential ladder', px0 + 12, py0 + 18, { size: 11.5, weight: 800, color: COL.ink2 });
    const rows = [
      ['V(R) = ρR²/(3ε₀)', d.VR, COL.m],
      ['V(0) = ρR²/(3ε₀)(1 + 1/(2ε_r))', d.V0V, COL.b],
      ['vacuum ρR²/(2ε₀)', d.Vvac, COL.muted],
    ];
    const vmax = Math.max(d.Vvac, d.V0V, d.VR, 1);
    rows.forEach(([lab, val, col], i) => {
      const y = py0 + 44 + i * 28;
      text(ctx, lab, px0 + 12, y - 8, { size: 10, weight: 700, color: col });
      ctx.save(); ctx.fillStyle = '#eef3fb'; ctx.beginPath(); ctx.roundRect(px0 + 12, y + 1, pw - 96, 9, 4); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(px0 + 12, y + 1, Math.max(3, (pw - 96) * val / vmax), 9, 4); ctx.fill(); ctx.restore();
      text(ctx, `${fmt(val, 4)} V`, px0 + pw - 10, y + 5, { size: 10, weight: 800, color: col, align: 'right' });
    });

    // readout panel
    panel(ctx, 16, H - 104, 300, 92);
    text(ctx, d.region === 'inside' ? 'Inside the dielectric (r < R)' : 'Outside the sphere (r > R)', 28, H - 86, { size: 11.5, weight: 800, color: d.region === 'inside' ? COL.m : COL.muted });
    text(ctx, `E(r) = ${fmt(d.Ekv, 3)} kV/m,   V(r) = ${fmt(d.V, 3)} V`, 28, H - 66, { size: 12, weight: 800, color: COL.e });
    text(ctx, `D(r) = ${fmt(d.Dmu, 3)} µC/m²`, 28, H - 47, { size: 11.5, weight: 700, color: COL.v });
    note(ctx, 'ε_r > 1 lowers E inside, so V(0) lies above V(R)', 28, H - 30, { size: 10, color: COL.muted });
    note(ctx, 'and below the vacuum value (+ 1/(2ε_r) term).', 28, H - 15, { size: 10, color: COL.muted });

    // V(r) profile: dielectric (solid) vs vacuum (dashed); continuous at r = R with a kink in slope
    const cp = { x: 524, y: 16, w: 222, h: 300 };
    panel(ctx, cp.x, cp.y, cp.w, cp.h);
    text(ctx, 'V(r) from centre to far field', cp.x + 12, cp.y + 18, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, 'continuous at r = R; dashed: vacuum', cp.x + 12, cp.y + 34, { size: 10, weight: 600, color: COL.muted });
    const gx0 = cp.x + 28, gx1 = cp.x + cp.w - 18, gy0 = cp.y + 54, gy1 = cp.y + 234;
    const vTop = Math.max(d.Vvac, d.V0V) * 1.08;
    const Xr = (r) => gx0 + (r / 9) * (gx1 - gx0);
    const Yv = (v) => gy1 - (v / vTop) * (gy1 - gy0);
    line(ctx, gx0, gy0, gx0, gy1, { color: COL.faint, width: 1.2 });
    line(ctx, gx0, gy1, gx1, gy1, { color: COL.faint, width: 1.2 });
    line(ctx, Xr(p.R), gy1, Xr(p.R), Yv(d.VR), { color: COL.m, width: 1.3, dash: [4, 4], alpha: 0.7 });
    text(ctx, 'R', Xr(p.R), gy1 + 12, { size: 10, weight: 800, color: COL.m, align: 'center' });
    text(ctx, '0', gx0, gy1 + 12, { size: 10, color: COL.muted, align: 'center' });
    text(ctx, '9 cm', gx1, gy1 + 12, { size: 10, color: COL.muted, align: 'right' });
    // vacuum reference (ε_r = 1) and the actual dielectric curve
    const vacPts = [], diePts = [];
    for (let i = 0; i <= 90; i++) {
      const rr = 0.02 + (9 - 0.02) * i / 90;
      vacPts.push([Xr(rr), Yv(C3.prob7Potential(d.rhoC, d.R, 1, rr * 0.01))]);
      diePts.push([Xr(rr), Yv(C3.prob7Potential(d.rhoC, d.R, p.epsR, rr * 0.01))]);
    }
    polyline(ctx, vacPts, { color: COL.faint, width: 1.6, dash: [5, 4] });
    polyline(ctx, diePts, { color: COL.b, width: 2.6 });
    // reference labels V(0) and V(R) on the plot
    const dotV = Yv(d.V), near0 = Xr(p.r) < gx0 + 26 && Math.abs(dotV - Yv(d.V0V)) < 16;
    text(ctx, 'V(0)', gx0 + 5, Yv(d.V0V) + (near0 ? 11 : -9), { size: 10, weight: 800, color: COL.b, bg: 'rgba(255,255,255,.8)' });
    text(ctx, 'V(R)', Xr(p.R) - 5, Yv(d.VR) + 13, { size: 10, weight: 800, color: COL.m, align: 'right', bg: 'rgba(255,255,255,.8)' });
    dot(ctx, Xr(p.r), dotV, 4.8, COL.e, { ring: '#ffffff', ringW: 1.6 });
    // legend
    line(ctx, cp.x + 14, cp.y + 264, cp.x + 34, cp.y + 264, { color: COL.b, width: 2.6 });
    text(ctx, `dielectric, ε_r = ${fmt(p.epsR, 3)}`, cp.x + 40, cp.y + 264, { size: 10, weight: 700, color: COL.ink2 });
    line(ctx, cp.x + 14, cp.y + 282, cp.x + 34, cp.y + 282, { color: COL.faint, width: 1.6, dash: [5, 4] });
    text(ctx, 'vacuum, ε_r = 1', cp.x + 40, cp.y + 282, { size: 10, weight: 700, color: COL.muted });
    void dot; void FONT; void TAU; void line; void note;
  },
  readouts(p, d) {
    return [
      { label: 'Potential at the probe V(r)', value: fmt(d.V, 4), unit: 'V', color: COL.b },
      { label: 'Central potential V(0)', value: fmt(d.V0, 4), unit: 'kV', color: COL.b },
      { label: 'Field at the probe E(r)', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
      { label: 'Potential at the surface V(R)', value: fmt(d.VR, 4), unit: 'V', color: COL.m },
    ];
  },
  equations: (p, d) => [
    { tag: 'D and E inside the sphere (r < R)', tex: String.raw`D=\frac{\rho r}{3},\qquad E=\frac{\rho r}{3\epso\eps_r}=${texNum(d.E, 3)}\ \text{V/m}` },
    { tag: 'D and E outside the sphere (r > R)', tex: String.raw`D=\frac{\rho R^3}{3r^2},\qquad E=\frac{\rho R^3}{3\epso r^2}` },
    { tag: 'Potential at the centre, integrating E from infinity', tex: String.raw`V(0)=\int_R^\infty E\,dr+\int_0^R E\,dr=\frac{\rho R^2}{3\epso}\left(1+\frac{1}{2\eps_r}\right)=${texNum(d.V0V, 4)}\ \text{V}` },
    { tag: 'With the chosen values', tex: String.raw`V(R)=\frac{\rho R^2}{3\epso}=${texNum(d.VR, 4)}\ \text{V},\qquad V(r)=${texNum(d.V, 4)}\ \text{V}` },
  ],
  presets: [
    { label: 'ρ = 20 µC/m³, ε_r = 3, probe r = 2.5 cm, R = 5 cm', params: { rho: 20, epsR: 3, r: 2.5, R: 5 } },
    { label: 'No dielectric (ε_r = 1): V(0) = ρR²/(2ε₀)', params: { rho: 20, epsR: 1, r: 2.5, R: 5 } },
    { label: 'Probe outside the sphere (r = 7 cm)', params: { rho: 20, epsR: 3, r: 7, R: 5 } },
    { label: 'At the centre (r = 0)', params: { rho: 20, epsR: 3, r: 0, R: 5 } },
    { label: 'Stronger dielectric (ε_r = 8), smaller sphere R = 3 cm', params: { rho: 30, epsR: 8, r: 1.5, R: 3 } },
  ],
  steps: [
    { title: 'Find D inside the sphere', params: { rho: 20, epsR: 3, r: 2.5, R: 5 }, text: 'A Gaussian sphere of radius \\(r\\lt R\\) encloses free charge \\(Q_{f,\\text{encl}}=\\rho\\tfrac43\\pi r^3\\). Gauss’s law for \\(\\vD\\) gives \\(D\\,4\\pi r^2=\\rho\\tfrac43\\pi r^3\\), so \\(D=\\rho r/3\\), pointing radially outward.' },
    { title: 'E inside is reduced by ε_r', params: { rho: 20, epsR: 3, r: 2.5, R: 5 }, text: 'Inside the dielectric \\(E=D/(\\varepsilon_0\\varepsilon_r)=\\rho r/(3\\varepsilon_0\\varepsilon_r)\\): it grows linearly with \\(r\\) and is \\(\\varepsilon_r\\) times smaller than the vacuum value.' },
    { title: 'Outside it looks like a point charge', params: { rho: 20, epsR: 3, r: 7, R: 5 }, text: 'Outside, the Gaussian surface encloses the whole free charge \\(\\rho\\tfrac43\\pi R^3\\), so \\(D=\\rho R^3/(3r^2)\\) and \\(E=D/\\varepsilon_0\\). There is no dielectric outside, so the field falls as \\(1/r^2\\) just like a point charge.' },
    { title: 'Build the potential at the centre', params: { rho: 20, epsR: 3, r: 0, R: 5 }, text: 'Integrate \\(E\\) from infinity: \\(V(R)=\\rho R^2/(3\\varepsilon_0)\\), and the extra rise from \\(R\\) to \\(0\\) is \\(\\int_0^R \\rho r/(3\\varepsilon_0\\varepsilon_r)\\,dr=\\rho R^2/(6\\varepsilon_0\\varepsilon_r)\\). Adding gives \\(V(0)=\\frac{\\rho R^2}{3\\varepsilon_0}\\left(1+\\frac{1}{2\\varepsilon_r}\\right)\\) — the sign is plus.' },
    { title: 'Check the limits', params: { rho: 20, epsR: 1, r: 0, R: 5 }, text: 'With \\(\\varepsilon_r=1\\) the formula gives \\(\\rho R^2/(2\\varepsilon_0)\\), the ordinary vacuum result. With \\(\\varepsilon_r\\to\\infty\\) it tends to \\(V(R)=\\rho R^2/(3\\varepsilon_0)\\). So the dielectric value always sits between those two — never below \\(V(R)\\), which confirms the plus sign.' },
  ],
};