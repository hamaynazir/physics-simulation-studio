// Problem 12 (§4.11) — Ampère's law inside and outside a long cylinder:
//  (a) surface current K = I/(2πa)  →  B = 0 inside, μ0 I/2πr outside.
//  (b) volume current J = k r       →  B = μ0 I r²/2πa³ inside, μ0 I/2πr outside.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, clamp, drawGraph } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { cylinderField, enclosedFraction, kForJproportionalR, MU0 } from '../core/physics.js';

export default {
  id: 'sim412cylinder', title: 'Problem 12 · Cylinder: surface current vs J = k r', kicker: 'Worked problem · §4.11',
  sub: 'A circular Amperian loop of radius r coaxial with the cylinder encloses only the current inside r. Outside the wire (r > a) every profile gives B = μ₀I/2πr; inside, the answer depends on how the current is distributed.',
  aspect: 1.62, animate: false, hint: 'Orange dashed circle: Amperian loop of radius r  ·  blue arrows: B = B(r) φ̂',
  params: [
    { key: 'mode', label: 'Current distribution', type: 'seg', value: 'linear', options: [{ value: 'surface', label: '(a) Surface K' }, { value: 'linear', label: '(b) J = k r' }] },
    { key: 'I', label: 'Total current <span class="sym">I</span>', min: 1, max: 20, step: 0.5, value: 10, unit: 'A' },
    { key: 'a', label: 'Cylinder radius <span class="sym">a</span>', min: 1, max: 9, step: 0.25, value: 4, unit: 'cm' },
    { key: 'x', label: 'Loop radius <span class="sym">r</span> / a', min: 0.05, max: 2.1, step: 0.05, value: 1.45 },
  ],
  legend: [
    { color: COL.j, label: 'Current density: ⊙ out of page (surface rim or J ∝ r volume)' },
    { color: COL.b, label: 'Magnetic field B: circles around the axis' },
    { color: COL.e, label: 'Amperian loop of radius r (inside if r < a)' },
  ],
  presets: [
    { label: '(b) Loop inside, r = 0.6a', params: { mode: 'linear', I: 10, a: 4, x: 0.6 } },
    { label: '(b) Loop at the surface, r = a', params: { mode: 'linear', I: 10, a: 4, x: 1.0 } },
    { label: '(b) Loop outside, r = 1.6a', params: { mode: 'linear', I: 10, a: 4, x: 1.6 } },
    { label: '(a) Surface current, loop inside (r = 0.6a)', params: { mode: 'surface', I: 10, a: 4, x: 0.6 } },
    { label: '(a) Surface current, loop outside (r = 1.6a)', params: { mode: 'surface', I: 10, a: 4, x: 1.6 } },
  ],
  derive(p) {
    const I = p.I, a = p.a / 100, r = p.x * a;
    const profile = p.mode;
    const inside = r < a;
    const Ienc = I * enclosedFraction(profile, r, a);
    const B = cylinderField(profile, I, a, r);
    const Bout = (MU0 * I) / (2 * Math.PI * Math.max(r, 1e-9));
    const Bsurf = (MU0 * I) / (2 * Math.PI * a);
    const K = I / (2 * Math.PI * a);                       // surface current (A/m)
    const k = kForJproportionalR(I, a);                    // J = k r
    const Jp = k * r;                                      // J at the probe radius
    return { profile, I, a, r, x: p.x, inside, Ienc, B, Bout, Bsurf, K, k, Jp, frac: Ienc / I };
  },
  draw(ctx, s) {
    const { w: W, h: H, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const Rv = Math.min(leftW * 0.43, H * 0.40);
    const cx = leftW * 0.48, cy = H * 0.52;
    const viewR = 2.15 * d.a;                    // metres across the half-view
    const scale = Rv / viewR;                    // px per metre
    const Ra = d.a * scale, Rr = clamp(d.r * scale, 4, Rv * 0.98);

    // outside region
    circle(ctx, cx, cy, Rv, { color: 'rgba(37,99,235,.14)', width: 1.2, dash: [3, 5] });

    // ------ current distribution inside the cylinder ------
    if (d.profile === 'surface') {
      ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.28)'; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(cx, cy, Ra, 0, TAU); ctx.stroke(); ctx.restore();
      circle(ctx, cx, cy, Ra, { color: COL.j, width: 3 });
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU + 0.12; currentSymbol(ctx, cx + Ra * Math.cos(a), cy - Ra * Math.sin(a), 5.6, true, { color: COL.jDark, width: 1.5 }); }
      circle(ctx, cx, cy, Ra * 0.985, { fill: 'rgba(255,255,255,.0)', color: 'rgba(255,255,255,0)' });
    } else {
      // volume J = k r: intensity grows linearly with radius
      const nR = 9;
      for (let k = nR; k >= 1; k--) {
        const rr0 = Ra * (k / nR), al = 0.05 + 0.20 * (k / nR);
        ctx.save(); ctx.strokeStyle = `rgba(22,163,74,${al.toFixed(3)})`; ctx.lineWidth = Ra / nR + 1; ctx.beginPath(); ctx.arc(cx, cy, rr0, 0, TAU); ctx.stroke(); ctx.restore();
      }
      circle(ctx, cx, cy, Ra, { color: COL.j, width: 2.6 });
      // ⊙ symbols: size and spacing grow with radius (J ∝ r)
      for (const f of [0.30, 0.50, 0.70, 0.88]) {
        const nS = 4 + Math.round(f * 12);
        for (let k = 0; k < nS; k++) {
          const a = (k / nS) * TAU + f * 1.7;
          currentSymbol(ctx, cx + Ra * f * Math.cos(a), cy - Ra * f * Math.sin(a), 2.6 + 5.2 * f, true, { color: COL.jDark, width: 1.2 + 0.9 * f });
        }
      }
    }
    text(ctx, d.profile === 'surface' ? 'surface current K around the rim' : 'volume current J = k r  (stronger near the surface)', cx, cy + Rv + 18, { size: 10.5, weight: 700, color: COL.jDark, align: 'center' });
    // radius-a arrow from the axis to the rim (separate angle from the r arrow at −0.55)
    arrow(ctx, cx, cy, cx + Ra * Math.cos(-0.28), cy - Ra * Math.sin(-0.28), { color: COL.jDark, width: 1.8, head: 7 });
    text(ctx, 'a', cx + Ra * Math.cos(-0.28) + 9, cy - Ra * Math.sin(-0.28) - 7, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, bg: 'rgba(255,255,255,.85)' });
    // dashed reference circle at r = a
    circle(ctx, cx, cy, Ra, { color: 'rgba(22,163,74,.35)', width: 1, dash: [3, 4] });

    // ------ Amperian loop r ------
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.2)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke(); ctx.restore();
    circle(ctx, cx, cy, Rr, { color: COL.e, width: 2.6, dash: [7, 4] });
    // field direction arrows on the loop (only if B ≠ 0)
    if (d.B > 1e-12) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + 0.35;
        const px = cx + Rr * Math.cos(a), py = cy - Rr * Math.sin(a);
        const tx = -Math.sin(a), ty = -Math.cos(a), len = 6 + 4 * clamp(Math.log10(1 + d.B * 1e6) / 2, 0.3, 1.2) + (d.inside ? 1 : 4);
        arrow(ctx, px - tx * len, py - ty * len, px + tx * len, py + ty * len, { color: COL.b, width: 2.2, head: 7 });
      }
    }
    // radius line
    const aR = -0.55;
    arrow(ctx, cx, cy, cx + Rr * Math.cos(aR), cy - Rr * Math.sin(aR), { color: COL.ink, width: 1.8, head: 7 });
    text(ctx, `r = ${fmt(d.x, 3)}a`, cx + Rr * 0.56 * Math.cos(aR) - 6, cy - Rr * 0.56 * Math.sin(aR) + 14, { size: 11.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.88)' });
    dot(ctx, cx, cy, 3.4, COL.ink2);

    // top-left tag
    const head = d.profile === 'surface' ? '(a) Surface current: B = 0 inside' : '(b) J = k r:  B ∝ r² inside';
    text(ctx, head, 14, 24, { size: 11.5, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.9)' });
    text(ctx, `r = ${fmt(d.r * 100, 3)} cm  ${d.inside ? '< a: loop inside the current' : '≥ a: loop outside all the current'}`, 14, 46, { size: 10.5, weight: 600, color: d.inside ? COL.eDark : COL.muted, bg: 'rgba(255,255,255,.85)' });

    // ------ right panel ------
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'AMPÈRE’S LAW: B(2πr) = μ₀ I_enc', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 52;
    if (d.profile === 'surface') {
      text(ctx, `K = I/2πa = ${fmt(d.K, 3)} A/m`, gx + 12, y, { size: 11, weight: 700, color: COL.j }); y += 20;
    } else {
      text(ctx, 'J(r) = k r', gx + 12, y, { size: 11, weight: 700, color: COL.j }); y += 16;
      text(ctx, `k = 3I/2πa³ = ${fmt(d.k, 3)} A/m³`, gx + 12, y, { size: 10, weight: 600, color: COL.jDark }); y += 16;
      text(ctx, `J at r = ${fmt(d.Jp, 3)} A/m²`, gx + 12, y, { size: 10, weight: 600, color: COL.jDark }); y += 18;
    }
    text(ctx, `I_enc = ${fmt(d.frac, 3)} I = ${fmt(d.Ienc, 3)} A`, gx + 12, y, { size: 11, weight: 700, color: COL.ink2 }); y += 20;
    text(ctx, `B at r = ${fmt(d.B * 1e6, 4)} µT`, gx + 12, y, { size: 13.5, weight: 800, color: d.B > 1e-12 ? COL.b : COL.muted }); y += 20;
    const note = d.profile === 'surface'
      ? (d.inside ? 'Inside a surface current B = 0 exactly.' : 'Outside: same as a line current on the axis.')
      : (d.inside ? 'Inside: I_enc/I = r³/a³, so B ∝ r².' : 'Outside: B = μ₀I/2πr — profile forgotten.');
    text(ctx, note, gx + 12, y, { size: 10.2, weight: 600, color: COL.muted }); y += 18;
    // graph
    const gy0 = y + 4, gh = H - 30 - gy0 - (d.profile === 'linear' ? 76 : 12), gx0 = gx + 6, gwG = gw - 12;
    const aM = d.a, aCm = aM * 100, I = d.I, prof = d.profile;
    const Bmax = (MU0 * I) / (2 * Math.PI * aM);
    if (gh > 70) {
      drawGraph(ctx, {
        x: gx0, y: gy0, w: gwG, h: gh, title: 'B(r) in µT', xmin: 0, xmax: 2.15 * aCm, ymin: 0, ymax: Bmax * 1e6 * 1.12,
        samples: 400, padL: 34, padR: 8, padT: 24, padB: 26,
        xfmt: (v) => (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1)), yfmt: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)), xlabel: 'r (cm)', ylabel: 'B (µT)',
        curves: [{ fn: (rc) => cylinderField(prof, I, aM, rc / 100) * 1e6, color: COL.b, width: 2.5 }],
        vlines: [{ x: aCm, label: 'a', color: COL.j, dash: [3, 3] }],
        points: [{ x: d.r * 100, y: d.B * 1e6, color: COL.e, r: 4.5 }],
      });
      if (d.profile === 'linear') {
        text(ctx, 'Erratum (handout p. 42): printed μ₀Ir/2πa² assumes', gx + 10, H - 56, { size: 10, weight: 700, color: COL.amber });
        text(ctx, 'uniform J; for J = kr the correct field is', gx + 10, H - 42, { size: 10, weight: 700, color: COL.amber });
        text(ctx, 'B = μ₀Ir²/2πa³ inside the cylinder.', gx + 10, H - 28, { size: 10, weight: 700, color: COL.amber });
      }
    }
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    // same view constants as draw() so the dragged loop stays under the pointer
    const leftW = W * 0.60, Rv = Math.min(leftW * 0.43, H * 0.40), cx = leftW * 0.48, cy = H * 0.52;
    const aM = p.a / 100, scale = Rv / (2.15 * aM);
    const xr = Math.hypot(x - cx, y - cy) / scale / aM;
    p.x = Math.round(clamp(xr, 0.05, 2.1) * 20) / 20;
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    return [
      { label: d.profile === 'surface' ? 'Surface current K = I/2πa' : 'Profile constant k = 3I/2πa³', value: fmt(d.profile === 'surface' ? d.K : d.k, 4), unit: d.profile === 'surface' ? 'A/m' : 'A/m³', color: COL.j },
      { label: 'Amperian radius r', value: fmt(d.r * 100, 3), unit: 'cm', color: COL.e },
      { label: 'Enclosed current I_enc', value: fmt(d.Ienc, 4), unit: 'A', color: COL.j },
      { label: 'Fraction enclosed I_enc / I', value: fmt(d.frac, 4), color: COL.j },
      { label: 'Field at r', value: fmt(d.B * 1e6, 4), unit: 'µT', color: d.B > 1e-12 ? COL.b : COL.muted },
      { label: 'Field just outside the surface (r = a)', value: fmt(d.Bsurf * 1e6, 4), unit: 'µT', color: COL.b },
    ];
  },
  equations: (p, d) => d.profile === 'surface' ? [
    { tag: 'Surface current (Problem 12a): all current on the rim', tex: String.raw`\vK=\frac{I}{2\pi a}\,\aphi=${texNum(d.K, 3)}\ \text{A/m}` },
    { tag: 'Amperian loop inside (r < a) encloses nothing', tex: String.raw`I_{\rm enc}=0\quad\Longrightarrow\quad B=0\qquad(r<a)` },
    { tag: 'Outside (r ≥ a): the loop encloses the whole current', tex: String.raw`B(2\pi r)=\mu_0 I\quad\Longrightarrow\quad B=\frac{\mu_0 I}{2\pi r}` },
    { tag: 'At the chosen loop', tex: String.raw`B=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})}{2\pi\,(${texNum(d.r, 3)})}=${texNum(d.B, 3)}\ \text{T}` },
  ] : [
    { tag: 'J = k r: fix k from the total current', tex: String.raw`I=\int_0^a (kr)\,2\pi r\,dr=2\pi k\,\frac{a^3}{3}` },
    { tag: 'Profile constant', tex: String.raw`k=\frac{3I}{2\pi a^3}=${texNum(d.k, 3)}\ \text{A/m}^3` },
    { tag: 'Current enclosed by a loop of radius r', tex: String.raw`I_{\rm enc}(r)=\int_0^r (kr')\,2\pi r'\,dr'=I\,\frac{r^3}{a^3}` },
    { tag: 'Inside (r < a)', tex: String.raw`B(2\pi r)=\mu_0 I\,\frac{r^3}{a^3}\quad\Longrightarrow\quad B=\frac{\mu_0 I\,r^2}{2\pi a^3}` },
    { tag: 'At the chosen loop', tex: d.inside
        ? String.raw`B=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})(${texNum(d.r, 3)})^2}{2\pi\,(${texNum(d.a, 3)})^3}=${texNum(d.B, 3)}\ \text{T}`
        : String.raw`B=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})}{2\pi\,(${texNum(d.r, 3)})}=${texNum(d.B, 3)}\ \text{T}` },
  ],
  steps: [
    { title: 'J = k r: first fix the constant from the total current', params: { mode: 'linear', I: 10, a: 4, x: 0.6 },
      text: 'The current density grows linearly with distance from the axis: \\(\\vJ=kr\\,\\hat{\\mathbf{z}}\\). Adding up the current through rings of radius \\(r\\) and width \\(dr\\): \\(I=\\int_0^a (kr)(2\\pi r\\,dr)=2\\pi k a^3/3\\), so \\(k=3I/2\\pi a^3=7.46\\times10^4\\) A/m³ for \\(I=10\\) A and \\(a=4\\) cm. Most of the current flows near the surface.' },
    { title: 'Loop inside: I_enc = I r³/a³', params: { mode: 'linear', I: 10, a: 4, x: 0.6 },
      text: 'A circle of radius \\(r=0.6a\\) encloses only \\((0.6)^3=21.6\\%\\) of the total current: \\(I_{\\rm enc}=I r^3/a^3\\). Ampère’s law gives \\(B(2\\pi r)=\\mu_0 I r^3/a^3\\), so \\(B=\\mu_0 I r^2/2\\pi a^3\\) — quadratic in \\(r\\), vanishing on the axis and rising smoothly to \\(\\mu_0I/2\\pi a\\) at the surface.' },
    { title: 'Loop outside: the profile no longer matters', params: { mode: 'linear', I: 10, a: 4, x: 1.6 },
      text: 'For \\(r=1.6a\\) the loop surrounds the <b>entire</b> current, so \\(I_{\\rm enc}=I\\) and \\(B=\\mu_0I/2\\pi r=50\\ \\mu\\)T — exactly the long-straight-wire field. Whatever the radial profile (uniform, linear, surface), outside the cylinder only the total current counts.' },
    { title: 'Surface current: B = 0 inside', params: { mode: 'surface', I: 10, a: 4, x: 0.6 },
      text: 'Now squeeze all the current into a thin skin at \\(r=a\\): \\(\\vK=K\\hat{\\mathbf{z}}\\) with \\(K=I/2\\pi a\\). An Amperian loop inside \\((r<a)\\) encloses no current at all, so \\(B=0\\) throughout the interior. This is why a hollow conducting tube carrying an axial current has no field in its hollow.' },
    { title: 'Surface current outside: back to μ₀I/2πr', params: { mode: 'surface', I: 10, a: 4, x: 1.6 },
      text: 'Move the loop outside \\((r>a)\\): it encloses the full surface current \\(K\\cdot 2\\pi a=I\\), so \\(B=\\mu_0I/2\\pi r\\) again. Compare the two graphs: the surface profile jumps from 0 to \\(\\mu_0I/2\\pi a\\) at \\(r=a\\), while the \\(J\\propto r\\) profile joins continuously because its interior field reaches \\(\\mu_0I/2\\pi a\\) at the surface. (The formula printed on the handout’s figure, \\(\\mu_0Ir/2\\pi a^2\\), belongs to a <em>uniform</em> current and does not apply to \\(J\\propto r\\).)' },
  ],
  quiz: [
    { q: 'A long cylinder of radius a carries a volume current J = k r. The current enclosed by an Amperian loop of radius r < a is', options: ['I r/a', 'I r²/a²', 'I r³/a³', 'I (independent of r)'], answer: 2, explain: 'I_enc = ∫0^r k r′ · 2π r′ dr′ = 2π k r³/3 and I = 2π k a³/3, so I_enc = I r³/a³.' },
    { q: 'For that same cylinder (J = k r), the magnetic field inside (r < a) is', options: ['μ₀ I r/(2πa²)', 'μ₀ I r²/(2πa³)', 'μ₀ I r³/(2πa⁴)', 'Zero'], answer: 1, explain: 'B·2πr = μ₀ I r³/a³ ⇒ B = μ₀ I r²/(2πa³). The linear formula μ₀Ir/2πa² holds for a uniform current, not J = kr.' },
    { q: 'A cylinder carries current only on its surface (surface current K around the rim). Inside the cylinder the magnetic field is', options: ['Zero', 'μ₀K/2, uniform', 'μ₀ I r/2πa²', 'Infinite on the axis'], answer: 0, explain: 'Any Amperian loop with r < a encloses zero current, so B = 0 inside. All the current lies at r = a.' },
    { q: 'Outside a long cylinder (r > a), the magnetic field depends on', options: ['Only the total current I', 'The detailed radial profile J(r)', 'The cylinder’s material', 'The length of the cylinder'], answer: 0, explain: 'An outside loop always encloses the full current I, so B = μ₀I/2πr regardless of how the current is distributed inside.' },
  ],
};
