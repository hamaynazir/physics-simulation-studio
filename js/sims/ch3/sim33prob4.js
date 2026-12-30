// Problem 4 (§3.3) — long straight wire with a line charge λ inside a dielectric sheath (rubber) of radius a.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { probe, charge as chargeMark, note } from './_shared.js';

const CX = 460, CY = 252;
const PX_PER_MM = 62; // sheath + arrows stay clear of the top-left panel and canvas edges

const derive = (p) => {
  const lambda = p.lambda * 1e-9;   // nC/m → C/m
  const a = p.a * 1e-3;             // mm → m
  const r = p.r * 1e-3;
  const D = C3.prob4D(lambda, r);
  const E = C3.prob4E(lambda, r, a, p.epsR);
  const sigmaB = C3.prob4BoundSurface(lambda, a, p.epsR); // C/m²
  const lambdaB = C3.prob4BoundLine(lambda, p.epsR);      // C/m
  return {
    lambda, a, r, D, Dmu: D * 1e6, E, Ekv: E * 1e-3, sigmaB: sigmaB * 1e6, lambdaB: lambdaB * 1e9,
    inside: r < a, rPx: r * 1000 * PX_PER_MM, aPx: a * 1000 * PX_PER_MM,
  };
};

export default {
  id: 'sim33prob4', title: 'Problem 4 · An insulated wire in a dielectric sheath', kicker: 'Worked problem · §3.3',
  sub: 'A long straight wire carries a uniform line charge λ and is surrounded by rubber of dielectric constant ε_r out to radius a. By cylindrical symmetry and Gauss’s law for D, D = λ/(2πr) everywhere. Inside the rubber E = D/(ε₀ε_r); outside it E = D/ε₀. Drag the probe to move it across the sheath.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe across the rubber sheath and outside it',
  params: [
    { key: 'lambda', label: 'Line charge <span class="sym">λ</span>', min: 1, max: 50, step: 1, value: 10, unit: 'nC/m' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span> (rubber)', min: 1.5, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0.2, max: 2.5, step: 0.05, value: 1.6, unit: 'mm' },
    { key: 'a', label: 'Rubber radius <span class="sym">a</span>', min: 0.5, max: 1.5, step: 0.05, value: 1.0, unit: 'mm' },
  ],
  simpleParams: ['lambda', 'epsR', 'r'],
  legend: [
    { color: COL.v, label: 'Displacement D = λ/(2πr)' },
    { color: COL.e, label: 'Field E (reduced inside rubber)' },
    { color: COL.pos, label: 'Free line charge +λ on the wire' },
    { color: COL.neg, label: 'Bound charge on the rubber' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rmm = clamp(Math.hypot(dx, dy) / PX_PER_MM, 0.2, 2.5);
    S.p.r = Math.round(rmm * 20) / 20;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.55;

    // rubber sheath
    ctx.save(); ctx.shadowColor = 'rgba(13,27,54,.18)'; ctx.shadowBlur = 14;
    circle(ctx, CX, CY, d.aPx, { fill: 'rgba(60,72,96,.16)', color: '#4b5a78', width: 2.4 });
    ctx.restore();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU;
      dot(ctx, CX + Math.cos(a) * (d.aPx - 1), CY + Math.sin(a) * (d.aPx - 1), 3.2, COL.pos, { alpha: 0.55 + 0.35 * clamp(p.lambda / 50 + 0.3, 0, 1) });
    }
    // wire cross-section
    dot(ctx, CX, CY, Math.max(5, 0.11 * PX_PER_MM), COL.ink2, { ring: '#fff', ringW: 1.6 });
    text(ctx, '+λ', CX - 14, CY + 20, { size: 12, weight: 800, color: COL.pos, bg: 'rgba(255,255,255,.86)' });
    text(ctx, 'wire', CX + 18, CY - 4, { size: 11, weight: 700, color: COL.ink2, bg: 'rgba(255,255,255,.8)' });

    // region labels
    text(ctx, 'rubber (ε_r)', CX, CY + d.aPx + 20, { size: 11.5, weight: 800, color: '#3c4a68', align: 'center' });
    text(ctx, 'air / vacuum', CX, CY - d.aPx - 20, { size: 11, weight: 700, color: COL.muted, align: 'center' });

    // Gaussian circle through the probe
    const rPx = d.rPx;
    ctx.save(); ctx.strokeStyle = 'rgba(37,99,235,.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(CX, CY, rPx, 0, TAU); ctx.stroke(); ctx.restore();
    // D and E arrows around the Gaussian circle
    const nArr = 12;
    for (let i = 0; i < nArr; i++) {
      const a = (i / nArr) * TAU + 0.25;
      const lenD = clamp(8 + 38 * Math.sqrt(0.5 / Math.max(0.25, p.r)), 6, 54);
      const lenE = lenD / (d.inside ? p.epsR : 1);
      arrow(ctx, CX + Math.cos(a) * rPx, CY + Math.sin(a) * rPx, CX + Math.cos(a) * (rPx + lenD), CY + Math.sin(a) * (rPx + lenD), { color: COL.v, width: 1.9, head: 6, alpha: 0.8 });
      arrow(ctx, CX + Math.cos(a) * rPx, CY + Math.sin(a) * rPx, CX + Math.cos(a) * (rPx + lenE), CY + Math.sin(a) * (rPx + lenE), { color: COL.e, width: 2.4, head: 7.5, alpha: 0.95 });
    }
    // probe
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    probe(ctx, pxp, pyp, 'P', COL.e, 7);
    text(ctx, `r = ${fmt(p.r, 3)} mm`, pxp + 14, pyp - 18, { size: 11.5, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.88)' });

    // panel
    panel(ctx, 16, 16, 316, 104);
    text(ctx, d.inside ? `r < a: inside the rubber` : `r > a: outside the rubber`, 28, 36, { size: 12, weight: 800, color: d.inside ? '#3c4a68' : COL.muted });
    text(ctx, `D = λ/(2πr) = ${fmt(d.Dmu, 3)} µC/m²`, 28, 58, { size: 12, weight: 800, color: COL.v });
    text(ctx, `E = D/(ε₀${d.inside ? 'ε_r' : ''}) = ${fmt(d.Ekv, 3)} kV/m`, 28, 79, { size: 12, weight: 800, color: COL.e });
    text(ctx, `bound charge: σ_b(a) = ${fmt(d.sigmaB, 3)} µC/m²,  λ_b = ${fmt(d.lambdaB, 3)} nC/m`, 28, 101, { size: 10.5, weight: 600, color: COL.pos });
    note(ctx, 'D is continuous at r = a (no free surface charge there); E jumps by ε_r.', 28, H - 24, { size: 10, color: COL.muted });
    void chargeMark; void FONT; void line;
  },
  readouts(p, d) {
    return [
      { label: 'Electric field E at the probe', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
      { label: 'Displacement D = λ/(2πr)', value: fmt(d.Dmu, 3), unit: 'µC/m²', color: COL.v },
      { label: 'Bound surface charge on the rubber σ_b(a)', value: fmt(d.sigmaB, 3), unit: 'µC/m²', color: COL.pos },
      { label: 'Bound line charge on the axis λ_b = −χ_eλ/ε_r', value: fmt(d.lambdaB, 3), unit: 'nC/m', color: COL.neg },
    ];
  },
  equations: (p, d) => [
    { tag: 'Gauss’s law for D on a coaxial cylinder of radius r', tex: String.raw`D(2\pi r l)=Q_{f,\text{encl}}=\lambda l\quad\Longrightarrow\quad D=\frac{\lambda}{2\pi r}=\frac{${texNum(d.lambda, 3)}}{2\pi(${texNum(d.r, 3)})}=${texNum(d.D, 3)}\ \text{C/m}^2` },
    { tag: 'Field inside and outside the rubber', tex: String.raw`r<a:\ E=\frac{D}{\epso\eps_r};\qquad r>a:\ E=\frac{D}{\epso}\quad\Rightarrow\quad E(r)=${texNum(d.E, 3)}\ \text{V/m}` },
    { tag: 'Bound charges of the rubber sheath', tex: String.raw`\sigma_b(a)=\frac{\chi_e\lambda}{2\pi\eps_r a}=${texNum(d.sigmaB * 1e-6, 3)}\ \text{C/m}^2,\qquad \lambda_b=-\frac{\chi_e\lambda}{\eps_r}=${texNum(d.lambdaB * 1e-9, 3)}\ \text{C/m}` },
    { tag: 'Check: the rubber stays neutral', tex: String.raw`\lambda_b+\lambda_b^{\text{surface}}=-\frac{\chi_e\lambda}{\eps_r}+\frac{\chi_e\lambda}{\eps_r}=0` },
  ],
  presets: [
    { label: 'Textbook setup: λ = 10 nC/m, ε_r = 3, probe outside (r = 1.6 mm)', params: { lambda: 10, epsR: 3, r: 1.6, a: 1.0 } },
    { label: 'Probe inside the rubber (r = 0.6 mm)', params: { lambda: 10, epsR: 3, r: 0.6, a: 1.0 } },
    { label: 'Just outside the surface (r = 1.1 mm)', params: { lambda: 10, epsR: 3, r: 1.1, a: 1.0 } },
    { label: 'Thicker, more polarizable sheath (a = 1.4 mm, ε_r = 6)', params: { lambda: 10, epsR: 6, r: 1.6, a: 1.4 } },
    { label: 'Stronger line charge (λ = 30 nC/m)', params: { lambda: 30, epsR: 3, r: 1.6, a: 1.0 } },
  ],
  steps: [
    { title: 'Use symmetry to get D', params: { lambda: 10, epsR: 3, r: 1.6, a: 1.0 }, text: 'Around the wire take a coaxial cylindrical Gaussian surface of radius \\(r\\) and length \\(l\\). Only free charge counts: \\(Q_{f,\\text{encl}}=\\lambda l\\), so \\(D(2\\pi rl)=\\lambda l\\) and \\(D=\\lambda/(2\\pi r)\\).' },
    { title: 'Inside the rubber the field is weaker', params: { lambda: 10, epsR: 3, r: 0.6, a: 1.0 }, text: 'For \\(r\\lt a\\) the Gaussian surface lies in the dielectric, so \\(E=D/(\\varepsilon_0\\varepsilon_r)\\). Drag the probe inside the sheath: the orange E arrow is \\(\\varepsilon_r\\) times shorter than the blue D arrow.' },
    { title: 'Outside the rubber', params: { lambda: 10, epsR: 3, r: 1.6, a: 1.0 }, text: 'For \\(r>a\\) the field is in air, so \\(E=D/\\varepsilon_0\\). \\(D\\) is unchanged across the sheath boundary because there is no free charge on the rubber surface — but \\(E\\) jumps by the factor \\(\\varepsilon_r\\).' },
    { title: 'Bound charge on the rubber', params: { lambda: 10, epsR: 6, r: 1.6, a: 1.4 }, text: 'Polarization puts positive bound charge \\(\\sigma_b(a)=\\chi_e\\lambda/(2\\pi\\varepsilon_r a)\\) on the outer surface of the rubber. Together with the bound line charge \\(\\lambda_b=-\\chi_e\\lambda/\\varepsilon_r\\) near the axis, the rubber as a whole stays neutral.' },
    { title: 'Change the free charge', params: { lambda: 30, epsR: 3, r: 1.6, a: 1.0 }, text: 'Tripling \\(\\lambda\\) triples \\(D\\), \\(E\\) and both bound charges everywhere. Ratios such as \\(E_{\\text{inside}}/E_{\\text{outside}}=1/\\varepsilon_r\\) at the same radius depend only on the dielectric.' },
  ],
};