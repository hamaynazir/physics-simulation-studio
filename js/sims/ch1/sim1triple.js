// 1.2 Exploration - vector triple product and the BAC-CAB rule (2-D scene).
import { COL, bg, line, circle } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, mapper, axes2, v2, pt2, polyline, sceneTitle, clamp, FONT,
} from './_shared.js';

/** Place a tag at the first candidate anchor that stays on canvas and clear of placed boxes. */
function placeTag(ctx, str, color, size, cands, placed, opt = {}) {
  ctx.save(); ctx.font = '800 ' + size + 'px ' + FONT.sans; const tw = ctx.measureText(str).width; ctx.restore();
  const mk = (c) => {
    const x0 = c.al === 'center' ? c.x - tw / 2 - 5 : c.al === 'right' ? c.x - tw - 5 : c.x - 5;
    return { x: c.x, y: c.y, al: c.al, x0, x1: x0 + tw + 10, y0: c.y - size / 2 - 4, y1: c.y + size / 2 + 4 };
  };
  const maxX = opt.maxX ?? 436, maxY = opt.maxY ?? 464;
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

/** TeX pair "(x,y)" built from the first two components; an ASCII minus is fine inside math. */
const texVec = (v, sig = 4) => '(' + fnum(v[0], sig) + ',' + fnum(v[1], sig) + ')';

const derive = (p) => {
  const a = [p.ax, p.ay, 0], b = [p.bx, p.by, 0], c = [p.cx, p.cy, 0];
  const bxc = C.vcross(b, c);
  const lhs = C.vcross(a, bxc);
  const tv = C.tripleVector(a, b, c);
  const rhs = C.bacCab(a, b, c);
  const diff = C.vsub(lhs, rhs);
  const diffMag = C.vmag(diff);
  const tvGap = C.vmag(C.vsub(lhs, tv));
  const ac = C.vdot(a, c), ab = C.vdot(a, b), bc = C.vdot(b, c);
  const axb = C.vcross(a, b);
  const other = C.vcross(axb, c);
  const otherRhs = C.vsub(C.vscale(b, ac), C.vscale(a, bc));
  const otherGap = C.vmag(C.vsub(other, otherRhs));
  const aZero = C.vmag(a) < 1e-12, bZero = C.vmag(b) < 1e-12, cZero = C.vmag(c) < 1e-12;
  const bxcZero = Math.abs(bxc[2]) < 1e-12;
  const lhsZero = C.vmag(lhs) < 1e-12;
  const otherZero = C.vmag(other) < 1e-12;
  const bxcSense = bxcZero ? 'zero' : bxc[2] > 0 ? 'out of page (+z)' : 'into page (−z)';
  return { a, b, c, bxc, lhs, rhs, diff, diffMag, tvGap, ac, ab, bc, axb, other, otherRhs, otherGap, aZero, bZero, cZero, bxcZero, lhsZero, otherZero, bxcSense };
};

/**
 * Shorten a long resultant arrow so its tip stays inside the scene box; both routes
 * (lhs and rhs) are scaled by the same factor so they keep coinciding.
 */
function fitArrow(v, m, box) {
  const len = Math.hypot(v[0], v[1]);
  if (!(len > 1e-12)) return { vec: [0, 0], s: 1 };
  const dx = v[0] * m.sc, dy = -v[1] * m.sc;
  let t = Infinity;
  if (dx > 1e-12) t = Math.min(t, (box.x1 - m.X(0)) / dx);
  else if (dx < -1e-12) t = Math.min(t, (box.x0 - m.X(0)) / dx);
  if (dy > 1e-12) t = Math.min(t, (box.y1 - m.Y(0)) / dy);
  else if (dy < -1e-12) t = Math.min(t, (box.y0 - m.Y(0)) / dy);
  const s = Math.max(0, Math.min(1, t));
  return { vec: [v[0] * s, v[1] * s], s };
}

/** Out-of-page (dot) or into-page (cross) symbol with a zero dash variant. */
function outOfPage(ctx, x, y, r, z, color) {
  circle(ctx, x, y, r, { fill: '#ffffff', color: z === 0 ? COL.muted : color, width: 2 });
  if (z === 0) {
    line(ctx, x - r * 0.45, y, x + r * 0.45, y, { color: COL.muted, width: 2.2 });
  } else if (z > 0) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(2, r * 0.26), 0, Math.PI * 2); ctx.fill(); ctx.restore();
  } else {
    const d = r * 0.45;
    line(ctx, x - d, y - d, x + d, y + d, { color, width: 2.2 });
    line(ctx, x + d, y - d, x - d, y + d, { color, width: 2.2 });
  }
}

export default defineSim({
  id: 'sim1triple', title: 'Vector triple product: the BAC-CAB rule', kicker: 'Exploration · §1.2',
  sub: 'For vectors in the xy-plane, b × c points along z, so a × (b × c) comes out in the plane. The BAC-CAB rule rewrites it as b(a · c) − c(a · b): a combination of b and c only, with no inner cross product needed. The sister product (a × b) × c follows the same pattern with the roles of a and c swapped.',
  hint: 'Drag to move the tip of vector a; change b and c with the controls',
  params: [
    { key: 'ax', label: 'Vector <span class="sym">a</span>: x component', min: -4, max: 4, step: 0.5, value: 0, unit: '' },
    { key: 'ay', label: 'Vector <span class="sym">a</span>: y component', min: -4, max: 4, step: 0.5, value: 3, unit: '' },
    { key: 'bx', label: 'Vector <span class="sym">b</span>: x component', min: -4, max: 4, step: 0.5, value: 3, unit: '' },
    { key: 'by', label: 'Vector <span class="sym">b</span>: y component', min: -4, max: 4, step: 0.5, value: 1, unit: '' },
    { key: 'cx', label: 'Vector <span class="sym">c</span>: x component', min: -4, max: 4, step: 0.5, value: 1, unit: '' },
    { key: 'cy', label: 'Vector <span class="sym">c</span>: y component', min: -4, max: 4, step: 0.5, value: -2, unit: '' },
  ],
  drag: { x: 'ax', y: 'ay' },
  legend: [
    { color: COL.j, label: 'Vector b' },
    { color: COL.teal, label: 'Vector c' },
    { color: COL.b, label: 'Vector a (dragged, dashed)' },
    { color: 'rgba(124,58,237,.35)', label: 'b(a · c) − c(a · b)  (wide violet arrow)' },
    { color: COL.e, label: 'a × (b × c)  (dashed orange arrow on top)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 240, 34);
    axes2(ctx, m, [-5.5, 5.5], [-5.3, 5.3], { step: 1 });
    // keep-out strips: axis tick labels, origin, top-right badge, title and panel
    const placed = [
      { x0: 440, x1: 760, y0: 0, y1: 470 },
      { x0: m.X(0) - 32, x1: m.X(0) - 2, y0: 2, y1: 466 },
      { x0: 2, x1: 438, y0: m.Y(0) + 3, y1: m.Y(0) + 23 },
      { x0: m.X(0) - 26, x1: m.X(0) - 6, y0: m.Y(0) + 7, y1: m.Y(0) + 23 },
      { x0: 372, x1: 434, y0: 16, y1: 62 },
      { x0: 6, x1: 420, y0: 4, y1: 34 },
      { x0: 6, x1: 432, y0: h - 32, y1: h - 2 },
    ];

    // subtle parallelogram of b and c, clipped to the scene area so it never runs under the panel
    ctx.save();
    ctx.beginPath(); ctx.rect(4, 4, 430, 460); ctx.clip();
    const bcSum = [C.vadd(d.b, d.c)[0], C.vadd(d.b, d.c)[1]];
    polyline(ctx, [[m.X(0), m.Y(0)], [m.X(d.b[0]), m.Y(d.b[1])], [m.X(bcSum[0]), m.Y(bcSum[1])], [m.X(d.c[0]), m.Y(d.c[1])]], {
      close: true, fill: 'rgba(15,155,142,.07)', color: 'rgba(15,155,142,.35)', width: 1.2, dash: [5, 4],
    });
    ctx.restore();

    // b, c and a (a is dashed and thinner because it is the dragged vector)
    if (!d.bZero) v2(ctx, m, 0, 0, d.b[0], d.b[1], COL.j, { width: 3.4, head: 12 });
    if (!d.cZero) v2(ctx, m, 0, 0, d.c[0], d.c[1], COL.teal, { width: 3.4, head: 12 });
    if (!d.aZero) v2(ctx, m, 0, 0, d.a[0], d.a[1], COL.b, { width: 2.6, head: 11, dash: [7, 5], alpha: 0.95 });

    // The two BAC-CAB pieces add tip-to-tail: first b(a · c), then −c(a · b).
    // Pieces and resultant share one shortening factor so the drawing stays inside the scene.
    const box = { x0: 26, x1: 398, y0: 112, y1: 438 };
    const piece1 = [d.b[0] * d.ac, d.b[1] * d.ac];
    const piece2 = [-d.c[0] * d.ab, -d.c[1] * d.ab];
    const sc = Math.min(fitArrow(d.rhs, m, box).s, fitArrow(piece1, m, box).s, fitArrow(piece2, m, box).s);
    const p1 = [piece1[0] * sc, piece1[1] * sc];
    const tip = [d.rhs[0] * sc, d.rhs[1] * sc];
    if (!d.lhsZero) {
      v2(ctx, m, 0, 0, tip[0], tip[1], COL.a, { width: 13, head: 24, alpha: 0.3 });
      v2(ctx, m, 0, 0, tip[0], tip[1], COL.e, { width: 3, head: 13, dash: [9, 5] });
    }
    if (!d.lhsZero && Math.hypot(p1[0], p1[1]) > 0.25) {
      v2(ctx, m, 0, 0, p1[0], p1[1], COL.j, { width: 2.2, head: 9, dash: [5, 4], alpha: 0.85 });
    }
    if (!d.lhsZero && Math.hypot(piece2[0] * sc, piece2[1] * sc) > 0.25) {
      v2(ctx, m, p1[0], p1[1], tip[0], tip[1], COL.v, { width: 2.2, head: 9, dash: [5, 4], alpha: 0.9 });
    }

    pt2(ctx, m, 0, 0, 'O', COL.ink2, { dx: -16, dy: 15, r: 3.6 });
    // Vector tip labels first, then the two BAC-CAB pieces and the resultant.
    const tipCands = (px, py) => [
      { x: px + 9, y: py - 11, al: 'left' }, { x: px + 9, y: py + 16, al: 'left' },
      { x: px - 9, y: py - 11, al: 'right' }, { x: px - 9, y: py + 16, al: 'right' },
      { x: px + 9, y: py - 32, al: 'left' }, { x: px - 9, y: py - 32, al: 'right' },
      { x: px + 9, y: py + 37, al: 'left' }, { x: px - 9, y: py + 37, al: 'right' },
    ];
    const near = (px, py) => [
      { x: px + 8, y: py - 14, al: 'left' }, { x: px - 8, y: py - 14, al: 'right' },
      { x: px + 8, y: py + 16, al: 'left' }, { x: px - 8, y: py + 16, al: 'right' },
      { x: px + 8, y: py - 36, al: 'left' }, { x: px - 8, y: py - 36, al: 'right' },
      { x: px + 8, y: py + 38, al: 'left' }, { x: px - 8, y: py + 38, al: 'right' },
    ];
    if (!d.aZero) placeTag(ctx, 'a', COL.b, 12.5, tipCands(m.X(d.a[0]), m.Y(d.a[1])), placed);
    if (!d.bZero) placeTag(ctx, 'b', COL.jDark, 12.5, tipCands(m.X(d.b[0]), m.Y(d.b[1])), placed);
    if (!d.cZero) placeTag(ctx, 'c', COL.vDark, 12.5, tipCands(m.X(d.c[0]), m.Y(d.c[1])), placed);
    if (!d.lhsZero && Math.hypot(p1[0], p1[1]) > 0.25) {
      placeTag(ctx, 'b(a · c)', COL.jDark, 10.5, near(m.X(p1[0] / 2), m.Y(p1[1] / 2)), placed);
    }
    if (!d.lhsZero && Math.hypot(piece2[0] * sc, piece2[1] * sc) > 0.25) {
      placeTag(ctx, '−c(a · b)', COL.vDark, 10.5, near(m.X((p1[0] + tip[0]) / 2), m.Y((p1[1] + tip[1]) / 2)), placed);
    }
    if (!d.lhsZero) {
      const tx = m.X(tip[0] / 2), ty = m.Y(tip[1] / 2);
      placeTag(ctx, 'a × (b × c)', COL.eDark, 11.5, [
        { x: tx, y: ty - 22, al: 'center' }, { x: tx, y: ty + 24, al: 'center' },
        { x: tx, y: ty - 44, al: 'center' }, { x: tx, y: ty + 46, al: 'center' },
        { x: tx + 96, y: ty - 22, al: 'center' }, { x: tx - 96, y: ty - 22, al: 'center' },
        { x: tx + 96, y: ty + 24, al: 'center' }, { x: tx - 96, y: ty + 24, al: 'center' },
        { x: tx + 96, y: ty - 46, al: 'center' }, { x: tx - 96, y: ty - 46, al: 'center' },
        { x: tx + 96, y: ty + 48, al: 'center' }, { x: tx - 96, y: ty + 48, al: 'center' },
      ], placed);
    }

    // top-right badge: direction and size of b × c (along ±z, i.e. out of or into the page)
    const bz = d.bxc[2];
    sceneTitle(ctx, 'a × (b × c) lies in the b–c plane', COL.ink2);
    outOfPage(ctx, 412, 39, 12, bz, COL.a);
    tag(ctx, 'b × c = (0, 0, ' + fnum(bz, 3) + ')', 393, 30, COL.aDark, { size: 11.5, align: 'right' });
    tag(ctx, d.bxcZero ? 'b ∥ c: zero vector' : bz > 0 ? 'out of page (+z) ⊙' : 'into page (−z) ⊗', 393, 48, COL.muted, { size: 10.5, align: 'right' });

    // bottom-left messages for the degenerate cases
    if (d.lhsZero) {
      tag(ctx, d.bxcZero ? 'b ∥ c, so b × c = 0 and a × (b × c) = 0' : 'a is the zero vector, so a × (b × c) = 0', 16, h - 16, COL.f, { size: 11.5 });
    } else if (d.otherZero) {
      tag(ctx, 'Sister product (a × b) × c = 0 here, but a × (b × c) ≠ 0', 16, h - 16, COL.f, { size: 11.5 });
    }

    const lines = [
      ['a', fvec(d.a, 3), COL.b],
      ['b', fvec(d.b, 3), COL.j],
      ['c', fvec(d.c, 3), COL.vDark],
      ['b × c = (0, 0, b_xc_y − b_yc_x)', '(0, 0, ' + fnum(bz, 4) + ')', COL.a],
      ['a × (b × c)', fvec(d.lhs, 4), COL.e],
      ['b(a · c) − c(a · b)', fvec(d.rhs, 4), COL.a],
      ['Residual |lhs − rhs|  (should be 0)', fnum(d.diffMag, 2), COL.jDark],
      ['a · c,  a · b', fnum(d.ac, 4) + ',  ' + fnum(d.ab, 4), COL.muted],
      ['(a × b) × c', fvec(d.other, 4), COL.muted],
      ['b(a · c) − a(b · c)', fvec(d.otherRhs, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'BAC-CAB at a glance', lines, { h: 30 + lines.length * 19 + 8 });

    const y0 = 22 + 30 + lines.length * 19 + 8 + 20;
    note(ctx, 'Dashed green b(a · c), then cyan −c(a · b), add tip-to-tail', 446, y0, { size: 10.5, color: COL.ink2 });
    note(ctx, 'to the wide violet arrow: that is the BAC-CAB result.', 446, y0 + 19, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The dashed orange arrow a × (b × c) lands on the same tip.', 446, y0 + 38, { size: 10.5, color: COL.ink2 });
    note(ctx, 'a × (b × c) always lies in the plane of b and c.', 446, y0 + 57, { size: 10.5, color: COL.muted });
    note(ctx, 'b × c is perpendicular to the page (along z).', 446, y0 + 76, { size: 10.5, color: COL.muted });
    note(ctx, 'Parentheses matter: (a × b) × c ≠ a × (b × c).', 446, y0 + 95, { size: 10.5, color: COL.muted });
    note(ctx, 'Long arrows are shortened by one common factor to fit.', 446, y0 + 114, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Vector triple product a × (b × c)', fvec(d.lhs, 4), '', COL.e),
      ro('BAC-CAB: b(a · c) − c(a · b)', fvec(d.rhs, 4), '', COL.a),
      ro('Residual between the two routes (should be 0)', fnum(d.diffMag, 2), '', d.diffMag < 1e-9 ? COL.jDark : COL.f),
      ro('(b × c)_z  (out of page if positive)', fnum(d.bxc[2], 4), '', COL.a),
      ro('a · c and a · b', fnum(d.ac, 4) + ', ' + fnum(d.ab, 4), '', COL.muted),
      ro('Sister product (a × b) × c', fvec(d.other, 4), '', COL.muted),
      ro('Sister check: b(a · c) − a(b · c)', fvec(d.otherRhs, 4), '', COL.muted),
      ro('Residual for the sister product', fnum(d.otherGap, 2), '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Inner cross product points along z', tex: '\\mathbf{b}\\times\\mathbf{c}=(0,0,b_xc_y-b_yc_x)=(0,0,' + fnum(d.bxc[2], 4) + ')' },
    { tag: 'Vector triple product: BAC-CAB rule', tex: '\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})=\\mathbf{b}(\\mathbf{a}\\cdot\\mathbf{c})-\\mathbf{c}(\\mathbf{a}\\cdot\\mathbf{b})' },
    { tag: 'Sister product: (a × b) × c', tex: '(\\mathbf{a}\\times\\mathbf{b})\\times\\mathbf{c}=\\mathbf{b}(\\mathbf{a}\\cdot\\mathbf{c})-\\mathbf{a}(\\mathbf{b}\\cdot\\mathbf{c})' },
    { tag: 'Current dot products', tex: '\\mathbf{a}\\cdot\\mathbf{c}=' + fnum(d.ac, 4) + ',\\quad \\mathbf{a}\\cdot\\mathbf{b}=' + fnum(d.ab, 4) },
    { tag: 'Both routes agree', tex: '\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})=' + texVec(d.lhs, 4) + '=' + texVec(d.rhs, 4) },
  ],
  presets: [
    { label: 'Default: a = (0, 3), b = (3, 1), c = (1, −2) → a × (b × c) = (−21, 0)', params: { ax: 0, ay: 3, bx: 3, by: 1, cx: 1, cy: -2 } },
    { label: 'a ∥ b: a = (2, 0), b = (2, 0), c = (0, 2) → sister (a × b) × c = 0, but a × (b × c) = (0, −8)', params: { ax: 2, ay: 0, bx: 2, by: 0, cx: 0, cy: 2 } },
    { label: 'b ∥ c: a = (0, 2), b = (2, 0), c = (1, 0) → b × c = 0, so a × (b × c) = 0 too', params: { ax: 0, ay: 2, bx: 2, by: 0, cx: 1, cy: 0 } },
    { label: 'Right-angle trio: a = (3, 0), b = (0, 2), c = (2, 2) → a × (b × c) = (0, 12)', params: { ax: 3, ay: 0, bx: 0, by: 2, cx: 2, cy: 2 } },
    { label: 'All tilted: a = (−2, 3), b = (3, −1), c = (1, 2) → a × (b × c) = (21, 14)', params: { ax: -2, ay: 3, bx: 3, by: -1, cx: 1, cy: 2 } },
  ],
  steps: [
    { title: 'Expand the inner cross product first', params: { ax: 0, ay: 3, bx: 3, by: 1, cx: 1, cy: -2 }, text: 'With \\(\\mathbf{a}=(0,3)\\), \\(\\mathbf{b}=(3,1)\\) and \\(\\mathbf{c}=(1,-2)\\), the inner product is \\(\\mathbf{b}\\times\\mathbf{c}=(0,0,(3)(-2)-(1)(1))=(0,0,-7)\\): it points into the page, so the badge shows \\(\\otimes\\). Crossing a with it gives \\(\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})=(0,3,0)\\times(0,0,-7)=(-21,0,0)\\). The orange arrow therefore points along the negative x-axis.' },
    { title: 'The BAC-CAB shortcut', params: { ax: 0, ay: 3, bx: 3, by: 1, cx: 1, cy: -2 }, text: 'Skip the inner cross product. For these vectors \\(\\mathbf{a}\\cdot\\mathbf{c}=0\\cdot1+3\\cdot(-2)=-6\\) and \\(\\mathbf{a}\\cdot\\mathbf{b}=0\\cdot3+3\\cdot1=3\\). BAC-CAB then gives \\(\\mathbf{b}(\\mathbf{a}\\cdot\\mathbf{c})-\\mathbf{c}(\\mathbf{a}\\cdot\\mathbf{b})=-6(3,1)-3(1,-2)=(-18,-6)-(3,-6)=(-21,0)\\), exactly the same vector. The readout for the difference between the two routes is 0.' },
    { title: 'Why the answer lies in the b–c plane', params: { ax: 0, ay: 3, bx: 3, by: 1, cx: 1, cy: -2 }, text: 'The right-hand side \\(\\mathbf{b}(\\mathbf{a}\\cdot\\mathbf{c})-\\mathbf{c}(\\mathbf{a}\\cdot\\mathbf{b})\\) is built only from scalar multiples of b and c added together, so \\(\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})\\) must lie in the plane spanned by b and c. In the scene that plane is the whole xy-plane, so the resultant is drawn in the plane of the page. Changing a only changes the two numbers \\(\\mathbf{a}\\cdot\\mathbf{c}\\) and \\(\\mathbf{a}\\cdot\\mathbf{b}\\).' },
    { title: 'A case where the result vanishes', params: { ax: 0, ay: 2, bx: 2, by: 0, cx: 1, cy: 0 }, text: 'Here b and c are parallel: \\(\\mathbf{b}=(2,0)\\) and \\(\\mathbf{c}=(1,0)\\) give \\(\\mathbf{b}\\times\\mathbf{c}=(0,0,2\\cdot0-0\\cdot1)=(0,0,0)\\). Crossing zero with a gives \\(\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})=(0,0,0)\\), and BAC-CAB agrees because \\(\\mathbf{a}\\cdot\\mathbf{c}=0\\) and \\(\\mathbf{a}\\cdot\\mathbf{b}=0\\). With a in the xy-plane, this parallel pair b, c (or a = 0) is the only way to make the result vanish.' },
    { title: 'Parentheses change the answer', params: { ax: 2, ay: 0, bx: 2, by: 0, cx: 0, cy: 2 }, text: 'Take \\(\\mathbf{a}=(2,0)\\), \\(\\mathbf{b}=(2,0)\\) and \\(\\mathbf{c}=(0,2)\\). Since a and b are parallel, \\(\\mathbf{a}\\times\\mathbf{b}=\\mathbf{0}\\), so the sister product \\((\\mathbf{a}\\times\\mathbf{b})\\times\\mathbf{c}=\\mathbf{0}\\). Grouping differently, \\(\\mathbf{b}\\times\\mathbf{c}=(0,0,4)\\) and \\(\\mathbf{a}\\times(\\mathbf{b}\\times\\mathbf{c})=(2,0,0)\\times(0,0,4)=(0,-8,0)\\), which is not zero. Always keep the parentheses.' },
  ],
});
