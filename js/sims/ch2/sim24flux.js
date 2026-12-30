// 2.4 Exploration - flux and Gauss's law: enclosed charge is what counts.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, gaussCircle, fieldLines, charge, W, clamp, panel } from './_shared.js';

// --- Stage 3 "Scientific Atelier" canvas kit (layout only; no physics here) ---
const PAL = { paper0: '#fdfbf6', paper1: '#f3ecdf', panel: 'rgba(251,249,243,.96)', panelLine: '#d6ccb9', rule: '#e3dac9', ink: '#10231d', ink2: '#2c3d36', muted: '#58655e', brass: '#c39a5f', copper: '#a84528', teal: '#1c615a' };

function paper(ctx, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.paper0); g.addColorStop(1, PAL.paper1);
  ctx.save();
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W * 0.33, H * 0.58, 24, W * 0.33, H * 0.58, W * 0.74);
  r.addColorStop(0, 'rgba(255,255,255,.66)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(195,154,95,.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(14, 25); ctx.lineTo(14, 14); ctx.lineTo(25, 14); ctx.stroke();
  ctx.restore();
}

/** Warm-paper card with a soft shadow. */
function card(ctx, x, y, w, h, r = 8) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,35,29,.20)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 9;
  panel(ctx, x, y, w, h, { fill: PAL.panel, stroke: 'transparent', r });
  ctx.restore();
  panel(ctx, x, y, w, h, { fill: 'transparent', stroke: PAL.panelLine, r });
}

/** Readout panel: brass marker, ink title, ruled rows of label + value. */
function ledger(ctx, x, y, w, title, lines, o = {}) {
  const lh = o.lh ?? 19, h = o.h ?? 36 + lines.length * lh;
  card(ctx, x, y, w, h);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(x + 13, y + 11, 3, 12); ctx.restore();
  text(ctx, title, x + 22, y + 18, { size: 11.4, weight: 800, color: PAL.ink });
  line(ctx, x + 12, y + 29.5, x + w - 12, y + 29.5, { color: PAL.rule, width: 1 });
  lines.forEach((ln, i) => {
    const yy = y + 42 + i * lh;
    if (Array.isArray(ln)) {
      text(ctx, ln[0], x + 13, yy, { size: 11.2, weight: 600, color: PAL.muted });
      text(ctx, ln[1], x + w - 13, yy, { size: 11.5, weight: 800, color: ln[2] ?? PAL.ink, align: 'right', bg: 'rgba(251,249,243,.96)', bgStroke: false });
    } else {
      text(ctx, ln, x + 13, yy, { size: 11.2, weight: 700, color: o.color ?? PAL.ink2 });
    }
  });
  return h;
}

/** One-line annotation on the paper with a warm backing. */
function tip(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, {
    size: o.size ?? 10.6, weight: o.weight ?? 600, color: o.color ?? PAL.ink2, align: o.align ?? 'left',
    bg: o.bg === null ? undefined : (o.bg ?? 'rgba(251,249,243,.93)'), bgStroke: false,
  });
}

/** Footer interaction hint with a brass tick. */
function footer(ctx, str, H) {
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(16, H - 20, 12, 2); ctx.restore();
  text(ctx, str, 34, H - 19, { size: 10.3, weight: 600, color: PAL.muted });
}

/** Small curve inset with an operating point (and optional marks). */
function curveInset(ctx, bx, by, bw, bh, spec) {
  const px = bx + 46, py = by + 33, pw = bw - 58, ph = bh - 33 - 23;
  card(ctx, bx, by, bw, bh);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(bx + 12, by + 9, 3, 11); ctx.restore();
  text(ctx, spec.title, bx + 21, by + 15, { size: 10.4, weight: 800, color: PAL.ink });
  const N = 110, xs = [], ys = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= N; i++) {
    const xv = spec.xMin + (spec.xMax - spec.xMin) * i / N;
    const yv = spec.fn(xv); xs.push(xv); ys.push(yv);
    if (Number.isFinite(yv)) { lo = Math.min(lo, yv); hi = Math.max(hi, yv); }
  }
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  let y0 = spec.yMin ?? Math.min(0, lo), y1 = spec.yMax ?? Math.max(0, hi);
  if (spec.yMin == null) y0 = y0 < 0 ? y0 * 1.15 : 0;
  if (spec.yMax == null) y1 = y1 > 0 ? y1 * 1.15 : 0;
  if (y1 - y0 < 1e-30) y1 = y0 + 1;
  const X = (v) => px + ((v - spec.xMin) / (spec.xMax - spec.xMin || 1)) * pw;
  const Y = (v) => py + ph - ((v - y0) / (y1 - y0)) * ph;
  ctx.save(); ctx.fillStyle = '#fffdf8'; ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) { const yy = Math.round(py + ph * i / 3) + .5; ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke(); }
  ctx.strokeStyle = '#d3c8b4'; ctx.strokeRect(px + .5, py + .5, pw, ph);
  if (y0 < 0 && y1 > 0) { ctx.strokeStyle = '#b9ad98'; ctx.setLineDash([3, 3]); const yz = Math.round(Y(0)) + .5; ctx.beginPath(); ctx.moveTo(px, yz); ctx.lineTo(px + pw, yz); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  ctx.strokeStyle = PAL.copper; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let started = false; ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) { started = false; continue; }
    const qx = X(xs[i]), qy = Y(clamp(ys[i], y0, y1));
    if (!started) { ctx.moveTo(qx, qy); started = true; } else ctx.lineTo(qx, qy);
  }
  ctx.stroke();
  ctx.restore();
  const marks = spec.marks ?? (Number.isFinite(spec.curX) ? [{ x: spec.curX }] : []);
  for (const m of marks) {
    if (!(m.x >= spec.xMin && m.x <= spec.xMax)) continue;
    const mx = X(m.x), mv = spec.fn(m.x), col = m.color ?? PAL.teal;
    line(ctx, mx, py, mx, py + ph, { color: col, width: 1.2, dash: [4, 3], alpha: 0.75 });
    if (Number.isFinite(mv)) dot(ctx, mx, Y(clamp(mv, y0, y1)), 4.4, col, { ring: '#fffdf8', ringW: 2 });
    if (m.label) text(ctx, m.label, clamp(mx, px + 10, px + pw - 10), py - 8, { size: 10, weight: 800, color: col, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
  }
  text(ctx, fnum(y1, 3), px - 5, py + 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(y0, 3), px - 5, py + ph - 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  if (y0 < 0 && y1 > 0) text(ctx, '0', px - 5, Y(0), { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(spec.xMin, 3), px, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
  text(ctx, fnum(spec.xMax, 3), px + pw, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
}
// --- end canvas kit ---
const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100;
  const inside = (p.mode || 'inside') === 'inside';
  const Qenc = inside ? q : 0;
  const flux = Qenc / C2.EPS0;
  const surface = C2.KE * 4 * Math.PI * Math.abs(q) / (R * R) * (inside ? 1 : 0);
  return { q, R, inside, Qenc, flux, surface, zero: q === 0 };
};

export default defineSim({
  id: 'sim24flux', title: "Flux and Gauss's law: enclosed charge is what counts",
  kicker: 'Exploration · §2.4',
  sub: 'Electric flux counts how many field lines pierce a surface. Through a closed Gaussian surface the net flux is Q_enclosed/ε₀: lines from a charge outside enter and leave in equal numbers and cancel, whatever the size or shape of the surface.',
  hint: 'Drag horizontally to grow or shrink the Gaussian sphere',
  params: [
    { key: 'mode', type: 'seg', label: 'Charge position', value: 'inside', options: [{ value: 'inside', label: 'Inside the sphere' }, { value: 'outside', label: 'Outside the sphere' }] },
    { key: 'q', label: 'Charge <span class="sym">q</span>', min: -5, max: 5, step: 0.5, value: 2, unit: 'nC' },
    { key: 'R', label: 'Gaussian radius <span class="sym">R</span>', min: 1, max: 6, step: 0.1, value: 3, unit: 'cm' },
  ],
  drag: { x: 'R' },
  legend: [
    { color: COL.a, label: 'Gaussian surface' }, { color: COL.b, label: 'Field lines of q' },
    { color: COL.e, label: 'Outward flux' }, { color: COL.neg, label: 'Inward flux' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 286, cy = 286;
    const Rpx = 50 + (p.R / 6) * 70;
    const qx = d.inside ? cx : cx + Rpx + 56, qy = d.inside ? cy : cy - 28;
    const qSign = d.q > 0 ? 1 : d.q < 0 ? -1 : 0;
    // the Gaussian surface encloses the active region: teal wash inside
    ctx.save();
    const sg = ctx.createRadialGradient(cx, cy, Rpx * 0.12, cx, cy, Rpx);
    sg.addColorStop(0, 'rgba(28,97,90,.11)'); sg.addColorStop(.72, 'rgba(28,97,90,.05)'); sg.addColorStop(1, 'rgba(28,97,90,.02)');
    ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, TAU); ctx.fillStyle = sg; ctx.fill();
    ctx.restore();
    if (qSign !== 0) {
      const ch = [{ x: qx, y: qy, q: qSign }];
      // two passes: a wide faint halo under a crisp line
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, TAU); ctx.clip();
      fieldLines(ctx, ch, { H, seeds: ch, per: 16, step: 5, maxSteps: 260, r0: 15, width: 4.4, alpha: 0.10, bounds: [cx - Rpx, cx + Rpx, cy - Rpx, cy + Rpx] });
      fieldLines(ctx, ch, { H, seeds: ch, per: 16, step: 5, maxSteps: 260, r0: 15, width: 1.5, alpha: 0.6, bounds: [cx - Rpx, cx + Rpx, cy - Rpx, cy + Rpx] });
      ctx.restore();
      fieldLines(ctx, ch, { H, seeds: ch, per: 16, step: 5, maxSteps: 130, r0: 15, width: 1.5, alpha: 0.6, bounds: [4, W - 4, 4, H - 4] });
    }
    gaussCircle(ctx, cx, cy, Rpx, '', { color: 'rgba(124,58,237,.9)', fill: 'rgba(0,0,0,0)' });
    // flux arrows on the Gaussian surface, taken from the actual field direction there
    if (qSign !== 0) {
      for (let k = 0; k < 16; k++) {
        const th = (k + 0.5) / 16 * TAU;
        const n = [Math.cos(th), Math.sin(th)];
        const sx = cx + n[0] * Rpx, sy = cy + n[1] * Rpx;
        const dx = sx - qx, dy = sy - qy, r2 = dx * dx + dy * dy;
        const dp = (dx * n[0] + dy * n[1]) * qSign / r2;
        if (Math.abs(dp) < 1e-6) continue;
        const out = dp > 0;
        const len = 15 + 9 * Math.min(1, Math.abs(dp) * Rpx * Rpx);
        arrow(ctx, sx, sy, sx + (out ? 1 : -1) * n[0] * len, sy + (out ? 1 : -1) * n[1] * len, { color: out ? COL.e : COL.neg, width: 2.1, head: 7, alpha: 0.92 });
      }
    }
    // surface label above the sphere, drawn over the arrow tips
    text(ctx, `Gaussian surface  R = ${fnum(p.R, 3)} cm`, cx, cy - Rpx - 14, { size: 10.6, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // charge marker, with its label beneath so the disc is never covered
    if (qSign !== 0) charge(ctx, qx, qy, d.q > 0, 13);
    else circle(ctx, qx, qy, 11, { color: COL.muted, width: 2, fill: 'rgba(251,249,243,.92)' });
    text(ctx, d.zero ? 'q = 0' : `q = ${fnum(p.q, 3)} nC`, qx, qy + 28, { size: 11.5, weight: 800, color: d.q > 0 ? COL.pos : d.q < 0 ? COL.neg : PAL.muted, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    if (!d.inside) tip(ctx, 'charge outside the surface', qx, qy - 28, { size: 10.4, align: 'center', color: PAL.muted });
    // net-flux stamp under the sphere
    text(ctx, d.inside ? `Φ_net = q/ε₀ = ${fnum(d.flux, 4)} V·m` : 'Φ_net = 0  (in = out)', cx, cy + Rpx + 22, { size: 10.8, weight: 800, color: d.inside ? COL.a : PAL.muted, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // readout ledger
    const lines = [
      ['Net flux Φ_E = Q_encl/ε₀', `${fnum(d.flux, 4)} V·m`, COL.a],
      ['Enclosed charge Q_encl', `${fnum(d.Qenc * 1e9, 3)} nC`, d.inside ? COL.pos : PAL.muted],
      ['Charge q position', d.inside ? 'inside the sphere' : 'outside the sphere', d.inside ? COL.j : COL.f],
      ['Outward minus inward lines', d.inside ? (d.q > 0 ? 'all outward (out > in)' : d.q < 0 ? 'all inward (in > out)' : 'no lines') : 'equal: they cancel', d.inside ? COL.e : PAL.muted],
    ];
    ledger(ctx, 16, 14, 312, "Gauss's law for a closed surface", lines);
    tip(ctx, 'Orange arrows: flux leaving the surface.', 446, 152, { color: COL.e });
    tip(ctx, 'Blue arrows: flux entering the surface.', 446, 176, { color: COL.neg });
    tip(ctx, 'The net flux counts outward minus inward.', 446, 200);
    const foot = d.inside
      ? ['A charge inside: every line crosses the surface once,', 'so the net flux is q/ε₀ — whatever the radius R.']
      : ['A charge outside: every line that enters one side leaves', 'on the other, so the net flux through the surface is zero.'];
    foot.forEach((ln, i) => tip(ctx, ln, 446, 356 + i * 18, { size: 10.5 }));
    void clamp;
  },
  readouts(p, d) {
    return [
      ro('Net electric flux Φ_E = ∮E·dA', fnum(d.flux, 4), 'V·m', COL.a),
      ro('Enclosed charge Q_encl', fnum(d.Qenc * 1e9, 3), 'nC', d.inside ? COL.pos : COL.muted),
      ro('Source charge q', fnum(p.q, 3), 'nC', d.q >= 0 ? COL.pos : COL.neg),
      ro('Gaussian radius R', fnum(p.R, 3), 'cm', COL.b),
      ro('Charge position relative to the surface', d.inside ? 'inside' : 'outside', '', d.inside ? COL.j : COL.f),
    ];
  },
  equations: (p, d) => [
    { tag: "Gauss's law for any closed surface", tex: String.raw`\Phi_E=\oint_S\vE\cdot d\vA=\frac{Q_{\text{enclosed}}}{\varepsilon_0}` },
    { tag: d.inside ? 'Charge inside: the surface encloses all of q' : 'Charge outside: the enclosed charge is zero', tex: d.inside ? String.raw`Q_{\text{enclosed}}=q=${fnum(d.q * 1e9, 3)}\times10^{-9}\ \text{C}\quad\Rightarrow\quad \Phi_E=\frac{q}{\varepsilon_0}=${fnum(d.flux, 4)}\ \text{V·m}` : String.raw`Q_{\text{enclosed}}=0\quad\Rightarrow\quad \Phi_E=0` },
    { tag: 'Unit check: 1 V·m = 1 N·m²/C', tex: String.raw`[\Phi_E]=\frac{\text{C}}{\text{F/m}}=\frac{\text{C}\cdot\text{V}}{\text{C}}\cdot\text{m}=\text{V·m}` },
    { tag: 'The radius R of the Gaussian sphere does not appear', tex: String.raw`\Phi_E(R)=\text{constant}\quad\text{for a fixed enclosed charge}` },
    { tag: 'Qualitative picture: lines from an outside charge enter and leave', tex: String.raw`\Phi_{\text{in}}=\Phi_{\text{out}}\quad\Rightarrow\quad \Phi_{\text{net}}=0` },
  ],
  presets: [
    { label: 'Charge inside (q = 2 nC, R = 3 cm)', params: { mode: 'inside', q: 2, R: 3 } },
    { label: 'Same charge placed outside (R = 3 cm)', params: { mode: 'outside', q: 2, R: 3 } },
    { label: 'Negative charge inside (q = −3 nC, R = 4 cm)', params: { mode: 'inside', q: -3, R: 4 } },
    { label: 'Large Gaussian sphere, charge inside (R = 6 cm)', params: { mode: 'inside', q: 5, R: 6 } },
    { label: 'Small sphere, charge outside (q = −4 nC, R = 1 cm)', params: { mode: 'outside', q: -4, R: 1 } },
  ],
  steps: [
    { title: 'Flux through a closed surface', params: { mode: 'inside', q: 2, R: 3 }, text: 'Flux counts field lines piercing the surface. With \\(q=2\\) nC inside, lines leave the charge in every direction and each one crosses the violet Gaussian sphere once, outward. The net outward flux is \\(q/\\varepsilon_0\\approx 226\\) V·m. The arrows on the surface show the local flux \\(\\vE\\cdot d\\vA\\): orange points outward, blue inward.' },
    { title: 'Drag the surface to resize it', params: { mode: 'inside', q: 2, R: 6 }, text: 'Growing the sphere to \\(R=6\\) cm makes it bigger, but every line from the inside charge still crosses it exactly once. \\(\\Phi_E=q/\\varepsilon_0\\) is unchanged; the field \\(E\\propto1/R^2\\) falls while the area \\(4\\pi R^2\\) grows by the same factor.' },
    { title: 'Move the charge outside', params: { mode: 'outside', q: 2, R: 3 }, text: 'Now the charge sits outside the sphere. Field lines cross the surface twice: in on the near side (blue inward arrows, negative flux) and out on the far side (orange outward arrows, positive flux). The two amounts are equal, so the net flux is zero.' },
    { title: 'A negative charge inside', params: { mode: 'inside', q: -3, R: 4 }, text: 'For \\(q=-3\\) nC every line points toward the charge: the flux is inward and negative, \\(\\Phi_E=-3\\times10^{-9}/\\varepsilon_0\\approx-339\\) V·m. Gauss’s law keeps the sign of the enclosed charge.' },
    { title: "Gauss's law in words", params: { mode: 'inside', q: 5, R: 5 }, text: 'Net flux through any closed surface = enclosed charge / \\(\\varepsilon_0\\). Charge outside never contributes. That is why a Gaussian surface is chosen to match the symmetry of a charge distribution: on it \\(|\\vE|\\) is constant and parallel to \\(d\\vA\\), so \\(\\oint\\vE\\cdot d\\vA=E\\,A\\).' },
  ],
});