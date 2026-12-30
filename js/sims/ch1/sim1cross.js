// 1.1 Exploration - cross product and the right-hand rule.
import { COL, bg, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, line3, label3, path3, face3, vec3, dot3,
  sceneTitle, defaultOrbit, H,
} from './_shared.js';

/** TeX tuple "(x,y,z)" built from numbers; an ASCII minus sign is fine inside math. */
const texVec = (v, sig = 4) => '(' + v.map((x) => fnum(x, sig)).join(',') + ')';

const derive = (p) => {
  const a = [p.ax, p.ay, p.az], b = [p.bx, p.by, p.bz];
  const c = C.vcross(a, b);
  const A = C.vmag(a), B = C.vmag(b), CM = C.vmag(c);
  const aZero = A < 1e-12, bZero = B < 1e-12, cZero = CM < 1e-12;
  const angleNA = aZero || bZero;
  const deg = angleNA ? null : C.angleBetweenDeg(a, b);
  const sinT = angleNA ? null : CM / (A * B);
  const dotA = C.vdot(c, a), dotB = C.vdot(c, b), dotAB = C.vdot(a, b);
  return { a, b, c, A, B, CM, aZero, bZero, cZero, angleNA, deg, sinT, dotA, dotB, dotAB };
};

export default defineSim({
  id: 'sim1cross', title: 'Cross product and the right-hand rule', kicker: 'Exploration · §1.1',
  sub: 'The cross product a × b is a vector perpendicular to both a and b. Its direction follows the right-hand rule (curl the fingers of your right hand from a to b, and the thumb gives a × b), and its length |a||b| sin θ is the area of the parallelogram spanned by a and b. Parallel vectors give the zero vector.',
  hint: 'Drag to rotate the 3-D view · scroll to zoom · double-click to reset',
  orbit: defaultOrbit(-0.95, 0.42, 1),
  params: [
    { key: 'ax', label: 'Vector <span class="sym">a</span>: x component', min: -3, max: 3, step: 0.5, value: 2, unit: '' },
    { key: 'ay', label: 'Vector <span class="sym">a</span>: y component', min: -3, max: 3, step: 0.5, value: 1, unit: '' },
    { key: 'az', label: 'Vector <span class="sym">a</span>: z component', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
    { key: 'bx', label: 'Vector <span class="sym">b</span>: x component', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
    { key: 'by', label: 'Vector <span class="sym">b</span>: y component', min: -3, max: 3, step: 0.5, value: 2, unit: '' },
    { key: 'bz', label: 'Vector <span class="sym">b</span>: z component', min: -3, max: 3, step: 0.5, value: 1, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'Vector a' },
    { color: COL.j, label: 'Vector b' },
    { color: COL.e, label: 'Cross product a × b (right-hand rule)' },
    { color: 'rgba(249,115,22,.3)', label: 'Parallelogram area = |a × b|' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const pr = projector(S.orbit, 202, 262, 56);

    // pale coordinate axes with small italic labels
    const L = 3.8;
    const pale = { color: 'rgba(147,161,184,.55)', width: 1.2 };
    line3(ctx, pr, [-L, 0, 0], [L, 0, 0], pale);
    line3(ctx, pr, [0, -L, 0], [0, L, 0], pale);
    line3(ctx, pr, [0, 0, -L], [0, 0, L], pale);
    const axisText = { color: COL.muted, size: 12.5, italic: true, family: FONT.serif };
    label3(ctx, pr, [L + 0.3, 0, 0], 'x', axisText);
    label3(ctx, pr, [0, L + 0.3, 0], 'y', axisText);
    label3(ctx, pr, [0, 0, L + 0.3], 'z', axisText);

    // parallelogram spanned by a and b
    const O = [0, 0, 0];
    face3(ctx, pr, [O, d.a, C.vadd(d.a, d.b), d.b], 'rgba(249,115,22,.13)', 'rgba(249,115,22,.4)', 1);

    // right-angle markers at O between the cross product and each factor
    // (drawn in the plane of the pair, so they stay correct under any orbit)
    if (!d.cZero) {
      const ch = C.vscale(d.c, 0.34 / d.CM);
      const mark = { color: 'rgba(13,27,54,.6)', width: 1.6, dash: [] };
      if (!d.aZero) {
        const ah = C.vscale(d.a, 0.34 / d.A);
        path3(ctx, pr, [ah, C.vadd(ah, ch), ch], mark);
      }
      if (!d.bZero) {
        const bh = C.vscale(d.b, 0.34 / d.B);
        path3(ctx, pr, [bh, C.vadd(bh, ch), ch], mark);
      }
    }
    dot3(ctx, pr, O, COL.ink2, 3.2);

    // vectors (a × b is drawn thicker and on top)
    if (!d.aZero) vec3(ctx, pr, O, d.a, COL.b, { width: 3.2, head: 10 });
    if (!d.bZero) vec3(ctx, pr, O, d.b, COL.j, { width: 3.2, head: 10 });
    if (!d.cZero) vec3(ctx, pr, O, d.c, COL.e, { width: 4.6, head: 15 });

    if (!d.aZero) { const q = pr.p(d.a); tag(ctx, 'a', q[0] + 9, q[1] - 12, COL.b, { size: 12.5 }); }
    if (!d.bZero) { const q = pr.p(d.b); tag(ctx, 'b', q[0] + 9, q[1] - 12, COL.jDark, { size: 12.5 }); }
    if (!d.cZero) {
      const q = pr.p(d.c); tag(ctx, 'a × b', q[0] + 8, q[1] - 14, COL.eDark, { size: 12.5 });
      // area label at the centre of the parallelogram
      const cen = pr.p([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2, (d.a[2] + d.b[2]) / 2]);
      tag(ctx, 'area = |a × b| = ' + fnum(d.CM, 3), cen[0] + 6, cen[1] + 16, COL.eDark, { size: 11 });
    }

    if (d.cZero) {
      sceneTitle(ctx, d.angleNA ? 'Zero vector factor: a × b = 0' : 'a ∥ b: the cross product is the zero vector', COL.f);
      tag(ctx, 'no perpendicular direction exists', 18, 46, COL.muted, { size: 10.5, weight: 700 });
    } else {
      sceneTitle(ctx, 'a × b is perpendicular to a and b', COL.ink2);
    }

    const lines = [
      ['a', fvec(d.a, 3), COL.b],
      ['b', fvec(d.b, 3), COL.j],
      ['a × b', d.cZero ? '0' : fvec(d.c, 4), COL.e],
      ['|a × b| = parallelogram area', fnum(d.CM, 4), COL.eDark],
      ['Angle θ', d.angleNA ? '—' : fnum(d.deg, 4) + '°', COL.a],
      ['sin θ = |a × b| / (|a||b|)', d.angleNA ? '—' : fnum(d.sinT, 4), COL.a],
      ['(a × b) · a', fnum(d.dotA, 3), COL.muted],
      ['(a × b) · b', fnum(d.dotB, 3), COL.muted],
      ['|a|,  |b|', fnum(d.A, 4) + ',  ' + fnum(d.B, 4), COL.ink2],
      ['a · b', fnum(d.dotAB, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Cross product at a glance', lines, { h: 30 + lines.length * 19 + 8 });

    const y0 = 22 + 30 + lines.length * 19 + 8 + 20;
    note(ctx, 'RHR: curl fingers a → b; thumb gives a × b.', 446, y0, { size: 10.5, color: COL.ink2 });
    note(ctx, 'a × b is perpendicular to both a and b.', 446, y0 + 19, { size: 10.5, color: COL.muted });
    note(ctx, '|a × b| = |a||b| sin θ = area of the parallelogram.', 446, y0 + 38, { size: 10.5, color: COL.muted });
    note(ctx, 'Square markers at O: a × b is perpendicular to a and b.', 446, y0 + 57, { size: 10.5, color: COL.muted });
    note(ctx, 'Swap the order: b × a = −(a × b).', 446, y0 + 76, { size: 10.5, color: COL.muted });
    note(ctx, 'Parallel or zero vectors give a × b = 0.', 446, y0 + 95, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Cross product a × b', d.cZero ? '0' : fvec(d.c, 4), '', COL.e),
      ro('Magnitude |a × b| (area of parallelogram)', fnum(d.CM, 4), '', COL.eDark),
      ro('Angle θ between a and b', d.angleNA ? '— (zero vector)' : fnum(d.deg, 4), '°', COL.a),
      ro('Check (a × b) · a  (should be 0)', fnum(d.dotA, 3), '', COL.muted),
      ro('Check (a × b) · b  (should be 0)', fnum(d.dotB, 3), '', COL.muted),
      ro('|a| and |b|', fnum(d.A, 4) + ', ' + fnum(d.B, 4), '', COL.ink2),
      ro('sin θ = |a × b| / (|a||b|)', d.angleNA ? '— (zero vector)' : fnum(d.sinT, 4), '', COL.a),
      ro('Dot product a · b', fnum(d.dotAB, 4), '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Cross product in components', tex: '\\mathbf{a}\\times\\mathbf{b}=\\begin{pmatrix}a_yb_z-a_zb_y\\\\a_zb_x-a_xb_z\\\\a_xb_y-a_yb_x\\end{pmatrix}' },
    { tag: 'Magnitude equals the parallelogram area', tex: '|\\mathbf{a}\\times\\mathbf{b}|=|\\mathbf{a}|\\,|\\mathbf{b}|\\sin\\theta' },
    { tag: 'Perpendicular to both factors', tex: '\\mathbf{a}\\cdot(\\mathbf{a}\\times\\mathbf{b})=0=\\mathbf{b}\\cdot(\\mathbf{a}\\times\\mathbf{b})' },
    { tag: 'Current vectors and cross product', tex: '\\mathbf{a}\\times\\mathbf{b}=' + (d.cZero ? '\\mathbf{0}' : texVec(d.c, 4)) + ',\\quad |\\mathbf{a}\\times\\mathbf{b}|=' + fnum(d.CM, 4) },
    { tag: 'Order matters (anti-commutative)', tex: '\\mathbf{b}\\times\\mathbf{a}=-(\\mathbf{a}\\times\\mathbf{b})' },
  ],
  presets: [
    { label: 'Default: a = (2, 1, 0), b = (0, 2, 1) → a × b = (1, −2, 4)', params: { ax: 2, ay: 1, az: 0, bx: 0, by: 2, bz: 1 } },
    { label: 'x̂ × ŷ = ẑ: a = (1, 0, 0), b = (0, 1, 0)', params: { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 } },
    { label: 'Reversed order: ŷ × x̂ = −ẑ', params: { ax: 0, ay: 1, az: 0, bx: 1, by: 0, bz: 0 } },
    { label: 'Parallel: a = (1, 1, 0), b = (2, 2, 0) → a × b = 0', params: { ax: 1, ay: 1, az: 0, bx: 2, by: 2, bz: 0 } },
    { label: 'General: a = (1, 2, 3), b = (2, 1, 0) → a × b = (−3, 6, −3)', params: { ax: 1, ay: 2, az: 3, bx: 2, by: 1, bz: 0 } },
  ],
  steps: [
    { title: 'Right-hand rule: x̂ × ŷ = ẑ', params: { ax: 1, ay: 0, az: 0, bx: 0, by: 1, bz: 0 }, text: 'Take \\(\\mathbf{a}=\\hat{\\mathbf{x}}=(1,0,0)\\) and \\(\\mathbf{b}=\\hat{\\mathbf{y}}=(0,1,0)\\). Point the fingers of your right hand along a and curl them toward b; your thumb points along \\(+z\\). The formula gives \\(\\mathbf{a}\\times\\mathbf{b}=(0,0,1)=\\hat{\\mathbf{z}}\\), a unit vector perpendicular to both. The parallelogram they span is a unit square, so its area equals 1.' },
    { title: 'Swapping the order flips the cross product', params: { ax: 0, ay: 1, az: 0, bx: 1, by: 0, bz: 0 }, text: 'Now \\(\\mathbf{a}=\\hat{\\mathbf{y}}\\) and \\(\\mathbf{b}=\\hat{\\mathbf{x}}\\). Curling the fingers from a to b goes the other way around, so the thumb points along \\(-z\\): \\(\\mathbf{a}\\times\\mathbf{b}=(0,0,-1)\\). Compare with the previous setup: \\(\\mathbf{b}\\times\\mathbf{a}=-(\\mathbf{a}\\times\\mathbf{b})\\). The magnitude is still 1 and the angle is still \\(90^\\circ\\); only the direction has reversed.' },
    { title: 'Default pair: a × b = (1, −2, 4)', params: { ax: 2, ay: 1, az: 0, bx: 0, by: 2, bz: 1 }, text: 'For \\(\\mathbf{a}=(2,1,0)\\) and \\(\\mathbf{b}=(0,2,1)\\), the components are \\(a_yb_z-a_zb_y=1\\cdot1-0\\cdot2=1\\), \\(a_zb_x-a_xb_z=0\\cdot0-2\\cdot1=-2\\) and \\(a_xb_y-a_yb_x=2\\cdot2-1\\cdot0=4\\). So \\(\\mathbf{a}\\times\\mathbf{b}=(1,-2,4)\\). Check the panel: \\((\\mathbf{a}\\times\\mathbf{b})\\cdot\\mathbf{a}=0\\) and \\((\\mathbf{a}\\times\\mathbf{b})\\cdot\\mathbf{b}=0\\), so the orange arrow is perpendicular to both the blue and the green arrow.' },
    { title: 'Length equals the area of the parallelogram', params: { ax: 2, ay: 0, az: 0, bx: 1, by: 2, bz: 0 }, text: 'With \\(\\mathbf{a}=(2,0,0)\\) and \\(\\mathbf{b}=(1,2,0)\\) the cross product is \\((0,0,4)\\), so \\(|\\mathbf{a}\\times\\mathbf{b}|=4\\). The parallelogram has base 2 along x and height 2 along y, giving area 4 as well. In general \\(|\\mathbf{a}\\times\\mathbf{b}|=|\\mathbf{a}||\\mathbf{b}|\\sin\\theta\\): here \\(2\\times\\sqrt{5}\\times\\sin(63.43^\\circ)=4\\).' },
    { title: 'Parallel vectors give the zero vector', params: { ax: 1, ay: 1, az: 0, bx: 2, by: 2, bz: 0 }, text: 'Here \\(\\mathbf{b}=2\\mathbf{a}\\), so the vectors are parallel and the angle between them is \\(0^\\circ\\). Then \\(\\sin\\theta=0\\) and \\(\\mathbf{a}\\times\\mathbf{b}=(0,0,0)\\): there is no orange arrow and no perpendicular direction. The parallelogram collapses to a line segment of zero area. Rotate the view: the blue and green arrows always lie on top of each other.' },
  ],
});
