// 2.7 Exploration - moving a test charge: field work, external work and potential energy.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, charge, W, clamp, panel } from './_shared.js';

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
  const q1 = p.q1 * 1e-9, qt = p.qt * 1e-9, r1 = p.r1 / 100, r2 = p.r2 / 100;
  const V1 = C2.KE * q1 / r1, V2 = C2.KE * q1 / r2;
  const dV = V2 - V1;
  const Wext = C2.externalWork(qt, V1, V2);
  const Wf = C2.fieldWork(qt, V1, V2);
  const dU = qt * dV;
  const inward = r2 < r1;
  const same = Math.abs(r2 - r1) < 1e-12;
  return { q1, qt, r1, r2, V1, V2, dV, Wext, Wf, dU, inward, same, WextN: Wext * 1e9, WfN: Wf * 1e9, dUN: dU * 1e9 };
};

export default defineSim({
  id: 'sim27work', title: 'Moving a charge: field work, external work and potential energy',
  kicker: 'Exploration · §2.7',
  sub: 'The electric field is conservative, so the work done moving a test charge q_t between two points depends only on the potentials there: W_ext = q_t[V(P₂) − V(P₁)], whatever path is taken. The field itself does the opposite work, W_field = −q_tΔV, and the potential energy changes by ΔU = q_tΔV. Move the charge slowly so no kinetic energy is left over: then W_ext = ΔU exactly.',
  hint: 'Drag horizontally to move the test charge q_t from P₁ out to P₂ along the line from the fixed charge',
  params: [
    { key: 'q1', label: 'Fixed charge <span class="sym">q₁</span>', min: 1, max: 5, step: 0.5, value: 2, unit: 'nC' },
    { key: 'qt', label: 'Moving test charge <span class="sym">q_t</span>', min: -3, max: 3, step: 0.5, value: 1, unit: 'nC' },
    { key: 'r1', label: 'Start radius <span class="sym">r₁</span> of P₁', min: 2, max: 15, step: 0.5, value: 6, unit: 'cm' },
    { key: 'r2', label: 'End radius <span class="sym">r₂</span> of P₂', min: 2, max: 15, step: 0.5, value: 10, unit: 'cm' },
  ],
  drag: { x: 'r2' },
  legend: [
    { color: COL.pos, label: 'Fixed charge q₁' }, { color: COL.b, label: 'Test charge q_t on its path from P₁ to P₂' }, { color: COL.a, label: 'Start radius r₁ and end radius r₂' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 188, cy = 236, sc = 12.2;
    const x1 = cx + p.r1 * sc, x2 = cx + p.r2 * sc;
    // soft halo around the fixed charge q₁
    ctx.save();
    const qg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 64);
    qg.addColorStop(0, 'rgba(225,29,72,.22)'); qg.addColorStop(1, 'rgba(225,29,72,0)');
    ctx.fillStyle = qg; ctx.beginPath(); ctx.arc(cx, cy, 64, 0, TAU); ctx.fill(); ctx.restore();
    // concentric equipotentials through P₁ and P₂
    circle(ctx, cx, cy, p.r2 * sc, { color: 'rgba(124,58,237,.55)', width: 1.8, dash: [6, 5], fill: 'rgba(124,58,237,.035)' });
    circle(ctx, cx, cy, p.r1 * sc, { color: 'rgba(37,99,235,.5)', width: 1.5, dash: [6, 5], fill: 'rgba(37,99,235,.05)' });
    // legend swatches for the two equipotential circles (top-left corner, clear of the path)
    line(ctx, 20, 46, 46, 46, { color: COL.b, width: 1.8, dash: [5, 4] });
    tip(ctx, 'equipotential through P₁', 52, 46, { size: 10, weight: 700, color: COL.b });
    line(ctx, 20, 66, 46, 66, { color: COL.a, width: 1.8, dash: [5, 4] });
    tip(ctx, 'equipotential through P₂', 52, 66, { size: 10, weight: 700, color: COL.a });
    charge(ctx, cx, cy, true, 12, COL.pos);
    text(ctx, `q₁ = ${fnum(p.q1, 3)} nC (fixed)`, cx, cy + 30, { size: 10.8, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // curved path from P₁ to P₂ (only the endpoints matter)
    if (!d.same) {
      const midX = (x1 + x2) / 2, topY = cy - 76;
      const tx = x2 - midX, ty = (cy - 10) - (topY - 24), tl = Math.hypot(tx, ty) || 1;
      ctx.save(); ctx.strokeStyle = 'rgba(37,99,235,.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(x1, cy - 10); ctx.quadraticCurveTo(midX, topY - 24, x2 - tx / tl * 12, cy - 10 - ty / tl * 12); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]); ctx.beginPath();
      ctx.moveTo(x1, cy - 10); ctx.quadraticCurveTo(midX, topY - 24, x2, cy - 10); ctx.stroke(); ctx.restore();
      arrow(ctx, x2 - tx / tl * 18, cy - 10 - ty / tl * 18, x2, cy - 10, { color: COL.b, width: 2.4, head: 9 });
      tip(ctx, 'path taken: W depends only on the endpoints', midX, topY - 24, { size: 10, weight: 700, color: COL.b, align: 'center' });
    } else {
      tip(ctx, 'P₂ = P₁: no displacement, no work', x1 - 10, cy - 62, { size: 10, weight: 700, color: PAL.muted, align: 'right' });
    }
    // start marker P₁ with its labels above-left, clear of the incoming path
    circle(ctx, x1, cy, 7, { color: COL.b, width: 2.4, fill: '#fffdf8' });
    text(ctx, 'P₁', x1 - 14, cy - 24, { size: 10.8, weight: 800, color: COL.b, align: 'right', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    text(ctx, `r₁ = ${fnum(p.r1, 3)} cm`, x1 - 14, cy - 42, { size: 10, weight: 700, color: COL.b, align: 'right', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // test charge at P₂
    if (p.qt > 0) charge(ctx, x2, cy, true, 10);
    else if (p.qt < 0) charge(ctx, x2, cy, false, 10);
    else circle(ctx, x2, cy, 8, { color: PAL.muted, width: 2.4, fill: '#fffdf8' });
    text(ctx, 'P₂', x2 + 17, cy + 4, { size: 10.8, weight: 800, color: COL.a, bg: 'rgba(251,249,243,.92)', bgStroke: false });
    text(ctx, `r₂ = ${fnum(p.r2, 3)} cm`, x2, cy + 44, { size: 10, weight: 700, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    text(ctx, `q_t = ${fnum(p.qt, 3)} nC`, x2 - 22, cy - 22, { size: 10.6, weight: 800, color: p.qt > 0 ? COL.pos : p.qt < 0 ? COL.neg : PAL.muted, align: 'right', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // work arrow (horizontal, below the probe)
    const wl = 12 + 38 * Math.min(1, Math.abs(d.WextN) / 600);
    if (!d.same && Math.abs(d.WextN) > 1e-9) {
      const s = d.WextN >= 0 ? 1 : -1, wy = cy + 66;
      arrow(ctx, x2, wy, x2 + s * wl, wy, { color: COL.a, width: 3.2, head: 10, glow: 5 });
      text(ctx, d.WextN >= 0 ? 'W_ext > 0: agent pushes' : 'W_ext < 0: agent restrains', x2, wy + 19, { size: 10.2, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    }
    // readout ledger
    const lines = [
      ['External work W_ext = q_t[V(P₂) − V(P₁)]', `${fnum(d.WextN, 4)} nJ`, COL.a],
      ['Field work W_field = −q_tΔV', `${fnum(d.WfN, 4)} nJ`, COL.e],
      ['Potential energy change ΔU = q_tΔV', `${fnum(d.dUN, 4)} nJ`, COL.f],
      ['Potential at P₁: kq₁/r₁', `${fnum(d.V1, 4)} V`, COL.b],
      ['Potential at P₂: kq₁/r₂', `${fnum(d.V2, 4)} V`, COL.a],
      ['Potential difference ΔV = V₂ − V₁', `${fnum(d.dV, 4)} V`, PAL.ink2],
    ];
    const ledH = ledger(ctx, 432, 22, 312, 'Work and energy for the move', lines);
    // short notes under the ledger
    const notes = [
      ['W_ext = q_t ΔV depends only on the endpoints P₁ and P₂.', PAL.ink2],
      ['The field does the opposite work: W_field = −W_ext.', COL.e],
      ['Moving slowly: ΔU = W_ext = q_tΔV; energy is conserved.', COL.f],
      [d.same ? 'P₁ and P₂ coincide: ΔV = 0 and no work is done.' : d.WextN > 0 ? 'W_ext > 0: the agent pushes against the field.' : 'W_ext < 0: the field drives the motion; the agent restrains it.', COL.j],
      ['Flipping the sign of q_t reverses every work term.', PAL.muted],
    ];
    notes.forEach((nt, i) => tip(ctx, nt[0], 432, 22 + ledH + 23 + i * 21, { color: nt[1] }));
    // inset: V(r) = kq₁/r with P₁ and P₂ marked
    curveInset(ctx, 462, 312, 282, 118, {
      title: 'V(r) = kq₁/r at fixed q₁ (V)', xMin: 2, xMax: 15,
      fn: (rcm) => C2.KE * (p.q1 * 1e-9) / (rcm / 100),
      marks: [
        { x: p.r1, color: COL.b, label: Math.abs(p.r1 - p.r2) >= 1.2 ? 'P₁' : '' },
        { x: p.r2, color: COL.a, label: Math.abs(p.r1 - p.r2) >= 1.2 ? 'P₂' : 'P₁, P₂' },
      ],
    });
    footer(ctx, 'Drag the test charge between r₂ = 2 cm and 15 cm: W_field = −W_ext and ΔU = W_ext.', H);
    void probe; void line; void clamp; void bg; void note; void infoPanel;
  },
  readouts(p, d) {
    return [
      ro('External work W_ext = q_t[V(P₂) − V(P₁)]', fnum(d.WextN, 4), 'nJ', COL.a),
      ro('Field work W_field = −q_tΔV', fnum(d.WfN, 4), 'nJ', COL.e),
      ro('Potential energy change ΔU = q_tΔV', fnum(d.dUN, 4), 'nJ', COL.f),
      ro('Potential at P₁: kq₁/r₁', fnum(d.V1, 4), 'V', COL.b),
      ro('Potential at P₂: kq₁/r₂', fnum(d.V2, 4), 'V', COL.a),
      ro('Potential difference ΔV = V₂ − V₁', fnum(d.dV, 4), 'V', COL.ink2),
    ];
  },
  equations: (p, d) => [
    { tag: 'External work depends only on the endpoint potentials', tex: String.raw`W_{\text{ext}}=q_t\left[V(P_2)-V(P_1)\right]=q_t\,\Delta V` },
    { tag: 'The field does the opposite work', tex: String.raw`W_{\text{field}}=-q_t\,\Delta V=-W_{\text{ext}}` },
    { tag: 'Slow move: external work becomes potential energy', tex: String.raw`\Delta U=q_t\,\Delta V=W_{\text{ext}}` },
    { tag: 'Potentials at the endpoints', tex: String.raw`V_1=\frac{kq_1}{r_1}=${fnum(d.V1, 4)}\ \text{V},\qquad V_2=\frac{kq_1}{r_2}=${fnum(d.V2, 4)}\ \text{V}` },
    { tag: 'Current values', tex: String.raw`W_{\text{ext}}=q_t\Delta V=${fnum(d.WextN, 4)}\ \text{nJ}` },
  ],
  presets: [
    { label: 'Default: q_t = +1 nC pushed from 6 cm to 10 cm', params: { q1: 2, qt: 1, r1: 6, r2: 10 } },
    { label: 'Move inward: 6 cm → 3 cm', params: { q1: 2, qt: 1, r1: 6, r2: 3 } },
    { label: 'Move inward slightly: 6 cm → 2.5 cm', params: { q1: 2, qt: 1, r1: 6, r2: 2.5 } },
    { label: 'Negative test charge pulled outward (q₁ = 5 nC, q_t = −3 nC)', params: { q1: 5, qt: -3, r1: 6, r2: 12 } },
    { label: 'Larger positive charge, far outward move (q₁ = 5 nC, q_t = 2 nC, 2 → 15 cm)', params: { q1: 5, qt: 2, r1: 2, r2: 15 } },
  ],
  steps: [
    { title: 'Work depends only on the endpoints', params: { q1: 2, qt: 1, r1: 6, r2: 10 }, text: 'The fixed charge \\(q_1=2\\) nC makes potentials \\(V_1=kq_1/r_1\\approx299.6\\) V at \\(r_1=6\\) cm and \\(V_2=kq_1/r_2\\approx179.8\\) V at \\(r_2=10\\) cm. Moving \\(q_t=+1\\) nC from P₁ to P₂ needs external work \\(W_{\\text{ext}}=q_t(V_2-V_1)\\approx-119.8\\) nJ. The path drawn (or any other) gives the same number because the field is conservative.' },
    { title: 'Who does positive work here?', params: { q1: 2, qt: 1, r1: 6, r2: 10 }, text: 'Both charges are positive, so the field pushes the test charge outward. Over this outward move the field does \\(W_{\\text{field}}=-W_{\\text{ext}}\\approx+119.8\\) nJ, while the external agent must hold the charge back and does \\(-119.8\\) nJ. The potential energy falls by the same 119.8 nJ: \\(\\Delta U=q_t\\Delta V\\approx-119.8\\) nJ.' },
    { title: 'Pushing a like charge inward', params: { q1: 2, qt: 1, r1: 6, r2: 3 }, text: 'Now P₂ is at \\(r_2=3\\) cm, closer to \\(q_1\\), so \\(V_2\\approx599.2\\) V and \\(\\Delta V\\approx+299.6\\) V. The agent must push against the repulsion: \\(W_{\\text{ext}}\\approx+299.6\\) nJ, the field does \\(-299.6\\) nJ, and the potential energy rises by \\(299.6\\) nJ. The total work by all forces is zero for a slow move.' },
    { title: 'Closer in: the work grows fast', params: { q1: 2, qt: 1, r1: 6, r2: 2.5 }, text: 'Dragging the probe to \\(r_2=2.5\\) cm raises the potential at P₂ to \\(kq_1/r_2\\approx719.0\\) V, so \\(W_{\\text{ext}}=q_t\\Delta V\\approx+419.4\\) nJ. Because \\(V\\) climbs like \\(1/r\\), the last few centimetres near the charge cost much more work than the first ones.' },
    { title: 'A negative test charge reverses every sign', params: { q1: 5, qt: -3, r1: 6, r2: 12 }, text: 'Take \\(q_1=+5\\) nC and \\(q_t=-3\\) nC and move outward from 6 cm to 12 cm. The potentials are \\(V_1\\approx749.0\\) V and \\(V_2\\approx374.5\\) V, so \\(\\Delta V\\approx-374.5\\) V. Now \\(W_{\\text{ext}}=q_t\\Delta V\\approx+1124\\) nJ: because the test charge is negative it is attracted, and pulling it away takes positive external work. The field does \\(-1124\\) nJ and \\(\\Delta U\\approx+1124\\) nJ.' },
  ],
});