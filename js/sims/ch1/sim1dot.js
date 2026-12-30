// 1.1 Exploration - dot product, angle and projection.
import { COL, bg, text, line, dot } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, arcW, rightAngle, infoPanel, note, panel, polyline, FONT, clamp, W, H } from './_shared.js';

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
  const a = [p.ax, p.ay, 0], b = [p.bx, p.by, 0];
  const A = C.vmag(a), B = C.vmag(b);
  const dotp = C.vdot(a, b);
  const deg = C.angleBetweenDeg(a, b);
  const sProj = B > 0 ? dotp / B : NaN;
  const proj = B > 0 ? C.vectorProjection(a, b) : [NaN, NaN, NaN];
  const perp = B > 0 ? C.perpComponent(a, b) : [NaN, NaN, NaN];
  const sign = A < 1e-12 || B < 1e-12 ? 'undefined (zero vector)' : dotp > 1e-9 ? 'positive: acute angle' : dotp < -1e-9 ? 'negative: obtuse angle' : 'zero: perpendicular';
  return { a, b, A, B, dotp, deg, sProj, proj, perp, sign, abzero: A < 1e-12 || B < 1e-12, cos: A > 0 && B > 0 ? dotp / (A * B) : NaN };
};

export default defineSim({
  id: 'sim1dot', title: 'Dot product, angle and projection', kicker: 'Exploration · §1.1',
  sub: 'The dot product a · b = |a||b| cos θ is a scalar obtained by adding the products of matching components. It is positive for an acute angle, zero when the vectors are perpendicular and negative for an obtuse angle. Its sign is carried by the signed projection of a onto b, drawn below as the orange shadow.',
  hint: 'Drag to move the tip of a; change the components of b with the controls',
  params: [
    { key: 'ax', label: 'Vector <span class="sym">a</span>: x component', min: -5, max: 5, step: 0.5, value: 3, unit: '' },
    { key: 'ay', label: 'Vector <span class="sym">a</span>: y component', min: -5, max: 5, step: 0.5, value: 2, unit: '' },
    { key: 'bx', label: 'Vector <span class="sym">b</span>: x component', min: -5, max: 5, step: 0.5, value: 4, unit: '' },
    { key: 'by', label: 'Vector <span class="sym">b</span>: y component', min: -5, max: 5, step: 0.5, value: -1, unit: '' },
  ],
  drag: { x: 'ax', y: 'ay' },
  legend: [
    { color: COL.b, label: 'Vector a (dragged)' }, { color: COL.j, label: 'Vector b' }, { color: COL.e, label: 'Projection of a on b' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 240, 39);
    axes2(ctx, m, [-5.4, 5.4], [-5.2, 5.2], { step: 1 });
    // keep-out strips: axis tick labels, the origin label and the bottom summary line
    const placed = [
      { x0: m.X(0) - 32, x1: m.X(0) - 2, y0: 2, y1: 466 },
      { x0: 2, x1: 438, y0: m.Y(0) + 3, y1: m.Y(0) + 23 },
      { x0: m.X(0) - 26, x1: m.X(0) - 6, y0: m.Y(0) + 6, y1: m.Y(0) + 22 },
      { x0: 6, x1: 330, y0: h - 32, y1: h - 4 },
    ];
    // the line along b (projection target), clipped to the scene area
    if (d.B > 1e-9) {
      const u = C.vunit(d.b);
      const dx = u[0], dy = -u[1];
      const ox = m.X(0), oy = m.Y(0);
      let t = Infinity;
      if (dx > 1e-12) t = Math.min(t, (434 - ox) / dx); else if (dx < -1e-12) t = Math.min(t, (10 - ox) / dx);
      if (dy > 1e-12) t = Math.min(t, (462 - oy) / dy); else if (dy < -1e-12) t = Math.min(t, (10 - oy) / dy);
      if (Number.isFinite(t)) line(ctx, ox - dx * t, oy - dy * t, ox + dx * t, oy + dy * t, { color: 'rgba(22,163,74,.3)', width: 1.4, dash: [6, 5] });
    }
    // angle arc between a and b
    if (!d.abzero) {
      const angA = Math.atan2(d.a[1], d.a[0]), angB = Math.atan2(d.b[1], d.b[0]);
      const ccw = (angB - angA + 2 * Math.PI) % (2 * Math.PI);
      const a0 = ccw <= Math.PI ? angA : angB, a1 = ccw <= Math.PI ? angB : angA;
      arcW(ctx, m, 1.0, a0, a1, COL.a, { width: 2 });
      const mid = (a0 + a1) / 2;
      const ca = Math.cos(mid), sa = Math.sin(mid);
      placeTag(ctx, 'θ = ' + fnum(d.deg, 4) + '°', COL.aDark, 11, [
        { x: m.X(ca * 1.5) + 8, y: m.Y(sa * 1.5) - 8, al: 'left' }, { x: m.X(ca * 1.5) - 8, y: m.Y(sa * 1.5) - 8, al: 'right' },
        { x: m.X(ca * 1.5) + 8, y: m.Y(sa * 1.5) + 12, al: 'left' }, { x: m.X(ca * 1.5) - 8, y: m.Y(sa * 1.5) + 12, al: 'right' },
        { x: m.X(ca * 2.1) + 8, y: m.Y(sa * 2.1) - 8, al: 'left' }, { x: m.X(ca * 2.1) - 8, y: m.Y(sa * 2.1) - 8, al: 'right' },
      ], placed);
    }
    // projection segment and the dropped perpendicular
    if (d.B > 1e-9 && d.A > 1e-9) {
      line(ctx, m.X(d.proj[0]), m.Y(d.proj[1]), m.X(d.a[0]), m.Y(d.a[1]), { color: COL.e, width: 1.7, dash: [4, 4], alpha: 0.95 });
      line(ctx, m.X(0), m.Y(0), m.X(d.proj[0]), m.Y(d.proj[1]), { color: COL.e, width: 9, alpha: 0.28 });
      const bh = C.vunit(d.b);
      const pm = Math.hypot(d.perp[0], d.perp[1]);
      if (pm > 1e-9) rightAngle(ctx, m, d.proj[0], d.proj[1], [-bh[0], -bh[1]], [d.perp[0] / pm, d.perp[1] / pm], 9, COL.faint);
    }
    if (d.B > 1e-9) v2(ctx, m, 0, 0, d.b[0], d.b[1], COL.j, { width: 3.4, head: 12, glow: 4 });
    if (d.B > 1e-9 && d.A > 1e-9 && Math.hypot(d.proj[0], d.proj[1]) > 1e-9) v2(ctx, m, 0, 0, d.proj[0], d.proj[1], COL.e, { width: 4.6, head: 12 });
    if (d.A > 1e-9) v2(ctx, m, 0, 0, d.a[0], d.a[1], COL.b, { width: 3.6, head: 12, glow: 5 });
    pt2(ctx, m, 0, 0, 'O', COL.ink2, { dx: -16, dy: 14, r: 3.6 });
    // vector tip labels first, then the crowded construction labels
    if (d.A > 1e-9) {
      const ax = m.X(d.a[0]), ay = m.Y(d.a[1]);
      placeTag(ctx, 'a', COL.b, 11.5, [
        { x: ax + 10, y: ay - 10, al: 'left' }, { x: ax + 10, y: ay + 16, al: 'left' },
        { x: ax - 10, y: ay - 10, al: 'right' }, { x: ax - 10, y: ay + 16, al: 'right' },
        { x: ax + 10, y: ay - 30, al: 'left' }, { x: ax - 10, y: ay - 30, al: 'right' },
      ], placed);
    }
    if (d.B > 1e-9) {
      const bx = m.X(d.b[0]), by = m.Y(d.b[1]);
      placeTag(ctx, 'b', COL.jDark, 11.5, [
        { x: bx + 10, y: by - 10, al: 'left' }, { x: bx + 10, y: by + 16, al: 'left' },
        { x: bx - 10, y: by - 10, al: 'right' }, { x: bx - 10, y: by + 16, al: 'right' },
        { x: bx + 10, y: by - 30, al: 'left' }, { x: bx - 10, y: by - 30, al: 'right' },
        { x: bx + 10, y: by + 34, al: 'left' }, { x: bx - 10, y: by + 34, al: 'right' },
      ], placed);
    }
    if (d.B > 1e-9 && d.A > 1e-9) {
      const pm = Math.hypot(d.perp[0], d.perp[1]);
      if (pm > 0.6) {
        const mx = (d.a[0] + d.proj[0]) / 2, my = (d.a[1] + d.proj[1]) / 2;
        const px = m.X(mx), py = m.Y(my);
        placeTag(ctx, 'a⊥', COL.eDark, 10.5, [
          { x: px + 10, y: py + 9, al: 'left' }, { x: px - 10, y: py + 9, al: 'right' },
          { x: px + 10, y: py - 12, al: 'left' }, { x: px - 10, y: py - 12, al: 'right' },
          { x: px + 10, y: py + 30, al: 'left' }, { x: px - 10, y: py + 30, al: 'right' },
          { x: px + 10, y: py - 32, al: 'left' }, { x: px - 10, y: py - 32, al: 'right' },
        ], placed);
      }
      const str = 'a∥ = |a| cos θ = ' + fnum(d.sProj, 3);
      const tinyProj = Math.hypot(d.proj[0], d.proj[1]) < 0.3;
      const hx = tinyProj ? m.X(0) : m.X(d.proj[0] / 2), hy = tinyProj ? m.Y(0) : m.Y(d.proj[1] / 2);
      placeTag(ctx, str, COL.eDark, 10.5, [
        { x: hx + 8, y: hy + 18, al: 'left' }, { x: hx - 8, y: hy + 18, al: 'right' },
        { x: hx + 8, y: hy - 18, al: 'left' }, { x: hx - 8, y: hy - 18, al: 'right' },
        { x: hx + 8, y: hy + 42, al: 'left' }, { x: hx - 8, y: hy + 42, al: 'right' },
        { x: hx + 8, y: hy - 42, al: 'left' }, { x: hx - 8, y: hy - 42, al: 'right' },
        { x: hx + 8, y: hy + 64, al: 'left' }, { x: hx - 8, y: hy - 64, al: 'right' },
      ], placed);
    }
    tag(ctx, 'a · b = ' + fnum(d.dotp, 4) + '   (' + d.sign + ')', 16, h - 18, COL.ink, { size: 11.5 });

    const lines = [
      ['a = (a_x, a_y)', fvec(d.a, 3), COL.b],
      ['b = (b_x, b_y)', fvec(d.b, 3), COL.j],
      ['|a|,  |b|', fnum(d.A, 4) + ',  ' + fnum(d.B, 4), COL.muted],
      ['Dot product a · b', fnum(d.dotp, 4), d.dotp < 0 ? COL.f : COL.eDark],
      ['cos θ = a · b / (|a||b|)', d.abzero ? '—' : fnum(d.cos, 4), COL.a],
      ['Angle θ', d.abzero ? '—' : fnum(d.deg, 4) + '°', COL.a],
      ['Signed scalar projection a∥', d.B > 1e-9 ? fnum(d.sProj, 4) : '—', COL.eDark],
      ['Vector projection', d.B > 1e-9 ? fvec(d.proj, 3) : '—', COL.eDark],
      ['Perpendicular part of a', d.B > 1e-9 ? fvec(d.perp, 3) : '—', COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Dot product at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    if (d.abzero) note(ctx, 'a or b is the zero vector: θ and the projection are undefined.', 446, 246, { size: 10.5, color: COL.f });
    else note(ctx, 'Sign of a · b:  acute → +,  right angle → 0,  obtuse → −.', 446, 246, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The orange shadow is the signed projection of a along b;', 446, 266, { size: 10.5, color: COL.muted });
    note(ctx, 'it flips to the other side of O when the angle is obtuse.', 446, 284, { size: 10.5, color: COL.muted });

    // Dot product against the angle: the curve is |a||b| cos θ, the marker is the current pair.
    const gy = 302, gph = 148;
    panel(ctx, 446, gy, 300, gph);
    text(ctx, 'a · b against the angle θ', 458, gy + 15, { size: 11.5, weight: 800, color: COL.ink2 });
    const sx0 = 482, sx1 = 722, sy0 = gy + 82, amp = 40, ab = d.A * d.B;
    line(ctx, sx0, sy0, sx1, sy0, { color: '#b9c6da', width: 1.3 });
    line(ctx, sx0, gy + 30, sx0, gy + 126, { color: '#d9e3f2', width: 1.2 });
    for (const deg of [0, 45, 90, 135, 180]) {
      const px = sx0 + (deg / 180) * (sx1 - sx0);
      line(ctx, px, sy0 - 3, px, sy0 + 3, { color: '#9fb0c8', width: 1.1 });
      text(ctx, deg + '°', px, gy + 136, { size: 10, weight: 600, color: COL.faint, align: 'center' });
    }
    if (ab > 1e-12) {
      const pts = [];
      for (let k = 0; k <= 90; k++) {
        const rad = ((k / 90) * 180 * Math.PI) / 180;
        pts.push([sx0 + (k / 90) * (sx1 - sx0), sy0 - amp * Math.cos(rad)]);
      }
      polyline(ctx, pts, { color: COL.e, width: 2.2 });
      text(ctx, '+|a||b| = ' + fnum(ab, 3), sx1, gy + 32, { size: 10, weight: 700, color: COL.faint, align: 'right' });
      text(ctx, '−|a||b| = −' + fnum(ab, 3), sx0 + 2, gy + 124, { size: 10, weight: 700, color: COL.faint, align: 'left' });
      if (!d.abzero) {
        const tDeg = Math.max(0, Math.min(180, d.deg));
        const thet = (tDeg * Math.PI) / 180;
        const mx = sx0 + (tDeg / 180) * (sx1 - sx0), my = sy0 - amp * Math.cos(thet);
        line(ctx, mx, sy0, mx, my, { color: COL.a, width: 1.3, dash: [3, 3] });
        dot(ctx, mx, sy0, 2.6, COL.aDark);
        dot(ctx, mx, my, 5, COL.a, { ring: '#ffffff', ringW: 2 });
      }
    } else {
      text(ctx, 'Angle θ is undefined while a or b is the zero vector.', 596, sy0, { size: 10.5, weight: 600, color: COL.f, align: 'center' });
    }
    void dot; void clamp;
  },

  readouts(p, d) {
    return [
      ro('Dot product a · b', fnum(d.dotp, 4), '', COL.eDark),
      ro('Angle between a and b', d.abzero ? '—' : fnum(d.deg, 4), '°', COL.a),
      ro('Signed scalar projection of a on b', d.B > 1e-9 ? fnum(d.sProj, 4) : '—', '', COL.eDark),
      ro('|a|, |b|  (both must be non-zero for θ)', fnum(d.A, 4) + ', ' + fnum(d.B, 4), '', COL.muted),
      ro('cos θ', d.abzero ? '—' : fnum(d.cos, 4), '', COL.a),
      ro('Vector projection of a on b', d.B > 1e-9 ? fvec(d.proj, 3) : '—', '', COL.eDark),
    ];
  },
  equations: (p, d) => [
    { tag: 'Dot product in components', tex: '\\mathbf{a}\\cdot\\mathbf{b}=a_xb_x+a_yb_y+a_zb_z' },
    { tag: 'Geometric meaning', tex: '\\mathbf{a}\\cdot\\mathbf{b}=|\\mathbf{a}|\\,|\\mathbf{b}|\\cos\\theta' },
    { tag: 'Projection of a onto b', tex: 'a_\\parallel=\\frac{\\mathbf{a}\\cdot\\mathbf{b}}{|\\mathbf{b}|}=|\\mathbf{a}|\\cos\\theta,\\qquad \\mathbf{a}_\\parallel=a_\\parallel\\,\\hat{\\mathbf{b}}' },
    { tag: 'Current numbers', tex: '\\mathbf{a}\\cdot\\mathbf{b}=(' + fnum(d.a[0], 3) + ')(' + fnum(d.b[0], 3) + ')+(' + fnum(d.a[1], 3) + ')(' + fnum(d.b[1], 3) + ')=' + fnum(d.dotp, 4) },
    { tag: 'Angle and projection', tex: '\\theta=' + (d.abzero ? '\\text{undefined}' : fnum(d.deg, 4) + '^\\circ') + ',\\qquad a_\\parallel=' + (d.B > 1e-9 ? fnum(d.sProj, 4) : '\\text{undefined}') },
  ],
  presets: [
    { label: 'Default pair: a = (3, 2), b = (4, −1)', params: { ax: 3, ay: 2, bx: 4, by: -1 } },
    { label: 'Perpendicular: a = (3, 4), b = (4, −3) → a · b = 0', params: { ax: 3, ay: 4, bx: 4, by: -3 } },
    { label: 'Parallel: a = (2, 1), b = (4, 2)', params: { ax: 2, ay: 1, bx: 4, by: 2 } },
    { label: 'Acute pair: a = (4, 1), b = (2, 3)', params: { ax: 4, ay: 1, bx: 2, by: 3 } },
    { label: 'Anti-parallel: a = (3, 0), b = (−2, 0)', params: { ax: 3, ay: 0, bx: -2, by: 0 } },
  ],
  steps: [
    { title: 'Compute a dot product by components', params: { ax: 3, ay: 2, bx: 4, by: -1 }, text: 'With \\(\\mathbf{a}=(3,2)\\) and \\(\\mathbf{b}=(4,-1)\\), \\(\\mathbf{a}\\cdot\\mathbf{b}=3\\cdot4+2\\cdot(-1)=12-2=10\\). The positive result means the angle between them is acute, about \\(47.7^\\circ\\). The orange segment is the shadow of a perpendicular dropped from the tip of a onto the line of b: its signed length is \\(|\\mathbf{a}|\\cos\\theta=\\mathbf{a}\\cdot\\mathbf{b}/|\\mathbf{b}|\\approx2.43\\).' },
    { title: 'Perpendicular vectors have zero dot product', params: { ax: 3, ay: 4, bx: 4, by: -3 }, text: 'Try \\(\\mathbf{a}=(3,4)\\) and \\(\\mathbf{b}=(4,-3)\\). Then \\(\\mathbf{a}\\cdot\\mathbf{b}=12-12=0\\), so \\(\\cos\\theta=0\\) and \\(\\theta=90^\\circ\\). The shadow of a on b has zero length. This is the standard test for perpendicular vectors: \\(\\mathbf{a}\\perp\\mathbf{b}\\iff\\mathbf{a}\\cdot\\mathbf{b}=0\\) for non-zero vectors.' },
    { title: 'Parallel vectors: the angle is 0°', params: { ax: 2, ay: 1, bx: 4, by: 2 }, text: 'Here \\(\\mathbf{b}=2\\mathbf{a}\\), so the angle is \\(0^\\circ\\), \\(\\cos\\theta=1\\) and \\(\\mathbf{a}\\cdot\\mathbf{b}=|\\mathbf{a}||\\mathbf{b}|\\). The shadow of a along b covers exactly the length of a: the scalar projection equals \\(|\\mathbf{a}|\\). For parallel vectors the dot product is the product of the lengths with a plus sign for the same sense and a minus sign for opposite senses.' },
    { title: 'Drag a through the right angle', params: { ax: 4, ay: 1, bx: 2, by: 3 }, text: 'Drag the tip of a around the origin while b stays fixed. Watch the dot-product readout change sign: positive while the angle is acute, zero at the moment a is perpendicular to b (the shadow shrinks to a point), negative once the angle passes \\(90^\\circ\\) and the shadow flips to the other side of O. At \\(180^\\circ\\) the dot product reaches its most negative value \\(-|\\mathbf{a}||\\mathbf{b}|\\). If a or b is the zero vector, the angle and the shadow are undefined and the readout shows a dash, even though \\(\\mathbf{a}\\cdot\\mathbf{b}=0\\).' },
    { title: 'Split a into parallel and perpendicular parts', params: { ax: 3, ay: 2, bx: 4, by: -1 }, text: 'The panel splits a into \\(\\mathbf{a}_\\parallel\\), the vector projection along b, and the perpendicular remainder \\(\\mathbf{a}_\\perp=\\mathbf{a}-\\mathbf{a}_\\parallel\\). Their sum is a again, and \\(\\mathbf{a}_\\perp\\cdot\\mathbf{b}=0\\). This decomposition is how the component of a force along a chosen direction is found: \\(F_\\parallel=\\mathbf{F}\\cdot\\hat{\\mathbf{b}}\\).' },
  ],
});
