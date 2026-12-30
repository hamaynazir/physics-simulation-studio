// §4.6 — Continuity equation: charge in a control volume changes by I_in − I_out.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, rr, clamp } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { stepCharge } from '../core/physics.js';

const Q0 = 2.0; // initial charge (C) inside the control volume

export default {
  id: 'sim46continuity', title: 'The continuity equation in action', kicker: 'Exploration · §4.6',
  sub: 'Charge flows into and out of a box. Whatever leaves must be paid for by what is stored inside: dQ/dt = I_in − I_out. Reverse the imbalance and watch the charge pile up or drain away.',
  aspect: 1.62, animate: true, live: true, hint: 'dQ/dt = I_in − I_out',
  params: [
    { key: 'Iin', label: 'Inflow <span class="sym">I_in</span>', min: 0, max: 5, step: 0.1, value: 2.4, unit: 'A' },
    { key: 'Iout', label: 'Outflow <span class="sym">I_out</span>', min: 0, max: 5, step: 0.1, value: 1.2, unit: 'A' },
    { key: 'speed', label: 'Animation speed', min: 0.2, max: 2, step: 0.1, value: 1, fmt: (v) => `${v.toFixed(1)}×` },
  ],
  legend: [
    { color: COL.j, label: 'Positive charge / conventional current' },
    { color: COL.e, label: 'Inflow pipe (left)' },
    { color: COL.m, label: 'Outflow pipe (right)' },
  ],
  presets: [
    { label: 'Accumulating charge (I_in > I_out)', params: { Iin: 2.4, Iout: 1.2, speed: 1 } },
    { label: 'Steady state (I_in = I_out)', params: { Iin: 2, Iout: 2, speed: 1 } },
    { label: 'Draining (I_out > I_in)', params: { Iin: 0.8, Iout: 2.4, speed: 1 } },
    { label: 'No flow at all', params: { Iin: 0, Iout: 0, speed: 1 } },
  ],
  derive: (p) => ({ net: p.Iin - p.Iout }),
  onRestart(s) { s.local.Q = Q0; s.local.hist = []; s.local.tLimit = 0; },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const L = s.local;
    if (L.Q == null) { L.Q = Q0; L.hist = []; L.tLimit = 0; }
    // advance physics with wall-clock dt × animation speed
    if (s.playing) {
      const dt = s.dt * p.speed;
      const r = stepCharge(L.Q, p.Iin, p.Iout, dt);
      L.Q = r.Q; L.actualOut = r.actualIout;
      L.accum = (L.accum ?? 0) + dt;
      if (L.accum > 0.08) { L.hist.push(L.Q); if (L.hist.length > 260) L.hist.shift(); L.accum = 0; }
    }
    const actualOut = L.actualOut ?? p.Iout;
    const empty = L.Q <= 1e-6 && p.Iout > p.Iin;
    L.tLimit = empty ? (L.tLimit || 0) + 1 : 0;

    // layout: box + pipes occupy the left ~3/4, clear of the right-hand graph column
    const gx = W * 0.76, gy = 44, gw = W - gx - 12, gh = H * 0.44;
    const pipeEnd = gx - 14;
    const bx0 = W * 0.20, bx1 = W * 0.56, by0 = H * 0.27, by1 = H * 0.76;
    const cy = H * 0.52;
    // pipes
    ctx.save(); rr(ctx, 10, cy - 20, bx0 - 10, 40, 8); ctx.fillStyle = 'rgba(249,115,22,.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(249,115,22,.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    rr(ctx, bx1, cy - 20, pipeEnd - bx1, 40, 8); ctx.fillStyle = 'rgba(219,39,119,.09)'; ctx.fill(); ctx.strokeStyle = 'rgba(219,39,119,.55)'; ctx.stroke(); ctx.restore();
    text(ctx, 'IN', 20, cy - 30, { size: 10.5, weight: 800, color: '#c2410c' });
    text(ctx, 'OUT', pipeEnd - 10, cy - 30, { size: 10.5, weight: 800, color: COL.mDark, align: 'right' });
    // control volume box
    ctx.save(); rr(ctx, bx0, by0, bx1 - bx0, by1 - by0, 16); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fill(); ctx.strokeStyle = '#94a9cc'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.restore();
    text(ctx, 'control volume', (bx0 + bx1) / 2, by0 + 16, { size: 10, weight: 800, color: COL.faint, align: 'center' });

    // flowing charge dots in pipes (rate proportional to current)
    const flowPx = 64;
    const drawFlow = (xa, xb, I, color, dirSign) => {
      if (I < 1e-6) return;
      const n = 10, spacing = (xb - xa) / n;
      const ph = ((s.t * p.speed * flowPx) / n + (dirSign > 0 ? 0 : 0.5)) % 1;
      for (let i = -1; i < n + 1; i++) {
        const u = (i + ph + n) / n; if (u < 0 || u > 1.08) continue;
        const x = dirSign > 0 ? xa + u * (xb - xa) : xb - u * (xb - xa);
        dot(ctx, x, cy, 4, color, { alpha: 0.85 * clamp(I / 2, 0.35, 1) });
      }
      ctx.save(); ctx.globalAlpha = clamp(I / 3, 0.3, 1);
      arrow(ctx, (xa + xb) / 2 - 26, cy + 34, (xa + xb) / 2 + 26, cy + 34, { color, width: 2.4 + I * 0.5, head: 9 });
      ctx.restore();
      text(ctx, `I = ${I.toFixed(2)} A`, (xa + xb) / 2, cy + 52, { size: 11.5, weight: 700, color, align: 'center' });
    };
    drawFlow(10, bx0, p.Iin, COL.e, 1);
    drawFlow(bx1, pipeEnd, actualOut, COL.m, 1);

    // charges inside the box: N dots ∝ Q
    const Nshow = Math.min(150, Math.round(L.Q * 22));
    const cols = 12, rows = Math.ceil(150 / cols);
    const gx0 = bx0 + 26, gx1 = bx1 - 26, gy0 = by0 + 30, gy1 = by1 - 16;
    for (let i = 0; i < Nshow; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const x = gx0 + (c + 0.5) * (gx1 - gx0) / cols + ((r % 2) * 0.5 - 0.25) * 6;
      const y = gy1 - (r + 0.5) * (gy1 - gy0) / rows;
      dot(ctx, x, y, 3.3, COL.j, { alpha: 0.85 });
    }
    text(ctx, `Q = ${L.Q.toFixed(2)} C`, (bx0 + bx1) / 2, by1 - 12, { size: 15, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.8)' });

    // ---------- right: Q(t) graph ----------
    panel(ctx, gx - 6, gy - 26, gw + 12, gh + 54, { fill: 'rgba(255,255,255,.92)' });
    text(ctx, 'Q(t)', gx + 2, gy - 12, { size: 11, weight: 800, color: COL.ink2 });
    ctx.save(); ctx.strokeStyle = '#c7d3e6'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke(); ctx.restore();
    const hist = L.hist || [];
    const qmax = Math.max(4, ...hist) * 1.08;
    if (hist.length > 1) {
      ctx.save(); ctx.strokeStyle = COL.b; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.beginPath();
      hist.forEach((q, i) => { const x = gx + (i / 259) * gw, y = gy + gh - clamp(q / qmax, 0, 1) * gh; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      // predicted line from current point with slope
      const lx0 = gx + (hist.length / 259) * gw, ly0 = gy + gh - clamp(L.Q / qmax, 0, 1) * gh;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = COL.f; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(lx0, ly0); ctx.lineTo(Math.min(gx + gw, lx0 + 40), clamp(ly0 - (p.Iin - actualOut) * 0.42 * (gw / 259), gy, gy + gh)); ctx.stroke();
      ctx.restore();
    }
    text(ctx, 'slope = dQ/dt', gx + gw - 2, gy + gh + 12, { size: 10, color: COL.f, align: 'right', weight: 700 });

    // equation strip at bottom right (narrow column: one short line per row)
    const dQdt = p.Iin - actualOut;
    panel(ctx, gx - 6, H - 102, gw + 12, 86, { fill: 'rgba(255,255,255,.94)' });
    text(ctx, 'dQ/dt = I_in − I_out', gx + 2, H - 84, { size: 12.5, weight: 800, color: COL.ink });
    text(ctx, `= ${p.Iin.toFixed(2)} − ${actualOut.toFixed(2)} = ${dQdt.toFixed(2)} A`, gx + 2, H - 64, { size: 11, color: COL.ink2, family: FONT.mono });
    text(ctx, '∇·J = −∂ρ/∂t', gx + 2, H - 46, { size: 10.5, color: empty ? COL.f : COL.muted, weight: 700 });
    text(ctx, empty ? 'box empty: outflow capped' : (dQdt >= 0 ? `Q growing at ${dQdt.toFixed(2)} A` : `Q draining at ${(-dQdt).toFixed(2)} A`), gx + 2, H - 28, { size: 10, color: empty ? COL.f : COL.muted, weight: 600 });
    if (L.tLimit > 20 && empty && !L.warned) { L.warned = true; import('../core/ui.js').then((m) => m.toast('Box empty: outflow limited to the inflow (Q clamped at 0)')); }
    void circle; void TAU;
  },
  readouts(p, d, s) {
    const L = s.local; const Q = L.Q ?? Q0; const out = L.actualOut ?? p.Iout;
    return [
      { label: 'Charge inside Q', value: Q.toFixed(2), unit: 'C', color: COL.j },
      { label: 'Rate of change dQ/dt', value: (p.Iin - out).toFixed(2), unit: 'A', color: COL.f },
      { label: 'Inflow I_in', value: p.Iin.toFixed(2), unit: 'A', color: COL.e },
      { label: 'Outflow I_out (actual)', value: out.toFixed(2), unit: 'A', color: COL.m },
      { label: 'Net charge crossing surface per second', value: (out - p.Iin).toFixed(2), unit: 'C/s (outward)', color: COL.b, wide: true },
    ];
  },
  equations: (p, d) => [
    { tag: 'Continuity equation (integral form)', tex: String.raw`\oint_S \vJ\cdot d\vda=-\frac{d}{dt}\int_V\rho\,d\tau=-\frac{dQ_{\rm in}}{dt}` },
    { tag: 'Differential form', tex: String.raw`\nabla\cdot\vJ=-\frac{\partial\rho}{\partial t}` },
    { tag: 'Current numbers', tex: String.raw`\frac{dQ}{dt}=I_{\rm in}-I_{\rm out}=(${texNum(p.Iin, 3)})-(${texNum(p.Iout, 3)})=${texNum(d.net, 3)}\\ \\text{A}` },
  ],
  steps: [
    { title: 'Balanced flow: steady state', params: { Iin: 2, Iout: 2, speed: 1 }, apply: (s) => { s.local.Q = 2; s.local.hist = []; },
      text: 'With \\(I_{\\rm in}=I_{\\rm out}=2\\) A the same charge per second enters and leaves. The stored charge \\(Q\\) stays constant (the graph is flat) and \\(dQ/dt=0\\). For a steady current this holds at every point, which is why \\(\\nabla\\cdot\\vJ=0\\) in §4.7.' },
    { title: 'More in than out: charge accumulates', params: { Iin: 2.4, Iout: 1.2, speed: 1 }, apply: (s) => { s.local.Q = 2; s.local.hist = []; },
      text: 'Now 2.4 A enters and only 1.2 A leaves, so \\(Q\\) grows at 1.2 C/s (red slope on the graph). The charge density inside rises: \\(\\partial\\rho/\\partial t>0\\), and the continuity equation \\(\\nabla\\cdot\\vJ=-\\partial\\rho/\\partial t\\) says the net outward flux of \\(\\vJ\\) is <b>negative</b> — more flows in than out.' },
    { title: 'More out than in: the box drains', params: { Iin: 0.8, Iout: 2.4, speed: 1 }, apply: (s) => { s.local.Q = 2; s.local.hist = []; },
      text: 'Here 2.4 A leaves while 0.8 A enters, so \\(Q\\) falls at 1.6 C/s. The outward flux of current exceeds the inflow, \\(\\partial\\rho/\\partial t<0\\). Wait until the box empties: then the outflow is automatically limited to the available inflow, because charge cannot be created.' },
    { title: 'Stop the flow: nothing changes', params: { Iin: 0, Iout: 0, speed: 1 },
      text: 'With no currents at all \\(dQ/dt=0\\) and the stored 2 C simply stays put. The continuity equation is the precise statement of <b>conservation of charge</b>: charge is never created or destroyed, only moved from place to place.' },
  ],
  quiz: [
    { q: 'A box contains charge Q = 5 C. If 3 A flows in and 1 A flows out, the rate of change of Q is',
      options: ['+4 C/s', '+2 C/s', '−2 C/s', '−4 C/s'], answer: 1,
      explain: 'dQ/dt = I_in − I_out = 3 − 1 = +2 A = +2 C/s.' },
    { q: 'A region has more current flowing outward through its surface than inward. Then the charge inside the region',
      options: ['Increases with time', 'Decreases with time', 'Stays constant', 'Depends on the shape of the surface'], answer: 1,
      explain: 'Outward flux of J is −dQ/dt. More out than in means ∮J·da > 0, so dQ/dt < 0: the region loses charge.' },
    { q: 'The continuity equation ∇·J = −∂ρ/∂t expresses',
      options: ['Conservation of energy', 'Conservation of charge', 'Conservation of momentum', 'Ampère’s law'], answer: 1,
      explain: 'It is the local form of charge conservation: the divergence of the current density is the rate at which charge density decreases.' },
  ],
};

