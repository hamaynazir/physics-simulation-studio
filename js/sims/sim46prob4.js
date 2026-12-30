// Problem 4 (§4.6 / §4.1 force) — square loop in B = k z x̂: forces on all four sides, net force I k a² ẑ.
import { COL, bg, text, dot, FONT, TAU, panel } from '../core/draw.js';
import { defaultOrbit, projector, axes3, arrow3, line3, label3 } from '../core/orbit.js';
import { fmt, texNum, cross, scale } from '../core/vec.js';
import { fieldStraightSegment } from '../core/physics.js';

// Loop in the yz-plane, centred at the origin, counter-clockwise when viewed from +x "looking down the x-axis".
// Sides: 0 bottom (z=-a/2, y: -a/2→+a/2), 1 right (y=+a/2, z: -a/2→+a/2), 2 top (z=+a/2, y: +a/2→-a/2), 3 left (y=-a/2, z: +a/2→-a/2).
function sides(a) {
  const h = a / 2;
  return [
    { name: 'bottom', mid: [0, 0, -h], dl: [0, a, 0], units: [0, 1] },
    { name: 'right', mid: [0, h, 0], dl: [0, 0, a], units: [1, 0] },
    { name: 'top', mid: [0, 0, h], dl: [0, -a, 0], units: [2, 0] },
    { name: 'left', mid: [0, -h, 0], dl: [0, 0, -a], units: [3, 0] },
  ];
}

export default {
  id: 'sim46prob4', title: 'Problem 4 · A square loop in a sheared magnetic field', kicker: 'Worked problem · §4.5–4.6',
  sub: 'The field B = k z x̂ points along +x, is zero on the plane z = 0, and reverses sign across it. The loop lies in the yz-plane, centred at the origin. Rotate the view and inspect the force on each side.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.62, 0.32, 1), hint: 'Drag to rotate · scroll to zoom · double-click to reset',
  params: [
    { key: 'a', label: 'Side length <span class="sym">a</span>', min: 0.4, max: 1.2, step: 0.05, value: 0.8, fmt: (v) => `${v.toFixed(2)} m` },
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 0.5, max: 10, step: 0.5, value: 4, unit: 'A' },
    { key: 'k', label: 'Field gradient <span class="sym">k</span>', min: 0.1, max: 3, step: 0.1, value: 1.2, fmt: (v) => `${v.toFixed(1)} T/m` },
  ],
  legend: [
    { color: COL.j, label: 'Loop current (counter-clockwise, seen from +x)' },
    { color: COL.b, label: 'B = k z x̂ (blue lines along x)' },
    { color: COL.amber, label: 'Force on top / bottom (net upward)' },
    { color: COL.a, label: 'Side forces: zero net (upper half out, lower half in)' },
  ],
  presets: [
    { label: 'Reference loop (a = 0.8 m)', params: { a: 0.8, I: 4, k: 1.2 } },
    { label: 'Stronger current (I = 8 A)', params: { a: 0.8, I: 8, k: 1.2 } },
    { label: 'Bigger loop (a = 1.2 m) — F ∝ a²', params: { a: 1.2, I: 4, k: 1.2 } },
    { label: 'View from the front (+x)', params: { a: 0.8, I: 4, k: 1.2 }, apply: (s) => { s.orbit.yaw = 0; s.orbit.pitch = 0.001; } },
  ],
  derive: (p) => {
    const a = p.a, I = p.I, k = p.k, h = a / 2;
    const S = sides(a).map((sd, i) => {
      const Bmid = [k * sd.mid[2], 0, 0];
      const Fv = scale(cross(sd.dl, Bmid), I);
      return { ...sd, i, Bmid, Fv };
    });
    const Fnet = S.reduce((acc, sd) => [acc[0] + sd.Fv[0], acc[1] + sd.Fv[1], acc[2] + sd.Fv[2]], [0, 0, 0]);
    // exact check for the top/bottom sides using the full integral of B(z) along the side (B does not vary along a horizontal side)
    const Ftb = I * a * (k * h);
    return { S, Fnet, h, Ftb, Fside: Math.abs(S[1].Fv[1]) };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const scalePx = Math.min(W * 0.30, H * 0.40) / Math.max(p.a * 0.72, 0.4);
    const pr = projector(s.orbit, W * 0.50, H * 0.53, scalePx);
    // field lines B = k z x̂ : along x, strength ∝ z
    for (const z of [-0.75, -0.45, 0.45, 0.75]) {
      const L = (p.a * 0.95) * (Math.abs(z) / 0.75);
      for (const y of [-0.55, 0, 0.55]) {
        const sgn = Math.sign(z);
        const x0 = -L, x1 = L;
        line3(ctx, pr, [x0, y * p.a, z * p.a], [x1, y * p.a, z * p.a], { color: 'rgba(37,99,235,.25)', width: 1.3 });
        const zz = z * p.a;
        arrow3(ctx, pr, [sgn > 0 ? -L * 0.55 : L * 0.55, y * p.a, zz], [sgn > 0 ? -L * 0.15 : L * 0.15, y * p.a, zz], { color: 'rgba(37,99,235,.6)', width: 1.6, head: 6 });
      }
      label3(ctx, pr, [(z > 0 ? 1 : -1) * p.a * 0.95, -0.62 * p.a, z * p.a], z > 0 ? 'B' : 'B', { color: COL.b, size: 12.5, italic: true, family: FONT.serif });
    }
    // mid-plane z = 0
    const g = 0.8 * p.a;
    line3(ctx, pr, [-g, -g, 0], [g, -g, 0], { color: 'rgba(147,161,184,.6)', width: 1, dash: [4, 4] });
    line3(ctx, pr, [g, -g, 0], [g, g, 0], { color: 'rgba(147,161,184,.6)', width: 1, dash: [4, 4] });
    line3(ctx, pr, [g, g, 0], [-g, g, 0], { color: 'rgba(147,161,184,.6)', width: 1, dash: [4, 4] });
    line3(ctx, pr, [-g, g, 0], [-g, -g, 0], { color: 'rgba(147,161,184,.6)', width: 1, dash: [4, 4] });
    label3(ctx, pr, [-g, -g, 0], 'z = 0: B = 0', { color: COL.faint, size: 10.5, dx: -6, dy: 14 });

    // loop sides
    const h = d.h;
    const verts = [[0, -h, -h], [0, h, -h], [0, h, h], [0, -h, h]];
    const cornerPx = verts.map((v) => pr.p(v));
    ctx.save(); ctx.strokeStyle = COL.j; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.beginPath();
    cornerPx.forEach((q, i) => i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.restore();
    // current arrows on sides (direction of dl)
    for (const sd of d.S) {
      const a0 = scale(sd.dl, 1 / p.a), q0 = [sd.mid[0] - a0[0] * h * 0.62, sd.mid[1] - a0[1] * h * 0.62, sd.mid[2] - a0[2] * h * 0.62];
      const q1 = [sd.mid[0] + a0[0] * h * 0.5, sd.mid[1] + a0[1] * h * 0.5, sd.mid[2] + a0[2] * h * 0.5];
      arrow3(ctx, pr, q0, q1, { color: '#bbf7d0', width: 2.2, head: 8 });
    }

    // force vectors (scaled so the largest is ~52 px)
    const fMax = Math.max(...d.S.map((sd) => Math.hypot(...sd.Fv)), 1e-12);
    const fK = 52 / scalePx / fMax;
    for (const sd of d.S) {
      const isTB = sd.i === 0 || sd.i === 2;
      const col = isTB ? COL.amber : COL.a;
      const tip = [sd.mid[0] + sd.Fv[0] * fK, sd.mid[1] + sd.Fv[1] * fK, sd.mid[2] + sd.Fv[2] * fK];
      arrow3(ctx, pr, sd.mid, tip, { color: col, width: 3, head: 9.5 });
      const tp = pr.p(tip);
      text(ctx, isTB ? `F = ${fmt(Math.hypot(...sd.Fv), 3)} N` : 'net F = 0 (sides flex)', tp[0], tp[1] + (isTB ? -12 : 0), { size: 10.5, weight: 700, color: col, align: isTB ? 'center' : (sd.i === 1 ? 'left' : 'right'), bg: 'rgba(255,255,255,.86)' });
    }
    // magnetic moment along +x and net force upward
    arrow3(ctx, pr, [0, 0, 0], [0.5 * p.a, 0, 0], { color: COL.m, width: 2.4, head: 8.5, dash: [5, 4] });
    label3(ctx, pr, [0.56 * p.a, 0, 0], 'm', { color: COL.m, size: 14, italic: true, family: FONT.serif });
    // axes triad
    axes3(ctx, projector(s.orbit, 58, H - 58, 34), { len: 1, alpha: 0.9 });
    text(ctx, 'view: drag to orbit', W - 12, 18, { size: 10, color: COL.faint, align: 'right' });

    // summary panel (top-left)
    panel(ctx, 12, 12, 272, 96, { fill: 'rgba(255,255,255,.93)' });
    text(ctx, 'B = k z x̂  (k = ' + p.k.toFixed(1) + ' T/m)', 22, 28, { size: 11, weight: 700, color: COL.ink2 });
    text(ctx, `top & bottom: ½Ika² = ${fmt(d.Ftb, 3)} N each, +z`, 22, 46, { size: 10.5, color: '#92400e', weight: 600 });
    text(ctx, 'left & right: net 0 (sides flex)', 22, 62, { size: 10.5, color: COL.aDark, weight: 600 });
    text(ctx, `F_net = I k a² ẑ = ${fmt(p.I * p.k * p.a * p.a, 3)} N ẑ`, 22, 82, { size: 12.5, weight: 800, color: COL.f });
    void dot; void TAU; void fieldStraightSegment;
  },
  readouts(p, d) {
    return [
      { label: 'Force on top side (F = I a B at z = a/2)', value: fmt(d.Ftb, 3), unit: 'N, +z', color: COL.amber },
      { label: 'Force on bottom side (B reversed)', value: fmt(d.Ftb, 3), unit: 'N, +z', color: COL.amber },
      { label: 'Net force on right / left side', value: fmt(d.Fside, 3), unit: 'N (0: sides only flex)', color: COL.a },
      { label: 'Net force', value: fmt(p.I * p.k * p.a * p.a, 3), unit: 'N along +z', color: COL.f },
      { label: 'Top-side check: I a (k a/2)', value: fmt(p.I * p.a * p.k * p.a / 2, 3), unit: 'N = ½ I k a²', color: COL.muted },
      { label: 'Loop magnetic moment', value: fmt(p.I * p.a * p.a, 3), unit: 'A·m² along +x', color: COL.m },
    ];
  },
  equations: (p, d) => [
    { tag: 'Force on a straight segment', tex: String.raw`\vF=I\int d\vdl\times\vB` },
    { tag: 'Top side (z = +a/2, B = k a/2 x̂, dl along −ŷ)', tex: String.raw`\vF_{\rm top}=I a(-\hat{\mathbf{y}})\times\left(k\tfrac{a}{2}\hat{\mathbf{x}}\right)=+\tfrac{1}{2}Ika^2\,\hat{\mathbf{z}}` },
    { tag: 'Bottom side (z = −a/2, B reversed, dl along +ŷ)', tex: String.raw`\vF_{\rm bot}=I a(+\hat{\mathbf{y}})\times\left(-k\tfrac{a}{2}\hat{\mathbf{x}}\right)=+\tfrac{1}{2}Ika^2\,\hat{\mathbf{z}}` },
    { tag: 'Net force', tex: String.raw`\vF_{\rm net}=Ika^2\,\hat{\mathbf{z}}=(${texNum(p.I, 3)})(${texNum(p.k, 3)})(${texNum(p.a, 3)})^2\,\hat{\mathbf{z}}=${texNum(p.I * p.k * p.a * p.a, 3)}\,\hat{\mathbf{z}}\ \text{N}` },
  ],
  steps: [
    { title: 'Read the field: B = k z x̂', apply: (s) => { s.orbit.yaw = -0.62; s.orbit.pitch = 0.32; },
      text: 'The field has only an \\(x\\)-component, and it is proportional to \\(z\\) (blue lines). On the mid-plane \\(z=0\\) the field vanishes; above it points along \\(+\\hat{\\mathbf{x}}\\) and below along \\(-\\hat{\\mathbf{x}}\\). The loop lies in the \\(yz\\)-plane, where \\(\\vB\\) is everywhere <em>perpendicular</em> to the loop.' },
    { title: 'Left and right sides: zero net force', params: { a: 0.8, I: 4, k: 1.2 },
      text: 'On the right side (\\(y=+a/2\\)) the current runs along \\(+\\hat{\\mathbf{z}}\\), so \\(d\\vdl\\times\\vB\\) = +Ikz\\,dz\\,\\hat{\\mathbf{y}}\\): the upper half (\\(z>0\\)) is pushed outward (\\(+y\\)) and the lower half inward (\\(-y\\)). The two halves are equal and opposite, so the net force on this side is <b>zero</b>. The left side is the mirror image (upper half pushed \\(-y\\), outward). The vertical sides only flex the loop; they give no net force and no net torque.' },
    { title: 'Top and bottom sides add', params: { a: 0.8, I: 4, k: 1.2 },
      text: 'The top side at \\(z=+a/2\\): \\(\\vB=+ka/2\\,\\hat{\\mathbf{x}}\\), \\(d\\vdl=-\\hat{\\mathbf{y}}\\,dl\\), so \\(-\\hat{\\mathbf{y}}\\times\\hat{\\mathbf{x}}=+\\hat{\\mathbf{z}}\\). The bottom side: the current is along \\(+\\hat{\\mathbf{y}}\\) but the field is reversed, \\(-ka/2\\,\\hat{\\mathbf{x}}\\), so again \\(+\\hat{\\mathbf{y}}\\times(-\\hat{\\mathbf{x}})=+\\hat{\\mathbf{z}}\\). Each contributes \\(\\tfrac12 Ika^2\\), total \\(Ika^2\\hat{\\mathbf{z}}\\).' },
    { title: 'Scale it: F = I k a²', params: { a: 1.2, I: 4, k: 1.2 },
      text: 'Doubling \\(a\\) multiplies the force by four: the side is twice as long <em>and</em> it sits at twice the distance from the mid-plane, where the field is twice as strong. The net force is always along \\(+\\hat{\\mathbf{z}}\\), independent of the loop’s orientation in the \\(yz\\)-plane.' },
  ],
  quiz: [
    { q: 'The magnetic field is B = k z x̂ and the square loop lies in the yz-plane with current counter-clockwise as seen looking along the x-axis toward the origin. The net force on the loop is',
      options: ['I k a² ẑ', '−I k a² ẑ', 'I k a² ŷ', 'Zero, because the field is non-uniform'], answer: 0,
      explain: 'Both the top side (z = +a/2) and the bottom side (z = −a/2, where B reverses) feel +½ I k a² ẑ. Each vertical side has zero net force (its halves are pushed equally outward and inward). Net: I k a² ẑ.' },
    { q: 'Why do the forces on the left and right sides cancel?',
      options: ['Because B = 0 on those sides', 'Because on each side dF = I dl×(kz x̂) ∝ z, so the upper half is pushed outward and the lower half inward — net zero on each side', 'Because those sides are parallel to B', 'Because the loop is in the yz-plane'], answer: 1,
      explain: 'Integrating I dl×B over z from −a/2 to +a/2 gives zero on each vertical side: the force ∝ z is +y on the upper half and −y on the lower half of the right side (outward / inward). There is no net force and no couple, so the sides only distort the loop.' },
    { q: 'If the current I is doubled and the side a is tripled, the net force changes by a factor of',
      options: ['6', '9', '18', '3'], answer: 2,
      explain: 'F = I k a² ∝ I a². Doubling I and tripling a gives 2 × 3² = 18.' },
  ],
};

