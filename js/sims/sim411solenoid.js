// Problem 11 (§4.11) — Ampère's law for a long solenoid and a toroid.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, rr, clamp, drawGraph } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { fieldSolenoid, fieldToroid, toroidEnclosed, MU0 } from '../core/physics.js';

// Schematic mapping of the Amperian-loop length ℓ (4–24 cm) to pixels for a picture span (x1 − x0).
const solLoopPx = (len, span) => 70 + ((clamp(len, 0.04, 0.24) - 0.04) / 0.20) * (0.62 * span - 70);

export default {
  id: 'sim411solenoid', title: 'Problem 11 · Long solenoid and toroid', kicker: 'Worked problem · §4.11',
  sub: 'A rectangular Amperian loop threading a long solenoid gives B ℓ = μ₀ n ℓ I. Bend the solenoid into a doughnut (a toroid) and the same law confines the field to the inside of the ring. Switch modes and drag the loop.',
  aspect: 1.62, animate: false, hint: 'Amperian loop: orange dashed; enclosed current: orange band',
  params: [
    { key: 'mode', label: 'Geometry', type: 'seg', value: 'solenoid', options: [{ value: 'solenoid', label: 'Long solenoid' }, { value: 'toroid', label: 'Toroid (top view)' }] },
    { key: 'n', label: 'Turns per metre <span class="sym">n</span> (solenoid) / total turns <span class="sym">N</span> (toroid)', min: 100, max: 1000, step: 50, value: 400 },
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 1, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'r', label: 'Loop length <span class="sym">ℓ</span> (solenoid) / loop radius <span class="sym">r</span> (toroid)', min: 4, max: 24, step: 0.5, value: 15, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Windings: ⊙ current out of page, ⊗ into page' },
    { color: COL.b, label: 'Magnetic field B (uniform inside a long solenoid)' },
    { color: COL.e, label: 'Amperian loop / enclosed current' },
  ],
  presets: [
    { label: 'Solenoid — reference loop (ℓ = 15 cm)', params: { mode: 'solenoid', n: 400, I: 5, r: 15 } },
    { label: 'Solenoid — short loop (ℓ = 6 cm)', params: { mode: 'solenoid', n: 400, I: 5, r: 6 } },
    { label: 'Solenoid — dense winding (n = 900 /m)', params: { mode: 'solenoid', n: 900, I: 5, r: 15 } },
    { label: 'Toroid — loop inside the core (r = 15 cm)', params: { mode: 'toroid', n: 400, I: 5, r: 15 } },
    { label: 'Toroid — loop in the hole (r = 7 cm): B = 0', params: { mode: 'toroid', n: 400, I: 5, r: 7 } },
    { label: 'Toroid — loop outside (r = 23 cm): B = 0', params: { mode: 'toroid', n: 400, I: 5, r: 23 } },
  ],
  derive(p) {
    const I = p.I;
    if (p.mode === 'solenoid') {
      const n = Math.round(p.n), B = fieldSolenoid(n, I);
      const loopLen = p.r / 100, turns = n * loopLen, Ienc = turns * I, circ = B * loopLen, mu = MU0 * Ienc;
      return { mode: 'solenoid', n, I, B, loopLen, turns, Ienc, circ, mu, ratio: circ / mu };
    }
    const N = Math.round(p.n), a = 0.10, b = 0.20, r = p.r / 100;
    const inside = r > a && r < b;
    const B = inside ? fieldToroid(N, I, r) : 0;
    const Ienc = toroidEnclosed(N, I, r, a, b);
    const rBelow = r <= a, rAbove = r >= b;
    return { mode: 'toroid', N, I, a, b, r, inside, rBelow, rAbove, B, Ienc, Bmean: fieldToroid(N, I, 0.15), Bedge: fieldToroid(N, I, a) };
  },
  draw(ctx, s) {
    const d = s.d;
    if (d.mode === 'solenoid') this.drawSolenoid(ctx, s, d); else this.drawToroid(ctx, s, d);
  },
  drawSolenoid(ctx, s, d) {
    const { w: W, h: H } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.62;
    // ---- picture ----
    const x0 = 24, x1 = leftW - 18;
    const cy = H * 0.50, Rp = Math.min(40, H * 0.105);
    const g = ctx.createLinearGradient(0, cy - Rp, 0, cy + Rp);
    g.addColorStop(0, 'rgba(37,99,235,.04)'); g.addColorStop(0.5, 'rgba(37,99,235,.12)'); g.addColorStop(1, 'rgba(37,99,235,.04)');
    ctx.save(); rr(ctx, x0, cy - Rp, x1 - x0, 2 * Rp, 12); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(37,99,235,.45)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();

    // enclosed-current band across the top row
    // schematic mapping of the loop length to pixels: 4 cm → 70 px, 24 cm → 62 % of the picture width
    const Lpx = solLoopPx(d.loopLen, x1 - x0);
    const xa = x0 + 0.12 * (x1 - x0), xb = xa + Lpx;
    ctx.save(); ctx.fillStyle = 'rgba(249,115,22,.16)'; ctx.fillRect(xa, cy - Rp - 13, xb - xa, 26); ctx.restore();

    // windings
    const nSym = 13;
    for (let k = 0; k < nSym; k++) {
      const xw = x0 + 22 + (k / (nSym - 1)) * (x1 - x0 - 44);
      const inBand = xw >= xa - 2 && xw <= xb + 2;
      if (inBand) { ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(xw, cy - Rp, 11.5, 0, TAU); ctx.stroke(); ctx.restore(); }
      currentSymbol(ctx, xw, cy - Rp, 8, true, { color: COL.j, width: 2.1 });
      currentSymbol(ctx, xw, cy + Rp, 8, false, { color: COL.j, width: 2.1 });
    }
    text(ctx, 'top row: I out of page ⊙', x0 + 2, 18, { size: 10.5, weight: 700, color: COL.jDark });
    text(ctx, 'bottom row: I into page ⊗', x0 + 2, cy + Rp + 24, { size: 10.5, weight: 700, color: COL.jDark });

    // uniform field inside
    for (let k = 0; k < 5; k++) {
      const bx = x0 + 46 + k * ((x1 - x0 - 92) / 4);
      arrow(ctx, bx - 13, cy + 9, bx + 13, cy + 9, { color: 'rgba(37,99,235,.85)', width: 2.3, head: 8 });
    }
    text(ctx, 'B inside = μ₀ n I  (uniform)', (x0 + x1) / 2, cy - 13, { size: 11.5, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.82)' });
    text(ctx, 'B ≈ 0 outside', x1 - 4, cy - Rp - 24, { size: 10.5, weight: 700, color: COL.muted, align: 'right' });
    text(ctx, 'B ≈ 0 outside', x1 - 4, cy + Rp + 24, { size: 10.5, weight: 700, color: COL.muted, align: 'right' });

    // Amperian rectangle: top side above the windings (outside), bottom side on the axis (inside)
    const yTop = cy - Rp - 40, yBot = cy + 14;
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.2)'; ctx.lineWidth = 10; ctx.strokeRect(xa, yTop, xb - xa, yBot - yTop); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 2.8; ctx.setLineDash([7, 4]); ctx.strokeRect(xa, yTop, xb - xa, yBot - yTop); ctx.restore();
    // traversal: bottom → right, right ↑, top ←, left ↓
    const midx = (xa + xb) / 2, midy = (yTop + yBot) / 2;
    arrow(ctx, midx - 14, yBot, midx + 16, yBot, { color: COL.eDark, width: 2.4, head: 8 });
    arrow(ctx, midx + 16, yTop, midx - 14, yTop, { color: COL.eDark, width: 2, head: 7 });
    arrow(ctx, xb, midy + 12, xb, midy - 12, { color: COL.eDark, width: 2, head: 7 });
    arrow(ctx, xa, midy - 12, xa, midy + 12, { color: COL.eDark, width: 2, head: 7 });
    text(ctx, 'ℓ', xb + 7, midy, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.eDark });
    text(ctx, 'inside: B·ℓ', xb + 4, yBot - 9, { size: 10.5, weight: 700, color: COL.eDark, align: 'left', bg: 'rgba(255,255,255,.86)' });
    text(ctx, 'outside: B ≈ 0', xa + 5, yTop + 21, { size: 10.5, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.86)' });

    // ---- right panel ----
    const gx = W * 0.64, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'AMPÈRE’S LAW AROUND THE RECTANGLE', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 56;
    text(ctx, '∮ B·dl = μ₀ I_enc', gx + 12, y, { size: 15.5, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 27;
    const row = (lab, val, col = COL.ink2, wt = 700, sz = 11.5) => { text(ctx, lab, gx + 12, y, { size: sz, weight: wt, color: col }); y += 19; };
    row('inside side:  B ℓ', COL.b);
    row('outside side:  0', COL.muted, 600);
    row('two end sides:  B ⊥ dl → 0', COL.muted, 600);
    row(`enclosed: nℓI = ${d.n}×${fmt(d.loopLen, 3)}×${fmt(d.I, 2)} = ${fmt(d.Ienc, 3)} A`, COL.j, 700, 10.5);
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 22;
    text(ctx, 'B ℓ = μ₀ n ℓ I   ⇒   B = μ₀ n I', gx + 12, y, { size: 13.5, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 26;
    text(ctx, `B = ${fmt(d.B, 3)} T = ${fmt(d.B * 1e3, 4)} mT`, gx + 12, y, { size: 14.5, weight: 800, color: COL.b }); y += 19;
    text(ctx, 'uniform inside, independent of the loop size', gx + 12, y, { size: 10.3, color: COL.muted }); y += 26;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, 'NUMERICAL CHECK', gx + 12, y, { size: 10, weight: 800, color: COL.faint }); y += 19;
    const num = (lab, val, col) => { text(ctx, lab, gx + 12, y, { size: 10.5, weight: 600, color: COL.ink2 }); text(ctx, val, gx + gw - 12, y, { size: 11.5, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' }); y += 21; };
    num('B · ℓ  (= μ₀ n ℓ I)', fmt(d.circ, 4) + ' T·m', COL.b);
    num('μ₀ I_enc', fmt(d.mu, 4) + ' T·m', COL.j);
    num('ratio', fmt(d.ratio, 4) + ' ✓', COL.teal);
    y += 6;
    text(ctx, `enclosed turns nℓ = ${fmt(d.turns, 4)}`, gx + 12, y, { size: 10.5, color: COL.muted }); y += 16;
    text(ctx, 'Each enclosed turn threads the loop once.', gx + 12, y, { size: 10.5, color: COL.muted }); y += 16;
    text(ctx, 'A longer loop encloses more turns, but', gx + 12, y, { size: 10, color: COL.muted }); y += 14;
    text(ctx, 'its sides are longer too: both effects', gx + 12, y, { size: 10, color: COL.muted }); y += 14;
    text(ctx, 'cancel, so B is unchanged.', gx + 12, y, { size: 10, color: COL.muted, weight: 600 });
  },
  drawToroid(ctx, s, d) {
    const { w: W, h: H } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.64;
    const cx = leftW * 0.47, cy = H * 0.50;
    const scale = Math.min((leftW * 0.42) / 0.26, (H * 0.40) / 0.26); // px per metre (view to r = 0.26 m)
    const Ra = d.a * scale, Rb = d.b * scale, Rr = d.r * scale;

    // torus body: annulus
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, Rb, 0, TAU); ctx.arc(cx, cy, Ra, 0, TAU, true);
    ctx.fillStyle = 'rgba(22,163,74,.07)'; ctx.fill('evenodd');
    ctx.restore();
    circle(ctx, cx, cy, Rb, { color: 'rgba(22,163,74,.55)', width: 1.6 });
    circle(ctx, cx, cy, Ra, { color: 'rgba(22,163,74,.55)', width: 1.6 });
    // windings: inner rim ⊙, outer rim ⊗
    const nDots = 32;
    for (let k = 0; k < nDots; k++) {
      const a = (k / nDots) * TAU + 0.05;
      const ix = cx + Ra * Math.cos(a), iy = cy - Ra * Math.sin(a);
      const ox = cx + Rb * Math.cos(a), oy = cy - Rb * Math.sin(a);
      currentSymbol(ctx, ix, iy, 5.4, true, { color: COL.j, width: 1.5 });
      currentSymbol(ctx, ox, oy, 5.4, false, { color: COL.j, width: 1.5 });
    }
    // Amperian circle of radius r
    if (d.inside) {
      // field arrows along the loop (anticlockwise in the canvas = +φ for current out at the inner rim)
      circle(ctx, cx, cy, Rr, { color: 'rgba(37,99,235,.18)', width: 9 });
      circle(ctx, cx, cy, Rr, { color: COL.b, width: 2, dash: [3, 0] });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + 0.2;
        const px = cx + Rr * Math.cos(a), py = cy - Rr * Math.sin(a);
        const tx = -Math.sin(a), ty = -Math.cos(a); // tangent, anticlockwise in world = CCW on canvas? canvas y is flipped
        arrow(ctx, px - tx * 7, py - ty * 7, px + tx * 8, py + ty * 8, { color: COL.b, width: 2.2, head: 7 });
      }
    }
    ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 2.8; ctx.setLineDash([7, 4]); ctx.beginPath(); ctx.arc(cx, cy, Rr, 0, TAU); ctx.stroke(); ctx.restore();
    // radius r line
    const aR = -0.72;
    arrow(ctx, cx, cy, cx + Rr * Math.cos(aR), cy - Rr * Math.sin(aR), { color: COL.ink, width: 2, head: 8 });
    text(ctx, `r = ${fmt(d.r * 100, 3)} cm`, cx + Rr * 0.58 * Math.cos(aR) - 4, cy - Rr * 0.58 * Math.sin(aR) + 14, { size: 12, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.88)' });
    // centre mark + labels
    dot(ctx, cx, cy, 3.4, COL.ink2);
    text(ctx, 'N turns total', cx, Rb + 16, { size: 11, weight: 700, color: COL.jDark, align: 'center', bg: 'rgba(255,255,255,.85)' });
    text(ctx, '⊙ inner rim (out)', cx, Ra - 13, { size: 10, weight: 700, color: COL.jDark, align: 'center', bg: 'rgba(255,255,255,.85)' });
    const tagB = d.inside ? `B = ${fmt(d.B * 1e3, 3)} mT  (inside the toroid)` : 'B = 0  (no current enclosed)';
    text(ctx, tagB, 14, 26, { size: 12.5, weight: 800, color: d.inside ? COL.b : COL.muted, bg: 'rgba(255,255,255,.9)' });
    text(ctx, `a = 10 cm, b = 20 cm  ·  loop radius r = ${fmt(d.r * 100, 3)} cm`, 14, 48, { size: 10.5, color: COL.muted, bg: 'rgba(255,255,255,.85)' });

    // ---- right panel ----
    const gx = W * 0.655, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'AMPÈRE’S LAW FOR THE TOROID', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 54;
    text(ctx, '∮ B·dl = B(2πr) = μ₀ I_enc', gx + 12, y, { size: 13, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 24;
    if (d.inside) {
      text(ctx, `I_enc = N I = ${d.N}×${fmt(d.I, 2)} = ${fmt(d.Ienc, 3)} A`, gx + 12, y, { size: 10.5, weight: 700, color: COL.j }); y += 20;
      text(ctx, 'B = μ₀ N I / 2πr', gx + 12, y, { size: 12.5, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 22;
      text(ctx, `= ${fmt(d.B, 3)} T = ${fmt(d.B * 1e3, 3)} mT`, gx + 12, y, { size: 13.5, weight: 800, color: COL.b }); y += 19;
      text(ctx, 'r is inside the core (a < r < b)', gx + 12, y, { size: 10.3, color: COL.muted }); y += 22;
    } else {
      text(ctx, `r = ${fmt(d.r * 100, 3)} cm: ${d.rBelow ? 'in the hole (r < a)' : 'outside the core (r > b)'}`, gx + 12, y, { size: 10.5, weight: 700, color: COL.ink2 }); y += 19;
      text(ctx, 'the circle encloses no winding → I_enc = 0', gx + 12, y, { size: 10.8, weight: 600, color: COL.muted }); y += 20;
      text(ctx, 'B = 0', gx + 12, y, { size: 15, weight: 800, color: COL.muted }); y += 22;
      text(ctx, 'B exists only inside the core', gx + 12, y, { size: 10.3, color: COL.muted }); y += 22;
    }
    // B(r) graph
    const gy0 = y + 6, gh = H - 30 - gy0 - 10, gx0 = gx + 6, gwG = gw - 12;
    if (gh > 80) {
      const N = d.N, I = d.I, aM = d.a, bM = d.b;
      const Bedge = (MU0 * N * I) / (2 * Math.PI * aM);
      drawGraph(ctx, {
        x: gx0, y: gy0, w: gwG, h: gh, title: 'B(r) around the toroid (mT)',
        xmin: 0, xmax: 0.26, ymin: 0, ymax: Bedge * 1000 * 1.12, samples: 520,
        breakY: false, padL: 42, padR: 10, padT: 24, padB: 26,
        xticks: [0, 0.05, 0.10, 0.15, 0.20, 0.25], yticks: [0, Bedge * 500, Bedge * 1000],
        xfmt: (v) => String(Math.round(v * 100)), yfmt: (v) => (v >= 100 ? v.toFixed(0) : v.toFixed(1)),
        xlabel: 'r (cm)', ylabel: 'B (mT)',
        curves: [{ fn: (rm) => { const rr = rm / 100; return (rr > aM && rr < bM) ? (MU0 * N * I) / (2 * Math.PI * rr) * 1000 : 0; }, color: COL.b, width: 2.4 }],
        vlines: [{ x: aM, label: 'a', color: COL.j, dash: [3, 3] }, { x: bM, label: 'b', color: COL.j, dash: [3, 3] }],
        points: [{ x: clamp(d.r, 0.002, 0.26), y: d.B * 1000, color: COL.e, r: 4.5 }],
      });
      text(ctx, 'B ∝ 1/r in the core; B = 0 elsewhere', gx + 12, H - 18, { size: 10, color: COL.muted });
    }
  },
  onDown(s, x, y) { this.onMove(s, x, y); },
  onMove(s, x, y) {
    const { w: W, h: H, p } = s;
    if (p.mode === 'toroid') {
      const leftW = W * 0.64, cx = leftW * 0.47, cy = H * 0.50;
      const scale = Math.min((leftW * 0.42) / 0.26, (H * 0.40) / 0.26);
      const rr0 = Math.hypot(x - cx, y - cy) / scale;
      p.r = Math.round(clamp(rr0 * 100, 4, 24) * 2) / 2;
    } else {
      // inverse of the schematic length mapping used in drawSolenoid
      const leftW = W * 0.62, x0 = 24, x1 = leftW - 18, span = x1 - x0;
      const xa = x0 + 0.12 * span;
      const u = clamp(((x - xa) - 70) / (0.62 * span - 70), 0, 1);
      p.r = Math.round((0.04 + 0.20 * u) * 100 * 2) / 2;
    }
    if (this && this.derive) s.d = this.derive(p);
    if (s.sync) s.sync();
  },
  readouts(p, d) {
    if (d.mode === 'solenoid') return [
      { label: 'Turns per metre n', value: fmt(d.n, 4), unit: '/m', color: COL.j },
      { label: 'Field inside B = μ₀ n I', value: fmt(d.B, 4), unit: 'T', color: COL.b },
      { label: 'Loop length ℓ', value: fmt(d.loopLen, 3), unit: 'm', color: COL.e },
      { label: 'Enclosed turns nℓ', value: fmt(d.turns, 4), color: COL.j },
      { label: 'Enclosed current I_enc = nℓI', value: fmt(d.Ienc, 4), unit: 'A', color: COL.j },
      { label: 'B·ℓ vs μ₀I_enc', value: `${fmt(d.circ, 4)} / ${fmt(d.mu, 4)} T·m`, color: COL.teal },
    ];
    return [
      { label: 'Total turns N', value: fmt(d.N, 4), color: COL.j },
      { label: 'Amperian radius r', value: fmt(d.r * 100, 3), unit: 'cm', color: COL.e },
      { label: 'Region', value: d.inside ? 'inside the core (a<r<b)' : d.rBelow ? 'in the hole (r<a)' : 'outside (r>b)', color: d.inside ? COL.b : COL.muted },
      { label: 'Enclosed current I_enc', value: fmt(d.Ienc, 4), unit: 'A', color: COL.j },
      { label: 'Field at r', value: d.inside ? fmt(d.B * 1e3, 4) + ' mT' : '0 mT', color: d.inside ? COL.b : COL.muted },
      { label: 'Field at inner edge r = a', value: fmt(d.Bedge * 1e3, 4), unit: 'mT', color: COL.muted },
    ];
  },
  equations: (p, d) => d.mode === 'solenoid' ? [
    { tag: 'Ampère’s law along the rectangle (Problem 11)', tex: String.raw`\oint \vB\cdot d\vdl=\underbrace{B\ell}_{\text{inside}}+0+0+0=\mu_0 I_{\rm enc}` },
    { tag: 'Enclosed current: n turns per metre, length ℓ', tex: String.raw`I_{\rm enc}=n\ell I=(${texNum(d.n, 4)})(${texNum(d.loopLen, 3)})(${texNum(p.I, 3)})=${texNum(d.Ienc, 3)}\ \text{A}` },
    { tag: 'Uniform field inside: the loop length ℓ cancels', tex: String.raw`B\ell=\mu_0 n\ell I\quad\Longrightarrow\quad B=\mu_0 n I` },
    { tag: 'Numbers for the chosen parameters', tex: String.raw`B=(4\pi\times10^{-7})(${texNum(d.n, 4)})(${texNum(p.I, 3)})=${texNum(d.B, 3)}\ \text{T}` },
  ] : [
    { tag: 'Ampère’s law along the circular loop of radius r', tex: String.raw`\oint \vB\cdot d\vdl=B(2\pi r)=\mu_0 I_{\rm enc}` },
    { tag: 'Current enclosed (only when a < r < b)', tex: String.raw`I_{\rm enc}=\begin{cases}NI,&a<r<b\\[2pt]0,&r<a\ \text{or}\ r>b\end{cases}` },
    { tag: 'Field at the chosen radius', tex: d.inside
        ? String.raw`B=\frac{\mu_0 N I}{2\pi r}=\frac{(4\pi\times10^{-7})(${texNum(d.N, 4)})(${texNum(p.I, 3)})}{2\pi\,(${texNum(d.r, 3)})}=${texNum(d.B, 3)}\ \text{T}`
        : String.raw`B=0\qquad(r=${texNum(d.r * 100, 3)}\ \text{cm is outside the core }a<r<b)` },
  ],
  steps: [
    { title: 'Solenoid: choose the Amperian rectangle', params: { mode: 'solenoid', n: 400, I: 5, r: 15 },
      text: 'A long solenoid is a cylinder wound with \\(n\\) turns per metre. Take a rectangular loop: one side of length \\(\\ell\\) runs <b>inside</b> along the axis, the opposite side runs <b>outside</b>, and the two short ends cross the windings. By symmetry \\(\\vB\\) points along the axis inside and vanishes outside.' },
    { title: 'Solenoid: ∮B·dl = Bℓ = μ₀ nℓI', params: { mode: 'solenoid', n: 400, I: 5, r: 15 },
      text: 'Only the inside side contributes: \\(B\\ell\\). The outside side sees \\(B=0\\) and the ends are perpendicular to \\(\\vB\\). The loop encloses \\(n\\ell\\) turns (orange band), each carrying \\(I\\), so \\(\\mu_0I_{\\rm enc}=\\mu_0n\\ell I\\). Dividing by \\(\\ell\\): \\(B=\\mu_0 nI=2.513\\) mT — the same for every rectangle, so the field inside is uniform. Try a shorter loop: \\(B\\ell\\) and \\(I_{\\rm enc}\\) both shrink in proportion.' },
    { title: 'Solenoid: why the idealisation is so clean', params: { mode: 'solenoid', n: 900, I: 5, r: 15 },
      text: 'For a very long solenoid the return field outside is spread over all space and is negligibly small (exactly zero only in the infinite-length idealisation). Triple the winding density to \\(n=900\\) per metre and the inside field triples — still independent of the radius or where you put the axis-side of the loop. Real solenoids follow this closely except near the ends.' },
    { title: 'Toroid: bend the solenoid into a ring', params: { mode: 'toroid', n: 400, I: 5, r: 15 },
      text: 'Now wind \\(N\\) turns around a doughnut-shaped core (inner radius \\(a=10\\) cm, outer \\(b=20\\) cm). Choose a circular Amperian loop of radius \\(r=15\\) cm inside the core. By symmetry \\(\\vB\\) runs around the ring; the loop encloses <b>all \\(N\\)</b> turns, so \\(B(2\\pi r)=\\mu_0 NI\\) and \\(B=\\mu_0NI/2\\pi r=2.667\\) mT. Unlike the solenoid, the field is not uniform: it falls as \\(1/r\\) across the core.' },
    { title: 'Toroid: no field in the hole or outside', params: { mode: 'toroid', n: 400, I: 5, r: 7 },
      text: 'Shrink the loop into the hole \\((r<a)\\) or enlarge it beyond the outer radius \\((r>b)\\): the circle now threads no winding (every turn passes through it twice with opposite sense, or not at all), so \\(I_{\\rm enc}=0\\) and \\(B=0\\). Drag in the picture or use the slider to check both regions on the graph. The toroid confines its field entirely to the core \\(a<r<b\\).' },
  ],
  quiz: [
    { q: 'A long solenoid has n = 500 turns per metre and carries I = 4 A. The magnetic field inside is', options: ['2.51 mT', '1.26 mT', '5.03 mT', '0.80 mT'], answer: 0, explain: 'B = μ0 n I = (4π×10⁻⁷)(500)(4) = 2.513×10⁻³ T = 2.51 mT.' },
    { q: 'In the rectangular Amperian loop for the solenoid, the side outside the solenoid contributes zero to ∮B·dl because', options: ['B is perpendicular to dl there', 'B ≈ 0 outside an ideal long solenoid', 'The side is too far away', 'The loop encloses no turns'], answer: 1, explain: 'For an ideal long solenoid the field outside is zero, so the outside side adds nothing.' },
    { q: 'For a toroid with N turns carrying current I, a circular Amperian loop of radius r inside the core (a < r < b) encloses', options: ['A current proportional to r', 'A current proportional to r²', 'The current NI of all N turns', 'Zero current'], answer: 2, explain: 'Every one of the N turns threads a loop that lies inside the core, so I_enc = N I and B = μ0NI/2πr.' },
    { q: 'A circular Amperian loop of radius r in the hole of a toroid (r < a) gives B = 0 because', options: ['The field lines run the other way', 'The loop is not a valid Amperian loop', 'No current passes through the disk bounded by the loop', 'The current is too small'], answer: 2, explain: 'All windings lie outside the loop r < a, so I_enc = 0 and Ampère’s law gives ∮B·dl = 0 ⇒ B = 0 by symmetry.' },
  ],
};
