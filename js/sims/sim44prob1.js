// Problem 1 (§4.4) — deflection of a charged particle in a uniform magnetic field: sign, R and momentum.
import { COL, bg, text, arrow, polyline, dot, circle, FONT, TAU, panel, currentSymbol, clamp } from '../core/draw.js';
import { fmt, texNum, rad } from '../core/vec.js';
import { deflectionMomentum, deflectionArc } from '../core/physics.js';

export default {
  id: 'sim44prob1', title: 'Problem 1 · Deflection in a magnetic field', kicker: 'Worked problem · §4.4',
  sub: 'A particle enters a region of uniform field (into the page) and is deflected upward by d after travelling a horizontal distance a. Find the sign of the charge and its momentum.',
  aspect: 1.62, animate: true, hint: 'Field points into the page ⊗',
  params: [
    { key: 'a', label: 'Horizontal distance <span class="sym">a</span>', min: 4, max: 20, step: 0.5, value: 10, unit: 'cm' },
    { key: 'd', label: 'Deflection <span class="sym">d</span>', min: 0.4, max: 6, step: 0.1, value: 2, unit: 'cm' },
    { key: 'B', label: 'Magnetic field <span class="sym">B</span>', min: 0.05, max: 1, step: 0.05, value: 0.5, unit: 'T' },
    { key: 'q', label: 'Charge <span class="sym">q</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'nC' },
  ],
  legend: [
    { color: COL.b, label: 'B into the page ⊗' },
    { color: COL.v, label: 'Particle path' },
    { color: COL.f, label: 'Magnetic force (at entry)' },
    { color: COL.pos, label: 'Positive charge' },
  ],
  presets: [
    { label: 'Textbook values (a = 10 cm, d = 2 cm)', params: { a: 10, d: 2, B: 0.5, q: 4 } },
    { label: 'Bigger deflection (d = 4 cm)', params: { a: 10, d: 4, B: 0.5, q: 4 } },
    { label: 'Small-deflection limit (d = 0.6 cm)', params: { a: 10, d: 0.6, B: 0.5, q: 4 } },
  ],
  derive: (p) => {
    const a = p.a / 100, d = p.d / 100, q = p.q * 1e-9;
    const { R, p: mom, theta } = deflectionMomentum({ q, B: p.B, a, d });
    return { a, d, q, R, mom, theta };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f2efe6');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.035)'; ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 16; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();
    const a = d.a, dd = d.d, R = d.R;
    // Fit the whole geometry in the stage: horizontal extent a, vertical arc rise d.
    const scale = Math.min((W * 0.58) / a, (H * 0.37) / Math.max(dd * 1.35, 0.028));
    const X = (x) => W * 0.17 + x * scale;
    const Y = (y) => H * 0.74 - y * scale;
    const baseY = Y(0);

    // ---------- geometry card (top-left): the right triangle behind R = (a²+d²)/2d ----------
    panel(ctx, 14, 12, 268, 108, { fill: 'rgba(255,253,248,.95)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 22); ctx.lineTo(23, 38); ctx.stroke(); ctx.restore();
    text(ctx, 'Geometry of the arc', 33, 28, { size: 11.5, weight: 800, color: '#10231d' });
    // triangle, inset far enough that every side label stays inside the card
    const tx = 48, ty = 98, tw = 52, th = 46;
    ctx.save(); ctx.fillStyle = 'rgba(28,97,90,.07)'; ctx.strokeStyle = '#1c615a'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx, ty - th); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(28,97,90,.55)'; ctx.lineWidth = 1.1; ctx.strokeRect(tx, ty - 8, 8, 8); ctx.restore();
    text(ctx, 'a', tx + tw / 2, ty + 9, { size: 11, weight: 800, italic: true, family: FONT.serif, color: '#10231d', align: 'center' });
    text(ctx, 'R − d', tx - 6, ty - th / 2, { size: 10.5, weight: 700, italic: true, family: FONT.serif, color: '#a84528', align: 'right' });
    text(ctx, 'R', tx + tw / 2 + 12, ty - th / 2 - 3, { size: 11.5, weight: 800, italic: true, family: FONT.serif, color: '#1c615a', align: 'left' });
    text(ctx, '(R − d)² + a² = R²', 116, 57, { size: 11.5, weight: 700, color: '#10231d' });
    text(ctx, '⇒  R = (a² + d²) / 2d', 116, 77, { size: 11.5, weight: 800, color: '#1c615a' });
    text(ctx, 'centre O sits above the entry point', 116, 97, { size: 10, color: '#6b7a74' });

    // ---------- field region ----------
    const fx0 = Math.max(10, X(-0.08 * a)), fx1 = Math.min(W - 14, Math.max(X(1.08 * a), X(a) + 72));
    const fy0 = Y(1.30 * dd), fy1 = Y(-0.40 * dd);
    ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(fx0, fy0, fx1 - fx0, fy1 - fy0, 10) : ctx.rect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    const fg = ctx.createLinearGradient(fx0, fy0, fx1, fy1); fg.addColorStop(0, 'rgba(37,99,235,.075)'); fg.addColorStop(1, 'rgba(28,97,90,.055)');
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = 'rgba(37,99,235,.28)'; ctx.lineWidth = 1.1; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.restore();
    for (let gx = fx0 + 22; gx < fx1 - 12; gx += 38) for (let gy = fy0 + 20; gy < fy1 - 10; gy += 38) {
      if (gx < fx0 + 112 && gy < fy0 + 30) continue; // keep the B caption clear
      if (gx > fx1 - 110 && gy < fy0 + 30) continue; // keep exit and d labels clear
      currentSymbol(ctx, gx, gy, 5, false, { color: 'rgba(37,99,235,.38)', width: 1.4 });
    }
    text(ctx, 'B into page ⊗', fx0 + 12, fy0 + 16, { size: 11, weight: 800, color: '#1e40af', align: 'left', bg: 'rgba(251,249,243,.9)', padX: 8, bgStroke: false });

    // ---------- circular geometry ----------
    const C = [X(0), Y(R)];
    // original, undeviated flight line (fully inside the stage now)
    ctx.save(); ctx.strokeStyle = 'rgba(81,98,92,.65)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(14, baseY); ctx.lineTo(Math.min(W - 30, X(a) + 92), baseY); ctx.stroke(); ctx.restore();
    text(ctx, 'undeviated path', 16, baseY - 9, { size: 10, color: '#6b7a74', weight: 600 });

    // radius lines, clipped to the stage; label R where it is actually visible
    ctx.save(); ctx.beginPath(); ctx.rect(8, 124, W - 16, H - 126); ctx.clip();
    ctx.strokeStyle = 'rgba(219,39,119,.68)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(C[0], C[1]); ctx.lineTo(X(0), baseY); ctx.stroke();
    const ex = X(a), ey = Y(dd);
    ctx.beginPath(); ctx.moveTo(C[0], C[1]); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.restore();
    if (C[1] > 128 && C[1] < baseY - 10) { dot(ctx, C[0], C[1], 4, COL.m); text(ctx, 'O', C[0] - 9, C[1] - 8, { size: 12, weight: 800, italic: true, family: FONT.serif, color: COL.m, align: 'right', bg: 'rgba(251,249,243,.86)' }); }
    // R value on the exit radius, clamped along the visible segment
    const tR = C[1] < 146 ? 1 : clamp((146 - ey) / (C[1] - ey), 0.08, 0.86);
    const rlx = ex + (C[0] - ex) * tR + 8, rly = ey + (C[1] - ey) * tR;
    text(ctx, `R = ${fmt(R * 100, 3)} cm`, clamp(rlx, 70, W - 120), Math.max(140, rly), { size: 11.5, weight: 800, color: COL.m, bg: 'rgba(255,253,248,.92)', bgStroke: 'rgba(219,39,119,.22)' });
    if (C[1] > 150 && C[1] < 1000) {
      const t2 = 0.52;
      text(ctx, 'R', X(0) + 8, baseY + (C[1] - baseY) * t2, { size: 12.5, weight: 700, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,253,248,.9)' });
    }

    // right-angle marker at the foot of the deflection
    ctx.save(); ctx.strokeStyle = 'rgba(81,98,92,.75)'; ctx.lineWidth = 1.2; ctx.strokeRect(X(a) - 9, baseY - 9, 9, 9); ctx.restore();

    // ---------- path: approach + circular arc ----------
    const arcR = R * scale;
    const angStart = Math.PI / 2, angEnd = Math.PI / 2 - Math.atan2(a, R - dd);
    const N = 48, arcPts = [];
    for (let i = 0; i <= N; i++) { const ang = angStart + (angEnd - angStart) * (i / N); arcPts.push([C[0] + arcR * Math.cos(ang), C[1] + arcR * Math.sin(ang)]); }
    const fullPath = [[14, baseY], ...arcPts];
    polyline(ctx, fullPath, { color: 'rgba(28,97,90,.16)', width: 7 });
    // animated particle along path (same arc-length parametrisation and timing)
    const segLen = [0];
    for (let i = 1; i < fullPath.length; i++) segLen.push(segLen[i - 1] + Math.hypot(fullPath[i][0] - fullPath[i - 1][0], fullPath[i][1] - fullPath[i - 1][1]));
    const total = segLen[segLen.length - 1];
    const u = ((s.t * 0.42) % 1 + 1) % 1; const target = u * total;
    let k = 1; while (k < segLen.length - 1 && segLen[k] < target) k++;
    const f = (target - segLen[k - 1]) / Math.max(1e-9, segLen[k] - segLen[k - 1]);
    const px = fullPath[k - 1][0] + (fullPath[k][0] - fullPath[k - 1][0]) * f, py = fullPath[k - 1][1] + (fullPath[k][1] - fullPath[k - 1][1]) * f;
    const drawnEnd = segLen[k - 1] + (segLen[k] - segLen[k - 1]) * f;
    const drawn = fullPath.filter((_, i) => segLen[i] <= drawnEnd).concat([[px, py]]);
    if (drawn.length > 1) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(28,97,90,.15)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(drawn[0][0], drawn[0][1]); for (const q of drawn) ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.shadowColor = 'rgba(28,97,90,.5)'; ctx.shadowBlur = 8; polyline(ctx, drawn, { color: '#1c615a', width: 3 });
      ctx.restore();
    }

    // ---------- dimensions ----------
    const dimY = baseY + 26;
    arrow(ctx, X(0), dimY, X(a), dimY, { color: '#10231d', width: 1.3, head: 6 });
    arrow(ctx, X(a), dimY, X(0), dimY, { color: '#10231d', width: 1.3, head: 6 });
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(0), baseY + 4); ctx.lineTo(X(0), dimY + 6); ctx.moveTo(X(a), baseY + 4); ctx.lineTo(X(a), dimY + 6); ctx.stroke(); ctx.restore();
    text(ctx, `a = ${p.a.toFixed(1)} cm`, (X(0) + X(a)) / 2, dimY + 16, { size: 12, weight: 800, color: '#10231d', align: 'center', bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(16,35,29,.12)' });
    arrow(ctx, X(a) + 22, baseY, X(a) + 22, ey, { color: '#a84528', width: 1.8, head: 6.5 });
    ctx.save(); ctx.strokeStyle = 'rgba(168,69,40,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(a) + 4, baseY); ctx.lineTo(X(a) + 28, baseY); ctx.moveTo(X(a) + 4, ey); ctx.lineTo(X(a) + 28, ey); ctx.stroke(); ctx.restore();
    text(ctx, `d = ${p.d.toFixed(1)} cm`, X(a) + 32, (baseY + ey) / 2, { size: 12, weight: 800, color: '#a84528', bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(168,69,40,.22)' });

    // ---------- entry point: velocity and force ----------
    const entry = [X(0), baseY];
    arrow(ctx, entry[0], entry[1], entry[0] + 48, entry[1], { color: '#0e7490', width: 2.6, head: 8.5 });
    text(ctx, 'v', entry[0] + 38, entry[1] + 15, { size: 14, weight: 700, italic: true, family: FONT.serif, color: '#0e7490' });
    arrow(ctx, entry[0], entry[1], entry[0], entry[1] - 52, { color: '#dc2626', width: 2.8, head: 9 });
    text(ctx, 'F = q v × B   (up ⇒ q > 0)', entry[0] + 9, entry[1] - 61, { size: 12, weight: 800, color: '#b91c1c', bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(220,38,38,.2)' });
    dot(ctx, entry[0], entry[1], 3.8, '#10231d', { ring: '#fbf9f3', ringW: 1.5 });
    text(ctx, 'entry', entry[0] - 4, entry[1] + 15, { size: 10, color: '#6b7a74', weight: 600, align: 'right' });

    // moving particle
    ctx.save(); ctx.shadowColor = COL.pos; ctx.shadowBlur = 15; dot(ctx, px, py, 9.5, COL.pos, { ring: '#fff', ringW: 2.2 }); ctx.restore();
    text(ctx, '+', px, py + .5, { size: 13, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
    // exit point
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.4)'; ctx.shadowBlur = 8; dot(ctx, ex, ey, 4.2, '#f97316', { ring: '#fff', ringW: 1.8 }); ctx.restore();
    text(ctx, 'exit (a, d)', ex + 11, ey - 13, { size: 10.5, color: '#51625c', weight: 700 });

    // ---------- answer panel (top-right) ----------
    panel(ctx, W - 224, 12, 212, 82, { fill: 'rgba(255,253,248,.95)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#a84528'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W - 214, 23); ctx.lineTo(W - 214, 39); ctx.stroke(); ctx.restore();
    text(ctx, 'Charge: POSITIVE (+)', W - 204, 31, { size: 12, weight: 800, color: '#b91c1c' });
    text(ctx, `R = (a² + d²)/2d = ${fmt(R * 100, 3)} cm`, W - 204, 53, { size: 11, color: '#10231d', weight: 600 });
    text(ctx, `p = qBR = ${fmt(d.mom, 3)} kg·m/s`, W - 204, 72, { size: 11, color: '#10231d', weight: 600 });

    // bottom caption chip
    text(ctx, 'Magnetic force is centripetal:  qvB = mv²/R  →  p = qBR', 16, H - 19, { size: 11, weight: 700, color: '#1c615a', bg: 'rgba(255,253,248,.9)', bgStroke: 'rgba(28,97,90,.18)' });
    void circle; void rad; void deflectionArc; void TAU; void bg; void FONT;
  },
  readouts(p, d) {
    return [
      { label: 'Radius of curvature R', value: fmt(d.R * 100, 4), unit: 'cm', color: COL.m },
      { label: 'Momentum p = qBR', value: fmt(d.mom, 4), unit: 'kg·m/s', color: COL.b },
      { label: 'Deflection angle θ = 2 arctan(d/a)', value: fmt((d.theta * 180) / Math.PI, 3), unit: '°', color: COL.v },
      { label: 'Sign of the charge', value: 'Positive (+)', color: COL.pos },
    ];
  },
  equations: (p, d) => [
    { tag: 'Geometry of the circular arc (chord a, sagitta d)', tex: String.raw`(R-d)^2+a^2=R^2\quad\Longrightarrow\quad R=\frac{a^2+d^2}{2d}` },
    { tag: 'Arc radius for the chosen numbers', tex: String.raw`R=\frac{(${texNum(d.a, 3)})^2+(${texNum(d.d, 3)})^2}{2(${texNum(d.d, 3)})}=${texNum(d.R, 3)}\ \text{m}` },
    { tag: 'Cyclotron formula (p = mv = qBR)', tex: String.raw`p=qBR=(${texNum(d.q, 3)})\,(${texNum(p.B, 3)})\,(${texNum(d.R, 3)})=${texNum(d.mom, 3)}\ \text{kg m/s}` },
    { tag: 'Sign from F = q v × B', tex: String.raw`\vv\times\vB=(\text{right})\times(\text{into page})=\text{up},\qquad \vF\text{ is up}\ \Longrightarrow\ q>0` },
  ],
  steps: [
    { title: 'Read the geometry: (R − d)² + a² = R²', params: { a: 10, d: 2, B: 0.5, q: 4 },
      text: 'The particle travels a circular arc of radius \\(R\\). After a horizontal distance \\(a\\) it has risen by \\(d\\), so the point \\((a,d)\\) lies on the circle centred at \\((0,R)\\): \\(a^2+(R-d)^2=R^2\\). Solving, \\(R=(a^2+d^2)/2d\\). With \\(a=10\\) cm and \\(d=2\\) cm, \\(R=26\\) cm.' },
    { title: 'Why is the charge positive?', params: { a: 10, d: 2, B: 0.5, q: 4 },
      text: 'The particle enters moving right, \\(\\vv=+\\hat{\\mathbf{x}}\\), while \\(\\vB\\) points <b>into the page</b> \\((-\\hat{\\mathbf{z}})\\). Then \\(\\vv\\times\\vB=\\hat{\\mathbf{x}}\\times(-\\hat{\\mathbf{z}})=+\\hat{\\mathbf{y}}\\), which is <b>upward</b>. The force is upward, in the same direction as \\(\\vv\\times\\vB\\), so \\(q\\) must be <b>positive</b>. (A negative charge would be deflected downward.)' },
    { title: 'The cyclotron formula gives the momentum', params: { a: 10, d: 2, B: 0.5, q: 4 },
      text: 'The magnetic force \\(qvB\\) is centripetal: \\(qvB=mv^2/R\\), i.e. \\(p=mv=qBR\\). Note that the speed and the particle’s mass never need to be known separately: the geometry gives \\(R\\) and the field gives \\(p\\). Change \\(B\\) or \\(q\\) and watch \\(p\\) scale linearly.' },
    { title: 'Larger deflection means a smaller radius', params: { a: 10, d: 4, B: 0.5, q: 4 },
      text: 'Doubling \\(d\\) to 4 cm bends the path more sharply: \\(R\\) drops from 26 cm to 14.5 cm, so for the same \\(q\\) and \\(B\\) the momentum must be smaller. The deflection angle \\(\\theta=2\\arctan(d/a)\\) grows from 22.6° to 43.6°.' },
    { title: 'Small-deflection limit', params: { a: 10, d: 0.6, B: 0.5, q: 4 },
      text: 'When \\(d\\ll a\\), \\(R=(a^2+d^2)/2d\\approx a^2/2d\\) becomes very large and \\(p\\approx qBa^2/2d\\). Here \\(d=0.6\\) cm gives \\(R\\approx 83.6\\) cm: a gentle bend that is hard to measure precisely, which is why Thomson used the sharpest curvature he could get.' },
  ],
  quiz: [
    { q: 'In Problem 1 the magnetic field points into the page and the particle is deflected upward. The charge is',
      options: ['Positive', 'Negative', 'Neutral', 'Cannot be determined without the mass'], answer: 0,
      explain: '\(\vv\) is to the right and \(\vB\) into the page, so \(\vv\times\vB\) is upward. The force is upward too, hence \(q>0\).' },
    { q: 'A particle with charge q = 4 nC is deflected by d = 2 cm over a horizontal distance a = 10 cm in B = 0.5 T. Its momentum is closest to',
      options: ['5.2×10⁻¹⁰ kg·m/s', '1.3×10⁻¹⁰ kg·m/s', '2.6×10⁻¹⁰ kg·m/s', '5.2×10⁻⁹ kg·m/s'], answer: 0,
      explain: '\(R=(a^2+d^2)/(2d)=(0.01+0.0004)/0.04=0.26\) m, so \(p=qBR=4\times10^{-9}\times0.5\times0.26=5.2\times10^{-10}\) kg·m/s.' },
    { q: 'If the same particle with the same momentum entered a field of twice the strength B, the deflection d (small-angle limit) would be',
      options: ['Unchanged', 'Halved', 'Doubled', 'Four times larger'], answer: 2,
      explain: '\(R=p/qB\) halves when B doubles. In the small-deflection limit \(R\approx a^2/2d\), so halving R doubles d.' },
  ],
};
