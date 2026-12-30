// 2.6 Exploration - Poisson and Laplace: charge curves the potential between plates.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, W, clamp } from './_shared.js';

const V0 = 12;
const derive = (p) => {
  const rho = p.rhoV * 1e-9, d = p.d / 100, xf = p.xf, x = xf * d;
  const Vx = V0 * (1 - xf) + rho * d * d * xf * (1 - xf) / (2 * C2.EPS0);
  const Ex = V0 / d + rho * d * (xf - 0.5) / C2.EPS0;
  const lap = -rho / C2.EPS0;                     // V'' = -rho/eps0
  const bulge = rho * d * d / (8 * C2.EPS0);      // extra V at the midpoint
  const Eleft = V0 / d - rho * d / (2 * C2.EPS0);
  const Eright = V0 / d + rho * d / (2 * C2.EPS0);
  const shape = rho > 1e-18 ? 'concave down: V bulges above the straight line' : rho < -1e-18 ? 'concave up: V sags below the straight line' : 'straight line: Laplace equation, uniform field';
  return { rho, d, xf, x, Vx, Ex, lap, bulge, Eleft, Eright, shape, V: (t) => V0 * (1 - t) + rho * d * d * t * (1 - t) / (2 * C2.EPS0), E: (t) => V0 / d + rho * d * (t - 0.5) / C2.EPS0 };
};

export default defineSim({
  id: 'sim26poisson', title: 'Poisson and Laplace: charge curves the potential',
  kicker: 'Exploration · §2.6',
  sub: 'Between two large plates separated by d, with V = V₀ at x = 0 and V = 0 at x = d, the potential obeys Poisson’s equation d²V/dx² = −ρ/ε₀. With no charge (ρ = 0) this is Laplace’s equation: V is a straight line and E is uniform. A positive space charge makes V concave down — it bulges above the straight line — and tilts the field so it is weaker on the left and stronger on the right.',
  hint: 'Drag the probe horizontally between the plates to sample V(x) and E(x)',
  params: [
    { key: 'rhoV', label: 'Space charge density <span class="sym">ρ</span>', min: -20, max: 20, step: 0.5, value: 2, unit: 'nC/m³' },
    { key: 'd', label: 'Plate separation <span class="sym">d</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'cm' },
    { key: 'xf', label: 'Probe position <span class="sym">x/d</span>', min: 0, max: 1, step: 0.02, value: 0.5 },
  ],
  drag: { x: 'xf' },
  legend: [
    { color: COL.b, label: 'V(x) with space charge (Poisson)' }, { color: COL.muted, label: 'Straight line: no charge (Laplace)' }, { color: COL.e, label: 'Field E = −dV/dx at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const xL = 92, xR = 396, y0 = 398, sc = 15.5;     // y = y0 - V*sc
    // plates
    line(ctx, xL, 70, xL, y0 + 16, { color: COL.pos, width: 4 });
    line(ctx, xR, 70, xR, y0 + 16, { color: COL.neg, width: 4 });
    text(ctx, `V = ${V0} V`, xL - 10, 62, { size: 11, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, 'V = 0', xR + 12, 62, { size: 11, weight: 800, color: COL.neg, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // charge markers between the plates
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const cx0 = xL + 28 + i * ((xR - xL - 56) / 4), cy0 = 96 + j * 26;
      if (Math.abs(p.rhoV) > 0.01) text(ctx, p.rhoV > 0 ? '+' : '−', cx0, cy0, { size: 11, weight: 900, color: p.rhoV > 0 ? COL.pos : COL.neg, align: 'center', alpha: 0.25 + 0.5 * Math.min(1, Math.abs(p.rhoV) / 20) });
    }
    // zero line
    line(ctx, xL - 6, y0, xR + 14, y0, { color: COL.line, width: 1.4 });
    text(ctx, '0 V', xL - 14, y0 + 4, { size: 10, weight: 700, color: COL.muted, align: 'right' });
    line(ctx, xL, y0, xL, 84, { color: COL.line, width: 1.1, dash: [3, 4] });
    text(ctx, 'V', xL - 12, 92, { size: 11.5, weight: 800, color: COL.muted, align: 'right' });
    // straight Laplace line
    line(ctx, xL, y0 - V0 * sc, xR, y0, { color: 'rgba(95,111,141,.7)', width: 1.8, dash: [6, 4] });
    text(ctx, 'ρ = 0 (Laplace)', xL + 40, y0 - V0 * sc - 6, { size: 10, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.85)', bgStroke: false });
    // Poisson curve
    ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const t = i / 120; const X = xL + t * (xR - xL), Y = y0 - d.V(t) * sc; if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
    ctx.stroke(); ctx.restore();
    // probe
    const PX = xL + p.xf * (xR - xL), PY = y0 - d.Vx * sc;
    line(ctx, PX, PY, PX, y0, { color: 'rgba(124,58,237,.45)', width: 1.1, dash: [4, 4] });
    probe(ctx, PX, PY, 'P', COL.e, 7);
    // field arrow at probe: direction of +x if Ex>0, scaled
    const fl = 20 + 34 * Math.min(1, Math.abs(d.Ex) / 500);
    if (Math.abs(d.Ex) > 1e-9) arrow(ctx, PX, PY + 18, PX + Math.sign(d.Ex) * fl, PY + 18, { color: COL.e, width: 3.2, head: 10, glow: 5 });
    text(ctx, 'E', PX + Math.sign(d.Ex) * (fl + 8), PY + 22, { size: 12, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `x = ${fnum(d.x * 100, 3)} cm  (x/d = ${fnum(p.xf, 3)})`, (xL + xR) / 2, y0 + 26, { size: 10.8, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // panel
    const lines = [
      ['Potential at the probe V(x)', `${fnum(d.Vx, 4)} V`, COL.a],
      ['Field at the probe E(x) = −dV/dx', `${fnum(d.Ex, 4)} V/m`, COL.e],
      ['Poisson source term −ρ/ε₀ = d²V/dx²', `${fnum(d.lap, 4)} V/m²`, COL.f],
      ['Bulge at the midpoint ρd²/(8ε₀)', `${fnum(d.bulge, 4)} V`, COL.b],
      ['Field at left plate / right plate', `${fnum(d.Eleft, 4)} / ${fnum(d.Eright, 4)} V/m`, COL.muted],
    ];
    infoPanel(ctx, 432, 22, 312, 'Poisson’s equation between plates', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, d.shape, 432, 172, { size: 10.8, weight: 800, color: p.rhoV > 0 ? COL.f : p.rhoV < 0 ? COL.b : COL.j });
    if (p.rhoV === 0) {
      note(ctx, 'With ρ = 0, V is a straight line and', 432, 198, { size: 10.5, color: COL.ink2 });
      note(ctx, 'E = V₀/d is uniform.', 432, 214, { size: 10.5, color: COL.ink2 });
    } else if (p.rhoV > 0) {
      note(ctx, 'Positive space charge: field lines start on it,', 432, 198, { size: 10.5, color: COL.ink2 });
      note(ctx, 'so E grows rightward.', 432, 214, { size: 10.5, color: COL.ink2 });
    } else {
      note(ctx, 'Negative space charge: field lines end on it,', 432, 198, { size: 10.5, color: COL.ink2 });
      note(ctx, 'so E grows to the left.', 432, 214, { size: 10.5, color: COL.ink2 });
    }
    note(ctx, 'The curvature d²V/dx² = −ρ/ε₀ is constant', 432, 240, { size: 10.5, color: COL.ink2 });
    note(ctx, 'everywhere in the gap.', 432, 256, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Pull the plates apart: the bulge grows as d²,', 432, 282, { size: 10.5, color: COL.ink2 });
    note(ctx, 'so its effect is much larger in a wide gap', 432, 298, { size: 10.5, color: COL.ink2 });
    note(ctx, 'than in a narrow one.', 432, 314, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag P along the gap: the slope of the blue curve is −E(x). Where V is steepest, E is largest.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void circle; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V(x)', fnum(d.Vx, 4), 'V', COL.a),
      ro('Field at the probe E(x) = −dV/dx', fnum(d.Ex, 4), 'V/m', COL.e),
      ro('Laplacian d²V/dx² = −ρ/ε₀', fnum(d.lap, 4), 'V/m²', COL.f),
      ro('Bulge above the zero-charge line at mid-gap', fnum(d.bulge, 4), 'V', COL.b),
      ro('Probe position x', fnum(d.x * 100, 3), 'cm', COL.a),
      ro('Field at the left plate / right plate', `${fnum(d.Eleft, 4)} / ${fnum(d.Eright, 4)}`, 'V/m', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Poisson’s equation; with no charge it reduces to Laplace’s equation', tex: String.raw`\nabla^2 V=\frac{d^2V}{dx^2}=-\frac{\rho}{\varepsilon_0}\qquad\xrightarrow{\ \rho=0\ }\qquad \frac{d^2V}{dx^2}=0` },
    { tag: 'Solution with V(0) = V₀ and V(d) = 0: straight line plus a parabolic bulge', tex: String.raw`V(x)=V_0\left(1-\frac{x}{d}\right)+\frac{\rho}{2\varepsilon_0}\,x(d-x)` },
    { tag: 'Field from the negative slope', tex: String.raw`E_x=-\frac{dV}{dx}=\frac{V_0}{d}+\frac{\rho}{\varepsilon_0}\left(x-\frac{d}{2}\right)` },
    { tag: 'Current values at the probe: x = x/d · d', tex: String.raw`V=${fnum(d.Vx, 4)}\ \text{V},\qquad E_x=${fnum(d.Ex, 4)}\ \text{V/m},\qquad \frac{d^2V}{dx^2}=${fnum(d.lap, 4)}\ \text{V/m}^2` },
    { tag: 'Curvature is constant: the bulge at the midpoint scales as ρd²/(8ε₀)', tex: String.raw`V\!\left(\tfrac{d}{2}\right)-V_0/2=\frac{\rho d^2}{8\varepsilon_0}=${fnum(d.bulge, 4)}\ \text{V}` },
  ],
  presets: [
    { label: 'Positive space charge, probe mid-gap (ρ = 2 nC/m³, d = 4 cm)', params: { rhoV: 2, d: 4, xf: 0.5 } },
    { label: 'Probe near the left plate (x/d = 0.26)', params: { rhoV: 2, d: 4, xf: 0.26 } },
    { label: 'Negative space charge (ρ = −8 nC/m³, d = 4 cm)', params: { rhoV: -8, d: 4, xf: 0.5 } },
    { label: 'No charge: Laplace solution (ρ = 0, d = 4 cm)', params: { rhoV: 0, d: 4, xf: 0.5 } },
    { label: 'Strong charge in a wide gap (ρ = 12 nC/m³, d = 8 cm, x/d = 0.7)', params: { rhoV: 12, d: 8, xf: 0.7 } },
  ],
  steps: [
    { title: 'Start with no charge: Laplace', params: { rhoV: 0, d: 4, xf: 0.5 }, text: 'With \\(\\rho=0\\) between the plates, Poisson’s equation becomes Laplace’s equation \\(d^2V/dx^2=0\\). The potential is a straight line from \\(V_0=12\\) V at the left plate to \\(0\\) V at the right, and the field \\(E=V_0/d=300\\) V/m is uniform. At mid-gap, \\(V=6\\) V.' },
    { title: 'Add positive space charge', params: { rhoV: 2, d: 4, xf: 0.5 }, text: 'Now \\(\\rho=2\\) nC/m³ fills the gap. Poisson’s equation says \\(d^2V/dx^2=-\\rho/\\varepsilon_0&lt;0\\), so the curve is concave down: it bulges above the straight line. Solving with the same plate voltages gives \\(V(x)=V_0(1-x/d)+\\rho x(d-x)/(2\\varepsilon_0)\\); at mid-gap V is a little more than 6 V.' },
    { title: 'The field is no longer uniform', params: { rhoV: 2, d: 4, xf: 0.26 }, text: 'Differentiate: \\(E_x=V_0/d+(\\rho/\\varepsilon_0)(x-d/2)\\). With positive space charge the field is weaker than 300 V/m on the left half and stronger on the right half: field lines start on the positive charge and point toward the right plate, adding to the field there. Move the probe and watch the slope of V(x) and the length of the orange arrow change together.' },
    { title: 'Reverse the charge', params: { rhoV: -8, d: 4, xf: 0.5 }, text: 'With negative space charge \\(-\\rho/\\varepsilon_0>0\\), so V is concave up and sags below the straight line. Field lines end on the negative charge, which strengthens the field on the left half and weakens it on the right. The curve still passes through \\(V_0\\) and \\(0\\) at the plates.' },
    { title: 'Widen the gap', params: { rhoV: 12, d: 8, xf: 0.7 }, text: 'The curvature \\(-\\rho/\\varepsilon_0\\) does not depend on \\(d\\), but the bulge at the midpoint \\(\\rho d^2/(8\\varepsilon_0)\\) grows as the square of the gap. Doubling \\(d\\) and strengthening \\(\\rho\\) makes the deviation from the straight line large and easy to see; the field at the plates also tilts by \\(\\pm\\rho d/(2\\varepsilon_0)\\).' },
  ],
});