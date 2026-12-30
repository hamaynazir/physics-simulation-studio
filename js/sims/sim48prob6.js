// Problem 6 (§4.8) — finite straight wire: B = μ0 I/(4πz)(sinθ2 − sinθ1), infinite-wire limit and graph.
import { COL, bg, text, arrow, polyline, dot, circle, FONT, TAU, panel, currentSymbol, drawGraph, clamp, rr } from '../core/draw.js';
import { fmt, texNum, autoUnit, rad, deg } from '../core/vec.js';
import { fieldStraightSegment, fieldInfiniteWire, MU0 } from '../core/physics.js';

export default {
  id: 'sim48prob6', title: 'Problem 6 · Field of a finite straight wire', kicker: 'Worked problem · §4.8',
  sub: 'A straight segment of length L carries current I. For a field point at perpendicular distance z, each end subtends an angle θ measured from the perpendicular. Adjust z, the position along the wire and L to recover the infinite-wire law.',
  aspect: 1.62, animate: false, hint: 'Adjust the sliders to place P',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'L', label: 'Wire length <span class="sym">L</span>', min: 10, max: 100, step: 2, value: 60, unit: 'cm' },
    { key: 'z', label: 'Distance <span class="sym">z</span> from the wire', min: 1, max: 20, step: 0.25, value: 6, unit: 'cm' },
    { key: 'x', label: 'Position of P along the wire <span class="sym">x</span>', min: -45, max: 45, step: 1, value: 0, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Finite wire segment (length L)' },
    { color: COL.b, label: 'Field at P: B ⊗ into the page' },
    { color: COL.f, label: 'Angles θ₁, θ₂ measured from the perpendicular' },
  ],
  presets: [
    { label: 'Symmetric (θ₁ = −θ₂)', params: { I: 5, L: 60, z: 6, x: 0 } },
    { label: 'Off-centre, near the right end', params: { I: 5, L: 60, z: 6, x: 22 } },
    { label: 'P beyond the end of the wire', params: { I: 5, L: 40, z: 6, x: 35 } },
    { label: 'Infinite-wire limit (long L, small z)', params: { I: 5, L: 100, z: 1.5, x: 0 } },
  ],
  derive: (p) => {
    const z = p.z / 100, L = p.L / 100, x = p.x / 100, I = p.I;
    const x1 = -L / 2 - x, x2 = L / 2 - x; // endpoints relative to P's foot
    const th1 = Math.atan2(x1, z), th2 = Math.atan2(x2, z);
    const B = fieldStraightSegment(I, z, th1, th2);
    const Binf = fieldInfiniteWire(I, z);
    return { z, L, x, x1, x2, th1, th2, B, Binf, ratio: B / Binf, I };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.58;
    // ---------- left: geometry ----------
    const Lpx = Math.max(120, leftW * 0.68), cxg = leftW * 0.52, yWire = H * 0.77;
    const pxPerM = Lpx / d.L;
    // but L varies: keep z=20 cm visible → choose scale from max(L, 70 cm)
    // keep the whole wire *and* the field point P inside the left panel for every L and x
    const scale = Math.min((leftW * 0.78) / Math.max(d.L, 2 * Math.abs(d.x), 0.75), (H * 0.60) / 0.26);
    const X = (xm) => cxg + xm * scale, Y = (zm) => yWire - zm * scale;
    const wx1 = -d.L / 2, wx2 = d.L / 2, foot = d.x;
    // wire
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.2)'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(wx1), yWire); ctx.lineTo(X(wx2), yWire); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.j; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X(wx1), yWire); ctx.lineTo(X(wx2), yWire); ctx.stroke(); ctx.restore();
    // current arrow on wire
    const am = (wx1 + wx2) / 2;
    arrow(ctx, X(am) - 26, yWire - 20, X(am) + 26, yWire - 20, { color: COL.j, width: 2.6, head: 8.5 });
    text(ctx, 'I', X(am) + 32, yWire - 21, { size: 14.5, weight: 700, italic: true, family: FONT.serif, color: COL.jDark });
    // perpendicular from foot to P
    const Ppx = X(foot), Ppy = Y(d.z);
    ctx.save(); ctx.strokeStyle = '#9aa7bd'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(Ppx, yWire); ctx.lineTo(Ppx, Ppy); ctx.stroke(); ctx.restore();
    const lblZx = clamp(Ppx + 12, 30, leftW - 112); // left-aligned: stays clear of the graph when P is far right
    text(ctx, `z = ${p.z.toFixed(2)} cm`, lblZx, (yWire + Ppy) / 2, { size: 11.5, weight: 700, color: COL.muted, align: 'left', bg: 'rgba(255,255,255,.86)' });
    // lines from P to the ends
    const A = [X(wx1), yWire], Bp = [X(wx2), yWire];
    for (const [E, col] of [[A, COL.f], [Bp, COL.f]]) {
      ctx.save(); ctx.strokeStyle = 'rgba(220,38,38,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(Ppx, Ppy); ctx.lineTo(E[0], E[1]); ctx.stroke(); ctx.restore();
    }
    // angle arcs at P: from downward vertical (canvas +y) to each endpoint
    const ang1 = Math.atan2(A[1] - Ppy, A[0] - Ppx), ang2 = Math.atan2(Bp[1] - Ppy, Bp[0] - Ppx);
    const Rarc = 46;
    ctx.save(); ctx.strokeStyle = COL.f; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Ppx, Ppy, Rarc, Math.PI / 2, ang1, ang1 < Math.PI / 2 ? true : false); ctx.stroke();
    ctx.beginPath(); ctx.arc(Ppx, Ppy, Rarc * 1.16, Math.PI / 2, ang2, ang2 > Math.PI / 2 ? false : true); ctx.stroke(); ctx.restore();
    const mid1 = (Math.PI / 2 + ang1) / 2, mid2 = (Math.PI / 2 + ang2) / 2;
    text(ctx, `θ₁ = ${fmt(deg(d.th1), 3)}°`, Ppx + (Rarc + 26) * Math.cos(mid1), Ppy + (Rarc + 26) * Math.sin(mid1), { size: 11.5, weight: 800, color: COL.f, align: 'center', bg: 'rgba(255,255,255,.86)' });
    text(ctx, `θ₂ = ${fmt(deg(d.th2), 3)}°`, Ppx + (Rarc * 1.16 + 26) * Math.cos(mid2), Ppy + (Rarc * 1.16 + 26) * Math.sin(mid2), { size: 11.5, weight: 800, color: COL.f, align: 'center', bg: 'rgba(255,255,255,.86)' });
    // P marker + B symbol
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.4)'; ctx.shadowBlur = 12; dot(ctx, Ppx, Ppy, 6.5, COL.ink, { ring: '#fff', ringW: 2.2 }); ctx.restore();
    text(ctx, 'P', Ppx - 14, Ppy - 13, { size: 15, weight: 800, italic: true, family: FONT.serif });
    currentSymbol(ctx, Ppx + 26, Ppy - 18, 10.5, false, { color: COL.b, width: 2.5 });
    text(ctx, 'B (into page)', Ppx + 42, Ppy - 18, { size: 11, weight: 700, color: COL.b, bg: 'rgba(255,255,255,.86)' });
    // end dots
    dot(ctx, A[0], A[1], 3.5, COL.j); dot(ctx, Bp[0], Bp[1], 3.5, COL.j);

    // ---------- right: graph of B(z) ----------
    const gx = leftW + 4, gw = W - gx - 12, gh = H * 0.44;
    // endpoints relative to the foot of the perpendicular: x1 = -(L/2 + x), x2 = +(L/2 - x)
    const coef = (I, z) => { const t1 = -Math.atan2(d.L / 2 + d.x, z), t2 = Math.atan2(d.L / 2 - d.x, z); return fieldStraightSegment(I, z, t1, t2) / (MU0 * I / (2 * Math.PI)); };
    // above: geometry recap panel; graph below
    panel(ctx, gx, 12, gw, 84, { fill: 'rgba(255,255,255,.93)' });
    text(ctx, 'B = μ₀I/(4πz) · (sinθ₂ − sinθ₁)', gx + 10, 30, { size: 11.5, weight: 800, color: COL.ink });
    text(ctx, `θ₁ = ${fmt(deg(d.th1), 3)}°,  θ₂ = ${fmt(deg(d.th2), 3)}°`, gx + 10, 49, { size: 11, color: COL.f, weight: 600 });
    text(ctx, `B = ${fmt(d.B, 4)} T`, gx + 10, 68, { size: 12, weight: 800, color: COL.b });
    text(ctx, `infinite wire: ${fmt(d.Binf, 4)} T  (ratio ${fmt(d.ratio, 3)})`, gx + 10, 85, { size: 10, color: COL.muted });
    const g2 = drawGraph(ctx, {
      x: gx, y: 108, w: gw, h: H - 122, title: 'B(z) with I and L fixed (units of μ₀I/2π)',
      xmin: 1, xmax: 20, ymin: 0, ymax: 110, xlabel: 'z (cm)', ylabel: 'B ÷ (μ₀I/2π) [1/m]', padL: 44, padB: 26, padT: 22, samples: 160, yfmt: (v) => v.toFixed(0),
      // both curves and the marker are in 1/m: infinite = 1/z(m), finite = (B/B∞)/z(m)
      curves: [
        { fn: (zcm) => fieldInfiniteWire(p.I, zcm / 100) / (MU0 * p.I / (2 * Math.PI)), color: 'rgba(37,99,235,.45)', width: 1.8, dash: [6, 4] },
        { fn: (zcm) => coef(p.I, zcm / 100), color: COL.b, width: 2.4 },
      ],
      points: [{ x: p.z, y: d.B / (MU0 * p.I / (2 * Math.PI)), color: COL.f }],
      vlines: [{ x: p.z, color: 'rgba(220,38,38,.45)' }],
    });
    // custom marker for the infinite curve at current z (dashed)
    dot(ctx, g2.X(p.z), g2.Y(100 / p.z), 4, 'rgba(37,99,235,.55)', { ring: '#fff', ringW: 1.6 });
    text(ctx, '— finite   - - infinite', gx + gw - 16, 144, { size: 10, color: COL.muted, align: 'right' });
    void polyline; void circle; void TAU; void rad; void autoUnit; void rr;
  },
  readouts(p, d) {
    const u = autoUnit(d.B, 'T');
    return [
      { label: 'θ₁ (left end, signed)', value: fmt(deg(d.th1), 3), unit: '°', color: COL.f },
      { label: 'θ₂ (right end, signed)', value: fmt(deg(d.th2), 3), unit: '°', color: COL.f },
      { label: 'sinθ₂ − sinθ₁', value: fmt(Math.sin(d.th2) - Math.sin(d.th1), 4), color: COL.ink2 },
      { label: 'Field at P, B', value: fmt(d.B * u.k, 4), unit: u.label + ', ⊗', color: COL.b },
      { label: 'Infinite-wire value μ₀I/2πz', value: fmt(d.Binf, 4), unit: 'T', color: COL.muted },
      { label: 'Ratio B / B_infinite', value: fmt(d.ratio, 4), color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Biot–Savart for a straight segment (Problem 6)', tex: String.raw`B=\frac{\mu_0 I}{4\pi z}\left(\sin\theta_2-\sin\theta_1\right)` },
    { tag: 'Substitute the numbers', tex: String.raw`B=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})}{4\pi\,(${texNum(d.z, 3)})}\left[\sin(${texNum(deg(d.th2), 4)}^\circ)-\sin(${texNum(deg(d.th1), 4)}^\circ)\right]=${texNum(d.B, 3)}\\ \text{T}` },
    { tag: 'Infinite-wire limit (θ₁ → −90°, θ₂ → +90°)', tex: String.raw`B_\infty=\frac{\mu_0 I}{4\pi z}(1-(-1))=\frac{\mu_0 I}{2\pi z}=${texNum(d.Binf, 3)}\\ \text{T},\qquad \frac{B}{B_\infty}=${texNum(d.ratio, 3)}` },
  ],
  steps: [
    { title: 'Define the angles at P, not at the wire', params: { I: 5, L: 60, z: 6, x: 0 },
      text: 'Drop a perpendicular from \\(P\\) to the wire’s line. \\(\\theta_1\\) and \\(\\theta_2\\) are measured at \\(P\\) from that perpendicular to the two ends, positive toward the right in the lecture’s convention. For the symmetric case \\(\\theta_1=-45^\\circ\\), \\(\\theta_2=+45^\\circ\\), so \\(\\sin\\theta_2-\\sin\\theta_1=\\sqrt2\\).' },
    { title: 'The formula', params: { I: 5, L: 60, z: 6, x: 0 },
      text: 'From \\(dB=\\mu_0 I\\,dl\\sin\\alpha/4\\pi r^2\\) with \\(l=z\\tan\\theta\\), \\(dl=z\\sec^2\\theta\\,d\\theta\\), \\(r=z\\sec\\theta\\) and \\(\\sin\\alpha=\\cos\\theta\\), the integral becomes \\(\\frac{\\mu_0 I}{4\\pi z}\\int_{\\theta_1}^{\\theta_2}\\cos\\theta\\,d\\theta=\\frac{\\mu_0 I}{4\\pi z}(\\sin\\theta_2-\\sin\\theta_1)\\). With \\(I=5\\) A, \\(z=6\\) cm, \\(L=60\\) cm: \\(B=6.55\\times10^{-5}\\) T.' },
    { title: 'Off-centre: the field decreases', params: { I: 5, L: 60, z: 6, x: 22 },
      text: 'Shift \\(P\\) toward the right end: \\(\\theta_2\\) approaches 56° while \\(\\theta_1\\) only reaches about −72°. The nearer end contributes a little less than before, the distant end much less, so the total drops. When \\(P\\) is beyond the end of the wire, one angle is positive and the other larger positive — the formula still works.' },
    { title: 'Symmetry: sinθ₂ = −sinθ₁', params: { I: 5, L: 60, z: 6, x: 0 },
      text: 'Directly above the midpoint, \\(\\theta_1=-\\theta_2\\) and \\(B=\\mu_0 I\\sin\\theta_2/(2\\pi z)\\). For a short wire (\\(L\\ll z\\)) this tends to \\(\\mu_0 I L/(4\\pi z^2)\\) — a point dipole-like fall-off \\(1/z^2\\).' },
    { title: 'Recover the infinite-wire law', params: { I: 5, L: 100, z: 1.5, x: 0 },
      text: 'Make the wire long and the point close: \\(\\theta_1\\to-90^\\circ\\), \\(\\theta_2\\to+90^\\circ\\), and \\(B\\to\\mu_0 I/2\\pi z\\). The graph makes this vivid: the solid finite-segment curve merges with the dashed \\(1/z\\) line at distances small compared with \\(L\\).' },
  ],
  quiz: [
    { q: 'A finite straight wire lies on a line, and P is at perpendicular distance z from it, directly above the midpoint. The wire subtends angles θ₁ = −45° and θ₂ = +45° at P. The field is',
      options: ['μ₀I/(2πz)', '√2 μ₀I/(4πz)', 'μ₀I/(4πz)', 'μ₀I/(4z)'], answer: 1,
      explain: 'B = μ0 I/(4πz)(sin45° − sin(−45°)) = μ0 I/(4πz)·√2.' },
    { q: 'For the infinite straight wire, the angles in the finite-segment formula are',
      options: ['θ₁ = θ₂ = 0°', 'θ₁ = −90°, θ₂ = +90°', 'θ₁ = 0°, θ₂ = 90°', 'θ₁ = −45°, θ₂ = +45°'], answer: 1,
      explain: 'As the ends go to infinity the lines from P to them become parallel to the wire: θ₁ → −90° and θ₂ → +90°, so sinθ₂ − sinθ₁ = 2 and B = 2·μ0I/(4πz) = μ0I/(2πz).' },
    { q: 'A very short wire element of length L ≪ z above its centre produces a field at P that falls off as',
      options: ['1/z', '1/z²', '1/z³', 'Independent of z'], answer: 1,
      explain: 'B = μ0 I/(4πz)(sinθ₂ − sinθ₁) with sinθ ≈ (L/2)/z gives B ≈ μ0 I L/(4πz²). The 1/z law requires an infinite wire.' },
  ],
};

