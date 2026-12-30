// §3.3 — Gauss's law for D: ∮D·da = Q_f,encl; D is fixed by free charge alone.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import { probe, charge as chargeMark, note, dashedCircle } from './_shared.js';

const CX = 380, CY = 222;
const PX_PER_CM = 17; // max Gaussian circle (8 cm) stays clear of the bottom panel
const A_CM = 2;           // radius of the charged sphere / shell, cm
const EPS0 = 8.8541878128e-12;

const derive = (p) => {
  const Q = p.Qn * 1e-9;
  const r = p.r * 0.01;
  const a = A_CM * 0.01;
  let Qenc;
  if (p.mode === 'point') Qenc = Q;
  else if (p.mode === 'sphere') Qenc = r < a ? Q * (r / a) ** 3 : Q;
  else Qenc = r < a ? 0 : Q;
  const D = Qenc / (4 * Math.PI * r * r);
  const E = D / (EPS0 * p.epsR);
  return { Q, r, a, Qenc, D, Dmu: D * 1e6, E, Ekv: E * 1e-3, E0kv: (D / EPS0) * 1e-3, rPx: r * 100 * PX_PER_CM };
};

export default {
  id: 'sim33gaussD', title: 'Gauss’s law for D · free charge is the only source', kicker: 'Exploration · §3.3',
  sub: 'For a Gaussian surface inside a dielectric, ∮D·da = Q_f,encl: the displacement field D is fixed by the free charge enclosed and is unaffected by the medium. The electric field is weaker where the dielectric sits: E = D/(ε₀ε_r). Drag the Gaussian surface to change its radius.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the Gaussian surface to change its radius r',
  params: [
    { key: 'mode', label: 'Free charge', type: 'seg', options: [{ value: 'point', label: 'Point charge' }, { value: 'sphere', label: 'Solid sphere' }, { value: 'shell', label: 'Thin shell' }], value: 'point' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 0.5, max: 8, step: 0.1, value: 3, unit: 'cm' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span> (fills all space)', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'Qn', label: 'Free charge <span class="sym">Q_f</span>', min: 1, max: 20, step: 1, value: 8, unit: 'nC' },
  ],
  simpleParams: ['mode', 'r'],
  legend: [
    { color: COL.v, label: 'Displacement D (set by free charge)' },
    { color: COL.e, label: 'Field E = D/(ε₀ε_r)' },
    { color: COL.pos, label: 'Free charge' },
    { color: COL.b, label: 'Gaussian surface' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rcm = clamp(Math.hypot(dx, dy) / PX_PER_CM, 0.5, 8);
    S.p.r = Math.round(rcm * 10) / 10;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.5;
    const aPx = A_CM * PX_PER_CM;

    // dielectric fills all space: soft tint + label
    ctx.save(); ctx.fillStyle = 'rgba(37,99,235,.045)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(37,99,235,.14)'; ctx.lineWidth = 1; ctx.strokeRect(14, 14, W - 28, H - 28); ctx.restore();
    text(ctx, `dielectric ε_r = ${fmt(p.epsR, 3)} fills all space`, W - 24, 32, { size: 11, weight: 700, color: COL.b, align: 'right', bg: 'rgba(255,255,255,.85)' });

    // free charge object
    if (p.mode === 'point') {
      chargeMark(ctx, CX, CY, true, 11, COL.pos);
      text(ctx, 'Q_f', CX - 20, CY + 24, { size: 11.5, weight: 800, color: COL.pos, bg: 'rgba(255,255,255,.85)' });
    } else if (p.mode === 'sphere') {
      ctx.save(); ctx.shadowColor = 'rgba(225,29,72,.2)'; ctx.shadowBlur = 14;
      circle(ctx, CX, CY, aPx, { fill: 'rgba(225,29,72,.14)', color: COL.pos, width: 2 });
      ctx.restore();
      text(ctx, '+', CX, CY, { size: 20, weight: 800, color: COL.pos, align: 'center', baseline: 'middle' });
      text(ctx, `radius a = ${A_CM} cm`, CX, CY + aPx + 18, { size: 10.5, weight: 700, color: COL.pos, align: 'center' });
    } else {
      ctx.save(); ctx.shadowColor = 'rgba(225,29,72,.2)'; ctx.shadowBlur = 14;
      circle(ctx, CX, CY, aPx, { fill: 'rgba(225,29,72,.06)', color: COL.pos, width: 3.4 });
      ctx.restore();
      text(ctx, `thin shell, radius a = ${A_CM} cm`, CX, CY + aPx + 18, { size: 10.5, weight: 700, color: COL.pos, align: 'center' });
    }

    // Gaussian surface at radius r
    const rPx = d.rPx;
    ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.6; ctx.setLineDash([9, 6]);
    ctx.beginPath(); ctx.arc(CX, CY, rPx, 0, TAU); ctx.stroke(); ctx.restore();
    // outward D arrows around the Gaussian circle (∝ D)
    const dMag = d.Dmu;
    const nArr = 16;
    for (let i = 0; i < nArr; i++) {
      const a = (i / nArr) * TAU + 0.1;
      const len = clamp(10 + 42 * Math.sqrt(dMag / 2.5), 8, 62) * (dMag > 1e-9 ? 1 : 0);
      if (len <= 0) continue;
      arrow(ctx, CX + Math.cos(a) * rPx, CY + Math.sin(a) * rPx, CX + Math.cos(a) * (rPx + len), CY + Math.sin(a) * (rPx + len), { color: COL.v, width: 2, head: 6.5, alpha: 0.9 });
    }
    // probe on the Gaussian surface with E arrow (shorter by ε_r)
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    probe(ctx, pxp, pyp, 'P', COL.b, 6);
    // keep the E arrow and its label on the canvas when the probe is near an edge
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const edgeRoom = (u, pos, lo, hi) => (u > 1e-6 ? (hi - pos) / u : u < -1e-6 ? (lo - pos) / u : Infinity);
    const eRoom = Math.min(edgeRoom(ux, pxp, 16, W - 16), edgeRoom(uy, pyp, 16, H - 16));
    const eLen = Math.max(4, Math.min(clamp(12 + 34 * Math.sqrt(d.Ekv / 15), 8, 60), eRoom - 26));
    if (d.Dmu > 1e-9) {
      arrow(ctx, pxp + ux * 8, pyp + uy * 8, pxp + ux * (8 + eLen), pyp + uy * (8 + eLen), { color: COL.e, width: 2.6, head: 8.5 });
      text(ctx, 'E', pxp + ux * (16 + eLen), pyp + uy * (16 + eLen), { size: 12.5, weight: 800, color: COL.e, align: 'center', bg: 'rgba(255,255,255,.85)' });
    }

    // key equation panel
    panel(ctx, 16, H - 108, 348, 92);
    text(ctx, 'Gauss’s law for D', 28, H - 88, { size: 11.5, weight: 800, color: COL.ink2 });
    text(ctx, `∮D·da = Q_f,encl = ${fmt(d.Qenc * 1e9, 3)} nC`, 28, H - 66, { size: 12.5, weight: 800, color: COL.v });
    text(ctx, `D = Q_f,encl/(4πr²) = ${fmt(d.Dmu, 3)} µC/m²`, 28, H - 46, { size: 11.5, weight: 700, color: COL.v });
    text(ctx, `E = D/(ε₀ε_r) = ${fmt(d.Ekv, 3)} kV/m  (vacuum would give ${fmt(d.E0kv, 3)} kV/m)`, 28, H - 26, { size: 10.5, weight: 600, color: COL.e });
    note(ctx, 'the free charge inside the Gaussian surface is the only source of D', W - 24, H - 76, { size: 10, align: 'right', color: COL.muted });
    void dot; void FONT; void line; void dashedCircle;
  },
  readouts(p, d) {
    return [
      { label: 'Displacement D = Q_f,encl/(4πr²)', value: fmt(d.Dmu, 3), unit: 'µC/m²', color: COL.v },
      { label: 'Electric field E = D/(ε₀ε_r)', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
      { label: 'Free charge enclosed Q_f,encl', value: fmt(d.Qenc * 1e9, 3), unit: 'nC', color: COL.pos },
      { label: 'Field without the dielectric D/ε₀', value: fmt(d.E0kv, 3), unit: 'kV/m', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Gauss’s law for the displacement field', tex: String.raw`\oint\vD\cdot d\mathbf a=Q_{f,\text{encl}}\quad\Longrightarrow\quad D=\frac{Q_{f,\text{encl}}}{4\pi r^2}` },
    { tag: 'With the chosen Gaussian radius', tex: String.raw`Q_{f,\text{encl}}=${texNum(d.Qenc, 3)}\ \text{C},\qquad D=\frac{${texNum(d.Qenc, 3)}}{4\pi(${texNum(d.r, 3)})^2}=${texNum(d.D, 3)}\ \text{C/m}^2` },
    { tag: 'The field inside the dielectric', tex: String.raw`\vE=\frac{\vD}{\epso\eps_r}=\frac{D}{\epso\eps_r}=${texNum(d.E, 3)}\ \text{V/m}` },
    { tag: 'Linear dielectric filling all space', tex: String.raw`\oint\vE\cdot d\mathbf a=\frac{Q_{f,\text{encl}}}{\epso\eps_r},\qquad \eps_r=${texNum(p.epsR, 3)}` },
  ],
  presets: [
    { label: 'Point charge Q_f = 8 nC, Gaussian r = 3 cm', params: { mode: 'point', r: 3, epsR: 3, Qn: 8 } },
    { label: 'Solid sphere, Gaussian surface inside the charge (r = 1 cm)', params: { mode: 'sphere', r: 1, epsR: 3, Qn: 8 } },
    { label: 'Thin shell, Gaussian surface inside the shell (r = 1 cm): Q_f,encl = 0', params: { mode: 'shell', r: 1, epsR: 3, Qn: 8 } },
    { label: 'Thin shell, Gaussian surface outside (r = 5 cm)', params: { mode: 'shell', r: 5, epsR: 3, Qn: 8 } },
    { label: 'No dielectric (ε_r = 1), point charge at r = 3 cm', params: { mode: 'point', r: 3, epsR: 1, Qn: 8 } },
  ],
  steps: [
    { title: 'Pick a Gaussian surface', params: { mode: 'point', r: 3, epsR: 3, Qn: 8 }, text: 'Around the free point charge, a sphere of radius \\(r\\) encloses \\(Q_{f,\\text{encl}}=8\\) nC. Gauss’s law for \\(\\vD\\) says \\(\\oint\\vD\\cdot d\\mathbf a=Q_{f,\\text{encl}}\\), so \\(D=Q_f/(4\\pi r^2)\\) — the dielectric does not appear.' },
    { title: 'The medium only changes E', params: { mode: 'point', r: 3, epsR: 3, Qn: 8 }, text: 'Inside the dielectric \\(\\vE=\\vD/(\\varepsilon_0\\varepsilon_r)\\). With \\(\\varepsilon_r=3\\) the field is one third of the vacuum value, while \\(D\\) stays exactly the same. Set \\(\\varepsilon_r=1\\) to recover vacuum.' },
    { title: 'Enclose a solid charged sphere', params: { mode: 'sphere', r: 1, epsR: 3, Qn: 8 }, text: 'Inside a uniformly charged sphere of radius 2 cm, only the charge within \\(r\\) counts: \\(Q_{f,\\text{encl}}=Q(r/a)^3\\). So \\(D=Qr/(4\\pi a^3)\\) grows linearly from zero at the centre.' },
    { title: 'Inside a thin charged shell', params: { mode: 'shell', r: 1, epsR: 3, Qn: 8 }, text: 'A thin shell with free charge on its surface encloses no free charge for \\(r\\lt a\\), so \\(Q_{f,\\text{encl}}=0\\) and therefore \\(D=0\\) and \\(E=0\\) inside.' },
    { title: 'Move the Gaussian surface outside', params: { mode: 'shell', r: 5, epsR: 3, Qn: 8 }, text: 'Outside the shell all the free charge is enclosed again: \\(D=Q_f/(4\\pi r^2)\\), the same as for a point charge. The arrows point outward and shrink as \\(1/r^2\\).' },
  ],
};