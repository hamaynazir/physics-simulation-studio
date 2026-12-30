// Problem 9 (§4.11) — Ampère's law applied to the long straight wire: B(2πd) = μ0 I.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, panel, currentSymbol, clamp } from '../core/draw.js';
import { fmt, texNum, autoUnit } from '../core/vec.js';
import { ampereLoopCirculation, MU0 } from '../core/physics.js';

const R_VIEW = 0.18; // metres from centre to edge of the drawing area

export default {
  id: 'sim411wire', title: 'Problem 9 · Ampère’s law for a long straight wire', kicker: 'Worked problem · §4.11',
  sub: 'By symmetry the field circles the wire with the same magnitude at every point of a circle of radius d. The Amperian loop is always traversed anticlockwise (fixed positive sense about +z). Current out of the page makes B circle anticlockwise, parallel to dl, so ∮B·dl = +μ0 I; current into the page reverses B, so the circulation is −μ0 I. The dl arrows never flip.',
  aspect: 1.62, animate: true, hint: 'The Amperian loop is the dashed circle',
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 20, step: 0.5, value: 6, unit: 'A' },
    { key: 'dir', label: 'Sense of current', type: 'seg', value: 1, options: [{ value: 1, label: 'Out of page ⊙' }, { value: -1, label: 'Into page ⊗' }] },
    { key: 'd', label: 'Amperian radius <span class="sym">d</span>', min: 2, max: 15, step: 0.5, value: 6, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Long straight wire: current out of page ⊙ or into page ⊗' },
    { color: COL.b, label: 'Magnetic field B = μ0I/2πr, tangent to circles (sense follows the current)' },
    { color: COL.e, label: 'Amperian loop of radius d, always anticlockwise, with element dl', kind: 'line' },
  ],
  presets: [
    { label: 'Reference loop (d = 6 cm, I = 6 A)', params: { I: 6, dir: 1, d: 6 } },
    { label: 'Bigger loop (d = 12 cm)', params: { I: 6, dir: 1, d: 12 } },
    { label: 'Reverse the current', params: { I: 6, dir: -1, d: 6 } },
    { label: 'Strong current (I = 20 A)', params: { I: 20, dir: 1, d: 6 } },
  ],
  derive(p) {
    const d = p.d / 100, I = p.I * p.dir; // signed I: + out of the page
    // The loop is ALWAYS traversed anticlockwise in the xy-plane (fixed positive
    // sense about +z).  Only the field B depends on the current direction, so the
    // signed circulation is +μ0I for current out of the page and −μ0I for current
    // into the page (SCI-05).
    const n = 160, loop = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; loop.push([d * Math.cos(a), d * Math.sin(a)]); }
    const res = ampereLoopCirculation(loop, [{ x: 0, y: 0, I }], { samples: 1600, onTol: 1e-12 });
    const B = (MU0 * p.I) / (2 * Math.PI * d); // magnitude, always positive
    return {
      d, I, B, circ: res.circ, muI: res.muIenc, w: res.winding, ratio: res.ratio,
      Bdir: p.dir > 0 ? 'anticlockwise' : 'clockwise',
      Bdotdl: p.dir > 0 ? 'parallel' : 'antiparallel',
    };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const cx = W * 0.30, cy = H * 0.52;
    const scale = Math.min(W * 0.52, H * 0.86) / (2 * R_VIEW);
    // concentric field circles (several radii) with tangent arrows
    for (let k = 1; k <= 5; k++) {
      const rr = (k / 5) * R_VIEW * 0.92 * scale;
      circle(ctx, cx, cy, rr, { color: 'rgba(37,99,235,.22)', width: 1.1, dash: [3, 5] });
      for (let q = 0; q < 6; q++) {
        const a = (q / 6) * TAU + k * 0.35;
        const px = cx + rr * Math.cos(a), py = cy - rr * Math.sin(a);
        const tx = -Math.sin(a) * p.dir, ty = -Math.cos(a) * p.dir;
        arrow(ctx, px - tx * 5, py - ty * 5, px + tx * 6, py + ty * 6, { color: 'rgba(37,99,235,.55)', width: 1.4, head: 5 });
      }
    }
    // Amperian loop radius d
    const Rd = d.d * scale;
    circle(ctx, cx, cy, Rd, { color: 'rgba(249,115,22,.22)', width: 12 });
    circle(ctx, cx, cy, Rd, { color: COL.e, width: 3, dash: [8, 5] });
    // Animated dl markers: ALWAYS anticlockwise around the loop, fixed by the right-hand
    // rule about the +z normal.  They do NOT reverse when the current is reversed.
    const nMark = 4;
    for (let k = 0; k < nMark; k++) {
      const a = s.t * 0.45 + (k / nMark) * TAU;
      const px = cx + Rd * Math.cos(a), py = cy - Rd * Math.sin(a);
      const tx = -Math.sin(a), ty = -Math.cos(a); // anticlockwise tangent in screen coords
      arrow(ctx, px - tx * 11, py - ty * 11, px + tx * 11, py + ty * 11, { color: COL.eDark, width: 2.6, head: 9 });
      if (k === 0) {
        // Tangent B at the same point, just inside the loop: its sense follows the
        // current (anticlockwise for out of page, clockwise for into page).
        const rb = Rd >= 46 ? Rd - 22 : Rd + 22; // inside the loop, or outside when the loop is tiny
        const bx = cx + rb * Math.cos(a), by = cy - rb * Math.sin(a);
        const btx = -Math.sin(a) * p.dir, bty = -Math.cos(a) * p.dir;
        arrow(ctx, bx - btx * 13, by - bty * 13, bx + btx * 13, by + bty * 13, { color: COL.b, width: 2.8, head: 9 });
        text(ctx, 'B', bx + btx * 26 + (bty === 0 ? 0 : 6 * Math.sign(bty)), by + bty * 26 - (btx === 0 ? 0 : 6 * Math.sign(btx)) - 2, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.b, bg: 'rgba(255,255,255,.86)' });
        text(ctx, 'dl', px + tx * 30 + 4, py + ty * 30 - 4, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: COL.eDark, bg: 'rgba(255,255,255,.86)' });
      }
    }
    // radius d line from wire to loop (fixed position, independent of current direction)
    const ad = -0.62 * Math.PI;
    arrow(ctx, cx, cy, cx + Rd * Math.cos(ad), cy - Rd * Math.sin(ad), { color: COL.ink, width: 2, head: 8 });
    text(ctx, 'd', cx + Rd * 0.52 * Math.cos(ad) + 10, cy - Rd * 0.52 * Math.sin(ad) + 12, { size: 14, weight: 800, italic: true, family: FONT.serif, color: COL.ink, bg: 'rgba(255,255,255,.8)' });
    // wire and current direction
    ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.35)'; ctx.shadowBlur = 12; currentSymbol(ctx, cx, cy, 12, p.dir > 0, { color: COL.j, width: 2.6 }); ctx.restore();
    text(ctx, `I = ${p.I.toFixed(1)} A ${p.dir > 0 ? 'out of page ⊙' : 'into page ⊗'}`, cx, cy + 28, { size: 11, weight: 700, color: COL.jDark, align: 'center', bg: 'rgba(255,255,255,.84)' });

    // ---------- right panel ----------
    const gx = W * 0.585, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.94)' });
    text(ctx, 'AMPÈRE’S LAW, STEP BY STEP', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 54;
    const line = (sym, val, col, size = 13) => { text(ctx, sym, gx + 12, y, { size: 11.5, weight: 600, color: COL.ink2 }); text(ctx, val, gx + gw - 12, y, { size, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' }); y += 26; };
    text(ctx, '1  Symmetry: B tangent, same size all round', gx + 12, y - 6, { size: 10, color: COL.muted }); y += 14;
    line('∮ B·dl  =  B ∮ dl', (p.dir > 0 ? '+' : '−') + 'B · 2πd', COL.b);
    line('μ₀ I_enc  (signed: + out of page)', fmt(d.muI, 4) + ' T·m', COL.j, 12.5);
    y += 6;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, '2  Solve for B', gx + 12, y - 4, { size: 10, color: COL.muted, weight: 700 }); y += 16;
    text(ctx, `B = μ₀I / 2πd`, gx + 12, y, { size: 15, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 24;
    text(ctx, `= ${fmt(d.B * 1e6, 4)} µT  (magnitude)`, gx + 12, y, { size: 12.5, weight: 800, color: COL.b }); y += 19;
    text(ctx, p.dir > 0 ? 'B circles anticlockwise: B ∥ dl' : 'B circles clockwise: B opposite dl', gx + 12, y, { size: 11, weight: 700, color: COL.b }); y += 24;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, '3  Numerical check along the loop', gx + 12, y - 4, { size: 10, color: COL.muted, weight: 700 }); y += 16;
    line('∮ B·dl  (integrated, signed)', fmt(d.circ, 4) + ' T·m', COL.b, 12.5);
    line('μ₀ I_enc  (signed)', fmt(d.muI, 4) + ' T·m', COL.j, 12.5);
    line('ratio  ∮B·dl / μ₀I_enc', fmt(d.ratio, 4) + '  ✓', COL.teal, 12);
    y += 4;
    // graphic: B vs d
    const maxD = 15, bh = 56, bw = gw - 24;
    text(ctx, 'B falls as 1/d, yet d·B stays constant', gx + 12, Math.min(y + 10, H - 112), { size: 10, weight: 700, color: COL.ink2 });
    const gy = Math.min(y + 26, H - 98);
    if (gy + bh < H - 16) {
      const Rmax = (MU0 * p.I) / (2 * Math.PI * 0.02);
      ctx.save(); ctx.beginPath(); ctx.rect(gx + 12, gy, bw, bh); ctx.clip();
      ctx.strokeStyle = 'rgba(37,99,235,.9)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const dd = 2 + (i / 60) * (maxD - 2); const Bv = (MU0 * p.I) / (2 * Math.PI * (dd / 100)); const px = gx + 12 + (dd / maxD) * bw, py = gy + bh - (Bv / Rmax) * bh; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke(); ctx.restore();
      const px = gx + 12 + (p.d / maxD) * bw, py = gy + bh - (d.B / Rmax) * bh;
      dot(ctx, px, py, 4.5, COL.e, { ring: '#fff', ringW: 1.8 });
      text(ctx, `d = ${p.d.toFixed(1)} cm`, gx + gw - 14, gy + bh - 8, { size: 10, weight: 700, color: COL.eDark, align: 'right', bg: 'rgba(255,255,255,.8)' });
    }
    void dot; void autoUnit; void clamp;
  },
  readouts(p, d) {
    return [
      { label: 'Amperian radius d', value: fmt(p.d, 3), unit: 'cm', color: COL.e },
      { label: 'Field magnitude at the loop B = μ₀I/2πd', value: fmt(d.B * 1e6, 4), unit: 'µT', color: COL.b },
      { label: 'Signed B · 2πd  (B projected on the fixed CCW dl)', value: (d.I >= 0 ? '+' : '−') + fmt(d.B * 2 * Math.PI * d.d, 4), unit: 'T·m', color: COL.b },
      { label: 'Numerical ∮B·dl around the fixed CCW loop (signed)', value: fmt(d.circ, 4), unit: 'T·m', color: COL.teal },
      { label: 'μ₀ I_enc (signed)', value: fmt(d.muI, 4), unit: 'T·m', color: COL.j },
      { label: 'Ratio ∮B·dl / μ₀I_enc', value: fmt(d.ratio, 4), color: COL.teal },
      { label: 'Current: + out of page, − into page', value: fmt(d.I, 3), unit: 'A', color: COL.j },
      { label: 'B direction around the loop (loop dl is always anticlockwise)', value: d.Bdir + ' (' + d.Bdotdl + ' to dl)', color: COL.b },
    ];
  },
  equations: (p, d) => [
    { tag: 'Ampère’s law (Problem 9)', tex: String.raw`\oint \vB\cdot d\vdl=\mu_0 I_{\rm enc}` },
    { tag: 'Fixed loop sense: always anticlockwise about +z, dl = φ̂ d dφ', tex: String.raw`\hat{\mathbf{n}}=+\hat{\mathbf{z}}\quad\Longrightarrow\quad d\vdl=\hat{\boldsymbol{\phi}}\,d\,d\phi\quad(\text{never reversed})` },
    { tag: 'Pull B outside: B is constant and parallel (or antiparallel) to dl', tex: String.raw`\oint \vB\cdot d\vdl=(\pm B)\oint dl=\mu_0 I_{\rm enc}\quad\Longrightarrow\quad \pm B(2\pi d)=\mu_0 I_{\rm enc}` },
    { tag: 'Solve for the magnitude B with the chosen values', tex: String.raw`B=\frac{\mu_0 I}{2\pi d}=\frac{(4\pi\times10^{-7})(${texNum(p.I, 3)})}{2\pi\,(${texNum(d.d, 3)})}=${texNum(d.B, 3)}\\ \text{T}` },
    { tag: 'Numerical circulation of the actual field (signed)', tex: String.raw`\oint \vB\cdot d\vdl=${texNum(d.circ, 4)}\\ \text{T}\cdot\text{m},\qquad \mu_0 I_{\rm enc}=${texNum(d.muI, 4)}\\ \text{T}\cdot\text{m}\quad(\text{ratio }${texNum(d.ratio, 4)})` },
  ],
  steps: [
    { title: 'Spot the symmetry', params: { I: 6, dir: 1, d: 6 },
      text: 'A long straight wire looks the same from every direction around its axis and from every distance along it. The only direction the field can have is \\(\\hat{\\boldsymbol{\\phi}}\\): circles around the wire. Its magnitude can depend only on the distance \\(r\\) from the wire.' },
    { title: 'Choose an Amperian loop: a circle of radius d, traversed anticlockwise', params: { I: 6, dir: 1, d: 6 },
      text: 'Take a circle of radius \\(d\\) centred on the wire (orange dashed) and traverse it <b>anticlockwise</b> seen from +z — the fixed positive sense about \\(\\hat{\\mathbf{z}}\\). With current out of the page (⊙) the right-hand rule makes \\(\\vB\\) circulate anticlockwise too, so everywhere on the loop \\(\\vB\\) is parallel to \\(d\\vdl\\) with the same magnitude \\(B\\). The line integral is then just \\(B\\) times the circumference: \\(\\oint\\vB\\cdot d\\vdl=+B(2\\pi d)\\). This traversal is fixed; it does not reverse when the current reverses.' },
    { title: 'Enclosed current and Ampère’s law', params: { I: 6, dir: 1, d: 6 },
      text: 'The loop encloses the wire once, so \\(I_{\\rm enc}=I\\). Ampère’s law gives \\(B(2\\pi d)=\\mu_0 I\\), hence \\(B=\\mu_0 I/2\\pi d\\). With 6 A at 6 cm this is 20.0 µT. Compare with the Biot–Savart result of §4.2 and Problem 6: identical.' },
    { title: 'The loop can be any size', params: { I: 6, dir: 1, d: 12 },
      text: 'Double the radius: \\(B\\) falls by half (20 → 10 µT), but the circumference doubles, so \\(\\oint\\vB\\cdot d\\vdl\\) is unchanged at \\(\\mu_0 I=7.54\\times10^{-6}\\) T·m. That is why the radius cancels out of the final answer.' },
    { title: 'Reverse the current: B flips, dl does not', params: { I: 6, dir: -1, d: 6 },
      text: 'Current into the page (⊗) reverses the field: the blue arrows on the circles now run clockwise, while the orange \\(d\\vdl\\) arrows on the loop still run anticlockwise (seen from +z). So \\(\\vB\\) is antiparallel to \\(d\\vdl\\) at every point, \\(I_{\\rm enc}=-6\\) A, and the circulation is \\(-\\mu_0 I=-7.54\\times10^{-6}\\) T·m. The magnitude formula \\(B=\\mu_0 I/2\\pi d\\) is unchanged; the sign is fixed by the right-hand rule linking the loop sense to positive (out-of-page) current.' },
  ],
  quiz: [
    { q: 'A long straight wire carries 6 A. Using Ampère’s law with a circular loop of radius d = 6 cm, B on the loop is', options: ['2.0 × 10⁻⁵ T', '2.0 × 10⁻⁶ T', '1.0 × 10⁻⁵ T', '4.0 × 10⁻⁵ T'], answer: 0, explain: 'B = μ0I/2πd = (4π×10⁻⁷)(6)/(2π·0.06) = 2.0×10⁻⁵ T = 20 µT.' },
    { q: 'If the Amperian circle radius is doubled while the current stays the same, ∮B·dl around the bigger circle', options: ['Doubles', 'Halves', 'Stays the same', 'Becomes zero'], answer: 2, explain: 'Ampère’s law says ∮B·dl = μ0I_enc, which depends only on the enclosed current. B halves while the path length doubles.' },
    { q: 'Which ingredient lets us pull B outside the integral in Problem 9?', options: ['The field is zero on the loop', 'B is constant in magnitude and parallel to dl everywhere on the circular loop', 'The loop is far from the wire', 'The current is very large'], answer: 1, explain: 'By cylindrical symmetry B has the same value at every point of the circle and points along the tangent φ̂, the same direction as dl.' },
  ],
};
