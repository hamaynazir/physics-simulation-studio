// §4.9 — Ampère's law: circulation of B around an Amperian loop equals μ0 I_enc = μ0 I × winding number.
import { COL, bg, text, arrow, dot, FONT, TAU, panel, currentSymbol, clamp, circle } from '../core/draw.js';
import { fmt, autoUnit } from '../core/vec.js';
import { wireFieldXY, ampereLoopCirculation, MU0 } from '../core/physics.js';

const WIRE_I = 5; // A, fixed for this topological demonstration (set by the I slider below)
const R_WORLD = 0.16; // half-width of the view in metres

export default {
  id: 'sim49ampere', title: 'Ampère’s law: the circulation counts enclosed current', kicker: 'Exploration · §4.9',
  sub: 'A long straight wire carries current out of the page. Drag the Amperian loop around: whenever it links the wire, ∮B·dl = μ0I for anticlockwise traversal (−μ0I for clockwise); when it does not link the wire the numerical line integral of the real field is zero. If the wire lies exactly on the contour, B diverges there and the circulation is undefined.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the Amperian loop',
  params: [
    { key: 'I', label: 'Wire current <span class="sym">I</span> (out of page)', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'R', label: 'Loop radius <span class="sym">a</span>', min: 0.03, max: 0.13, step: 0.005, value: 0.075, fmt: (v) => `${(v * 100).toFixed(1)} cm` },
    { key: 'sense', label: 'Traversal sense', type: 'seg', value: 1, options: [{ value: 1, label: 'Anticlockwise' }, { value: -1, label: 'Clockwise' }] },
    { key: 'xc', label: 'Loop centre <span class="sym">x₀</span>', min: -0.14, max: 0.14, step: 0.005, value: 0, fmt: (v) => `${(v * 100).toFixed(1)} cm` },
    { key: 'yc', label: 'Loop centre <span class="sym">y₀</span>', min: -0.10, max: 0.10, step: 0.005, value: 0, fmt: (v) => `${(v * 100).toFixed(1)} cm` },
  ],
  legend: [
    { color: COL.j, label: 'Wire: current I out of the page ⊙' },
    { color: COL.b, label: 'Magnetic field B (circulating rings)' },
    { color: COL.e, label: 'Amperian loop with chosen sense of dl', kind: 'line' },
  ],
  presets: [
    { label: 'Loop centred on the wire — encloses I', params: { I: 5, R: 0.075, sense: 1, xc: 0, yc: 0 } },
    { label: 'Loop moved away — encloses nothing', params: { I: 5, R: 0.05, sense: 1, xc: 0.09, yc: 0.04 } },
    { label: 'Wire just inside the loop — encloses I', params: { I: 5, R: 0.08, sense: 1, xc: 0.07, yc: 0 } },
    { label: 'Clockwise loop around the wire — sign flips', params: { I: 5, R: 0.075, sense: -1, xc: 0, yc: 0 } },
  ],
  derive: (p) => {
    const n = 96, loop = [];
    for (let i = 0; i < n; i++) { const a = (p.sense * i * TAU) / n; loop.push([p.xc + p.R * Math.cos(a), p.yc + p.R * Math.sin(a)]); }
    // Always the numerical line integral of the actual field (never forced to zero
    // outside).  Signed winding and Ienc; a wire on the contour makes it undefined.
    const res = ampereLoopCirculation(loop, [{ x: 0, y: 0, I: p.I }], { samples: 1440, onTol: 1e-9 });
    return {
      loop, w: res.winding, Ienc: res.Ienc, circ: res.circ, muIenc: res.muIenc,
      onContour: res.onContour, enclosed: !res.onContour && res.winding !== 0,
      // For a loop with no linked current show the actual numerical ratio circ/(μ₀I)
      // (a tiny rounding residual), not NaN.
      ratio: res.onContour ? NaN : Number.isFinite(res.ratio) ? res.ratio : res.circ / (MU0 * p.I),
    };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    // view spans the largest possible loop: centre ±0.14 m plus radius 0.13 m in x, ±0.10 + 0.13 in y
    const gx = W * 0.66;
    const cx = gx * 0.5, cy = H * 0.52;
    const scale = Math.min((gx - 22) / (2 * 0.27), (H - 26) / (2 * 0.23));
    const X = (x) => cx + x * scale, Y = (y) => cy - y * scale;
    // field rings centred on the wire (wire at world origin)
    for (let k = 1; k <= 4; k++) {
      const rr = k * 0.032 * scale;
      circle(ctx, cx, cy, rr, { color: COL.b, width: 1.2, alpha: 0.28 - k * 0.03, dash: [4, 5] });
      for (let q = 0; q < 8; q++) {
        const a = (q / 8) * TAU + k * 0.2;
        const px = cx + rr * Math.cos(a), py = cy - rr * Math.sin(a);
        const tx = -Math.sin(a), ty = -Math.cos(a); // anticlockwise in canvas coords (x right, y up on screen → canvas y down): tangent = (-sin a, -cos a)
        arrow(ctx, px - tx * 4, py - ty * 4, px + tx * 6, py + ty * 6, { color: 'rgba(37,99,235,.42)', width: 1.4, head: 5 });
      }
    }
    // wire
    ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.4)'; ctx.shadowBlur = 12; currentSymbol(ctx, cx, cy, 13, true, { color: COL.j, width: 2.6 }); ctx.restore();
    // wire label sits clear of the field rings and of the largest possible loop
    text(ctx, `I = ${p.I.toFixed(1)} A out`, cx + 0.135 * scale + 8, cy + 22, { size: 11.5, weight: 700, color: COL.jDark, bg: 'rgba(255,255,255,.86)' });

    // Amperian loop
    const loopPx = d.loop.map((q) => [X(q[0]), Y(q[1])]);
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.2)'; ctx.lineWidth = 10; ctx.beginPath(); loopPx.forEach((q, i) => i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 3; ctx.beginPath(); loopPx.forEach((q, i) => i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.restore();
    // arrows along loop (sample 6 tangent vectors in traversal direction)
    const n = d.loop.length;
    for (let k = 0; k < 8; k++) {
      const i = Math.floor((k / 8) * n), a = d.loop[(i + 1) % n], b = d.loop[i], prev = d.loop[(i - 2 + n) % n];
      const qx = X(a[0]), qy = Y(a[1]);
      const dx = X(a[0]) - X(prev[0]), dy = Y(a[1]) - Y(prev[1]);
      const L = Math.hypot(dx, dy) || 1;
      arrow(ctx, qx - (dx / L) * 9, qy - (dy / L) * 9, qx + (dx / L) * 3, qy + (dy / L) * 3, { color: '#fff', width: 2.4, head: 8 });
      void b;
    }
    // centre handle
    const hx = X(p.xc), hy = Y(p.yc);
    dot(ctx, hx, hy, 5, COL.e, { ring: '#fff', ringW: 2 });
    text(ctx, 'drag', hx + 10, hy + 2, { size: 10, color: COL.eDark, weight: 700 });

    // ---------- right panel ----------
    const gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.94)' });
    text(ctx, 'AMPÈRE’S LAW BOOKKEEPING', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    const undef = d.onContour;
    const enc = d.enclosed;
    ctx.save(); ctx.beginPath(); ctx.arc(gx + 30, 62, 15, 0, TAU); ctx.fillStyle = undef ? '#fee2e2' : enc ? '#dcfce7' : '#f1f5f9'; ctx.fill(); ctx.strokeStyle = undef ? COL.f : enc ? COL.j : '#94a3b8'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    text(ctx, undef ? '!' : enc ? '✓' : '—', gx + 30, 63, { size: 15, weight: 800, color: undef ? COL.f : enc ? COL.jDark : '#64748b', align: 'center' });
    text(ctx, undef ? 'Wire lies ON the loop' : enc ? 'Loop links the wire' : 'Loop does NOT link the wire', gx + 54, 55, { size: 11.5, weight: 800, color: undef ? COL.f : enc ? COL.jDark : COL.ink2 });
    text(ctx, undef ? 'B diverges there → undefined' : `winding w = ${d.w}  →  I_enc = ${fmt(d.Ienc, 3)} A`, gx + 54, 72, { size: 10.5, color: undef ? COL.f : COL.muted });
    let ry = 104;
    text(ctx, 'Numerical circulation  ∮B·dl', gx + 12, ry, { size: 10.5, weight: 700, color: COL.b });
    text(ctx, undef ? 'undefined' : `${fmt(d.circ, 4)} T·m`, gx + 12, ry + 21, { size: 14, weight: 800, color: undef ? COL.f : COL.b, family: 'ui-monospace, Consolas, monospace' });
    ry += 48;
    text(ctx, undef ? 'μ₀ I_enc' : 'μ₀ I_enc = μ₀ w I', gx + 12, ry, { size: 10.5, weight: 700, color: COL.ink2 });
    text(ctx, undef ? 'undefined' : `${fmt(d.muIenc, 4)} T·m`, gx + 12, ry + 21, { size: 14, weight: 800, color: undef ? COL.f : COL.ink, family: 'ui-monospace, Consolas, monospace' });
    ry += 44;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, ry); ctx.lineTo(gx + gw - 12, ry); ctx.stroke(); ctx.restore();
    ry += 20;
    if (undef) {
      text(ctx, 'No finite value: wire on contour', gx + 12, ry, { size: 12, weight: 800, color: COL.f });
      text(ctx, 'Move the loop or change its radius.', gx + 12, ry + 20, { size: 10, color: COL.muted });
    } else {
      const ratioTxt = Math.abs(d.ratio) < 5e-4 ? '0' : d.ratio.toFixed(3).replace('-', '−');
      text(ctx, `∮B·dl / (μ₀I) = ${ratioTxt}`, gx + 12, ry, { size: 13, weight: 800, color: d.w > 0 ? COL.teal : d.w < 0 ? COL.f : COL.muted });
      text(ctx, d.w > 0 ? 'Anticlockwise: ∮B·dl = +μ₀I' : d.w < 0 ? 'Clockwise: ∮B·dl = −μ₀I' : 'No linked current: numerical ∮B·dl ≈ 0', gx + 12, ry + 20, { size: 10, color: COL.muted });
    }
    // hint box
    panel(ctx, gx + 10, H - 124, gw - 20, 92, { fill: '#f8faff' });
    text(ctx, 'Why zero when the wire is outside?', gx + 20, H - 106, { size: 10.5, weight: 800, color: COL.ink2 });
    text(ctx, 'Near the wire: B is strong, against dl.', gx + 20, H - 88, { size: 10, color: COL.muted });
    text(ctx, 'Far side: weaker B points along dl,', gx + 20, H - 73, { size: 10, color: COL.muted });
    text(ctx, 'so the two halves cancel exactly.', gx + 20, H - 59, { size: 10, color: COL.muted });
    void WIRE_I; void clamp; void arrow; void autoUnit;
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H } = s;
    const gx = W * 0.66;
    const cx = gx * 0.5, cy = H * 0.52;
    const scale = Math.min((gx - 22) / (2 * 0.27), (H - 26) / (2 * 0.23));
    s.p.xc = clamp(Math.round(((x - cx) / scale) * 200) / 200, -0.14, 0.14);
    s.p.yc = clamp(Math.round((-(y - cy) / scale) * 200) / 200, -0.10, 0.10);
    if (this && this.derive) s.d = this.derive(s.p);
  },
  readouts(p, d) {
    if (d.onContour) {
      return [
        { label: 'Winding number w', value: 'undefined', color: COL.f },
        { label: 'Enclosed current I_enc = w I', value: 'undefined', unit: 'A', color: COL.f },
        { label: 'Numerical ∮B·dl', value: 'undefined', unit: 'T·m', color: COL.f },
        { label: 'μ₀ I_enc (Ampère’s law)', value: 'undefined', unit: 'T·m', color: COL.f },
        { label: 'Loop radius a', value: fmt(p.R * 100, 3), unit: 'cm', color: COL.muted },
        { label: 'Status', value: 'Wire on contour: B diverges, circulation undefined', color: COL.f },
      ];
    }
    return [
      { label: 'Winding number w', value: String(d.w), color: d.w !== 0 ? COL.j : COL.muted },
      { label: 'Enclosed current I_enc = w I (signed)', value: fmt(d.Ienc, 3), unit: 'A', color: COL.j },
      { label: 'Numerical ∮B·dl', value: fmt(d.circ, 4), unit: 'T·m', color: COL.b },
      { label: 'μ₀ I_enc (Ampère’s law)', value: fmt(d.muIenc, 4), unit: 'T·m', color: COL.e },
      { label: 'Loop radius a', value: fmt(p.R * 100, 3), unit: 'cm', color: COL.muted },
      { label: 'Ratio ∮B·dl / (μ₀ I)', value: fmt(d.ratio, 3), color: COL.teal },
    ];
  },
  equations: (p, d) => {
    if (d.onContour) return [
      { tag: 'Ampère’s law (integral form)', tex: String.raw`\oint \vB\cdot d\vdl=\mu_0 I_{\rm enc}` },
      { tag: 'Wire on the contour: B diverges there', tex: String.raw`\oint \vB\cdot d\vdl\ \text{is undefined on a contour through the wire}` },
      { tag: 'How to get a finite value', tex: String.raw`\text{Move the loop or change its radius so the wire is not on the contour.}` },
    ];
    return [
      { tag: 'Ampère’s law (integral form)', tex: String.raw`\oint \vB\cdot d\vdl=\mu_0 I_{\rm enc}` },
      { tag: 'Signed enclosed current = winding number × I', tex: String.raw`I_{\rm enc}=w\,I=(${d.w})\times(${p.I.toFixed(1)})=${fmt(d.Ienc, 3)}\\ \text{A},\qquad \mu_0 I_{\rm enc}=${fmt(d.muIenc, 4)}\\ \text{T}\cdot\text{m}` },
      { tag: 'Numerical circulation of the actual field along the loop', tex: String.raw`\oint \vB\cdot d\vdl=${fmt(d.circ, 4)}\\ \text{T}\cdot\text{m}\qquad\left(\frac{\oint \vB\cdot d\vdl}{\mu_0 I}=${fmt(d.ratio, 3)}\right)` },
      { tag: 'Differential form (Stokes’ theorem)', tex: String.raw`\oint \vB\cdot d\vdl=\int(\nabla\times\vB)\cdot d\vda=\mu_0\int\vJ\cdot d\vda\quad\Longrightarrow\quad\nabla\times\vB=\mu_0\vJ` },
    ];
  },
  steps: [
    { title: 'A circular loop centred on the wire', params: { I: 5, R: 0.075, sense: 1, xc: 0, yc: 0 },
      text: 'By symmetry \\(\\vB\\) circles the wire with constant magnitude \\(\\mu_0 I/2\\pi r\\), and an anticlockwise loop of radius \\(r\\) runs parallel to it everywhere: \\(\\oint\\vB\\cdot d\\vdl=B(2\\pi r)=\\mu_0 I\\). The numerical integral reproduces \\(\\mu_0 I=6.283\\times10^{-6}\\) T·m exactly. This is the derivation of Problem 9.' },
    { title: 'Slide the loop away from the wire', params: { I: 5, R: 0.05, sense: 1, xc: 0.09, yc: 0.04 },
      text: 'Now the loop does not enclose the wire (winding number 0). The field is non-zero all along the loop, yet the line integral is <b>exactly zero</b>: near the wire the field is strong but points against \\(d\\vdl\\); far from the wire it is weak and points along \\(d\\vdl\\). Ampère’s law only sees the net current linked by the loop.' },
    { title: 'A different loop around the same wire gives the same answer', params: { I: 5, R: 0.11, sense: 1, xc: 0.02, yc: -0.02 },
      text: 'Grow the loop, move it off-centre — as long as it still links the wire once, \\(\\oint\\vB\\cdot d\\vdl=\\mu_0 I\\). This independence of the loop’s shape and radius is what makes Ampère’s law a law of nature (valid for steady currents) rather than a property of circles.' },
    { title: 'Reverse the sense of traversal', params: { I: 5, R: 0.075, sense: -1, xc: 0, yc: 0 },
      text: 'A clockwise loop runs against the anticlockwise field, so the integral is \\(-\\mu_0 I\\). The sign of the circulation is fixed by the right-hand rule linking the sense of the loop to the positive normal (and hence to positive current).' },
    { title: 'Wire just inside the loop — and exactly on it (undefined)', params: { I: 5, R: 0.075, sense: 1, xc: 0.07, yc: 0 },
      text: 'The loop is centred at \\(x_0=7.0\\) cm with radius \\(a=7.5\\) cm, so the wire passes 5 mm inside the contour. The winding number is still \\(w=1\\), the enclosed current is \\(+5\\) A and the numerical integral is \\(\\mu_0 I\\) — switching to clockwise gives \\(w=-1\\), \\(I_{\\rm enc}=-5\\) A and \\(-\\mu_0 I\\). Now drag the loop 5 mm further left so the wire lies exactly on the contour (\(x_0=7.5\\) cm when \\(a=7.5\\) cm): there \\(B\\) diverges and \\(\\oint\\vB\\cdot d\\vdl\\) is undefined. The simulation reports “undefined” rather than a number; keeping the contour strictly off the wire is part of Ampère’s law.' },
  ],
  quiz: [
    { q: 'An Amperian loop encircles a current of 3 A and 5 A in opposite directions, plus 4 A in the same direction as the 3 A. ∮B·dl equals',
      options: ['μ₀(12 A)', 'μ₀(2 A)', 'μ₀(6 A)', 'μ₀(4 A)'], answer: 1,
      explain: 'Signed sum: 3 − 5 + 4 = 2 A, so ∮B·dl = 2μ₀ A = μ₀(2 A).' },
    { q: 'A circular loop of radius a sits in the field of a long straight wire but does not enclose it. ∮B·dl around the loop is',
      options: ['μ₀I', 'μ₀I/2', 'Zero', 'Infinite'], answer: 2,
      explain: 'No net enclosed current (winding number 0) → circulation 0, even though B ≠ 0 on the loop.' },
    { q: 'Which of these is required for Ampère’s law ∮B·dl = μ0 I_enc to hold?',
      options: ['The currents must be steady (time-independent)', 'The loop must be a circle', 'There must be no magnetic field outside the loop', 'The current must be uniformly distributed'], answer: 0,
      explain: 'Ampère’s law in this form holds for steady currents (∇·J = 0). For time-varying fields Maxwell adds the displacement-current term.' },
  ],
};

