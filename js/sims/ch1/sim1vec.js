// 1.2 Exploration - scalar triple product and the volume of a parallelepiped.
import { COL, bg, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, line3, label3, face3, vec3, dot3,
  path3, sceneTitle, defaultOrbit, clamp, H,
} from './_shared.js';

/** Place a tag at the first candidate anchor that stays on canvas and clear of placed boxes. */
function placeTag(ctx, str, color, size, cands, placed, opt = {}) {
  ctx.save(); ctx.font = '800 ' + size + 'px ' + FONT.sans; const tw = ctx.measureText(str).width; ctx.restore();
  const mk = (c) => {
    const x0 = c.al === 'center' ? c.x - tw / 2 - 5 : c.al === 'right' ? c.x - tw - 5 : c.x - 5;
    return { x: c.x, y: c.y, al: c.al, x0, x1: x0 + tw + 10, y0: c.y - size / 2 - 4, y1: c.y + size / 2 + 4 };
  };
  const maxX = opt.maxX ?? 436, maxY = opt.maxY ?? 463;
  const bad = (b) => b.x0 < 6 || b.x1 > maxX || b.y0 < 6 || b.y1 > maxY || placed.some((q) => Math.min(b.x1, q.x1) - Math.max(b.x0, q.x0) > 2 && Math.min(b.y1, q.y1) - Math.max(b.y0, q.y0) > 2);
  let pick = null;
  for (const c of cands) { const b = mk(c); if (!bad(b)) { pick = b; break; } }
  if (!pick) {
    const b = mk(cands[0]);
    const dx = b.x0 < 6 ? 6 - b.x0 : b.x1 > maxX ? maxX - b.x1 : 0;
    const dy = b.y0 < 6 ? 6 - b.y0 : b.y1 > maxY ? maxY - b.y1 : 0;
    pick = mk({ ...cands[0], x: cands[0].x + dx, y: cands[0].y + dy });
  }
  placed.push(pick);
  tag(ctx, str, pick.x, pick.y, color, { size, align: pick.al, ...(opt.weight ? { weight: opt.weight } : {}) });
}

const derive = (p) => {
  const a = [p.ax, p.ay, 0], b = [p.bx, p.by, 0], c = [p.cx, p.cy, p.cz];
  const cr = C.vcross(a, b);
  const det = cr[2];
  const t = C.tripleScalar(a, b, c);
  const cyc = C.tripleScalar(b, c, a);
  const vol = Math.abs(t);
  const base = Math.abs(det);
  const aZero = C.vmag(a) < 1e-12, bZero = C.vmag(b) < 1e-12;
  const baseZero = base < 1e-12;
  const flat = Math.abs(p.cz) < 1e-12;
  const zero = vol < 1e-12;
  const height = baseZero ? null : vol / base;
  const hand = baseZero ? 'degenerate (a ∥ b)' : flat ? 'degenerate (coplanar)' : t > 0 ? 'right-handed' : 'left-handed';
  const handColor = baseZero || flat ? COL.muted : t > 0 ? COL.jDark : COL.f;
  return { a, b, c, cr, det, t, cyc, vol, base, baseZero, flat, zero, height, hand, handColor, aZero, bZero };
};

export default defineSim({
  id: 'sim1vec', title: 'Scalar triple product: volume of a parallelepiped', kicker: 'Exploration · §1.2',
  sub: 'With a and b in the xy-plane, the scalar triple product a · (b × c) = (aₓb_y − a_ybₓ)c_z is the signed volume of the parallelepiped built from the three vectors. Its size is the base area |a × b| times the perpendicular height c_z; its sign tells whether a, b, c form a right-handed or a left-handed set.',
  hint: 'Drag to rotate the 3-D view · scroll to zoom · double-click to reset',
  orbit: defaultOrbit(-0.95, 0.42, 1),
  params: [
    { key: 'ax', label: 'Base vector <span class="sym">a</span>: x component', min: -3, max: 3, step: 0.5, value: 3, unit: '' },
    { key: 'ay', label: 'Base vector <span class="sym">a</span>: y component', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
    { key: 'bx', label: 'Base vector <span class="sym">b</span>: x component', min: -3, max: 3, step: 0.5, value: 0, unit: '' },
    { key: 'by', label: 'Base vector <span class="sym">b</span>: y component', min: -3, max: 3, step: 0.5, value: 3, unit: '' },
    { key: 'cx', label: 'Vector <span class="sym">c</span>: x component', min: -2, max: 2, step: 0.5, value: 1, unit: '' },
    { key: 'cy', label: 'Vector <span class="sym">c</span>: y component', min: -2, max: 2, step: 0.5, value: 1, unit: '' },
    { key: 'cz', label: 'Vector <span class="sym">c</span>: z component (height)', min: -3, max: 3, step: 0.5, value: 2, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'Base edge a' },
    { color: COL.j, label: 'Base edge b' },
    { color: COL.e, label: 'Vector c (perpendicular height c_z)' },
    { color: 'rgba(37,99,235,.25)', label: 'Base parallelogram (area |a × b|)' },
    { color: 'rgba(249,115,22,.3)', label: 'Top face (the base shifted by c)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const O = [0, 0, 0];
    const a = d.a, b = d.b, c = d.c;
    const ab = C.vadd(a, b);
    const ac = C.vadd(a, c), bc = C.vadd(b, c), abc = C.vadd(ab, c);
    // Zoom out just enough that the whole parallelepiped (and its labels) stays inside the scene area.
    const fitPr = projector({ ...S.orbit, zoom: 1 }, 202, 262, 56);
    let maxR = 0, maxL = 0, maxD = 0, maxU = 0;
    for (const q of [O, a, b, c, ab, ac, bc, abc]) {
      const px = fitPr.p(q);
      maxR = Math.max(maxR, px[0] - 202); maxL = Math.max(maxL, 202 - px[0]);
      maxD = Math.max(maxD, px[1] - 262); maxU = Math.max(maxU, 262 - px[1]);
    }
    const fit = Math.min(1, maxR > 1 ? 200 / maxR : 1, maxL > 1 ? 158 / maxL : 1, maxD > 1 ? 168 / maxD : 1, maxU > 1 ? 172 / maxU : 1);
    const pr = projector({ ...S.orbit, zoom: (S.orbit.zoom ?? 1) * fit }, 202, 262, 56);

    // pale coordinate axes with small italic labels
    const L = 3.5;
    const pale = { color: 'rgba(147,161,184,.55)', width: 1.2 };
    line3(ctx, pr, [-L, 0, 0], [L, 0, 0], pale);
    line3(ctx, pr, [0, -L, 0], [0, L, 0], pale);
    line3(ctx, pr, [0, 0, -L], [0, 0, L], pale);
    const axisText = { color: COL.muted, size: 12.5, italic: true, family: FONT.serif };
    label3(ctx, pr, [L + 0.32, 0, 0], 'x', axisText);
    label3(ctx, pr, [0, L + 0.32, 0], 'y', axisText);
    label3(ctx, pr, [0, 0, L + 0.32], 'z', axisText);

    // base parallelogram and the top face (base shifted by c)
    face3(ctx, pr, [O, a, ab, b], 'rgba(37,99,235,.10)', 'rgba(37,99,235,.42)', 1);
    face3(ctx, pr, [c, ac, abc, bc], 'rgba(249,115,22,.11)', 'rgba(249,115,22,.45)', 1);

    // vertical edges: dashed segments joining each base corner to the top face
    if (Math.abs(c[2]) > 1e-9) {
      const edge = { color: 'rgba(95,111,141,.6)', width: 1.3, dash: [5, 4] };
      line3(ctx, pr, O, c, edge);
      line3(ctx, pr, a, ac, edge);
      line3(ctx, pr, b, bc, edge);
      line3(ctx, pr, ab, abc, edge);
    }

    dot3(ctx, pr, O, COL.ink2, 3.2);

    // the three defining vectors from the origin
    vec3(ctx, pr, O, a, COL.b, { width: 3.2, head: 10 });
    vec3(ctx, pr, O, b, COL.j, { width: 3.2, head: 10 });
    vec3(ctx, pr, O, c, COL.e, { width: 4.0, head: 13 });

    // Perpendicular height: drop a line from the tip of c straight down to the base plane.
    if (Math.abs(c[2]) > 1e-9) {
      const foot = [c[0], c[1], 0];
      line3(ctx, pr, c, foot, { color: COL.aDark, width: 1.8, dash: [5, 4] });
      dot3(ctx, pr, foot, COL.aDark, 3.4);
      const s = 0.24;
      path3(ctx, pr, [[foot[0] + s, foot[1], 0], [foot[0] + s, foot[1], s], [foot[0], foot[1], s]], { color: COL.aDark, width: 1.6 });
    }
    // Scene tags: keep clear of the panel, the title, the axis names and each other.
    const po = pr.p(O);
    const placed = [
      { x0: 440, x1: 760, y0: 0, y1: 470 },
      { x0: 6, x1: 380, y0: 4, y1: 34 },
      { x0: 6, x1: 400, y0: 36, y1: 58 },
      { x0: po[0] - 8, x1: po[0] + 8, y0: po[1] - 8, y1: po[1] + 8 },
    ];
    for (const q of [[L + 0.32, 0, 0], [0, L + 0.32, 0], [0, 0, L + 0.32]]) {
      const lp = pr.p(q);
      placed.push({ x0: lp[0] - 22, x1: lp[0] + 22, y0: lp[1] - 12, y1: lp[1] + 12 });
    }
    const tipCands = (px, py) => [
      { x: px + 8, y: py - 12, al: 'left' }, { x: px + 8, y: py + 15, al: 'left' },
      { x: px - 8, y: py - 12, al: 'right' }, { x: px - 8, y: py + 15, al: 'right' },
      { x: px + 8, y: py - 32, al: 'left' }, { x: px - 8, y: py - 32, al: 'right' },
      { x: px + 8, y: py + 35, al: 'left' }, { x: px - 8, y: py + 35, al: 'right' },
    ];
    // Base-area label at the centre of the base parallelogram (placed first: it is the widest tag).
    if (!d.baseZero) {
      const pb = pr.p([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]);
      placeTag(ctx, 'base area |a × b| = ' + fnum(d.base, 3), COL.bDark, 10.5, [
        { x: pb[0], y: pb[1] + 34, al: 'center' }, { x: pb[0], y: pb[1] - 34, al: 'center' },
        { x: pb[0], y: pb[1] + 58, al: 'center' }, { x: pb[0], y: pb[1] - 58, al: 'center' },
        { x: pb[0] + 88, y: pb[1] + 24, al: 'center' }, { x: pb[0] - 88, y: pb[1] + 24, al: 'center' },
        { x: pb[0] + 88, y: pb[1] - 24, al: 'center' }, { x: pb[0] - 88, y: pb[1] - 24, al: 'center' },
        { x: pb[0] + 88, y: pb[1] + 50, al: 'center' }, { x: pb[0] - 88, y: pb[1] + 50, al: 'center' },
      ], placed);
    }
    if (Math.abs(c[2]) > 1e-9) {
      const ph = pr.p([c[0], c[1], c[2] / 2]);
      placeTag(ctx, 'h = |c_z| = ' + fnum(Math.abs(c[2]), 3), COL.aDark, 11, [
        { x: ph[0] + 10, y: ph[1], al: 'left' }, { x: ph[0] - 10, y: ph[1], al: 'right' },
        { x: ph[0] + 10, y: ph[1] - 24, al: 'left' }, { x: ph[0] - 10, y: ph[1] - 24, al: 'right' },
        { x: ph[0] + 10, y: ph[1] + 24, al: 'left' }, { x: ph[0] - 10, y: ph[1] + 24, al: 'right' },
        { x: ph[0] + 10, y: ph[1] - 46, al: 'left' }, { x: ph[0] - 10, y: ph[1] - 46, al: 'right' },
        { x: ph[0] + 10, y: ph[1] + 46, al: 'left' }, { x: ph[0] - 10, y: ph[1] + 46, al: 'right' },
      ], placed);
    }
    const qa = pr.p(a), qb = pr.p(b), qc = pr.p(c);
    if (!d.aZero) placeTag(ctx, 'a', COL.b, 12.5, tipCands(qa[0], qa[1]), placed);
    if (!d.bZero) placeTag(ctx, 'b', COL.jDark, 12.5, tipCands(qb[0], qb[1]), placed);
    placeTag(ctx, 'c', COL.eDark, 12.5, tipCands(qc[0], qc[1]), placed);

    sceneTitle(ctx, 'Volume = base area × height', COL.ink2);
    if (d.baseZero) {
      tag(ctx, d.aZero || d.bZero ? 'Zero base vector: base area = 0, so V = 0' : 'a ∥ b: base area = 0, so V = 0', 18, 46, COL.f, { size: 10.5, weight: 700 });
    } else if (d.flat) {
      tag(ctx, 'c lies in the base plane (c_z = 0): V = 0', 18, 46, COL.f, { size: 10.5, weight: 700 });
    } else {
      tag(ctx, 'signed volume t = ' + fnum(d.t, 3) + '  (' + d.hand + ')', 18, 46, d.handColor, { size: 10.8, weight: 700 });
    }

    const lines = [
      ['a', fvec(a, 3), COL.b],
      ['b', fvec(b, 3), COL.j],
      ['c', fvec(c, 3), COL.e],
      ['a × b', d.baseZero ? '0' : '(0, 0, ' + fnum(d.det, 4) + ')', COL.b],
      ['Triple product a · (b × c)', fnum(d.t, 4), d.t < 0 ? COL.f : COL.eDark],
      ['Volume V', fnum(d.vol, 4), COL.e],
      ['Base area |a × b|', fnum(d.base, 4), COL.b],
      ['Height h = V / A_base', d.baseZero ? '—' : fnum(d.height, 4), COL.a],
      ['Handedness of (a, b, c)', d.hand, d.handColor],
      ['Cyclic check b · (c × a)', fnum(d.cyc, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Triple product at a glance', lines, { h: 30 + lines.length * 19 + 8 });

    const y0 = 22 + 30 + lines.length * 19 + 8 + 20;
    note(ctx, 'Volume = base area × perpendicular height h.', 446, y0, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Only c_z sets the height; c_x and c_y shear it.', 446, y0 + 19, { size: 10.5, color: COL.muted });
    note(ctx, 't > 0: right-handed (a, b, c); t < 0: left-handed.', 446, y0 + 38, { size: 10.5, color: COL.muted });
    note(ctx, 'Cyclic order b · (c × a) returns the same value.', 446, y0 + 57, { size: 10.5, color: COL.muted });
    note(ctx, 'If a ∥ b or c lies in the base plane, then V = 0.', 446, y0 + 76, { size: 10.5, color: COL.muted });
    note(ctx, 'The violet drop from the tip of c marks the height h.', 446, y0 + 95, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Triple product a · (b × c)', fnum(d.t, 4), '', d.t < 0 ? COL.f : COL.eDark),
      ro('Volume V = |a · (b × c)|', fnum(d.vol, 4), '', COL.e),
      ro('Base area |a × b|', fnum(d.base, 4), '', COL.b),
      ro('Height h = V / A_base', d.baseZero ? '— (base area = 0)' : fnum(d.height, 4), '', COL.a),
      ro('Handedness of (a, b, c)', d.hand, '', d.handColor),
      ro('Cyclic check b · (c × a)', fnum(d.cyc, 4), '', COL.muted),
      ro('Vector c', fvec(d.c, 4), '', COL.e),
      ro('Base vectors a and b', fvec(d.a, 3) + ', ' + fvec(d.b, 3), '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Scalar triple product in components', tex: '\\mathbf{a}\\cdot(\\mathbf{b}\\times\\mathbf{c})=(a_xb_y-a_yb_x)\\,c_z' },
    { tag: 'Volume of the parallelepiped', tex: 'V=|\\mathbf{a}\\cdot(\\mathbf{b}\\times\\mathbf{c})|=A_{\\text{base}}\\,h' },
    { tag: 'Base area and perpendicular height', tex: 'A_{\\text{base}}=|\\mathbf{a}\\times\\mathbf{b}|,\\quad h=V/A_{\\text{base}}' },
    { tag: 'Cyclic order gives the same value', tex: '\\mathbf{a}\\cdot(\\mathbf{b}\\times\\mathbf{c})=\\mathbf{b}\\cdot(\\mathbf{c}\\times\\mathbf{a})' },
    { tag: 'Current numbers', tex: '\\mathbf{a}\\cdot(\\mathbf{b}\\times\\mathbf{c})=' + fnum(d.t, 4) + ',\\quad V=' + fnum(d.vol, 4) + ',\\quad h=' + (d.baseZero ? '\\text{n/a}' : fnum(d.height, 4)) },
  ],
  presets: [
    { label: 'Default: a = (3, 0), b = (0, 3), c = (1, 1, 2) → V = 18', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: 2 } },
    { label: 'Unit cube: a = (1, 0), b = (0, 1), c = (0.5, 0.5, 1) → V = 1', params: { ax: 1, ay: 0, bx: 0, by: 1, cx: 0.5, cy: 0.5, cz: 1 } },
    { label: 'Flat c = (1, 1, 0): coplanar with the base → V = 0', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: 0 } },
    { label: 'Downward c = (1, 1, −2): left-handed, t = −18, V = 18', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: -2 } },
    { label: 'Parallel base edges a = b = (2, 1): base area 0 → V = 0', params: { ax: 2, ay: 1, bx: 2, by: 1, cx: 1, cy: 1, cz: 2 } },
  ],
  steps: [
    { title: 'Volume = base area × height', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: 2 }, text: 'With \\(\\mathbf{a}=(3,0,0)\\), \\(\\mathbf{b}=(0,3,0)\\) and \\(\\mathbf{c}=(1,1,2)\\), the base is a \\(3\\times3\\) square of area 9 and \\(\\mathbf{a}\\times\\mathbf{b}=(0,0,9)\\). The triple product is \\(\\mathbf{a}\\cdot(\\mathbf{b}\\times\\mathbf{c})=(3\\cdot3-0\\cdot0)\\cdot2=18\\). The perpendicular height is \\(h=c_z=2\\), and indeed \\(V=9\\times2=18\\).' },
    { title: 'Shearing c along the base keeps the volume', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 2, cy: 0, cz: 2 }, text: 'Slide the tip of c parallel to the base, from \\((1,1,2)\\) to \\((2,0,2)\\). The solid is sheared sideways, yet the base area stays 9, the height \\(h=c_z=2\\) is unchanged, and the triple product is still \\(9\\times2=18\\). Only the z-component of c affects the volume: adding any combination of a and b to c shifts the top face but does not change V.' },
    { title: 'The sign records handedness', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: -2 }, text: 'Flip c to \\((1,1,-2)\\): it now points below the base plane. The height is \\(|c_z|=2\\) and the volume is still 18, but the triple product is \\(-18\\), so the reading turns negative. A positive value means \\(\\mathbf{a},\\mathbf{b},\\mathbf{c}\\) form a right-handed set (thumb along \\(\\mathbf{a}\\times\\mathbf{b}\\), fingers toward c); a negative value means the set is left-handed.' },
    { title: 'Coplanar vectors give zero volume', params: { ax: 3, ay: 0, bx: 0, by: 3, cx: 1, cy: 1, cz: 0 }, text: 'Set \\(c_z=0\\), so \\(\\mathbf{c}=(1,1,0)\\) lies in the xy-plane along with a and b. The box is completely flat: the top face coincides with the base, the height is 0 and the triple product is 0. Three vectors in one plane are linearly dependent, so their scalar triple product always vanishes. Watch the orientation readout: it becomes degenerate.' },
    { title: 'A tilted base: a = (2, 1), b = (−1, 2)', params: { ax: 2, ay: 1, bx: -1, by: 2, cx: 0.5, cy: 0.5, cz: 1.5 }, text: 'Now \\(\\mathbf{a}=(2,1,0)\\) and \\(\\mathbf{b}=(-1,2,0)\\) are perpendicular, each of length \\(\\sqrt{5}\\). Their cross product is \\((0,0,2\\cdot2-1\\cdot(-1))=(0,0,5)\\), so the base area is 5. With \\(\\mathbf{c}=(0.5,0.5,1.5)\\) the triple product is \\((5)(1.5)=7.5\\): the volume is 7.5, the height is 1.5 and the cyclic check \\(\\mathbf{b}\\cdot(\\mathbf{c}\\times\\mathbf{a})\\) also returns 7.5.' },
  ],
});
