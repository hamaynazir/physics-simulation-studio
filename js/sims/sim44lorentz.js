// §4.3 — Lorentz force: F = q(E + v×B), circular motion, velocity selector and the cycloid drift.
import { COL, bg, text, arrow, polyline, dot, circle, FONT, TAU, panel, currentSymbol, clamp } from '../core/draw.js';
import { fmt, texNum, len } from '../core/vec.js';
import { solveFieldsExact, cyclotron, QE as qe, ME, MP as mp } from '../core/physics.js';

const PARTS = {
  p: { label: 'Proton', q: qe, m: mp, mark: '+', color: COL.pos },
  e: { label: 'Electron', q: -qe, m: ME, mark: '−', color: COL.neg },
  a: { label: 'Alpha (He²⁺)', q: 2 * qe, m: 6.6446573357e-27, mark: '2+', color: '#b45309' },
};

function lenUnit(x) {
  const a = Math.abs(x);
  if (a === 0) return { v: 0, u: 'm' };
  if (a < 1e-4) return { v: x * 1e6, u: 'µm' };
  if (a < 1e-2) return { v: x * 1e3, u: 'mm' };
  return { v: x, u: 'm' };
}
function timeUnit(x) {
  const a = Math.abs(x);
  if (!isFinite(a)) return { v: x, u: '' };
  if (a < 1e-6) return { v: x * 1e9, u: 'ns' };
  if (a < 1e-3) return { v: x * 1e6, u: 'µs' };
  if (a < 1) return { v: x * 1e3, u: 'ms' };
  return { v: x, u: 's' };
}
function energyUnit(J) {
  const eV = J / qe;
  if (Math.abs(eV) >= 1e6) return { v: eV / 1e6, u: 'MeV' };
  if (Math.abs(eV) >= 1e3) return { v: eV / 1e3, u: 'keV' };
  return { v: eV, u: 'eV' };
}

export default {
  id: 'sim44lorentz', title: 'Lorentz force: circles, selectors and drift', kicker: 'Exploration · §4.3–4.4',
  sub: 'A charged particle moves through uniform electric (orange) and magnetic (blue) fields. The magnetic force is always perpendicular to the velocity — it steers the particle but never changes its speed.',
  aspect: 1.62, animate: true, hint: 'Fields: B out of page ⊙ · E upward ↑',
  params: [
    { key: 'part', label: 'Particle', type: 'seg', value: 'p', options: [{ value: 'p', label: 'Proton' }, { value: 'e', label: 'Electron' }, { value: 'a', label: 'Alpha' }] },
    { key: 'B', label: 'Magnetic field <span class="sym">B</span> (out of page +)', min: -40, max: 40, step: 2, value: 20, unit: 'mT' },
    { key: 'E', label: 'Electric field <span class="sym">E</span> (upward +)', min: -40, max: 40, step: 1, value: 0, unit: 'kV/m' },
    { key: 'v', label: 'Initial speed <span class="sym">v</span>', min: 0.2, max: 3, step: 0.05, value: 1, fmt: (x) => `${x.toFixed(2)}×10⁶ m/s` },
  ],
  legend: [
    { color: COL.b, label: 'B out of page ⊙ / into page ⊗' },
    { color: COL.e, label: 'E field arrows' },
    { color: COL.v, label: 'Velocity v' },
    { color: COL.f, label: 'Magnetic force F_B' },
    { color: COL.e, label: 'Electric force F_E', kind: 'dash' },
  ],
  presets: [
    { label: 'Pure B — circular orbit', params: { part: 'p', B: 20, E: 0, v: 1 } },
    { label: 'Velocity selector (v = E/B)', params: { part: 'p', B: 20, E: 20, v: 1 } },
    { label: 'Too slow — cycloid drift', params: { part: 'p', B: 20, E: 20, v: 0.5 } },
    { label: 'Electron in pure B', params: { part: 'e', B: 20, E: 0, v: 1 } },
    { label: 'Electric field only', params: { part: 'p', B: 0, E: 20, v: 1 } },
  ],
  derive: (p) => {
    const pt = PARTS[p.part];
    const q = pt.q, m = pt.m;
    const Bv = [0, 0, p.B * 1e-3], Ev = [0, p.E * 1e3, 0], v0 = [p.v * 1e6, 0, 0];
    const omega = Math.abs(q * p.B * 1e-3 / m);
    const Tc = omega > 0 ? (2 * Math.PI) / omega : Infinity;
    let tWin;
    if (isFinite(Tc)) tWin = 1.25 * Tc;
    else {
      const aE = Math.abs(q * Ev[1] / m);
      tWin = aE > 1e-9 ? Math.sqrt(0.14 / aE) : 0.22 / len(v0);
    }
    const N = 280, pts = [];
    for (let i = 0; i <= N; i++) pts.push(solveFieldsExact(q, m, Ev, Bv, v0, [0, 0, 0], (i / N) * tWin).r);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const r of pts) { minX = Math.min(minX, r[0]); maxX = Math.max(maxX, r[0]); minY = Math.min(minY, r[1]); maxY = Math.max(maxY, r[1]); }
    // include origin and give degenerate ranges some room
    minX = Math.min(minX, 0); maxX = Math.max(maxX, 0); minY = Math.min(minY, 0); maxY = Math.max(maxY, 0);
    const spanX = Math.max(maxX - minX, 1e-12), spanY = Math.max(maxY - minY, 1e-12);
    const cyc = cyclotron({ q, m, B: p.B * 1e-3, v: p.v * 1e6, alpha: Math.PI / 2 });
    const R = cyc.R;
    const K = 0.5 * m * (p.v * 1e6) ** 2;
    const vd = [p.E * 1e3 / (p.B * 1e-3 || 1e-30), 0, 0];
    return { pt, q, m, Bv, Ev, v0, Tc, tWin, pts, N, minX, maxX, minY, maxY, spanX, spanY, R, T: Tc, K, vd: (p.B !== 0 && p.E !== 0) ? (p.E / p.B) * 1e6 : 0 };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbfaf6'); paper.addColorStop(.55, '#f8f6ef'); paper.addColorStop(1, '#f1eee5');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.035)'; ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 18; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();
    const mgn = 0.13;
    const availW = W * (1 - 2 * mgn), availH = H * (1 - 2 * mgn) - 8;
    const k = Math.min(availW / d.spanX, availH / d.spanY);
    const midX = (d.minX + d.maxX) / 2, midY = (d.minY + d.maxY) / 2;
    const cx = W / 2, cy = H / 2 + 4;
    const X = (x) => cx + (x - midX) * k, Y = (y) => cy - (y - midY) * k;

    // --- uniform fields ---
    if (Math.abs(p.B) > 1e-9) {
      const out = p.B > 0, sp = 46, off = 23;
      const ba = 0.2 + 0.22 * Math.min(1, Math.abs(p.B) / 40);
      for (let gx = off; gx < W; gx += sp) for (let gy = off + 16; gy < H - 34; gy += sp) currentSymbol(ctx, gx, gy, 5.2, out, { color: `rgba(37,99,235,${ba})`, width: 1.45 });
    }
    if (Math.abs(p.E) > 1e-9) {
      const up = p.E > 0, sp = 78, off = 39, L = 17;
      for (let gx = off; gx < W; gx += sp) for (let gy = off + 20; gy < H - 28; gy += sp) {
        arrow(ctx, gx, gy + (up ? L : -L), gx, gy + (up ? -L : L), { color: 'rgba(249,115,22,.36)', width: 1.8, head: 6.5 });
      }
    }

    // --- trajectory ---
    const px = d.pts.map((r) => [X(r[0]), Y(r[1])]);
    polyline(ctx, px, { color: 'rgba(28,97,90,.24)', width: 1.6, dash: [5, 6] });
    const tp = (s.t % d.tWin + d.tWin) % d.tWin;
    const frac = tp / d.tWin, idxF = frac * d.N;
    const iNow = Math.floor(idxF), i0 = Math.max(0, iNow - Math.floor(0.22 * d.N));
    const lead = d.pts.slice(i0, iNow + 1).map((r) => [X(r[0]), Y(r[1])]);
    const now = solveFieldsExact(d.q, d.m, d.Ev, d.Bv, d.v0, [0, 0, 0], tp);
    lead.push([X(now.r[0]), Y(now.r[1])]);
    if (lead.length > 1) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(28,97,90,.16)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(lead[0][0], lead[0][1]); for (const q of lead) ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.shadowColor = 'rgba(28,97,90,.5)'; ctx.shadowBlur = 7; polyline(ctx, lead, { color: '#1c615a', width: 2.9 });
      ctx.restore();
    }
    // Origin marker and faint launch tick.
    const oP = [X(0), Y(0)];
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.28)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(oP[0], oP[1], 4.5, 0, TAU); ctx.stroke(); ctx.restore();

    // --- particle & vectors ---
    const bx = X(now.r[0]), by = Y(now.r[1]);
    const vS = [now.v[0] / (p.v * 1e6), now.v[1] / (p.v * 1e6)];
    const FB = [d.q * (now.v[1] * d.Bv[2] - now.v[2] * d.Bv[1]), d.q * (now.v[2] * d.Bv[0] - now.v[0] * d.Bv[2])];
    const FE = [0, d.q * d.Ev[1]];
    const fScale = Math.max(len([FB[0], FB[1], 0]), len([FE[0], FE[1], 0]));
    const fpx = (f) => (fScale > 0 ? 46 / fScale : 0);
    const chipLabel = (base, sub, x, y, color, align) => {
      ctx.save(); ctx.font = 'italic 700 13px ' + FONT.serif; const bw = ctx.measureText(base).width;
      ctx.font = '700 10px ' + FONT.sans; const sw = sub ? ctx.measureText(sub).width + 1 : 0; ctx.restore();
      const wAll = bw + sw, hAll = 21;
      let x0 = align === 'right' ? x - wAll : x; x0 = clamp(x0, 6, W - wAll - 6); const y0 = clamp(y - hAll / 2, 6, H - 36 - hAll / 2);
      ctx.save(); ctx.fillStyle = 'rgba(255,253,248,.93)'; ctx.strokeStyle = 'rgba(16,35,29,.1)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0 - 5, y0, wAll + 10, hAll, 6) : ctx.rect(x0 - 5, y0, wAll + 10, hAll); ctx.fill(); ctx.stroke(); ctx.restore();
      text(ctx, base, x0, y0 + hAll / 2 + .5, { size: 13, weight: 700, italic: true, family: FONT.serif, color });
      if (sub) text(ctx, sub, x0 + bw + 1, y0 + hAll / 2 + 3.5, { size: 10, weight: 800, color });
    };
    const drawVec = (fx, fy, color, base, sub, dash) => {
      const L = Math.hypot(fx, fy); if (!(L > 1e-30)) return;
      const ex = bx + fx * fpx(fx, fy), ey = by - fy * fpx(fx, fy);
      if (Math.hypot(ex - bx, ey - by) < 4) return;
      ctx.save(); ctx.lineCap = 'round';
      if (!dash) { ctx.strokeStyle = color; ctx.globalAlpha = .13; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.restore();
      arrow(ctx, bx, by, ex, ey, { color, width: 2.8, head: 9, dash });
      const dx = ex - bx, dy = ey - by, dl = Math.hypot(dx, dy) || 1;
      const lx = ex + (dx / dl) * 24 + (dx >= 0 ? 7 : -7), ly = ey + (dy / dl) * 22 + (dy >= 0 ? 6 : -6);
      if (Math.hypot(lx - bx, ly - by) > 14) chipLabel(base, sub, dx >= 0 ? lx : lx - (base.length > 1 ? 0 : 0), ly, color, dx >= 0 ? 'left' : 'right');
    };
    drawVec(FE[0], FE[1], COL.e, 'F', 'E', [5, 4]);
    drawVec(FB[0], FB[1], COL.f, 'F', 'B');
    // velocity arrow with a soft halo
    const vn = Math.hypot(vS[0], vS[1]) || 1;
    const vx = bx + (vS[0] / vn) * 46, vy = by - (vS[1] / vn) * 46;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(8,145,178,.16)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(vx, vy); ctx.stroke(); ctx.restore();
    arrow(ctx, bx, by, vx, vy, { color: '#0e7490', width: 2.8, head: 9 });
    const vlx = bx + (vS[0] / vn) * 58, vly = by - (vS[1] / vn) * 58;
    chipLabel('v', '', vlx, vly, '#0e7490', 'left');
    ctx.save(); ctx.shadowColor = d.pt.color; ctx.shadowBlur = 15;
    dot(ctx, bx, by, 10, d.pt.color, { ring: '#fff', ringW: 2.2 });
    ctx.restore();
    text(ctx, d.pt.mark, bx, by + .5, { size: d.pt.mark.length > 1 ? 9.5 : 13, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });

    // --- case banner (top-left) and field-sense chip (top-right) ---
    let banner = '';
    const balanced = Math.abs(now.v[1]) < 1e-6 * p.v * 1e6 && Math.abs(p.E) > 1e-9 && Math.abs(p.B) > 1e-9 && Math.abs(p.v - Math.abs(p.E / p.B)) < 0.03;
    if (balanced) banner = 'qE and qvB cancel → straight line (velocity selector)';
    else if (Math.abs(p.B) < 1e-9) banner = 'E only: uniform acceleration (parabola)';
    else if (Math.abs(p.E) < 1e-9) banner = 'B only: uniform circular motion (speed constant)';
    else banner = 'Crossed E and B: circular motion + drift  v_d = E/B';
    ctx.save(); ctx.font = '700 12px ' + FONT.sans; const bnw = ctx.measureText(banner).width; ctx.restore();
    panel(ctx, 12, 11, bnw + 28, 30, { fill: 'rgba(255,253,248,.94)', r: 8, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = balanced ? '#1c615a' : '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(21, 19); ctx.lineTo(21, 33); ctx.stroke(); ctx.restore();
    text(ctx, banner, 30, 26, { size: 12, weight: 700, color: '#10231d' });
    // field-sense chip
    const bTxt = Math.abs(p.B) < 1e-9 ? 'B = 0' : p.B > 0 ? 'B ⊙ out of page' : 'B ⊗ into page';
    ctx.save(); ctx.font = '700 11px ' + FONT.sans; const btw = ctx.measureText(bTxt).width; ctx.restore();
    panel(ctx, W - btw - 34, 11, btw + 22, 28, { fill: 'rgba(255,253,248,.94)', r: 8, stroke: 'rgba(37,99,235,.22)' });
    text(ctx, bTxt, W - btw - 23, 26, { size: 11, weight: 700, color: '#1e40af' });

    // zero-work badge: size the card to the text so the last word is never clipped
    const workMsg = '· v ≈ 0  →  magnetic force does no work';
    ctx.save(); ctx.font = '700 11px ' + FONT.sans; const wmw = ctx.measureText(workMsg).width; ctx.restore();
    const wbW = Math.min(W - 36, 51 + wmw + 16), wbX = W - wbW - 14;
    panel(ctx, wbX, H - 48, wbW, 36, { fill: 'rgba(255,253,248,.94)', r: 8, stroke: 'rgba(220,38,38,.22)' });
    ctx.save(); ctx.shadowColor = 'rgba(220,38,38,.45)'; ctx.shadowBlur = 7; dot(ctx, wbX + 18, H - 30, 4.5, COL.f); ctx.restore();
    text(ctx, 'F', wbX + 31, H - 30, { size: 13, weight: 700, italic: true, family: FONT.serif, color: COL.f });
    text(ctx, 'B', wbX + 40, H - 27.5, { size: 10, weight: 800, color: COL.f });
    text(ctx, workMsg, wbX + 51, H - 29.5, { size: 11, weight: 700, color: '#10231d' });
    void circle;
  },
  readouts(p, d) {
    const R = lenUnit(d.R);
    const T = timeUnit(d.T);
    const K = energyUnit(d.K);
    return [
      { label: 'Cyclotron radius R', value: isFinite(d.R) && d.R > 0 ? fmt(R.v, 3) : '∞', unit: isFinite(d.R) && d.R > 0 ? R.u : '', color: COL.v },
      { label: 'Cyclotron period T', value: isFinite(d.T) ? fmt(T.v, 3) : '∞', unit: T.u, color: COL.b },
      { label: 'Kinetic energy K', value: fmt(K.v, 3), unit: K.u, color: COL.e },
      { label: 'Power delivered by F_B', value: '0', unit: 'W (always)', color: COL.f },
      { label: 'Drift speed |E/B|', value: p.B !== 0 && p.E !== 0 ? fmt(Math.abs(d.vd), 3) : '0', unit: 'm/s', color: COL.m },
      { label: 'Magnetic force |qvB|', value: fmt(Math.abs(d.q) * p.v * 1e6 * Math.abs(p.B) * 1e-3, 3), unit: 'N', color: COL.muted },
    ];
  },
  equations: (p, d) => {
    const eqs = [
      { tag: 'Lorentz force law', tex: String.raw`\vF=q\left(\vE+\vv\times\vB\right)` },
      { tag: 'Magnetic forces do no work', tex: String.raw`P_{\text{mag}}=\vF_{\text{mag}}\cdot\vv=q(\vv\times\vB)\cdot\vv\equiv 0` },
    ];
    if (p.B !== 0) {
      eqs.push({ tag: 'Cyclotron radius from qvB = mv²/R', tex: String.raw`R=\frac{m v_\perp}{|q|\,|B|}=${texNum(d.R, 3)}\ \text{m},\qquad T=\frac{2\pi m}{|q|\,|B|}=${texNum(d.T, 3)}\ \text{s}` });
    }
    if (p.B !== 0 && p.E !== 0) eqs.push({ tag: 'Zero deflection when qE = qvB', tex: String.raw`v=\frac{E}{B}=\frac{${texNum(p.E, 3)}\times10^{3}}{${texNum(p.B, 3)}\times10^{-3}}=${texNum(Math.abs(p.E / p.B) * 1e6, 3)}\ \text{m/s}\quad(\text{drift } \vv_d=\vE\times\vB/B^2)` });
    return eqs;
  },
  steps: [
    { title: 'Pure magnetic field: a circle at constant speed', params: { part: 'p', B: 20, E: 0, v: 1 },
      text: 'With only \\(\\vB\\) present the force \\(\\vF=q\\,\\vv\\times\\vB\\) is always perpendicular to \\(\\vv\\). It bends the path into a circle of radius \\(R=mv/qB\\): the proton turns <b>clockwise</b> here because \\(\\vB\\) points out of the page. The speed — and therefore the kinetic energy — never changes.' },
    { title: 'The magnetic force does zero work', params: { part: 'p', B: 20, E: 0, v: 1 },
      text: 'In a small displacement \\(d\\vdl=\\vv\\,dt\\), the work is \\(dW=\\vF\\cdot d\\vdl=q(\\vv\\times\\vB)\\cdot\\vv\\,dt=0\\). Watch the badge: \\(\\vF_B\\cdot\\vv=0\\) at every instant. A static magnetic field can redirect a charge, never speed it up.' },
    { title: 'Add an electric field: the velocity selector', params: { part: 'p', B: 20, E: 20, v: 1 },
      text: 'Now \\(\\vE\\) points up and pulls the positive proton up, while the magnetic force pushes it down. When \\(qE=qvB\\) — that is, \\(v=E/B=1.0\\times10^6\\) m/s — the forces cancel exactly and the particle flies straight through. This is Thomson’s crossed-field selector from Problem 2.' },
    { title: 'Out of balance: a drifting cycloid', params: { part: 'p', B: 20, E: 20, v: 0.5 },
      text: 'At half the balancing speed the electric force wins at first, but as the particle speeds up the magnetic force grows and turns it back. The result is a looping <b>cycloid</b> whose average drift is \\(\\vv_d=\\vE\\times\\vB/B^2\\) — here 1.0×10⁶ m/s to the right, the same drift speed as the selector, independent of the particle’s charge or mass.' },
    { title: 'Change the particle: the electron', params: { part: 'e', B: 20, E: 0, v: 1 },
      text: 'An electron has the opposite charge, so \\(q\\,\\vv\\times\\vB\\) reverses: it circles the other way (<b>anticlockwise</b> here). Its mass is about 1836 times smaller, so the radius \\(R=mv/qB\\) is tiny and the period \\(T=2\\pi m/qB\\) is nanoseconds. The cyclotron formula works for both signs of \\(q\\).' },
  ],
  quiz: [
    { q: 'A proton moves horizontally to the right through a uniform magnetic field pointing out of the page. The magnetic force on it is',
      options: ['Upward', 'Downward', 'Into the page', 'Zero'], answer: 1,
      explain: '\(\vF=q\,\vv\times\vB\). With \(\vv=+v\hat{\mathbf{x}}\) and \(\vB=+B\hat{\mathbf{z}}\), \(\hat{\mathbf{x}}\times\hat{\mathbf{z}}=-\hat{\mathbf{y}}\): downward. (Check with the right hand; it is also the direction that bends the path clockwise.)' },
    { q: 'A charged particle enters a region of uniform B perpendicular to its velocity. Which quantity stays constant?',
      options: ['Velocity vector', 'Momentum vector', 'Kinetic energy', 'The direction of the force'], answer: 2,
      explain: 'The magnetic force is always perpendicular to \(\vv\), so it changes direction but not speed: kinetic energy and speed are constant, while the velocity and momentum vectors rotate.' },
    { q: 'In a crossed E and B velocity selector, particles pass undeflected when',
      options: ['v = EB', 'v = E/B', 'v = B/E', 'v = E²/B'], answer: 1,
      explain: 'Zero deflection needs qE = qvB, so v = E/B. The charge q cancels — the selector works for any charge and mass.' },
    { q: 'An electron and a proton with the same speed enter the same uniform B perpendicular to the field. Compared with the proton, the electron’s orbit has',
      options: ['A much smaller radius and circles the opposite way', 'A much larger radius and circles the same way', 'The same radius but circles the opposite way', 'A much smaller radius and circles the same way'], answer: 0,
      explain: '\(R=mv/(|q|B)\): the electron’s mass is ~1836 times smaller, so R is ~1836 times smaller. Its charge is opposite, so it circulates in the opposite sense.' },
  ],
};
