// Problem 16 (§4.13) — A = −(ρ²/4) ẑ  ⇒  B = (ρ/2) φ̂ ; flux through the surface φ = π/2,
// ρ1 ≤ ρ ≤ ρ2, 0 ≤ z ≤ Z:  Φ = ¼(ρ2² − ρ1²)(z2 − z1).  Default: 1, 2, 5 → 3.75 Wb.
import { COL, bg, text, arrow, dot, FONT, panel, clamp } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { defaultOrbit, projector, arrow3, line3, label3 } from '../core/orbit.js';
import { fluxProblem16, MU0 } from '../core/physics.js';

export default {
  id: 'sim416flux', title: 'Problem 16 · Flux from a vector potential', kicker: 'Worked problem · §4.13',
  sub: 'A = −(ρ²/4) ẑ is a vector potential pointing down the z-axis. Its curl B = (ρ/2) φ̂ crosses the half-plane φ = π/2 perpendicularly. Summing B over that surface gives Φ = ¼(ρ₂² − ρ₁²)Z — and Stokes’ theorem says the same number is the line integral of A around the boundary.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.9, 0.42, 1), hint: 'Drag to rotate the 3-D view  ·  orange frame: boundary loop for Stokes’ theorem',
  params: [
    { key: 'rho1', label: 'Inner radius <span class="sym">ρ₁</span>', min: 0.5, max: 1.5, step: 0.1, value: 1.0, unit: 'm' },
    { key: 'rho2', label: 'Outer radius <span class="sym">ρ₂</span>', min: 1.5, max: 3.5, step: 0.1, value: 2.0, unit: 'm' },
    { key: 'Z', label: 'Height <span class="sym">Z</span>', min: 1, max: 8, step: 0.5, value: 5, unit: 'm' },
  ],
  legend: [
    { color: COL.a, label: 'Surface φ = π/2, ρ₁ ≤ ρ ≤ ρ₂, 0 ≤ z ≤ Z' },
    { color: COL.b, label: 'B = (ρ/2) φ̂ crossing the surface along −x̂' },
    { color: COL.e, label: 'Boundary loop for ∮A·dl (Stokes’ theorem)' },
  ],
  presets: [
    { label: 'Lecture data (ρ₁ = 1, ρ₂ = 2 m, Z = 5 m)', params: { rho1: 1, rho2: 2, Z: 5 } },
    { label: 'Taller surface (Z = 8 m)', params: { rho1: 1, rho2: 2, Z: 8 } },
    { label: 'Wider annulus (ρ₁ = 0.5, ρ₂ = 3.5 m)', params: { rho1: 0.5, rho2: 3.5, Z: 5 } },
    { label: 'Thin strip (ρ₁ = 1.2, ρ₂ = 1.6 m, Z = 3 m)', params: { rho1: 1.2, rho2: 1.6, Z: 3 } },
  ],
  derive(p) {
    const rho1 = p.rho1, rho2 = Math.max(p.rho2, p.rho1), Z = p.Z;
    const Az1 = -rho1 * rho1 / 4, Az2 = -rho2 * rho2 / 4;
    const B1 = rho1 / 2, B2 = rho2 / 2;
    const area = (rho2 - rho1) * Z;
    const flux = fluxProblem16(rho1, rho2, 0, Z);
    // Boundary orientation is right-handed about φ̂ = −x̂, so the loop runs DOWN at ρ₂ and UP at ρ₁:
    //   ∮A·dl = A_z(ρ₁)·Z + A_z(ρ₂)·(−Z) = (A_z(ρ₁) − A_z(ρ₂)) Z = +Φ.
    const stokes = (Az1 - Az2) * Z;
    // numerical 2-D midpoint sum of ∫∫ (ρ/2) dρ dz
    const NR = 160, NZ = 160, dR = (rho2 - rho1) / NR, dZ = Z / NZ;
    let sum = 0;
    for (let i = 0; i < NR; i++) { const r = rho1 + (i + 0.5) * dR; for (let j = 0; j < NZ; j++) sum += (r / 2) * dR * dZ; }
    // guard the degenerate case rho1 = rho2 (zero-area surface): mean = B at the mid-radius, ratios = 1
    const Bmean = area > 1e-9 ? flux / area : (rho1 + rho2) / 4;
    const ratio = flux > 1e-12 ? sum / flux : 1, sRatio = flux > 1e-12 ? stokes / flux : 1;
    return { rho1, rho2, Z, Az1, Az2, B1, B2, area, flux, stokes, sum, Bmean, ratio, sRatio };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const sc = Math.min(leftW * 0.62 / 2.7, H * 0.74 / 7.8);
    const cx = leftW * 0.32, cy = H * 0.88;
    const pr = projector(s.orbit, cx, cy, sc);

    // z-axis
    line3(ctx, pr, [0, 0, 0], [0, 0, 8.4], { color: 'rgba(147,161,184,.7)', width: 1.3, dash: [4, 4] });
    label3(ctx, pr, [0, 0, 8.6], 'z', { size: 12.5, italic: true, family: FONT.serif, color: COL.muted, weight: 700 });

    // quarter-annulus in the xy-plane at z = 0 showing ρ1, ρ2 and φ = π/2
    const arc = (R, z) => { const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; pts.push([R * Math.cos(a), R * Math.sin(a), z]); } return pts; };
    for (const R of [d.rho1, d.rho2]) {
      const pts = arc(R, 0).map((v) => pr.p(v));
      ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.restore();
    }
    // radial ticks at φ = 0 and φ = π/2
    for (const R of [d.rho1, d.rho2]) { line3(ctx, pr, [0, 0, 0], [R, 0, 0], { color: 'rgba(22,163,74,.3)', width: 1.1, dash: [3, 4] }); }
    label3(ctx, pr, [0, d.rho1, 0], 'ρ₁', { dx: -13, dy: 12, size: 12.5, italic: true, family: FONT.serif, color: COL.jDark, weight: 700 });
    label3(ctx, pr, [0, d.rho2, 0], 'ρ₂', { dx: 13, dy: 12, size: 12.5, italic: true, family: FONT.serif, color: COL.jDark, weight: 700 });
    // x-axis stub and φ = π/2 label
    line3(ctx, pr, [0, 0, 0], [3.2, 0, 0], { color: 'rgba(147,161,184,.55)', width: 1.2 });
    label3(ctx, pr, [3.35, 0, 0], 'x', { size: 11.5, italic: true, family: FONT.serif, color: COL.muted });
    label3(ctx, pr, [2.1, 0, 0], 'φ = 0', { size: 10.5, color: COL.muted, dx: 0, dy: 16 });
    label3(ctx, pr, [0, d.rho2 + 0.55, 0], 'φ = π/2', { size: 10.5, color: COL.muted, dx: 8, dy: 4 });

    // ------ the surface φ = π/2 (yz-plane, x = 0) ------
    const quad = [[0, d.rho1, 0], [0, d.rho1, d.Z], [0, d.rho2, d.Z], [0, d.rho2, 0]].map((v) => pr.p(v));
    ctx.save();
    ctx.beginPath(); ctx.moveTo(quad[0][0], quad[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(quad[i][0], quad[i][1]); ctx.closePath();
    const g = ctx.createLinearGradient(quad[0][0], quad[0][1], quad[2][0], quad[2][1]);
    g.addColorStop(0, 'rgba(124,58,237,.10)'); g.addColorStop(1, 'rgba(124,58,237,.26)');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    // B arrows crossing the surface along −x̂; longer where ρ is larger (B = ρ/2)
    const zs = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => f * d.Z);
    const ys = [d.rho1 + 0.16 * (d.rho2 - d.rho1), d.rho1 + 0.5 * (d.rho2 - d.rho1), d.rho1 + 0.84 * (d.rho2 - d.rho1)];
    for (const yv of ys) {
      const L = 0.34 + 0.42 * (yv / 3.5);
      for (const zv of zs) {
        arrow3(ctx, pr, [0, yv, zv], [-L, yv, zv], { color: COL.b, width: 2, head: 7, alpha: 0.92 });
      }
    }
    // boundary loop (Stokes)
    ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(quad[0][0], quad[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(quad[i][0], quad[i][1]); ctx.closePath(); ctx.stroke(); ctx.restore();
    // orientation arrows along the boundary
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) {
      const A = [quad[a][0], quad[a][1]], B = [quad[b][0], quad[b][1]];
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
      arrow(ctx, mx - (dx / L) * 9, my - (dy / L) * 9, mx + (dx / L) * 9, my + (dy / L) * 9, { color: COL.eDark, width: 2.4, head: 8 });
    }
    // normal label at the centre of the surface
    const ctr = [0, (d.rho1 + d.rho2) / 2, d.Z / 2];
    const pc = pr.p(ctr);
    text(ctx, 'φ = π/2 surface', pc[0] + 6, pc[1] + 2, { size: 11, weight: 800, color: COL.aDark, align: 'left', bg: 'rgba(255,255,255,.86)' });
    text(ctx, 'area element da = dρ dz φ̂', pc[0] + 6, pc[1] + 19, { size: 10, weight: 600, color: COL.muted, align: 'left', bg: 'rgba(255,255,255,.8)' });

    // headline
    text(ctx, 'A = −(ρ²/4) ẑ   ⇒   B = ∇×A = (ρ/2) φ̂', 14, 24, { size: 12, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, `Φ = ∫ B·da = ${fmt(d.flux, 4)} Wb`, 14, H - 18, { size: 12.5, weight: 800, color: COL.aDark, bg: 'rgba(255,255,255,.86)' });

    // ---- right panel ----
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'PROBLEM 16 · FLUX FROM A VECTOR POTENTIAL', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 54;
    text(ctx, 'B = ∇×A = −(∂A_z/∂ρ) φ̂ = (ρ/2) φ̂', gx + 12, y, { size: 11.2, weight: 700, color: COL.ink2 }); y += 19;
    text(ctx, `B(ρ₁) = ${fmt(d.B1, 3)} T,   B(ρ₂) = ${fmt(d.B2, 3)} T`, gx + 12, y, { size: 10.8, weight: 600, color: COL.b }); y += 24;
    text(ctx, 'Φ = ∫∫ (ρ/2) dρ dz  (no extra ρ: da = dρ dz φ̂)', gx + 12, y, { size: 11, weight: 700, color: COL.ink2 }); y += 19;
    text(ctx, `= ¼(ρ₂² − ρ₁²) Z = ¼(${fmt(d.rho2 * d.rho2 - d.rho1 * d.rho1, 3)})(${fmt(d.Z, 3)})`, gx + 12, y, { size: 10.8, weight: 600, color: COL.ink2 }); y += 22;
    text(ctx, `Φ = ${fmt(d.flux, 4)} Wb`, gx + 12, y, { size: 15.5, weight: 800, color: COL.a }); y += 24;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, 'CHECKS', gx + 12, y, { size: 10, weight: 800, color: COL.faint }); y += 18;
    const row = (lab, val, col = COL.ink2) => { text(ctx, lab, gx + 12, y, { size: 10.4, weight: 600, color: COL.ink2 }); text(ctx, val, gx + gw - 12, y, { size: 11.3, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' }); y += 20; };
    row('A_z(ρ₁) = −ρ₁²/4', fmt(d.Az1, 3) + ' Wb/m', COL.aDark);
    row('A_z(ρ₂) = −ρ₂²/4', fmt(d.Az2, 3) + ' Wb/m', COL.aDark);
    row('Stokes: ∮A·dl = (A_z(ρ₁)−A_z(ρ₂))Z', fmt(d.stokes, 4) + ' Wb', COL.eDark);
    row('2-D midpoint sum (160×160 cells)', fmt(d.sum, 4) + ' Wb', COL.teal);
    row('ratios  sum/Φ  and  Stokes/Φ', fmt(d.ratio, 4) + ' · ' + fmt(d.sRatio, 4), COL.teal);
    y += 6;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, 'Surface, boundary and orientation', gx + 12, y, { size: 10.6, weight: 800, color: COL.ink2 }); y += 18;
    text(ctx, `surface area (ρ₂−ρ₁)Z = ${fmt(d.area, 3)} m²`, gx + 12, y, { size: 10.4, color: COL.muted }); y += 17;
    text(ctx, `average flux density Φ/area = ${fmt(d.Bmean, 3)} T`, gx + 12, y, { size: 10.4, color: COL.muted }); y += 17;
    text(ctx, '= B at the mid-radius, since B grows linearly.', gx + 12, y, { size: 10.4, color: COL.muted }); y += 17;
    text(ctx, 'Only the sides at ρ₁ and ρ₂ (parallel to A)', gx + 12, y, { size: 10, color: COL.muted }); y += 15;
    text(ctx, 'contribute; the z = 0, Z sides are ⊥ to A.', gx + 12, y, { size: 10, color: COL.muted });
    void dot; void clamp; void MU0;
  },
  readouts(p, d) {
    return [
      { label: 'A_z at ρ₁ = −ρ₁²/4', value: fmt(d.Az1, 4), unit: 'Wb/m', color: COL.aDark },
      { label: 'A_z at ρ₂ = −ρ₂²/4', value: fmt(d.Az2, 4), unit: 'Wb/m', color: COL.aDark },
      { label: 'B at ρ₁ = ρ₁/2 (φ̂)', value: fmt(d.B1, 4), unit: 'T', color: COL.b },
      { label: 'B at ρ₂ = ρ₂/2 (φ̂)', value: fmt(d.B2, 4), unit: 'T', color: COL.b },
      { label: 'Surface area (ρ₂−ρ₁)Z', value: fmt(d.area, 4), unit: 'm²', color: COL.ink2 },
      { label: 'Total flux Φ = ¼(ρ₂²−ρ₁²)Z', value: fmt(d.flux, 4), unit: 'Wb', color: COL.a },
      { label: 'Stokes check ∮A·dl', value: fmt(d.stokes, 4), unit: 'Wb', color: COL.eDark },
      { label: 'Midpoint-sum check (160×160)', value: fmt(d.sum, 4), unit: 'Wb', color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Given vector potential (Problem 16)', tex: String.raw`\vA=-\frac{\rho^2}{4}\,\az\quad(\text{Wb/m})` },
    { tag: 'Curl: only the φ component survives', tex: String.raw`\vB=\nabla\times\vA=-\frac{\partial A_z}{\partial\rho}\,\aphi=\frac{\rho}{2}\,\aphi` },
    { tag: 'Flux through the surface φ = π/2 (da = dρ dz φ̂)', tex: String.raw`\Phi=\int \vB\cdot d\vda=\int_0^{Z}\!\!\int_{\rho_1}^{\rho_2}\frac{\rho}{2}\,d\rho\,dz=\frac14\left(\rho_2^2-\rho_1^2\right)Z` },
    { tag: 'With the chosen bounds', tex: String.raw`\Phi=\frac14\left(${texNum(d.rho2 ** 2, 4)}-${texNum(d.rho1 ** 2, 4)}\right)(${texNum(d.Z, 3)})=${texNum(d.flux, 4)}\ \text{Wb}` },
    { tag: 'Stokes’ theorem check: Φ = ∮A·dl', tex: String.raw`\oint \vA\cdot d\vdl=\big[A_z(\rho_1)-A_z(\rho_2)\big]Z=${texNum(d.stokes, 4)}\ \text{Wb}` },
    { tag: 'Ratio of the two flux calculations (must be 1)', tex: String.raw`\frac{\Phi_{\rm Stokes}}{\Phi}=${texNum(d.sRatio, 4)}` },
  ],
  steps: [
    { title: 'From A to B: one derivative', params: { rho1: 1, rho2:2, Z: 5 },
      text: 'The potential \\(\\vA=-(\\rho^2/4)\\hat{\\mathbf{z}}\\) points straight down the z-axis, with a magnitude that grows with \\(\\rho\\). Curling it, \\(\\vB=\\nabla\\times\\vA=-\\partial A_z/\\partial\\rho\\,\\hat{\\boldsymbol{\\phi}}=(\\rho/2)\\hat{\\boldsymbol{\\phi}}\\). On the half-plane \\(\\varphi=\\pi/2\\) the direction \\(\\hat{\\boldsymbol{\\phi}}\\) is \\(-\\hat{\\mathbf{x}}\\), so the blue field arrows cross the purple surface head-on and grow longer with \\(\\rho\\).' },
    { title: 'The area element of a constant-φ surface', params: { rho1: 1, rho2: 2, Z: 5 },
      text: 'On the plane \\(\\varphi=\\pi/2\\) the coordinates \\((\\rho,z)\\) are already true lengths, so \\(d\\vda=d\\rho\\,dz\\,\\hat{\\boldsymbol{\\phi}}\\) — there is no extra factor of \\(\\rho\\) (that factor appears only on curved surfaces of constant \\(\\rho\\) or \\(z\\), like a cylinder or a disk). Hence \\(d\\Phi=(\\rho/2)\\,d\\rho\\,dz\\).' },
    { title: 'Integrate: Φ = ¼(ρ₂² − ρ₁²)Z', params: { rho1: 1, rho2: 2, Z: 5 },
      text: 'The integrand does not depend on \\(z\\), so the z-integral simply gives \\(Z\\): \\(\\Phi=Z\\int_{\\rho_1}^{\\rho_2}(\\rho/2)\\,d\\rho=\\tfrac14(\\rho_2^2-\\rho_1^2)Z\\). With the lecture data \\(\\rho_1=1\\), \\(\\rho_2=2\\), \\(Z=5\\) m: \\(\\Phi=\\tfrac14(4-1)(5)=3.75\\) Wb — reproduced by the 160×160 midpoint sum in the panel.' },
    { title: 'Stokes’ theorem: count the flux or walk the boundary', params: { rho1: 1, rho2: 2, Z: 5 },
      text: 'Around the orange boundary, \\(\\vA\\) is parallel to the two z-sides at \\(\\rho_1\\) and \\(\\rho_2\\) and perpendicular to the two sides at \\(z=0\\) and \\(z=Z\\). Right-handed about φ̂, the orange loop runs <em>down</em> at \\(\\rho_2\\) and <em>up</em> at \\(\\rho_1\\) (A itself points down ẑ). So \\(\\oint\\vA\\cdot d\\vdl=A_z(\\rho_1)Z-A_z(\\rho_2)Z=[A_z(\\rho_1)-A_z(\\rho_2)]Z=\\tfrac14(\\rho_2^2-\\rho_1^2)Z=\\Phi\\). The potential itself is not unique (any constant may be added to \\(A_z\\)), but this loop integral is gauge invariant: the constant cancels.' },
    { title: 'How the flux scales', params: { rho1: 0.5, rho2: 3.5, Z: 5 },
      text: 'Flux is linear in the height \\(Z\\) and depends on \\(\\rho_2^2-\\rho_1^2\\), so widening the annulus is far more effective than making it taller: \\(\\rho_1=0.5\\), \\(\\rho_2=3.5\\) m gives \\(\\Phi=\\tfrac14(12.25-0.25)(5)=15\\) Wb, four times the lecture value with the same height. Watch the blue arrows: because \\(B\\propto\\rho\\), most of the flux crosses near the outer edge.' },
  ],
  quiz: [
    { q: 'For A = −(ρ²/4) ẑ, the magnetic field B is', options: ['−(ρ/2) ρ̂', '+(ρ/2) φ̂', '−(ρ²/4) ẑ', '+(ρ/2) ẑ'], answer: 1, explain: 'B = ∇×A = −∂A_z/∂ρ φ̂ = −(−ρ/2) φ̂ = (ρ/2) φ̂.' },
    { q: 'The magnetic flux through the surface φ = π/2, 1 ≤ ρ ≤ 2 m, 0 ≤ z ≤ 5 m is', options: ['3.75 Wb', '5.83 Wb', '1.25 Wb', '15 Wb'], answer: 0, explain: 'Φ = ∫ (ρ/2) dρ dz with da = dρ dz φ̂ = ¼(2²−1²)(5) = 15/4 = 3.75 Wb.' },
    { q: 'If the height of the surface is doubled from 5 m to 10 m, the flux', options: ['Stays the same', 'Doubles', 'Quadruples', 'Halves'], answer: 1, explain: 'B on this surface does not depend on z, so Φ = ¼(ρ₂²−ρ₁²)Z is proportional to Z.' },
    { q: 'In computing Φ = ∮A·dl around the rectangle’s boundary, which sides contribute?', options: ['The two sides parallel to the z-axis at ρ₁ and ρ₂', 'The two sides at z = 0 and z = Z', 'All four sides equally', 'None — the integral is zero'], answer: 0, explain: 'A = A_z ẑ is parallel to the z-sides and perpendicular to the ρ-sides, so only the sides at ρ₁ and ρ₂ contribute, giving [A_z(ρ₂) − A_z(ρ₁)]Z.' },
  ],
};
