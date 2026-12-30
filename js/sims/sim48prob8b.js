// Problem 8B (§4.8) — semicircle + two semi-infinite straight wires: B = μ0 I/(4R)(1 + 2/π) into the page.
import { COL, bg, text, arrow, dot, FONT, TAU, panel, currentSymbol, clamp, rr } from '../core/draw.js';
import { fmt, texNum, autoUnit } from '../core/vec.js';
import { fieldSemicircleWires, biotSavartWire, MU0 } from '../core/physics.js';

export default {
  id: 'sim48prob8b', title: 'Problem 8 (B) · Semicircle plus two semi-infinite wires', kicker: 'Worked problem · §4.8',
  sub: 'Current arrives along the lower semi-infinite wire, goes around the semicircle on the left and leaves along the upper wire. All three pieces produce a field into the page at P; add them separately.',
  aspect: 1.62, animate: false, hint: 'All three pieces give B into the page ⊗ at P',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 5, unit: 'A' },
    { key: 'R', label: 'Radius / wire separation <span class="sym">R</span>', min: 2, max: 20, step: 0.5, value: 8, fmt: (v) => `${v.toFixed(1)} cm` },
  ],
  legend: [
    { color: COL.j, label: 'Current path: lower wire → semicircle → upper wire' },
    { color: COL.b, label: 'Field at P: ⊗ into the page' },
    { color: COL.f, label: 'Radius R from P to the arc' },
  ],
  presets: [
    { label: 'Reference (R = 8 cm)', params: { I: 5, R: 8 } },
    { label: 'Double the radius', params: { I: 5, R: 16 } },
    { label: 'Stronger current', params: { I: 10, R: 8 } },
  ],
  derive: (p) => {
    const R = p.R / 100, I = p.I;
    const parts = fieldSemicircleWires(I, R);
    // independent numerical Biot–Savart check of the whole hairpin (exact geometric integration)
    const far = 60 * R, nArc = 240, pts = [];
    const N = 320;
    // lower wire: from far right to x = 0 along y = −R, flowing in −x (into the arc at its bottom end)
    for (let i = 0; i < N; i++) pts.push([far * (1 - i / N), -R, 0]);
    // semicircle: bottom → left → top (angle −π/2 → −3π/2), arriving at the top of the arc
    for (let i = 0; i <= nArc; i++) { const a = -Math.PI / 2 - (i / nArc) * Math.PI; pts.push([R * Math.cos(a), R * Math.sin(a), 0]); }
    // upper wire: from x = 0 to +far along y = +R, flowing in +x (away from the arc)
    for (let i = 0; i <= N; i++) pts.push([far * (i / N), R, 0]);
    const Bnum = biotSavartWire(pts, I, [0, 0, 0]);
    return { R, I, parts, Bnum: -Bnum[2], partsFrac: [2 * parts.halfLine / parts.total, parts.arc / parts.total] };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage with a faint measuring grid.
    const paper = ctx.createLinearGradient(0, 0, W, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f1eee5');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.04)'; ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 16; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();

    // Right-hand results card; keep the whole hairpin to its left.
    const gx0 = W * 0.575, gw = W - gx0 - 12;
    const c0x = 158, c0y = H * 0.50;
    const Rp = clamp(H * 0.245 * Math.pow(p.R / 8, 0.35), H * 0.17, H * 0.285);
    const xr = Math.min(gx0 - 34, c0x + Rp * 2.35);

    // Background field: every symbol points into the page, only on the open stage.
    for (let gx = 34; gx < gx0 - 24; gx += 44) {
      for (let gy = 62; gy < H - 20; gy += 44) {
        if (gx < 286 && gy < 54) continue;
        if (Math.hypot(gx - c0x, gy - c0y) < 24) continue;
        currentSymbol(ctx, gx, gy, 3.4, false, { color: 'rgba(37,99,235,.17)', width: 1.05 });
      }
    }

    // Soft stage light behind the hairpin.
    const pool = ctx.createRadialGradient(c0x, c0y, 8, c0x, c0y, Math.max(Rp * 1.85, 130));
    pool.addColorStop(0, 'rgba(28,97,90,.085)'); pool.addColorStop(1, 'rgba(28,97,90,0)');
    ctx.fillStyle = pool; ctx.fillRect(0, 0, gx0 - 6, H);

    // Caption card, clear of the upper wire.
    panel(ctx, 14, 12, 262, 34, { fill: 'rgba(255,253,248,.94)', stroke: 'rgba(16,35,29,.12)', r: 10 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 21); ctx.lineTo(23, 37); ctx.stroke(); ctx.restore();
    text(ctx, 'Hairpin current path · lower wire → arc → upper wire', 33, 29.5, { size: 10.2, weight: 700, color: '#10231d' });

    // Current path: lower semi-infinite wire → left semicircle → upper semi-infinite wire.
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(xr, c0y + Rp); ctx.lineTo(c0x, c0y + Rp);
      ctx.arc(c0x, c0y, Rp, Math.PI / 2, Math.PI * 1.5, false);
      ctx.lineTo(xr, c0y - Rp);
    };
    ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.3)'; ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(22,163,74,.14)'; ctx.lineWidth = 13; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; path(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.2)'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; path(); ctx.stroke(); ctx.restore();
    const wireG = ctx.createLinearGradient(c0x - Rp, 0, xr, 0);
    wireG.addColorStop(0, '#178a49'); wireG.addColorStop(.55, '#1a9a50'); wireG.addColorStop(1, '#15803d');
    ctx.save(); ctx.strokeStyle = wireG; ctx.lineWidth = 4.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; path(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(242,255,246,.55)'; ctx.lineWidth = 1.1; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; path(); ctx.stroke(); ctx.restore();

    // Dotted semi-infinite extensions + right-aligned labels before the panel.
    ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.6)'; ctx.lineWidth = 2.6; ctx.setLineDash([3, 7]);
    ctx.beginPath(); ctx.moveTo(xr, c0y - Rp); ctx.lineTo(gx0 - 10, c0y - Rp); ctx.moveTo(xr, c0y + Rp); ctx.lineTo(gx0 - 10, c0y + Rp); ctx.stroke(); ctx.restore();
    text(ctx, 'to ∞', gx0 - 10, c0y - Rp - 15, { size: 10.2, weight: 700, color: COL.jDark, align: 'right' });
    text(ctx, 'to ∞', gx0 - 10, c0y + Rp + 16, { size: 10.2, weight: 700, color: COL.jDark, align: 'right' });

    // Current direction arrows: lower wire ←, arc upward on the left, upper wire →.
    arrow(ctx, xr - 16, c0y + Rp, xr - 78, c0y + Rp, { color: COL.jDark, width: 3.2, head: 10 });
    arrow(ctx, xr - 78, c0y - Rp, xr - 16, c0y - Rp, { color: COL.jDark, width: 3.2, head: 10 });
    text(ctx, 'I', xr - 94, c0y + Rp + 19, { size: 14.5, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, align: 'center', bg: 'rgba(251,249,243,.86)', bgStroke: false });
    text(ctx, 'I', xr - 94, c0y - Rp - 17, { size: 14.5, weight: 800, italic: true, family: FONT.serif, color: COL.jDark, align: 'center', bg: 'rgba(251,249,243,.86)', bgStroke: false });
    // Arrowheads along the left semicircle, following the current from bottom to top.
    for (const deg of [132, 180, 228]) {
      const a = (deg * Math.PI) / 180, px = c0x + Rp * Math.cos(a), py = c0y + Rp * Math.sin(a);
      const tx = -Math.sin(a), ty = Math.cos(a);
      arrow(ctx, px - tx * 10, py - ty * 10, px + tx * 14, py + ty * 14, { color: '#f2fff6', width: 2.4, head: 8.5 });
    }

    // P at the centre; B is into the page there.
    ctx.save(); ctx.shadowColor = 'rgba(16,35,29,.35)'; ctx.shadowBlur = 10; dot(ctx, c0x, c0y, 5.8, COL.ink, { ring: '#fbf9f3', ringW: 2.2 }); ctx.restore();
    text(ctx, 'P', c0x + 12, c0y + 15, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.ink, bg: 'rgba(251,249,243,.88)', bgStroke: 'rgba(16,35,29,.12)' });
    currentSymbol(ctx, c0x + 29, c0y - 22, 10.2, false, { color: COL.b, width: 2.6 });
    text(ctx, 'B (into page)', c0x + 44, c0y - 23, { size: 10.5, weight: 700, color: COL.bDark, bg: 'rgba(251,249,243,.9)', bgStroke: 'rgba(37,99,235,.16)' });

    // Radius arrow from P to the upper-left of the arc.
    const ex = c0x - Rp * Math.SQRT1_2, ey = c0y - Rp * Math.SQRT1_2;
    arrow(ctx, c0x, c0y, ex + 4, ey + 4, { color: COL.f, width: 2.4, head: 8.5 });
    text(ctx, 'R', (c0x + ex) / 2 - 10, (c0y + ey) / 2 - 10, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.f, bg: 'rgba(251,249,243,.92)', bgStroke: 'rgba(219,39,119,.22)' });

    // ---------- right panel: three contributions ----------
    panel(ctx, gx0, 12, gw, H - 26, { fill: 'rgba(255,253,248,.96)', stroke: 'rgba(16,35,29,.12)', r: 12 });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx0 + 14, 22); ctx.lineTo(gx0 + 14, 40); ctx.stroke(); ctx.restore();
    text(ctx, 'THREE PIECES · EACH INTO THE PAGE ⊗', gx0 + 24, 32, { size: 10, weight: 800, color: '#6b7a74' });

    const rows = [
      ['Upper half-line', 'μ₀I / 4πR', d.parts.halfLine, COL.b],
      ['Lower half-line', 'μ₀I / 4πR', d.parts.halfLine, COL.b],
      ['Two half-lines', 'μ₀I / 2πR', d.parts.straight, '#1c615a'],
      ['Half-circle', 'μ₀I / 4R', d.parts.arc, '#15803d'],
    ];
    let ry = 61;
    for (const [name, sym, val, col] of rows) {
      if (name === 'Two half-lines') { ctx.save(); rr(ctx, gx0 + 10, ry - 13, gw - 20, 27, 7); ctx.fillStyle = 'rgba(28,97,90,.065)'; ctx.fill(); ctx.restore(); }
      dot(ctx, gx0 + 20, ry, 3.2, col);
      text(ctx, name, gx0 + 29, ry, { size: 11, weight: 700, color: '#10231d' });
      text(ctx, `${sym} = ${fmt(val * 1e6, 4)} µT`, gx0 + gw - 14, ry, { size: 11.2, weight: 800, color: col, align: 'right' });
      ry += 35;
    }
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0 + 14, 187); ctx.lineTo(gx0 + gw - 14, 187); ctx.stroke(); ctx.restore();

    text(ctx, 'TOTAL FIELD AT P', gx0 + 14, 203, { size: 10, weight: 800, color: '#6b7a74' });
    text(ctx, 'B = μ₀I/(4R) · (1 + 2/π)', gx0 + 14, 224, { size: 12.2, weight: 800, color: '#10231d' });
    text(ctx, `= ${fmt(d.parts.total * 1e6, 4)} µT`, gx0 + 14, 248, { size: 17, weight: 800, color: '#b91c1c' });
    text(ctx, '⊗ into the page', gx0 + gw - 14, 248, { size: 10.5, weight: 700, color: COL.bDark, align: 'right' });
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0 + 14, 267); ctx.lineTo(gx0 + gw - 14, 267); ctx.stroke(); ctx.restore();

    // Aligned share bars: label left, percentage right, bar directly underneath.
    const bx = gx0 + 14, bw = gw - 28, tot = d.parts.total;
    text(ctx, 'Share of the total field', gx0 + 14, 283, { size: 10, weight: 700, color: '#51625c' });
    const shareRow = (label, v, col, y, pctText) => {
      text(ctx, label, bx, y, { size: 10.4, weight: 700, color: '#10231d' });
      text(ctx, pctText, bx + bw, y, { size: 10.4, weight: 800, color: col, align: 'right' });
      ctx.save(); rr(ctx, bx, y + 9, bw, 10, 5); ctx.fillStyle = 'rgba(16,35,29,.065)'; ctx.fill(); ctx.restore();
      const w1 = Math.max(4, bw * (v / tot));
      ctx.save(); rr(ctx, bx, y + 9, w1, 10, 5); ctx.fillStyle = col; ctx.fill(); ctx.restore();
    };
    shareRow('Half-circle', d.parts.arc, '#15803d', 301, (100 * d.parts.arc / tot).toFixed(1) + ' %');
    shareRow('Two half-lines', d.parts.straight, COL.b, 331, (100 * d.parts.straight / tot).toFixed(1) + ' %');

    // Independent numerical check in a quiet inset.
    const ny = 360, nh = 68;
    panel(ctx, gx0 + 12, ny, gw - 24, nh, { fill: 'rgba(28,97,90,.065)', stroke: 'rgba(28,97,90,.2)', r: 9 });
    text(ctx, 'INDEPENDENT NUMERICAL BIOT–SAVART', gx0 + 24, ny + 17, { size: 10, weight: 800, color: '#1c615a' });
    text(ctx, `${fmt(d.Bnum * 1e6, 4)} µT  ✓`, gx0 + 24, ny + 37, { size: 13.5, weight: 800, color: '#1c615a' });
    text(ctx, '320 segments per wire + 240 around the arc', gx0 + 24, ny + 55, { size: 10, weight: 600, color: '#51625c' });
    void bg; void autoUnit; void MU0; void TAU;
  },
  readouts(p, d) {
    const u = autoUnit(d.parts.total, 'T');
    return [
      { label: 'One semi-infinite half-line (μ₀I/4πR)', value: fmt(d.parts.halfLine * 1e6, 4), unit: 'µT (⊗)', color: COL.b },
      { label: 'Two half-lines combined (μ₀I/2πR)', value: fmt(d.parts.straight * 1e6, 4), unit: 'µT (⊗)', color: COL.b },
      { label: 'Half-circle (μ₀I/4R)', value: fmt(d.parts.arc * 1e6, 4), unit: 'µT (⊗)', color: COL.j },
      { label: 'Total field at P', value: fmt(d.parts.total * u.k, 4), unit: u.label + ' (⊗)', color: COL.f },
      { label: 'Semicircle share of the field', value: fmt(100 * d.partsFrac[1], 3), unit: '%', color: COL.teal },
      { label: 'Independent numerical Biot–Savart', value: fmt(d.Bnum * 1e6, 4), unit: 'µT ✓', color: COL.muted },
    ];
  },
  equations: (p, d) => [
    { tag: 'Each semi-infinite half-line: θ from 0 to 90° at perpendicular distance R', tex: String.raw`B_{\text{half-line}}=\frac{\mu_0 I}{4\pi R}\left(\sin90^\circ-\sin0^\circ\right)=\frac{\mu_0 I}{4\pi R}=${texNum(d.parts.halfLine, 3)}\ \text{T}` },
    { tag: 'Two half-lines', tex: String.raw`B_{\text{lines}}=2\cdot\frac{\mu_0 I}{4\pi R}=\frac{\mu_0 I}{2\pi R}=${texNum(d.parts.straight, 3)}\ \text{T}` },
    { tag: 'Half-circle: fraction 1/2 of a full loop at the centre', tex: String.raw`B_{\text{arc}}=\frac{1}{2}\cdot\frac{\mu_0 I}{2R}=\frac{\mu_0 I}{4R}=${texNum(d.parts.arc, 3)}\ \text{T}` },
    { tag: 'Total (all into the page)', tex: String.raw`B=\frac{\mu_0 I}{4R}\left(1+\frac{2}{\pi}\right)=\frac{\mu_0 I}{2\pi R}+\frac{\mu_0 I}{4R}=${texNum(d.parts.total, 3)}\ \text{T}` },
  ],
  steps: [
    { title: 'Each half-line is cut in half at the foot of the perpendicular', params: { I: 5, R: 8 },
      text: 'Take the upper semi-infinite wire: \\(P\\) lies a distance \\(R\\) below its line, directly beyond its end. In the finite-wire formula \\(\\theta_1=0\\) and \\(\\theta_2=90^\\circ\\), so one half-line gives \\(\\mu_0 I/4\\pi R\\) — exactly half of the infinite-wire result. The lower wire gives the same; together \\(\\mu_0 I/2\\pi R\\).' },
    { title: 'The semicircle gives half of a full circle', params: { I: 5, R: 8 },
      text: 'Every element of the arc is at the same distance \\(R\\) and perpendicular to \\(\\vr\\), so \\(dB=\\mu_0 I\\,dl/4\\pi R^2\\). The arc length is \\(\\pi R\\), hence \\(B_{\\rm arc}=\\mu_0 I\\pi R/4\\pi R^2=\\mu_0 I/4R\\). All elements push the field into the page (⊗).' },
    { title: 'Add the three pieces', params: { I: 5, R: 8 },
      text: 'For 5 A and 8 cm: \\(B=3.213\\times10^{-5}\\) T = 32.13 µT into the page. The half-circle supplies 61.1 % of the field (19.63 µT); the two straight half-lines supply 38.9 % (12.5 µT).' },
    { title: 'Why the two half-lines match one infinite wire', params: { I: 5, R: 8 },
      text: 'Each half-line is half of an infinite wire, and P sits directly beyond its end, so each contributes <em>half</em> of \\(\\mu_0 I/2\\pi R\\). The two halves add up to \\(\\mu_0 I/2\\pi R\\) — the same value as one full infinite wire through P would give. The match is the sum of two halves, not a claim that the geometry is one infinite line. The independent numerical integral on the right confirms the total.' },
  ],
  quiz: [
    { q: 'A hairpin consists of a semicircle of radius R and two semi-infinite straight wires at distance R from P. The field at P is',
      options: ['μ₀I/(4R)', 'μ₀I/(4R)(1 + 2/π)', 'μ₀I/(2R)', 'μ₀I/(2πR)(1 + π)'], answer: 1,
      explain: 'Two half-lines contribute μ0I/(2πR) and the half-circle μ0I/(4R). Factor out μ0I/(4R): 2/π + 1.' },
    { q: 'A single semi-infinite straight wire starts at the foot of the perpendicular from P and extends to infinity one way. The field at P is',
      options: ['μ₀I/(2πR)', 'μ₀I/(4πR)', 'μ₀I/(4R)', 'Zero'], answer: 1,
      explain: 'With θ₁ = 0 and θ₂ = 90°, B = μ0I/(4πR)(1 − 0): half the infinite-wire field.' },
    { q: 'The half-circle contributes what fraction of the total field at P?',
      options: ['1/2', 'π/(π + 2) ≈ 0.611', '2/π ≈ 0.637', 'π/4 ≈ 0.785'], answer: 1,
      explain: 'The half-circle gives μ₀I/(4R), while the two straight half-lines give μ₀I/(2πR). Their ratio is B_arc/B_total = (1/4) / ((1 + 2/π)/4) = 1/(1 + 2/π) = π/(π + 2) ≈ 0.611, so the half-circle supplies about 61.1 % of the total field.' },
  ],
};

