// §4.7 — Steady current: I is the same in every segment, J and drift speed are not.
import { COL, bg, text, arrow, dot, FONT, TAU, clamp, panel } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';

const A1 = 1e-6;      // 1 mm² reference cross-section
const NE = 8.47e28;   // conduction electrons per m³ (copper)
const QE = 1.602176634e-19;

function inputWithRadius(r, w, s) { // rounded end-cap approximation
  return r;
}

export default {
  id: 'sim47steady', title: 'Steady current in a wire of changing cross-section', kicker: 'Exploration · §4.7',
  sub: 'A steady current passes through a wire that narrows and widens again. Every cross-section carries the same current I, but the current density J and the drift speed change: charge never piles up and never disappears.',
  aspect: 1.62, animate: true, hint: 'Same I through every section',
  params: [
    { key: 'I', label: 'Steady current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 4, unit: 'A' },
    { key: 'c', label: 'Constriction radius ratio <span class="sym">r₂ / r₁</span>', min: 0.3, max: 1, step: 0.05, value: 0.5, fmt: (v) => v.toFixed(2) },
  ],
  legend: [
    { color: COL.j, label: 'Conduction electrons (drift left, conventional I right)' },
    { color: COL.b, label: 'Current density J = I / A' },
    { color: COL.e, label: 'Drift speed v_d ∝ 1 / A' },
  ],
  presets: [
    { label: 'Constriction r₂ = r₁/2', params: { I: 4, c: 0.5 } },
    { label: 'Same wire everywhere (c = 1)', params: { I: 4, c: 1 } },
    { label: 'Narrow neck r₂ = 0.3 r₁', params: { I: 4, c: 0.3 } },
    { label: 'High current (I = 10 A)', params: { I: 10, c: 0.5 } },
  ],
  derive: (p) => {
    const A2 = A1 * p.c * p.c;
    const J1 = p.I / A1, J2 = p.I / A2;
    const v1 = p.I / (NE * QE * A1), v2 = p.I / (NE * QE * A2);
    return { A1, A2, J1, J2, v1, v2, ratio: J2 / J1 };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage with a faint measurement grid.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f2efe6');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.04)'; ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
    for (let y = 16; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
    ctx.restore();
    const yc = Math.round(H * 0.48);
    const x0 = 46, x1 = W - 46, xa = x0 + (x1 - x0) * 0.30, xb = x0 + (x1 - x0) * 0.66, tp = 38;
    const w1 = Math.min(54, H * 0.115), w2 = Math.max(9, w1 * p.c);

    // header card
    panel(ctx, 14, 12, 318, 54, { fill: 'rgba(255,253,248,.94)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 22); ctx.lineTo(23, 38); ctx.stroke(); ctx.restore();
    text(ctx, 'Steady current · same I in every cross-section', 33, 27, { size: 12.5, weight: 800, color: '#10231d' });
    text(ctx, 'Charge never piles up:  ∇ · J = 0  ⇒  I₁ = I₂ = I₃', 33, 47, { size: 11, weight: 600, color: '#51625c' });

    // soft halo around the active neck
    const ng = ctx.createLinearGradient(xa, 0, xb, 0);
    ng.addColorStop(0, 'rgba(168,69,40,0)'); ng.addColorStop(.36, 'rgba(168,69,40,.085)'); ng.addColorStop(.64, 'rgba(168,69,40,.085)'); ng.addColorStop(1, 'rgba(168,69,40,0)');
    ctx.fillStyle = ng; ctx.fillRect(xa, yc - w1 - 14, xb - xa, 2 * w1 + 28);

    // smooth copper wire body (three sections joined by cubic tapers)
    const wirePath = () => {
      ctx.beginPath();
      ctx.moveTo(x0, yc - w1); ctx.lineTo(xa, yc - w1);
      ctx.bezierCurveTo(xa + tp * 0.55, yc - w1, xa + tp * 0.45, yc - w2, xa + tp, yc - w2);
      ctx.lineTo(xb - tp, yc - w2);
      ctx.bezierCurveTo(xb - tp * 0.45, yc - w2, xb - tp * 0.55, yc - w1, xb, yc - w1);
      ctx.lineTo(x1, yc - w1); ctx.lineTo(x1, yc + w1); ctx.lineTo(xb, yc + w1);
      ctx.bezierCurveTo(xb - tp * 0.55, yc + w1, xb - tp * 0.45, yc + w2, xb - tp, yc + w2);
      ctx.lineTo(xa + tp, yc + w2);
      ctx.bezierCurveTo(xa + tp * 0.45, yc + w2, xa + tp * 0.55, yc + w1, xa, yc + w1);
      ctx.lineTo(x0, yc + w1); ctx.closePath();
    };
    ctx.save(); ctx.shadowColor = 'rgba(105,75,38,.26)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7;
    wirePath();
    const g = ctx.createLinearGradient(0, yc - w1, 0, yc + w1);
    g.addColorStop(0, '#f7e8d4'); g.addColorStop(.2, '#f0d8ba'); g.addColorStop(.55, '#e4c29c'); g.addColorStop(1, '#cfa77d');
    ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.save(); wirePath(); ctx.strokeStyle = 'rgba(122,88,45,.72)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    // specular highlight along the top edge of the copper
    ctx.save(); wirePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,252,244,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 + 6, yc - w1 + 7); ctx.lineTo(xa + 5, yc - w1 + 7); ctx.moveTo(xb - 5, yc - w1 + 7); ctx.lineTo(x1 - 6, yc - w1 + 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(168,69,40,.16)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa + tp, yc - w2 + 5); ctx.lineTo(xb - tp, yc - w2 + 5); ctx.stroke();
    ctx.restore();
    // section boundary ticks through the straight runs
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.2)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    for (const xx of [xa, xa + tp, xb - tp, xb]) { ctx.beginPath(); ctx.moveTo(xx, yc - w1 - 5); ctx.lineTo(xx, yc + w1 + 5); ctx.stroke(); }
    ctx.restore();

    // moving electrons in the three straight sections
    const sections = [
      { xa: x0 + 8, xb: xa - 2, w: w1, rel: 1 },
      { xa: xa + tp + 4, xb: xb - tp - 4, w: w2, rel: p.c * p.c },
      { xa: xb + 2, xb: x1 - 8, w: w1, rel: 1 },
    ];
    const u1 = 18 * (p.I / 4); // px/s in the wide sections
    const baseSpacing = 12;
    sections.forEach((sec, si) => {
      const lanes = Math.max(1, Math.round((2 * sec.w) / 14));
      const speed = u1 / sec.rel;            // drift speed (px/s): faster in the narrow neck
      const spacing = baseSpacing / sec.rel; // same flux: faster dots are farther apart
      ctx.save(); ctx.beginPath(); ctx.rect(sec.xa, yc - sec.w + 1, sec.xb - sec.xa, 2 * sec.w - 2); ctx.clip();
      for (let li = 0; li < lanes; li++) {
        const yy = yc + (lanes === 1 ? 0 : (-1 + (2 * li) / (lanes - 1)) * (sec.w - 8));
        const phase = (((-s.t * speed) / spacing + li * 0.31) % 1 + 1) % 1;
        for (let xx = sec.xa + phase * spacing - spacing; xx < sec.xb + spacing; xx += spacing) {
          const rad = sec.w < 20 ? 2.7 : 3.5;
          ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.4)'; ctx.shadowBlur = 4; dot(ctx, xx, yy, rad, '#15803d'); ctx.restore();
          text(ctx, '−', xx, yy - 0.4, { size: rad * 2.1, weight: 900, color: '#fbf9f3', align: 'center', baseline: 'middle' });
        }
      }
      ctx.restore();

      // label above section
      const mx = (sec.xa + sec.xb) / 2;
      const lab = si === 1 ? 'Section 2 · neck' : si === 0 ? 'Section 1' : 'Section 3';
      const A = si === 1 ? d.A2 : d.A1;
      const J = si === 1 ? d.J2 : d.J1;
      const jCol = si === 1 ? '#a84528' : '#1c615a';
      // conventional current arrow
      const ayy = yc - w1 - 62;
      arrow(ctx, mx - 36, ayy, mx + 36, ayy, { color: '#15803d', width: 2.8, head: 9 });
      text(ctx, 'I', mx - 47, ayy + 1, { size: 13.5, weight: 700, italic: true, family: FONT.serif, color: '#15803d', align: 'center' });
      text(ctx, lab, mx, yc - w1 - 40, { size: 11.5, weight: 800, color: si === 1 ? '#a84528' : '#10231d', align: 'center' });
      text(ctx, `I = ${p.I.toFixed(1)} A`, mx, yc - w1 - 23, { size: 11.5, weight: 700, color: '#15803d', align: 'center' });
      // data below: area and current density on separate lines, colour-coded
      text(ctx, `A = ${(A * 1e6).toFixed(2)} mm²`, mx, yc + w1 + 24, { size: 10.5, weight: 600, color: '#51625c', align: 'center' });
      text(ctx, `J = ${fmt(J, 3)} A/m²`, mx, yc + w1 + 41, { size: 11, weight: 800, color: jCol, align: 'center', bg: 'rgba(251,249,243,.82)', bgStroke: false });
      // relative J bar under each section (shows the 1 : c⁻² ratio at a glance)
      const bw = Math.min(96, (sec.xb - sec.xa) * 0.55) * (J / d.J2), by = yc + w1 + 57;
      ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx - Math.min(96, (sec.xb - sec.xa) * 0.55) / 2, by + 4.5); ctx.lineTo(mx + Math.min(96, (sec.xb - sec.xa) * 0.55) / 2, by + 4.5); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.fillStyle = jCol; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mx - Math.min(96, (sec.xb - sec.xa) * 0.55) / 2, by, Math.max(2, bw), 9, 4.5) : ctx.rect(mx - Math.min(96, (sec.xb - sec.xa) * 0.55) / 2, by, Math.max(2, bw), 9); ctx.fill(); ctx.restore();
    });

    // drift speeds panel (two clean rows)
    const py = H - 86;
    panel(ctx, 14, py, W - 28, 72, { fill: 'rgba(255,253,248,.95)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#a84528'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, py + 12); ctx.lineTo(23, py + 30); ctx.stroke(); ctx.restore();
    text(ctx, 'Drift speed in copper', 33, py + 20, { size: 11, weight: 800, color: '#10231d' });
    text(ctx, 'n = 8.47×10²⁸ m⁻³  ·  A₁ = 1 mm²', W - 28, py + 20, { size: 10, weight: 600, color: '#6b7a74', align: 'right' });
    // mini drift-speed bars
    const vb1x = 38, vb1w = 118, vb2x = 236, vb2w = Math.min(210, 118 * d.ratio);
    text(ctx, `v₁ = ${fmt(d.v1 * 1000, 3)} mm/s`, vb1x, py + 39, { size: 11.5, weight: 800, color: '#1c615a' });
    ctx.save(); ctx.fillStyle = '#1c615a'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(vb1x, py + 48, vb1w, 6, 3) : ctx.rect(vb1x, py + 48, vb1w, 6); ctx.fill(); ctx.restore();
    text(ctx, '→', vb1x + vb1w + 14, py + 43, { size: 15, weight: 800, color: '#a84528' });
    ctx.save(); ctx.fillStyle = '#a84528'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(vb2x, py + 48, vb2w, 6, 3) : ctx.rect(vb2x, py + 48, vb2w, 6); ctx.fill(); ctx.restore();
    text(ctx, `v₂ = ${fmt(d.v2 * 1000, 3)} mm/s`, vb2x, py + 39, { size: 11.5, weight: 800, color: '#a84528' });
    text(ctx, `= ${fmt(d.ratio, 3)} × v₁`, vb2x + Math.min(vb2w, 150) + 12, py + 39, { size: 11, weight: 700, color: '#10231d' });
    text(ctx, `J₂ = ${fmt(d.ratio, 3)} J₁  and  v₂ = ${fmt(d.ratio, 3)} v₁   ·   I₁ = I₂ = I₃ = ${p.I.toFixed(1)} A   ·   ∇ · J = 0`, 33, py + 65, { size: 10, weight: 600, color: '#51625c' });
    void inputWithRadius; void bg; void FONT; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      { label: 'Current in each section', value: `${p.I.toFixed(1)} A (all three)`, color: COL.j },
      { label: 'Area ratio A₂ / A₁', value: fmt(p.c * p.c, 3), color: COL.ink2 },
      { label: 'J₁ = I / A₁ (wide sections)', value: fmt(d.J1, 3), unit: 'A/m²', color: COL.b },
      { label: 'J₂ = I / A₂ (narrow neck)', value: fmt(d.J2, 3), unit: 'A/m²', color: COL.b },
      { label: 'Drift speed v₁', value: fmt(d.v1 * 1000, 3), unit: 'mm/s', color: COL.e },
      { label: 'Drift speed v₂ = v₁ / c²', value: fmt(d.v2 * 1000, 3), unit: 'mm/s', color: COL.e },
    ];
  },
  equations: (p, d) => [
    { tag: 'Steady current: charge density at each point is constant', tex: String.raw`\frac{\partial\rho}{\partial t}=0\quad\Longrightarrow\quad\nabla\cdot\vJ=-\frac{\partial\rho}{\partial t}=0` },
    { tag: 'Same current through every cross-section', tex: String.raw`I=\int_{A_1}\vJ\cdot d\vda=\int_{A_2}\vJ\cdot d\vda\quad\Longrightarrow\quad I_1=I_2=I_3=${texNum(p.I, 3)}\ \text{A}` },
    { tag: 'Densities and drift speeds differ', tex: String.raw`J_1=\frac{I}{A_1}=${texNum(d.J1, 3)}\ \text{A/m}^2,\qquad J_2=\frac{I}{c^2A_1}=\frac{J_1}{c^2}=${texNum(d.J2, 3)}\ \text{A/m}^2,\qquad v_{d2}=c^{-2}v_{d1}` },
    { tag: 'Copper electrons (n = 8.47×10²⁸ m⁻³, A₁ = 1 mm²)', tex: String.raw`v_d=\frac{J}{ne}:\qquad v_{d1}=${texNum(d.v1, 3)}\ \text{m/s},\qquad v_{d2}=${texNum(d.v2, 3)}\ \text{m/s}` },
  ],
  steps: [
    { title: 'The current is the same everywhere', params: { I: 4, c: 0.5 },
      text: 'A charge meter would read \\(4.0\\) A at any cross-section. If more charge entered one section than left it, charge would pile up there and the current would not be steady. Conservation of charge therefore forces \\(I_1=I_2=I_3\\), i.e. \\(\\nabla\\cdot\\vJ=0\\).' },
    { title: 'The narrow neck has four times the current density', params: { I: 4, c: 0.5 },
      text: 'The neck’s radius is half, so its area is \\(A_2=c^2A_1=A_1/4\\). With the same current, \\(J_2=I/A_2=4J_1\\): \\(16\\) A/mm² in the neck against \\(4\\) A/mm² in the wide sections. Notice the green electrons bunch closer and race through the neck.' },
    { title: 'Drift speed scales the same way', params: { I: 4, c: 0.5 },
      text: 'Drift speed is \\(v_d=J/ne\\), so in copper it is only about \\(2.95\\times10^{-4}\\) m/s (0.295 mm/s) in the wide part — yet 1.18 mm/s (four times faster) in the neck. Slow drift of countless electrons still adds up to amperes. The animated dots keep the same arrival rate in every section: speed × (dots per length) is constant.' },
    { title: 'No constriction: uniform wire', params: { I: 4, c: 1 },
      text: 'When \\(c=1\\) the area never changes: \\(J\\) and \\(v_d\\) are uniform, so \\(I=JA\\) in its simplest form. This is the case usually assumed when people say “the current in the wire”.' },
    { title: 'More current, same geometry', params: { I: 10, c: 0.5 },
      text: 'Raising \\(I\\) to 10 A raises \\(J\\) and \\(v_d\\) in every section by 2.5, but the ratios \\(J_2/J_1=v_2/v_1=1/c^2=4\\) do not depend on \\(I\\). The current is the same at every point of the conductor; the current <em>density</em> need not be.' },
  ],
  quiz: [
    { q: 'A steady current flows through a wire whose radius narrows to half. In the narrow section',
      options: ['The current is halved and J is unchanged', 'The current is the same and J is 4 times larger', 'Both the current and J are 4 times larger', 'The current is the same and J is 2 times larger'], answer: 1,
      explain: 'Steady state forces the same I. Area ∝ r², so halving r quarters A; J = I/A becomes four times larger.' },
    { q: 'For a steady current, ∇·J = 0 holds because',
      options: ['Charge is created at the battery', '∂ρ/∂t = 0 at every point', 'The resistance is uniform', 'J is always parallel to the wire'], answer: 1,
      explain: 'Continuity: ∇·J = −∂ρ/∂t. Steady means nothing changes with time, ∂ρ/∂t = 0, hence ∇·J = 0.' },
    { q: 'Compared with the wide part, the conduction electrons in the narrow neck drift',
      options: ['Slower, because it is crowded', 'At the same speed', 'Four times faster for c = 1/2', 'Two times faster for c = 1/2'], answer: 2,
      explain: 'v_d = J/(ne) ∝ 1/A ∝ 1/c². For c = 1/2 that is 4 times faster; the current (charge per second) is identical.' },
  ],
};

