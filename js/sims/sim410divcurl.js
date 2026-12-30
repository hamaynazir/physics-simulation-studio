// §4.10 — Divergence and curl of B: numerically ∇·B = 0 everywhere and ∇×B = μ0 J inside a current-carrying wire.
import { COL, bg, text, arrow, dot, FONT, TAU, panel, currentSymbol, clamp, circle, rr } from '../core/draw.js';
import { fmt, texNum, autoUnit } from '../core/vec.js';
import { cylinderFieldXY, div2D, curlZ2D, MU0 } from '../core/physics.js';

const DEFAULT_P = { x: 0.55, y: 0.32 }; // in units of a

export default {
  id: 'sim410divcurl', title: 'Divergence and curl of B: probing the field numerically', kicker: 'Exploration · §4.10',
  sub: 'Inside a cylindrical wire carrying a uniform current out of the page, B = (μ₀J/2) ρ φ̂; outside, B = μ₀I/2πρ φ̂. Drag the probe and watch finite differences confirm ∇·B = 0 everywhere and ∇×B = μ₀J only inside the wire.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe',
  params: [
    { key: 'I', label: 'Wire current <span class="sym">I</span> (out of page)', min: 1, max: 10, step: 0.5, value: 6, unit: 'A' },
    { key: 'a', label: 'Wire radius <span class="sym">a</span>', min: 3, max: 10, step: 0.5, value: 6, fmt: (v) => `${v.toFixed(1)} mm` },
  ],
  legend: [
    { color: COL.j, label: 'Wire cross-section carrying uniform J out of page ⊙' },
    { color: COL.b, label: 'Magnetic field B (arrows)' },
    { color: COL.e, label: 'Draggable probe with numerical ∇·B and ∇×B' },
  ],
  presets: [
    { label: 'Probe inside the wire', params: { I: 6, a: 6 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; } },
    { label: 'Probe outside the wire', params: { I: 6, a: 6 }, apply: (s) => { s.local.probe = { x: 1.7, y: 0.9 }; } },
    { label: 'Much bigger current (probe inside)', params: { I: 10, a: 6 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; } },
    { label: 'Thinner wire (probe inside at ρ = 0.55a)', params: { I: 6, a: 3 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; } },
  ],
  derive: (p) => {
    const a = p.a / 1000, I = p.I;
    const J = I / (Math.PI * a * a);
    const field = (x, y) => { const b = cylinderFieldXY('uniform', I, a, x, y); return [b[0], b[1]]; };
    return { a, I, J, field, mu0J: MU0 * J };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const pr = s.local.probe || (s.local.probe = { ...DEFAULT_P });
    const cx = W * 0.36, cy = H * 0.52;
    const a = d.a, half = 2.5 * a; // view half-width in metres
    const scale = Math.min((W * 0.62) / (2 * half), (H * 0.82) / (2 * half));
    const X = (x) => cx + x * scale, Y = (y) => cy - y * scale;
    const aPx = a * scale;
    // field arrows on a grid; lengths scale with |B| relative to its value on the wire rim
    const Brim = (MU0 * d.I) / (2 * Math.PI * a);
    for (let gx = 22; gx < W * 0.64; gx += 38) for (let gy = 22; gy < H - 8; gy += 38) {
      const wx = (gx - cx) / scale, wy = (cy - gy) / scale;
      const r = Math.hypot(wx, wy); if (r < 0.12 * a) continue;
      const B = d.field(wx, wy); const M = Math.hypot(B[0], B[1]);
      if (M < 1e-16) continue;
      const len = 11 + 9 * clamp(Math.log10((M / Brim) * 10 + 1) / 2, 0, 1.2);
      const ux = B[0] / M, uy = -B[1] / M; // canvas y flips
      arrow(ctx, gx - ux * len, gy - uy * len, gx + ux * len, gy + uy * len, { color: `rgba(37,99,235,${r < a ? 0.5 : 0.38})`, width: 1.8, head: 6.5 });
    }
    // wire disc + J symbol
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, aPx, 0, TAU); ctx.fillStyle = 'rgba(22,163,74,.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(22,163,74,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.restore();
    currentSymbol(ctx, cx, cy, 11, true, { color: COL.j, width: 2.4 });
    text(ctx, 'J out of page ⊙', cx, cy + 24, { size: 11, weight: 700, color: COL.jDark, align: 'center', bg: 'rgba(255,255,255,.78)' });
    text(ctx, 'wire cross-section (radius a)', cx, cy - aPx - 14, { size: 10.5, color: COL.muted, align: 'center' });

    // probe
    const px = X(pr.x * a), py = Y(pr.y * a);
    const inside = Math.hypot(pr.x, pr.y) < 1;
    // small curl patch around probe: at the probe, show tiny circulation arrows?
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.85)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(px, py, 13, 0, TAU); ctx.stroke(); ctx.restore();
    arrow(ctx, px + 13, py, px + 13, py - 8, { color: COL.e, width: 1.6, head: 5.5 });
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.5)'; ctx.shadowBlur = 10; dot(ctx, px, py, 6, COL.e, { ring: '#fff', ringW: 2 }); ctx.restore();
    // local field arrow
    const Bp = d.field(pr.x * a, pr.y * a); const Mp = Math.hypot(Bp[0], Bp[1]);
    if (Mp > 0) {
      const ux = Bp[0] / Mp, uy = -Bp[1] / Mp;
      arrow(ctx, px, py, px + ux * 46, py + uy * 46, { color: COL.b, width: 2.8, head: 9 });
      text(ctx, 'B', px + ux * 58, py + uy * 58, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.82)' });
    }
    text(ctx, inside ? 'INSIDE' : 'OUTSIDE', px, py - 22, { size: 10.5, weight: 800, color: inside ? COL.jDark : COL.muted, align: 'center', bg: 'rgba(255,255,255,.86)' });

    // ---------- right panel ----------
    const gx = W * 0.655, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'NUMERICAL DERIVATIVES AT THE PROBE', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    const r = Math.hypot(pr.x, pr.y);
    text(ctx, `ρ = ${fmt(r * p.a, 3)} mm = ${fmt(r, 3)} a  (${inside ? 'inside the wire' : 'outside the wire'})`, gx + 12, 50, { size: 10.5, color: COL.ink2, weight: 600 });
    let y = 82;
    text(ctx, '∇·B  (central difference)', gx + 12, y, { size: 10.5, weight: 800, color: COL.b });
    text(ctx, `${fmt(s.d.div, 3)} T/m`, gx + 12, y + 21, { size: 15, weight: 800, color: COL.b, family: 'ui-monospace, Consolas, monospace' });
    text(ctx, 'numerically zero → no magnetic monopoles', gx + 12, y + 39, { size: 10, color: COL.muted });
    y += 68;
    text(ctx, '(∇×B)_z  (central difference)', gx + 12, y, { size: 10.5, weight: 800, color: COL.f });
    text(ctx, `${fmt(s.d.curl, 4)} T/m`, gx + 12, y + 21, { size: 15, weight: 800, color: COL.f, family: 'ui-monospace, Consolas, monospace' });
    text(ctx, `μ₀J = ${fmt(d.mu0J, 4)} T/m  (uniform J = ${fmt(d.J, 4)} A/m²)`, gx + 12, y + 39, { size: 10, color: COL.muted });
    y += 66;
    // status box
    const on = inside;
    ctx.save(); rr(ctx, gx + 10, y, gw - 20, 52, 9); ctx.fillStyle = on ? '#effbf7' : '#f8fafc'; ctx.fill(); ctx.strokeStyle = on ? '#99e0cb' : COL.line; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
    text(ctx, on ? 'INSIDE:  ∇×B = μ₀J  ✓' : 'OUTSIDE:  ∇×B = 0  ✓', gx + 20, y + 18, { size: 12, weight: 800, color: on ? '#085e55' : COL.ink2 });
    text(ctx, on ? `ratio (∇×B)/μ₀J = ${fmt(s.d.curl / d.mu0J, 3)}` : 'B circulates, yet its curl vanishes here', gx + 20, y + 36, { size: 10, color: on ? '#0b6b60' : COL.muted });
    y += 70;
    // mini formulas
    text(ctx, 'Inside  (ρ < a):  B = μ₀Iρ / (2πa²)  φ̂', gx + 12, y, { size: 11, weight: 700, color: COL.ink2 });
    text(ctx, 'Outside (ρ > a):  B = μ₀I / (2πρ)  φ̂', gx + 12, y + 20, { size: 11, weight: 700, color: COL.ink2 });
    text(ctx, 'J = I / (πa²) ẑ  uniform', gx + 12, y + 40, { size: 11, weight: 700, color: COL.jDark });
    panel(ctx, gx + 10, H - 110, gw - 20, 78, { fill: '#f8faff' });
    text(ctx, 'Stokes’ theorem check', gx + 20, H - 94, { size: 10.5, weight: 800, color: COL.ink2 });
    text(ctx, 'Tiny loop at probe: ∮B·dl ≈ (∇×B)·dA', gx + 20, H - 78, { size: 10, color: COL.muted });
    text(ctx, 'Inside: (∇×B)·dA = μ₀J dA = μ₀ dI', gx + 20, H - 63, { size: 10, color: COL.muted });
    text(ctx, 'Outside it vanishes even though B ≠ 0', gx + 20, H - 48, { size: 10, color: COL.muted });
    void circle; void autoUnit;
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H } = s;
    const a = s.p.a / 1000, half = 2.5 * a;
    const cx = W * 0.36, cy = H * 0.52;
    const scale = Math.min((W * 0.62) / (2 * half), (H * 0.82) / (2 * half));
    s.local.probe = { x: clamp((x - cx) / scale / a, -2.2, 2.2), y: clamp((cy - y) / scale / a, -2.0, 2.0) };
    const pr = s.local.probe;
    if (this && this.derive) s.d = this.derive(s.p);
    s.d.div = div2D(thisField(s.p), pr.x * a, pr.y * a, a * 1e-3);
    s.d.curl = curlZ2D(thisField(s.p), pr.x * a, pr.y * a, a * 1e-3);
  },
  readouts(p, d, s) {
    // compute fresh numeric derivatives from the probe (units: T/m)
    const a = d.a, pr = s.local.probe || { ...DEFAULT_P };
    const field = (x, y) => { const b = cylinderFieldXY('uniform', p.I, a, x, y); return [b[0], b[1]]; };
    const div = div2D(field, pr.x * a, pr.y * a, a * 1e-3);
    const curl = curlZ2D(field, pr.x * a, pr.y * a, a * 1e-3);
    d.div = div; d.curl = curl; void s;
    const r = Math.hypot(pr.x, pr.y);
    return [
      { label: 'Probe distance ρ', value: fmt(r * p.a, 3), unit: 'mm', color: COL.e },
      { label: '|B| at the probe', value: fmt(Math.hypot(...field(pr.x * a, pr.y * a).slice(0, 2)) * 1e6, 4), unit: 'µT', color: COL.b },
      { label: '∇·B (numerical)', value: fmt(div, 3), unit: 'T/m', color: COL.b },
      { label: '(∇×B)_z (numerical)', value: fmt(curl, 4), unit: 'T/m', color: COL.f },
      { label: 'μ₀J = μ₀I/(πa²)', value: fmt(d.mu0J, 4), unit: 'T/m', color: COL.j },
      { label: 'Ratio (∇×B) / μ₀J', value: r < 1 ? fmt(curl / d.mu0J, 3) : fmt(curl / d.mu0J, 3) + ' (0 expected)', color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Divergence of B (always zero)', tex: String.raw`\nabla\cdot\vB=0\qquad\Longleftrightarrow\qquad \oint\vB\cdot d\vda=0` },
    { tag: 'Curl of B (Ampère’s law, differential form)', tex: String.raw`\nabla\times\vB=\mu_0\vJ` },
    { tag: 'Uniform current cylinder: J = I/(πa²)', tex: String.raw`J=\frac{${texNum(p.I, 3)}}{\pi(${texNum(d.a, 3)})^2}=${texNum(d.J, 3)}\\ \text{A/m}^2,\qquad \mu_0 J=${texNum(d.mu0J, 3)}\\ \text{T/m}` },
    { tag: 'Fields to differentiate', tex: String.raw`\rho<a:\ \vB=\frac{\mu_0 I\rho}{2\pi a^2}\hat{\boldsymbol{\phi}}\qquad \rho>a:\ \vB=\frac{\mu_0 I}{2\pi\rho}\hat{\boldsymbol{\phi}}` },
  ],
  steps: [
    { title: 'Inside the wire: curl = μ₀J', params: { I: 6, a: 6 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; },
      text: 'Inside, the arrows of \\(\\vB\\) grow linearly with \\(\\rho\\) and circulate anticlockwise. The little orange loop around the probe picks up a positive circulation \\(\\oint\\vB\\cdot d\\vdl=\\mu_0 J\\times(\\text{area})\\), so the numerical curl equals \\(\\mu_0 J\\) to three digits. Current is the source of the <em>curl</em> of \\(\\vB\\), not of its divergence.' },
    { title: 'Outside the wire: curl = 0, but B ≠ 0', params: { I: 6, a: 6 }, apply: (s) => { s.local.probe = { x: 1.7, y: 0.9 }; },
      text: 'Outside, \\(\\vB=\\mu_0 I/2\\pi\\rho\\,\\hat{\\boldsymbol{\\phi}}\\) still circles the wire, yet the curl is now <b>zero</b> at the probe: this is the \\(1/\\rho\\) vortex field, whose curl vanishes everywhere except at the origin. A tiny loop out here has no current through it, so \\(\\oint\\vB\\cdot d\\vdl=0\\).' },
    { title: 'Divergence is zero everywhere', params: { I: 6, a: 6 }, apply: (s) => { s.local.probe = { x: 0.4, y: 0.5 }; },
      text: 'Check \\(\\nabla\\cdot\\vB\\) at the probe: it is zero (to numerical precision, \\(\\sim10^{-12}\\)) both inside and outside. Field lines never start or end on a point; they close on themselves or come from infinity. This is the statement that there are no magnetic monopoles.' },
    { title: 'Double the current: the curl doubles', params: { I: 10, a: 6 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; },
      text: 'Raising \\(I\\) from 6 A to 10 A raises \\(J\\) and the numerical curl by the same factor \\(10/6\\). Outside the wire the curl stays zero regardless of \\(I\\). The lecture’s remark that \\(\\nabla\\times\\vB=\\mu_0\\vJ\\) is “Ampere’s law” (with a typo, “Ampwer’s law”, in the slide) is exactly this local relation.' },
    { title: 'Thin wire, same current', params: { I: 6, a: 3 }, apply: (s) => { s.local.probe = { x: 0.55, y: 0.32 }; },
      text: 'Halving \\(a\\) quarters the cross-section, so \\(J=I/\\pi a^2\\) and \\(\\mu_0 J\\) become four times larger, while the field outside (\\(\\rho>a\\), which depends only on \\(I\\) and \\(\\rho\\)) is unchanged. Drag the probe across the dashed rim to see the curl jump from \\(\\mu_0 J\\) to zero.' },
  ],
  quiz: [
    { q: 'Which statement is true for the magnetic field of a steady current?',
      options: ['∇·B = μ₀ρ_m and ∇×B = 0', '∇·B = 0 everywhere and ∇×B = μ₀J', '∇·B = 0 only outside the wire', '∇×B = μ₀J everywhere, including vacuum'], answer: 1,
      explain: 'There are no magnetic monopoles (∇·B = 0 always), and Ampère’s law says the curl of B is μ0J — zero wherever J = 0.' },
    { q: 'Outside a long straight wire carrying a steady current, at a point not on the wire,',
      options: ['B = 0 and ∇×B = 0', 'B ≠ 0 and ∇×B ≠ 0', 'B ≠ 0 but ∇×B = 0', 'B = 0 but ∇×B ≠ 0'], answer: 2,
      explain: 'The field falls as 1/ρ and curls around the wire, so B ≠ 0. But J = 0 there, so ∇×B = μ0J = 0 (the circulation vanishes for any loop not enclosing the wire).' },
    { q: 'The statement ∇·B = 0 is equivalent to saying',
      options: ['Magnetic field lines can start on north poles', 'Every closed surface has zero net magnetic flux — there are no magnetic monopoles', 'The magnetic force does no work', 'The curl of B vanishes in vacuum'], answer: 1,
      explain: 'By the divergence theorem ∮B·da = ∫(∇·B)dτ = 0: as many field lines enter any closed surface as leave it. Magnetic poles always come in N–S pairs.' },
  ],
};

function thisField(p) {
  const a = p.a / 1000, I = p.I;
  return (x, y) => { const b = cylinderFieldXY('uniform', I, a, x, y); return [b[0], b[1]]; };
}

