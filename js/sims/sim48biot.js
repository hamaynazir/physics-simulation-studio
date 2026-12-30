// §4.8 — Biot–Savart element: dB = μ0 I dl sinθ / (4π r²) with a draggable field point.
import { COL, bg, text, arrow, dot, FONT, panel, currentSymbol, clamp, rr } from '../core/draw.js';
import { fmt, texNum, autoUnit } from '../core/vec.js';
import { fieldStraightSegment, MU0 } from '../core/physics.js';

const bFlipX = (ppx, W) => (ppx > W - 215 ? ppx - 30 : ppx + 30);

export default {
  id: 'sim48biot', title: 'The Biot–Savart law: one element at a time', kicker: 'Exploration · §4.8',
  sub: 'Drag the field point P (or use the sliders). The orange element at the centre of the wire contributes dB = μ0 I dl sinθ / (4π r²) into the page; every other element adds its own small contribution to give the total field B of the finite wire.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the field point P',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'Lcm', label: 'Wire length <span class="sym">L</span>', min: 20, max: 110, step: 5, value: 70, unit: 'cm' },
    { key: 'x', label: 'Field point <span class="sym">x</span> along the wire', min: -55, max: 55, step: 1, value: 12, unit: 'cm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the wire', min: 3, max: 45, step: 0.5, value: 14, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Current element / wire carrying I' },
    { color: COL.e, label: 'Sample element at the centre (dl = 1 cm)' },
    { color: COL.b, label: 'Field B ⊗ into the page' },
    { color: COL.f, label: 'θ = angle between dl and r̂' },
  ],
  presets: [
    { label: 'Off to the side', params: { I: 5, Lcm: 70, x: 12, z: 14 } },
    { label: 'Directly above the centre (θ = 90°)', params: { I: 5, Lcm: 70, x: 0, z: 14 } },
    { label: 'Near the right end', params: { I: 5, Lcm: 70, x: 31, z: 8 } },
    { label: 'Long wire, close point (infinite-wire limit)', params: { I: 5, Lcm: 110, x: 0, z: 3 } },
  ],
  derive(p) {
    const L = p.Lcm / 100, x = p.x / 100, z = p.z / 100, I = p.I;
    const x1 = -L / 2, x2 = L / 2;
    const r = Math.hypot(x, z);
    const theta = Math.atan2(z, x); // angle between dl (+x) and r̂ to P from the centre element
    const dB = (MU0 * I * 0.01 * Math.sin(theta)) / (4 * Math.PI * r * r); // sample element dl = 1 cm
    const t1 = Math.atan2(x1 - x, z), t2 = Math.atan2(x2 - x, z);
    const B = fieldStraightSegment(I, z, t1, t2);
    const Binf = (MU0 * I) / (2 * Math.PI * z);
    return { L, x, z, I, x1, x2, r, theta, dB, B, Binf, t1, t2 };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 32);
    const { L, x: Px, z: Pz } = d;
    const x1 = -L / 2, x2 = L / 2;
    const scale = Math.min((W * 0.82) / 1.35, (H * 0.70) / 0.62);
    const cx = W / 2, wy = H * 0.82;
    const X = (x) => cx + x * scale, Y = (z) => wy - z * scale;
    // faint field-direction guide ⊗
    for (let gx = 30; gx < W - 10; gx += 56) for (let gy = 24; gy < H - 60; gy += 56) currentSymbol(ctx, gx, gy, 4.2, false, { color: 'rgba(37,99,235,.11)', width: 1.2 });
    // wire
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.2)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(x1), wy); ctx.lineTo(X(x2), wy); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.j; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(x1), wy); ctx.lineTo(X(x2), wy); ctx.stroke(); ctx.restore();
    arrow(ctx, X(x1) + 16, wy - 22, X(x1) + 58, wy - 22, { color: COL.j, width: 2.4, head: 8 });
    text(ctx, 'I', X(x1) + 66, wy - 23, { size: 15, weight: 700, italic: true, family: FONT.serif, color: COL.jDark });
    text(ctx, `L = ${p.Lcm} cm`, X(x2), wy + 22, { size: 11, color: COL.muted, align: 'right' });
    // representative elements with faint construction lines
    for (const xe of [-L * 0.4, -L * 0.2, L * 0.2, L * 0.4]) {
      const ex = X(xe), ey = wy;
      ctx.save(); ctx.strokeStyle = 'rgba(148,163,184,.42)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(X(Px), Y(Pz)); ctx.stroke(); ctx.restore();
      dot(ctx, ex, ey, 3, 'rgba(22,163,74,.65)');
    }
    // sample element (orange) at x' = 0
    const ex = X(0), ey = wy;
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.5)'; ctx.shadowBlur = 8; rr(ctx, ex - 12, ey - 6, 24, 12, 4); ctx.fillStyle = COL.e; ctx.fill(); ctx.restore();
    text(ctx, "dl", ex, ey + 22, { size: 12.5, weight: 700, italic: true, family: FONT.serif, color: COL.eDark, align: 'center' });
    arrow(ctx, ex + 16, ey - 18, ex + 42, ey - 18, { color: COL.eDark, width: 2, head: 6.5 });
    text(ctx, 'dl = 1 cm', ex + 48, ey - 18, { size: 10.5, weight: 600, color: COL.eDark });

    // r vector from element to P
    const ppx = X(Px), ppy = Y(Pz);
    arrow(ctx, ex, ey, ppx, ppy, { color: COL.a, width: 2.2, head: 8 });
    const rmidx = (ex + ppx) / 2, rmidy = (ey + ppy) / 2;
    text(ctx, `r = ${fmt(d.r * 100, 3)} cm`, rmidx - 12, rmidy + 14, { size: 11.5, weight: 700, color: COL.aDark, align: 'center', bg: 'rgba(255,255,255,.86)' });

    // θ arc at the element between the +x (dl) direction and r
    const aR = Math.atan2(ppy - ey, ppx - ex);
    if (Math.abs(aR) > 0.06) {
      ctx.save(); ctx.strokeStyle = COL.f; ctx.lineWidth = 2; ctx.beginPath();
      if (aR > 0) ctx.arc(ex, ey, 36, 0, aR, false); else ctx.arc(ex, ey, 36, aR, 0, false);
      ctx.stroke(); ctx.restore();
      const midA = aR / 2;
      // at shallow angles the θ label drops below the wire so it never covers the 'dl = 1 cm' label
      const shallow = Math.abs(aR) < 1.2;
      text(ctx, `θ = ${fmt((d.theta * 180) / Math.PI, 3)}°`, ex + 86 * Math.cos(midA) + (Px < 0 ? -8 : 8), ey + 86 * Math.sin(midA) + (shallow ? 52 : -4), { size: 12.5, weight: 800, color: COL.f, align: Px < 0 ? 'right' : 'left', bg: 'rgba(255,255,255,.86)' });
    }

    // P point + field symbol ⊗
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.4)'; ctx.shadowBlur = 12; dot(ctx, ppx, ppy, 6.5, COL.ink, { ring: '#fff', ringW: 2.2 }); ctx.restore();
    text(ctx, 'P', ppx + 14, ppy - 14, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.ink });
    currentSymbol(ctx, bFlipX(ppx, W), ppy - 26, 10.5, false, { color: COL.b, width: 2.5 });
    // B is always in the µT range here (≤ ~67 µT); flip the label to the left of P near the right edge
    const bFlip = ppx > W - 215;
    text(ctx, `B = ${fmt(d.B * 1e6, 3)} µT ⊗`, bFlip ? ppx - 48 : ppx + 48, ppy - 26, { size: 11.5, weight: 800, color: COL.b, bg: 'rgba(255,255,255,.88)', align: bFlip ? 'right' : 'left' });

    // dB expression panel
    panel(ctx, 12, 12, 276, 66, { fill: 'rgba(255,255,255,.94)' });
    text(ctx, 'dB = μ₀ I dl sinθ / (4π r²)', 22, 29, { size: 12, weight: 800, color: COL.ink });
    text(ctx, `= ${fmt(d.dB, 3)} T  (dl = 1 cm, into page ⊗)`, 22, 49, { size: 11, weight: 600, color: COL.b });
    text(ctx, 'dl × r̂ points into the page for every element → all dB add', W - 14, H - 14, { size: 11, weight: 600, color: COL.muted, align: 'right' });
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H } = s;
    const scale = Math.min((W * 0.82) / 1.35, (H * 0.70) / 0.62);
    const cx = W / 2, wy = H * 0.82;
    const xm = clamp((x - cx) / scale, -0.55, 0.55);
    const zm = clamp((wy - y) / scale, 0.03, 0.45);
    s.p.x = Math.round(xm * 100);
    s.p.z = Math.round(zm * 200) / 2;
    s.d = this.derive(s.p);
  },
  readouts(p, d) {
    return [
      { label: 'Distance r (centre element → P)', value: fmt(d.r * 100, 3), unit: 'cm', color: COL.a },
      { label: 'Angle θ between dl and r̂', value: fmt((d.theta * 180) / Math.PI, 3), unit: '°', color: COL.f },
      { label: 'dB from the 1 cm element', value: fmt(d.dB, 3), unit: 'T, into page', color: COL.e },
      { label: 'Total B from the whole wire', value: (() => { const u = autoUnit(d.B, 'T'); return fmt(d.B * u.k, 3) + ' ' + u.label; })(), color: COL.b },
      { label: 'Infinite-wire value μ₀I / 2πz', value: fmt(d.Binf, 3), unit: 'T', color: COL.muted },
      { label: 'Ratio B / B_infinite', value: fmt(d.B / d.Binf, 3), color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Biot–Savart law for a line current', tex: String.raw`d\vB=\frac{\mu_0 I}{4\pi}\,\frac{d\vdl\times\vrhat}{r^2}\qquad\Longrightarrow\qquad dB=\frac{\mu_0 I\,dl\,\sin\theta}{4\pi r^2}` },
    { tag: 'Current element (dl = 1 cm)', tex: String.raw`dB=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})(0.01)\sin ${texNum((d.theta * 180) / Math.PI, 3)}^\circ}{4\pi\,(${texNum(d.r, 3)})^2}=${texNum(d.dB, 3)}\\ \text{T}` },
    { tag: 'Total field of the finite straight wire (Problem 6 result)', tex: String.raw`B=\frac{\mu_0 I}{4\pi z}\left(\sin\theta_2-\sin\theta_1\right)=${texNum(d.B, 3)}\\ \text{T}\quad(\text{into the page})` },
  ],
  steps: [
    { title: 'dB is perpendicular to both dl and r', params: { I: 5, Lcm: 70, x: 12, z: 14 },
      text: 'The current element \\(d\\vdl\\) points along \\(+\\hat{\\mathbf{x}}\\) (to the right). The displacement \\(\\vr\\) to the field point lies in the plane of the page. Their cross product is perpendicular to the page — here <b>into</b> the page (⊗) for every element along the wire.' },
    { title: 'sinθ is largest directly above the element', params: { I: 5, Lcm: 70, x: 0, z: 16 },
      text: 'Directly above the sample element, \\(\\vr\\) is vertical and \\(\\theta=90^\\circ\\), so \\(\\sin\\theta=1\\) and the element’s contribution is maximal. Drag sideways and watch the angle arc open out (or close toward 0°): \\(\\sin\\theta\\) falls and so does \\(dB\\).' },
    { title: 'r² in the denominator', params: { I: 5, Lcm: 70, x: 0, z: 28 },
      text: 'Move P from 14 cm to 28 cm above the wire: the distance doubles, so the 1 cm element’s \\(dB\\) drops by a factor of four. That is exactly Coulomb’s \\(1/r^2\\) dependence, but now with a direction given by the cross product.' },
    { title: 'The whole wire: sum all elements', params: { I: 5, Lcm: 70, x: 12, z: 14 },
      text: 'Each element along the wire contributes its own \\(d\\vB\\), always into the page. Adding (integrating) them gives the finite-segment result \\(B=\\mu_0 I(\\sin\\theta_2-\\sin\\theta_1)/4\\pi z\\) — the formula derived in Problem 6. Elements far from the foot of the perpendicular contribute less because \\(r\\) is larger and \\(\\sin\\theta\\) smaller.' },
    { title: 'Recover the infinite-wire limit', params: { I: 5, Lcm: 110, x: 0, z: 3 },
      text: 'Make the wire long compared with \\(z\\) and stand directly above its middle: the ratio \\(B/B_{\\rm infinite}\\) approaches 1. The finite-wire formula tends to \\(\\mu_0 I/2\\pi z\\), the result obtained by symmetry in §4.2.' },
  ],
  quiz: [
    { q: 'The magnetic field dB produced by a current element I dl at a point P is',
      options: ['Along r̂, away from the element', 'Along dl', 'Perpendicular to both dl and r̂, with magnitude ∝ sinθ / r²', 'Opposite to dl × r̂'], answer: 2,
      explain: 'dB = (μ0 I/4π) dl×r̂ / r²: perpendicular to dl and r, with magnitude (μ0 I dl sinθ)/(4πr²).' },
    { q: 'For a fixed current and fixed distance r, the element’s dB is largest when the angle θ between dl and r̂ is',
      options: ['0°', '45°', '90°', '180°'], answer: 2,
      explain: 'dB ∝ sinθ, maximal at θ = 90° (P directly above the element). It vanishes for θ = 0° or 180°, i.e. when P lies along the wire’s line.' },
    { q: 'If the distance from the element to P is tripled, its dB becomes',
      options: ['1/3 of its value', '1/9 of its value', '3 times its value', 'Unchanged'], answer: 1,
      explain: 'dB ∝ 1/r², so tripling r divides dB by 9.' },
  ],
};
