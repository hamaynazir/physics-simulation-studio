// Problem 10 (§4.11) — infinite uniform surface current K = K x̂ on the xy-plane:
// Amperian rectangle in the yz-plane gives 2Bl = μ0 K l ⇒ B = μ0 K / 2, independent of height.
import { COL, bg, text, arrow, dot, FONT, TAU, panel, currentSymbol, clamp } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { MU0 } from '../core/physics.js';

export default {
  id: 'sim411sheet', title: 'Problem 10 · Field of an infinite current sheet', kicker: 'Worked problem · §4.11',
  sub: 'A uniform sheet current K flows over the whole xy-plane. Seen edge-on, the current comes out of the page. A rectangular Amperian loop straddling the sheet picks up B·l on top, B·l on the bottom, and nothing on the sides.',
  aspect: 1.62, animate: false, hint: 'Edge-on view of the xy-plane; K points out of the page ⊙',
  params: [
    { key: 'K', label: 'Sheet current <span class="sym">K</span> (out of page)', min: 1, max: 20, step: 0.5, value: 8, unit: 'A/m' },
    { key: 'l', label: 'Loop width <span class="sym">l</span> along y', min: 2, max: 12, step: 0.5, value: 7, unit: 'cm' },
    { key: 'h', label: 'Loop half-height <span class="sym">h</span>', min: 0.5, max: 7, step: 0.25, value: 3, unit: 'cm' },
  ],
  legend: [
    { color: COL.j, label: 'Sheet current K out of the page (spread along the sheet)' },
    { color: COL.b, label: 'B above: −(μ0K/2) ŷ  (left)  ·  below: +(μ0K/2) ŷ  (right)' },
    { color: COL.e, label: 'Amperian rectangle (width l, height 2h)' },
  ],
  presets: [
    { label: 'Reference loop (l = 7 cm, h = 3 cm)', params: { K: 8, l: 7, h: 3 } },
    { label: 'Tall loop (h = 6 cm) — same field', params: { K: 8, l: 7, h: 6 } },
    { label: 'Wider loop (l = 11 cm) — circulation grows', params: { K: 8, l: 11, h: 2 } },
    { label: 'Weak sheet (K = 3 A/m)', params: { K: 3, l: 7, h: 3 } },
  ],
  derive(p) {
    const l = p.l / 100, h = p.h / 100;
    const B = (MU0 * p.K) / 2;           // magnitude above/below; above points −ŷ, below +ŷ
    // numerical loop integral along rectangle: top (y: +l/2→−l/2 at z=+h), left down, bottom (−l/2→+l/2 at z=−h), right up
    const By = (z) => (z > 0 ? -B : z < 0 ? B : 0);
    const circ = (-By(h)) * l + By(-h) * l; // ∫B·dl = (−B ŷ)·(Δy = −l) + (B ŷ)·(Δy = +l) = B l + B l
    const Ienc = p.K * l;                 // current crossing the loop's normal (+x) inside the rectangle
    return { l, h, B, circ, muK: MU0 * Ienc, Ienc, ratio: circ / (MU0 * Ienc) };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.62;
    const cx = leftW * 0.50, cy = H * 0.54;
    const scale = Math.min((leftW * 0.80) / 0.16, (H * 0.68) / 0.18); // px per metre
    const X = (ym) => cx + ym * scale, Y = (zm) => cy - zm * scale;

    // sheet seen edge-on: a thick horizontal band at z = 0 spanning the view
    const bandL = 14, bandR = leftW - 8;
    ctx.save();
    const g = ctx.createLinearGradient(0, cy - 12, 0, cy + 12);
    g.addColorStop(0, 'rgba(22,163,74,.05)'); g.addColorStop(0.5, 'rgba(22,163,74,.16)'); g.addColorStop(1, 'rgba(22,163,74,.05)');
    ctx.fillStyle = g; ctx.fillRect(bandL, cy - 13, bandR - bandL, 26);
    ctx.strokeStyle = 'rgba(22,163,74,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bandL, cy); ctx.lineTo(bandR, cy); ctx.stroke();
    ctx.restore();
    // K symbols along the sheet
    for (let x = bandL + 24; x < bandR - 8; x += 38) currentSymbol(ctx, x, cy, 6.5, true, { color: COL.j, width: 1.8 });
    // sheet label sits in the free bottom-left strip, clear of the Amperian rectangle
    text(ctx, `sheet current K = ${p.K.toFixed(1)} A/m  x̂  (out of page ⊙)`, bandL + 2, H - 12, { size: 11, weight: 700, color: COL.jDark });

    // field arrows well above (pointing −y = left) and well below (pointing +y = right) the
    // sheet, outside the largest possible Amperian rectangle (h ≤ 7 cm)
    const rowY = 0.092;
    for (const [zz, dir, lab] of [[rowY, -1, 'B above (left, −ŷ)'], [-rowY, 1, 'B below (right, +ŷ)']]) {
      const yy = Y(zz);
      for (let k = 0; k < 4; k++) {
        const x = bandL + 30 + k * 70;
        arrow(ctx, x - dir * 18, yy, x + dir * 20, yy, { color: 'rgba(37,99,235,.72)', width: 2.2, head: 7.5 });
      }
      text(ctx, lab, bandR - 6, yy + 4, { size: 10.5, weight: 700, color: COL.b, align: 'right' });
    }
    text(ctx, 'y →', bandR - 6, cy - 22, { size: 11, weight: 700, color: COL.muted, align: 'right' });
    text(ctx, 'z ↑', bandL + 4, cy - 44, { size: 11, weight: 700, color: COL.muted });

    // Amperian rectangle
    const x0 = X(-d.l / 2), x1 = X(d.l / 2), yTop = Y(d.h), yBot = Y(-d.h);
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.18)'; ctx.lineWidth = 10; ctx.strokeRect(x0, yTop, x1 - x0, yBot - yTop); ctx.restore();
    ctx.save(); ctx.strokeStyle = COL.e; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.strokeRect(x0, yTop, x1 - x0, yBot - yTop); ctx.restore();
    // traversal arrows: top ←, left ↓, bottom →, right ↑
    arrow(ctx, (x0 + x1) / 2 + 22, yTop, (x0 + x1) / 2 - 22, yTop, { color: COL.eDark, width: 2.6, head: 9 });
    arrow(ctx, (x0 + x1) / 2 + 22, yBot, (x0 + x1) / 2 - 22, yBot, { color: COL.eDark, width: 2.6, head: 9 });
    const hpx = (yBot - yTop) / 2;
    arrow(ctx, x0, cy + hpx * 0.5 + 14, x0, cy + hpx * 0.5 - 14, { color: COL.eDark, width: 2.2, head: 7.5 });
    arrow(ctx, x1, cy - hpx * 0.5 - 14, x1, cy - hpx * 0.5 + 14, { color: COL.eDark, width: 2.2, head: 7.5 });
    // dimension labels (kept outside the rectangle and away from the sheet and arrows)
    text(ctx, `top:  B·l  (+B l)`, (x0 + x1) / 2, yTop - 8, { size: 10.5, weight: 700, color: COL.eDark, align: 'center', bg: 'rgba(255,255,255,.86)' });
    text(ctx, `bottom:  B·l  (+B l)`, (x0 + x1) / 2, yBot + 16, { size: 10.5, weight: 700, color: COL.eDark, align: 'center', bg: 'rgba(255,255,255,.86)' });
    // side labels sit above / below the 26-px sheet band so they never cover the K symbols
    text(ctx, 'sides: 0', x0 - 8, cy - 22, { size: 10, weight: 700, color: COL.muted, align: 'right' });
    text(ctx, `l = ${p.l.toFixed(1)} cm`, x0 - 8, cy + 24, { size: 10, weight: 700, color: COL.ink2, align: 'right' });
    text(ctx, 'sides: 0', x1 + 8, cy - 22, { size: 10, weight: 700, color: COL.muted });
    text(ctx, `h = ${p.h.toFixed(2)} cm`, x1 + 8, cy + 24, { size: 10, weight: 700, color: COL.ink2 });

    // ---------- right panel ----------
    const gx = W * 0.645, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    text(ctx, 'APPLYING AMPÈRE’S LAW', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
    let y = 56;
    text(ctx, '∮ B·dl = μ₀ I_enc', gx + 12, y, { size: 15, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 28;
    text(ctx, 'top + bottom:  B l + B l = 2 B l', gx + 12, y, { size: 11.5, weight: 700, color: COL.b }); y += 20;
    text(ctx, 'sides:  B ⊥ dl  →  contribute 0', gx + 12, y, { size: 11.5, weight: 700, color: COL.muted }); y += 20;
    text(ctx, `I_enc = K l = ${fmt(d.Ienc, 3)} A  (through loop)`, gx + 11, y, { size: 11, weight: 700, color: COL.j }); y += 26;
    ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
    text(ctx, '2 B l = μ₀ K l   ⇒   B = μ₀ K / 2', gx + 12, y, { size: 14, weight: 800, color: COL.ink, family: FONT.serif, italic: true }); y += 26;
    // readout tiles in the panel
    const tile = (lab, val, col) => { text(ctx, lab, gx + 12, y, { size: 10, color: COL.muted, weight: 600 }); text(ctx, val, gx + gw - 12, y, { size: 13, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' }); y += 24; };
    tile('B above / below', fmt(d.B * 1e6, 4) + ' µT');
    tile('∮ B·dl  (numeric)', fmt(d.circ, 4) + ' T·m');
    tile('μ₀ K l', fmt(d.muK, 4) + ' T·m');
    y += 8;
    // independence-of-h graphic: bar comparison for h
    const noteY = Math.min(y, H - 26 - 76 - 6);
    panel(ctx, gx + 10, noteY, gw - 20, 76, { fill: '#f8faff' });
    text(ctx, 'The width l cancels — B = μ₀K/2', gx + 20, noteY + 14, { size: 10, weight: 800, color: COL.ink2 });
    text(ctx, 'does not depend on the loop height h.', gx + 20, noteY + 28, { size: 10, weight: 800, color: COL.ink2 });
    text(ctx, 'Sides add zero; top + bottom give 2Bl.', gx + 20, noteY + 45, { size: 10, color: COL.muted });
    text(ctx, 'Like E = σ/2ε₀ for a charged sheet.', gx + 20, noteY + 61, { size: 10, color: '#0b6b60', weight: 700 });
    text(ctx, 'B ∝ K (uniform on each side), not 1/r', gx + 12, noteY + 96, { size: 10.5, color: COL.muted });
    void dot; void clamp; void TAU;
  },
  readouts(p, d) {
    return [
      { label: 'Sheet current K', value: fmt(p.K, 3), unit: 'A/m', color: COL.j },
      { label: 'Field above the sheet (left)', value: fmt(d.B * 1e6, 4), unit: 'µT, −ŷ', color: COL.b },
      { label: 'Field below the sheet (right)', value: fmt(d.B * 1e6, 4), unit: 'µT, +ŷ', color: COL.b },
      { label: 'Circulation top + bottom = 2Bl', value: fmt(d.circ, 4), unit: 'T·m', color: COL.e },
      { label: 'μ₀ K l = μ₀ I_enc', value: fmt(d.muK, 4), unit: 'T·m', color: COL.j },
      { label: 'Ratio ∮B·dl / μ₀K l', value: fmt(d.ratio, 4), color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Ampère’s law around the rectangle (Problem 10)', tex: String.raw`\oint \vB\cdot d\vdl=\underbrace{B\,l}_{\text{top}}+\underbrace{B\,l}_{\text{bottom}}+0+0=\mu_0 I_{\rm enc}` },
    { tag: 'Enclosed current through the loop', tex: String.raw`I_{\rm enc}=K\,l=(${texNum(p.K, 3)})({${texNum(d.l, 3)}})=${texNum(d.Ienc, 3)}\\ \text{A}` },
    { tag: 'Solve: the loop width l cancels', tex: String.raw`2Bl=\mu_0 K l\quad\Longrightarrow\quad B=\frac{\mu_0 K}{2}` },
    { tag: 'Numbers for the chosen surface current', tex: String.raw`B=\frac{(4\pi\times10^{-7})(${texNum(p.K, 3)})}{2}=${texNum(d.B, 3)}\ \text{T}` },
    { tag: 'Numerical check with the chosen loop', tex: String.raw`\oint \vB\cdot d\vdl=2Bl=${texNum(d.circ, 4)}\\ \text{T}\cdot\text{m}=\mu_0 K l=${texNum(d.muK, 4)}\\ \text{T}\cdot\text{m}\quad(\text{ratio }${texNum(d.ratio, 4)})` },
  ],
  steps: [
    { title: 'Choose the Amperian loop', params: { K: 8, l: 7, h: 3 },
      text: 'Take a rectangle of width \\(l\\) (along \\(y\\)) and height \\(2h\\) (along \\(z\\)), centred on the sheet. The sheet passes through its middle. By symmetry \\(\\vB\\) is uniform above the sheet and uniform below it — the field can only point along \\(\\pm\\hat{\\mathbf{y}}\\) because the current is along \\(\\hat{\\mathbf{x}}\\) and the sheet is infinite.' },
    { title: 'Top and bottom add; sides contribute nothing', params: { K: 8, l: 7, h: 3 },
      text: 'On the top side \\(\\vB\\) points along \\(-\\hat{\\mathbf{y}}\\), which is the direction in which we traverse the top (right to left); the bottom side carries \\(\\vB\\) along \\(+\\hat{\\mathbf{y}}\\) and is traversed left to right. Each contributes \\(B l\\). On the vertical sides \\(\\vB\\perp d\\vdl\\), so those pieces contribute zero. Total: \\(\\oint\\vB\\cdot d\\vdl=2Bl\\).' },
    { title: 'Enclosed current: I_enc = K l', params: { K: 8, l: 7, h: 3 },
      text: 'Surface current is current per unit width. The rectangle spans a width \\(l\\) of the sheet, so the current flowing through the loop is \\(I_{\\rm enc}=Kl\\). With \\(K=8\\) A/m and \\(l=7\\) cm: \\(I_{\\rm enc}=0.56\\) A and \\(\\mu_0 I_{\\rm enc}=7.04\\times10^{-7}\\) T·m.' },
    { title: 'Solve: B = μ₀K/2', params: { K: 8, l: 7, h: 3 },
      text: 'Ampère’s law gives \\(2Bl=\\mu_0Kl\\); the width \\(l\\) cancels, leaving \\(B=\\mu_0K/2=5.03\\ \\mu\\)T. Above the sheet the field points left \\((-\\hat{\\mathbf{y}})\\), below it right \\((+\\hat{\\mathbf{y}})\\) — note the field <em>reverses</em> across the sheet, just as it does in the analogous electric case.' },
    { title: 'Make the loop taller or wider', params: { K: 8, l: 11, h: 6 },
      text: 'Changing \\(h\\) does nothing to \\(B\\): the result does not contain the height. Changing the width \\(l\\) changes \\(\\oint\\vB\\cdot d\\vdl\\) and \\(I_{\\rm enc}\\) in the same proportion, so the ratio stays 1. This distance-independence is the hallmark of the ideal infinite sheet (just like \\(E=\\sigma/2\\varepsilon_0\\)).' },
  ],
  quiz: [
    { q: 'An infinite sheet in the xy-plane carries surface current K = 8 A/m along x̂. The magnetic field just above the sheet is', options: ['μ₀K/2 ≈ 5.0 × 10⁻⁶ T along −ŷ', 'μ₀K/2 ≈ 5.0 × 10⁻⁶ T along +ŷ', 'μ₀K ≈ 1.0 × 10⁻⁵ T along −ŷ', 'Zero'], answer: 0, explain: 'B = μ0K/2 = (4π×10⁻⁷)(8)/2 = 5.03×10⁻⁶ T. Direction: K × ẑ = x̂ × ẑ = −ŷ above the sheet.' },
    { q: 'In the Amperian rectangle of Problem 10, the two vertical sides contribute zero to ∮B·dl because', options: ['B = 0 there', 'B is perpendicular to dl along those sides', 'The sides are outside the sheet', 'Their contributions cancel'], answer: 1, explain: 'On the vertical sides B is along ±ŷ while dl is along ±ẑ, so B·dl = 0.' },
    { q: 'If the height h of the Amperian rectangle is doubled, the value of B obtained from Ampère’s law', options: ['Doubles', 'Halves', 'Stays the same', 'Depends on l'], answer: 2, explain: 'h does not appear in 2Bl = μ0Kl. The field of an infinite uniform sheet is independent of distance from the sheet.' },
  ],
};
