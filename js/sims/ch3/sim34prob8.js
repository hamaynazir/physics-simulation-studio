// Problem 8 (§3.4) — partially filled coaxial cable: vacuum a<r<b, dielectric b<r<c.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { probe, note } from './_shared.js';

const CX = 480, CY = 234, PX_PER_MM = 28, LAM = 1e-9; // 1 nC/m in the cable; scale keeps the outer ring clear of the panel

const derive = (p) => {
  const a = p.a * 1e-3, b = p.b * 1e-3, c = p.c * 1e-3, epsR = p.epsR;
  const r = p.r * 1e-3;
  const Cl = C3.coaxCapPerLength(a, b, c, epsR);          // F/m
  const Cl0 = C3.coaxCapPerLengthVacuum(a, c);
  const V = C3.coaxVoltage(LAM, a, b, c, epsR);           // V for λ = 1 nC/m
  const f = C3.coaxField(LAM, a, b, c, epsR, r);
  const chi = epsR - 1;
  const sb = (rr) => -chi * LAM / (2 * Math.PI * epsR * rr); // bound σ on the dielectric face
  const region = r <= a ? 'copper' : r < b ? 'vacuum' : r < c ? 'dielectric' : 'outside';
  return {
    a, b, c, r, epsR, Cl, Clp: Cl * 1e12, Cl0p: Cl0 * 1e12, V, D: f.D, Dmu: f.D * 1e6, E: f.E, Ekv: f.E * 1e-3,
    sigmaB: sb(b) * 1e6, sigmaC: -sb(c) * 1e6, region,
    aPx: a * 1e3 * PX_PER_MM, bPx: b * 1e3 * PX_PER_MM, cPx: c * 1e3 * PX_PER_MM, rPx: r * 1e3 * PX_PER_MM,
  };
};

export default {
  id: 'sim34prob8', title: 'Problem 8 · A partially filled coaxial cable', kicker: 'Worked problem · §3.4',
  sub: 'Inner conductor radius a, outer conductor radius c, with vacuum in a < r < b and a linear dielectric of constant ε_r in b < r < c. D = λ/(2πr) throughout, so E = D/ε₀ in the vacuum gap and E = D/(ε₀ε_r) in the dielectric. Adding the voltages gives C/l = 2πε₀ / [ln(b/a) + (1/ε_r) ln(c/b)]. Drag the probe across the three layers.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe across the copper, vacuum gap, dielectric and outside',
  params: [
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span> (in b < r < c)', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0.5, max: 5.5, step: 0.1, value: 3.0, unit: 'mm' },
    { key: 'a', label: 'Inner conductor radius <span class="sym">a</span>', min: 0.5, max: 1.5, step: 0.05, value: 1, unit: 'mm' },
    { key: 'b', label: 'Dielectric inner radius <span class="sym">b</span>', min: 1.6, max: 3, step: 0.1, value: 2, unit: 'mm' },
    { key: 'c', label: 'Outer conductor radius <span class="sym">c</span>', min: 3.2, max: 6, step: 0.2, value: 4, unit: 'mm' },
  ],
  simpleParams: ['epsR', 'r'],
  legend: [
    { color: COL.ink2, label: 'Copper conductors' },
    { color: COL.b, label: 'Vacuum gap (a < r < b)' },
    { color: COL.m, label: 'Dielectric (b < r < c)' },
    { color: COL.e, label: 'Field E at the probe' },
    { color: COL.v, label: 'Displacement D' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rmm = clamp(Math.hypot(dx, dy) / PX_PER_MM, 0.5, 5.5);
    S.p.r = Math.round(rmm * 10) / 10;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.6;

    // dielectric annulus
    ctx.save();
    ctx.beginPath(); ctx.arc(CX, CY, d.cPx, 0, TAU); ctx.arc(CX, CY, d.bPx, 0, TAU, true); ctx.closePath();
    ctx.fillStyle = 'rgba(219,39,119,.12)'; ctx.fill();
    ctx.strokeStyle = COL.m; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    // vacuum gap annulus
    ctx.save();
    ctx.beginPath(); ctx.arc(CX, CY, d.bPx, 0, TAU); ctx.arc(CX, CY, d.aPx, 0, TAU, true); ctx.closePath();
    ctx.fillStyle = 'rgba(37,99,235,.07)'; ctx.fill();
    ctx.strokeStyle = COL.b; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    // inner conductor & outer conductor ring
    ctx.save(); ctx.shadowColor = 'rgba(13,27,54,.25)'; ctx.shadowBlur = 12;
    circle(ctx, CX, CY, d.aPx, { fill: '#cfd8e8', color: COL.ink2, width: 2.2 });
    ctx.restore();
    ctx.save(); ctx.strokeStyle = '#aab6ca'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(CX, CY, d.cPx, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(CX, CY, d.cPx + 3.5, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(CX, CY, d.cPx - 3.5, 0, TAU); ctx.stroke(); ctx.restore();
    text(ctx, 'copper', CX, CY, { size: 9.5, weight: 800, color: COL.ink2, align: 'center' });
    text(ctx, '+λ', CX, CY + d.aPx + 13, { size: 11, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.85)' });

    // bound charge markers at r = b (−) and r = c (+)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + 0.07;
      dot(ctx, CX + Math.cos(a) * (d.bPx - 1), CY + Math.sin(a) * (d.bPx - 1), 3.2, COL.neg, { alpha: 0.8 });
      dot(ctx, CX + Math.cos(a) * (d.cPx - 3), CY + Math.sin(a) * (d.cPx - 3), 3.2, COL.pos, { alpha: 0.8 });
    }
    const labAng = 0.8;
    text(ctx, 'vacuum', CX + Math.cos(labAng) * (d.aPx + d.bPx) / 2, CY + Math.sin(labAng) * (d.aPx + d.bPx) / 2, { size: 9.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.8)' });
    text(ctx, 'dielectric', CX + Math.cos(-0.75) * (d.bPx + d.cPx) / 2, CY + Math.sin(-0.75) * (d.bPx + d.cPx) / 2, { size: 9.5, weight: 800, color: COL.m, align: 'center', bg: 'rgba(255,255,255,.8)' });

    // probe
    const rPx = d.rPx;
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.3)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    if (d.D > 0) {
      const lenD = clamp(16 + 36 * Math.sqrt(0.35 / Math.max(0.35, p.r)), 14, 70);
      const lenE = lenD / (d.region === 'dielectric' ? p.epsR : 1);
      arrow(ctx, pxp, pyp, pxp + Math.cos(ang) * lenD, pyp + Math.sin(ang) * lenD, { color: COL.v, width: 2.2, head: 7.5 });
      arrow(ctx, pxp, pyp, pxp + Math.cos(ang) * lenE, pyp + Math.sin(ang) * lenE, { color: COL.e, width: 2.8, head: 8.5 });
    }
    probe(ctx, pxp, pyp, 'P', COL.e, 7);
    text(ctx, `r = ${fmt(p.r, 3)} mm`, pxp + 12, pyp - 16, { size: 11.5, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.88)' });

    // panels
    panel(ctx, 16, 16, 322, 112);
    text(ctx, d.region === 'copper' ? 'Inside a copper conductor: E = D = 0' : d.region === 'vacuum' ? 'Vacuum gap (a < r < b): E = D/ε₀' : d.region === 'dielectric' ? 'Dielectric layer (b < r < c): E = D/(ε₀ε_r)' : 'Outside the outer conductor: E = 0', 28, 36, { size: 11.5, weight: 800, color: d.region === 'dielectric' ? COL.m : d.region === 'vacuum' ? COL.b : COL.ink2 });
    text(ctx, `D(r) = λ/(2πr) = ${fmt(d.Dmu, 3)} µC/m²`, 28, 58, { size: 12, weight: 800, color: COL.v });
    text(ctx, `E(r) = ${fmt(d.Ekv, 3)} kV/m`, 28, 80, { size: 12, weight: 800, color: COL.e });
    text(ctx, `C/l = ${fmt(d.Clp, 3)} pF/m  (vacuum would give ${fmt(d.Cl0p, 3)} pF/m)`, 28, 102, { size: 11, weight: 700, color: COL.b });
    text(ctx, `σ_b: ${fmt(d.sigmaB, 3)} µC/m² at r = b,  +${fmt(d.sigmaC, 3)} µC/m² at r = c`, 28, H - 28, { size: 10.5, weight: 700, color: COL.m });
    note(ctx, 'Vacuum in a < r < b, dielectric in b < r < c; C per unit length from the two voltages in series.', W - 24, H - 50, { size: 10, align: 'right', color: COL.muted });
    note(ctx, `for λ = 1 nC/m the voltage between the conductors is ${fmt(d.V, 3)} V`, W - 24, 144, { size: 10, align: 'right', color: COL.muted });
    void dot; void FONT; void TAU; void line; void C3;
  },
  readouts(p, d) {
    return [
      { label: 'Capacitance per unit length C/l', value: fmt(d.Clp, 3), unit: 'pF/m', color: COL.b },
      { label: 'Field at the probe E(r)', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
      { label: 'Displacement at the probe D(r)', value: fmt(d.Dmu, 3), unit: 'µC/m²', color: COL.v },
      { label: 'Voltage between conductors (λ = 1 nC/m)', value: fmt(d.V, 3), unit: 'V', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Displacement and field in the two layers (λ = 1 nC/m)', tex: String.raw`D=\frac{\lambda}{2\pi r};\qquad a<r<b:\ E=\frac{D}{\epso};\qquad b<r<c:\ E=\frac{D}{\epso\eps_r}` },
    { tag: 'Voltage between the conductors', tex: String.raw`V=\int_a^b\frac{\lambda}{2\pi\epso r}\,dr+\int_b^c\frac{\lambda}{2\pi\epso\eps_r r}\,dr=\frac{\lambda}{2\pi\epso}\left[\ln\frac{b}{a}+\frac{1}{\eps_r}\ln\frac{c}{b}\right]=${texNum(d.V, 3)}\ \text{V}` },
    { tag: 'Capacitance per unit length', tex: String.raw`\frac{C}{l}=\frac{\lambda}{V}=\frac{2\pi\epso}{\ln(b/a)+\frac{1}{\eps_r}\ln(c/b)}=${texNum(d.Cl, 3)}\ \text{F/m}` },
    { tag: 'With the chosen radii', tex: String.raw`a=${texNum(d.a, 3)}\ \text{m},\ b=${texNum(d.b, 3)}\ \text{m},\ c=${texNum(d.c, 3)}\ \text{m},\ \eps_r=${texNum(p.epsR, 3)}\ \Rightarrow\ C/l=${texNum(d.Clp, 3)}\ \text{pF/m}` },
  ],
  presets: [
    { label: 'Textbook setup: a = 1, b = 2, c = 4 mm, ε_r = 3, probe r = 3 mm', params: { epsR: 3, r: 3, a: 1, b: 2, c: 4 } },
    { label: 'Probe in the vacuum gap (r = 1.5 mm)', params: { epsR: 3, r: 1.5, a: 1, b: 2, c: 4 } },
    { label: 'No dielectric (ε_r = 1): fully vacuum coax', params: { epsR: 1, r: 3, a: 1, b: 2, c: 4 } },
    { label: 'Thicker dielectric layer (b = 1.6 mm, c = 6 mm)', params: { epsR: 4, r: 3, a: 1, b: 1.6, c: 6 } },
    { label: 'Probe on the inner conductor (r = 1 mm): E = 0', params: { epsR: 3, r: 1, a: 1, b: 2, c: 4 } },
  ],
  steps: [
    { title: 'D from symmetry', params: { epsR: 3, r: 3, a: 1, b: 2, c: 4 }, text: 'Between the conductors a cylindrical Gaussian surface of radius \\(r\\) encloses \\(\\lambda l\\) of free charge on the inner conductor, so \\(D(2\\pi rl)=\\lambda l\\) and \\(D=\\lambda/(2\\pi r)\\) in both layers.' },
    { title: 'Vacuum gap', params: { epsR: 3, r: 1.5, a: 1, b: 2, c: 4 }, text: 'For \\(a\\lt r\\lt b\\) the field is in vacuum, so \\(E=D/\\varepsilon_0=\\lambda/(2\\pi\\varepsilon_0r)\\). The voltage across the gap is \\(V_{ab}=\\frac{\\lambda}{2\\pi\\varepsilon_0}\\ln(b/a)\\).' },
    { title: 'Dielectric layer', params: { epsR: 3, r: 3, a: 1, b: 2, c: 4 }, text: 'For \\(b\\lt r\\lt c\\) the field is in the dielectric, so \\(E=D/(\\varepsilon_0\\varepsilon_r)=\\lambda/(2\\pi\\varepsilon_0\\varepsilon_rr)\\). The voltage across this layer is \\(V_{bc}=\\frac{\\lambda}{2\\pi\\varepsilon_0\\varepsilon_r}\\ln(c/b)\\) — smaller by \\(\\varepsilon_r\\).' },
    { title: 'Add the two voltages', params: { epsR: 3, r: 3, a: 1, b: 2, c: 4 }, text: 'The layers are in series: \\(V=V_{ab}+V_{bc}=\\frac{\\lambda}{2\\pi\\varepsilon_0}\\left[\\ln\\frac{b}{a}+\\frac{1}{\\varepsilon_r}\\ln\\frac{c}{b}\\right]\\). Dividing \\(\\lambda\\) by \\(V\\) gives \\(C/l=\\frac{2\\pi\\varepsilon_0}{\\ln(b/a)+\\frac{1}{\\varepsilon_r}\\ln(c/b)}\\).' },
    { title: 'Compare with vacuum everywhere', params: { epsR: 1, r: 3, a: 1, b: 2, c: 4 }, text: 'Setting \\(\\varepsilon_r=1\\) gives the ordinary coax \\(C/l=2\\pi\\varepsilon_0/\\ln(c/a)\\). With \\(\\varepsilon_r=3\\) the capacitance per length rises from about 40 pF/m to about 60 pF/m, and the field in the dielectric layer is three times weaker than in the vacuum gap at the same \\(r\\).' },
  ],
};