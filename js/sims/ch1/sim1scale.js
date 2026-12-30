// 1.1 Exploration - multiplication of a vector by a scalar.
import { COL, bg, text, line, dot, circle } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, FONT, clamp, W, H } from './_shared.js';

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
  const v = [p.vx, p.vy, 0], k = p.k;
  const kv = C.vscale(v, k);
  const V = C.vmag(v), KV = C.vmag(kv);
  const ratio = V > 1e-12 ? KV / V : NaN;
  const sense = KV < 1e-12 ? 'zero vector' : k > 0 ? 'same direction' : 'opposite direction';
  return { v, k, kv, V, KV, ratio, sense, zero: KV < 1e-12, vzero: V < 1e-12 };
};

export default defineSim({
  id: 'sim1scale', title: 'Multiplying a vector by a scalar', kicker: 'Exploration · §1.1',
  sub: 'The scalar k stretches the vector a: k a keeps the direction when k > 0, flips it to the opposite direction when k < 0, and gives the zero vector when k = 0. The length is multiplied by |k|, so |k a| = |k||a|.',
  hint: 'Drag to move the tip of vector a; use the slider to change the scalar k',
  params: [
    { key: 'k', label: 'Scalar <span class="sym">k</span>', min: -3, max: 3, step: 0.25, value: 2, unit: '' },
    { key: 'vx', label: 'Vector <span class="sym">a</span>: x component', min: -5, max: 5, step: 0.5, value: 2, unit: '' },
    { key: 'vy', label: 'Vector <span class="sym">a</span>: y component', min: -5, max: 5, step: 0.5, value: 1, unit: '' },
  ],
  drag: { x: 'vx', y: 'vy' },
  legend: [
    { color: COL.b, label: 'Vector a (dragged)' }, { color: COL.e, label: 'Scaled vector k a' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    // Zoom so that a and k a always stay inside the scene area, whatever k and a are.
    const ext = Math.max(5.4, Math.abs(d.v[0]), Math.abs(d.v[1]), Math.abs(d.kv[0]), Math.abs(d.kv[1]));
    const sc = 188 / ext;
    const step = sc >= 24 ? 1 : sc >= 12 ? 2 : 5;
    const m = mapper(228, 210, sc);
    axes2(ctx, m, [-188 / sc, 188 / sc], [-188 / sc, 188 / sc], { step });
    // keep-out strips: y-axis tick labels and x-axis tick labels
    const placed = [
      { x0: m.X(0) - 34, x1: m.X(0) - 2, y0: 2, y1: 409 },
      { x0: 2, x1: 437, y0: m.Y(0) + 4, y1: m.Y(0) + 24 },
    ];
    // collinearity guide line through O along a, clipped to the plot square
    if (!d.vzero) {
      const u = C.vunit(d.v);
      const dx = u[0], dy = -u[1];
      let t = Infinity;
      if (dx > 1e-12) t = Math.min(t, (416 - m.X(0)) / dx); else if (dx < -1e-12) t = Math.min(t, (40 - m.X(0)) / dx);
      if (dy > 1e-12) t = Math.min(t, (398 - m.Y(0)) / dy); else if (dy < -1e-12) t = Math.min(t, (22 - m.Y(0)) / dy);
      if (Number.isFinite(t)) line(ctx, m.X(0) - dx * t, m.Y(0) - dy * t, m.X(0) + dx * t, m.Y(0) + dy * t, { color: 'rgba(147,161,184,.6)', width: 1.3, dash: [5, 5] });
      v2(ctx, m, 0, 0, d.v[0], d.v[1], COL.b, { width: 3.6, head: 12, glow: 5 });
    } else {
      tag(ctx, 'a is the zero vector: k a = 0 for every k', m.X(0) + 14, m.Y(0) + 34, COL.f);
    }
    // Negative k: dashed ghost of -a (same length as a, opposite sense) shows the reversal.
    if (d.k < 0 && !d.vzero) {
      v2(ctx, m, 0, 0, -d.v[0], -d.v[1], COL.b, { width: 2.2, head: 10, dash: [6, 5], alpha: 0.45 });
    }
    if (!d.zero) {
      v2(ctx, m, 0, 0, d.kv[0], d.kv[1], COL.e, { width: 4, head: 14, glow: 8 });
      // White ticks split k a into |k| steps of length |a|: one more copy of a per unit of |k|.
      const steps = Math.floor(Math.abs(d.k) + 1e-9);
      const ux = d.kv[0] / d.KV, uy = d.kv[1] / d.KV;
      for (let j = 1; j < steps; j++) {
        const f = j / Math.abs(d.k);
        const px = m.X(d.kv[0] * f), py = m.Y(d.kv[1] * f);
        line(ctx, px - uy * 8, py - ux * 8, px + uy * 8, py + ux * 8, { color: '#ffffff', width: 2.4 });
        line(ctx, px - uy * 4.5, py - ux * 4.5, px + uy * 4.5, py + ux * 4.5, { color: COL.eDark, width: 1.4 });
      }
    }
    pt2(ctx, m, 0, 0, 'O', COL.ink2, { dx: -16, dy: 14, r: 3.6 });
    if (d.zero) circle(ctx, m.X(0), m.Y(0), 11, { color: COL.f, width: 2.2, dash: [4, 3] });
    // k scale drawn in the scene (fixed at the bottom, outside the plot square)
    const y0 = h - 34;
    line(ctx, 44, y0, 400, y0, { color: '#c7d3e6', width: 4 });
    const XK = (kv) => 44 + ((kv + 3) / 6) * 356;
    line(ctx, XK(0), y0 - 7, XK(0), y0 + 7, { color: COL.muted, width: 1.6 });
    dot(ctx, XK(d.k), y0, 7, COL.e, { ring: '#ffffff', ringW: 2 });
    text(ctx, 'k = ' + fnum(d.k, 3), clamp(XK(d.k), 36, 408), y0 - 19, { size: 11, weight: 800, color: COL.eDark, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    text(ctx, '−3', 44, y0 + 16, { size: 10, weight: 600, color: COL.faint, align: 'center' });
    text(ctx, '0', XK(0), y0 + 16, { size: 10, weight: 600, color: COL.faint, align: 'center' });
    text(ctx, '+3', 400, y0 + 16, { size: 10, weight: 600, color: COL.faint, align: 'center' });
    // Scene tags, kept clear of each other and inside the plot square.
    const SC = { maxX: 434, maxY: 402 };
    if (d.k < 0 && !d.vzero) {
      const gx = m.X(-d.v[0]), gy = m.Y(-d.v[1]);
      placeTag(ctx, '−a (ghost)', COL.b, 10.5, [
        { x: gx + 8, y: gy + 17, al: 'left' }, { x: gx + 8, y: gy - 17, al: 'left' },
        { x: gx - 8, y: gy + 17, al: 'right' }, { x: gx - 8, y: gy - 17, al: 'right' },
      ], placed, { ...SC, weight: 700 });
    }
    if (!d.vzero) {
      const ax = m.X(d.v[0]), ay = m.Y(d.v[1]);
      placeTag(ctx, 'a', COL.b, 11.5, [
        { x: ax + 10, y: ay - 10, al: 'left' }, { x: ax + 10, y: ay + 16, al: 'left' },
        { x: ax - 10, y: ay - 10, al: 'right' }, { x: ax - 10, y: ay + 16, al: 'right' },
      ], placed, SC);
    }
    if (d.zero && d.vzero) {
      // the message above already explains it; no k a arrow to label
    } else if (d.zero) {
      placeTag(ctx, 'k = 0: k a = 0 (zero vector, no direction)', COL.eDark, 11.5, [
        { x: m.X(0) + 18, y: m.Y(0) + 42, al: 'left' }, { x: m.X(0) + 18, y: m.Y(0) - 40, al: 'left' },
        { x: m.X(0) + 18, y: m.Y(0) + 66, al: 'left' }, { x: m.X(0) + 18, y: m.Y(0) - 64, al: 'left' },
      ], placed, { maxX: 434, maxY: 463 });
    } else {
      const kx = m.X(d.kv[0]), ky = m.Y(d.kv[1]);
      const lbl = 'k a' + (Math.abs(Math.abs(d.k) - 1) < 1e-9 && d.k > 0 ? ' = a' : '');
      placeTag(ctx, lbl, COL.eDark, 11.5, [
        { x: kx + 10, y: ky - 10, al: 'left' }, { x: kx + 10, y: ky + 18, al: 'left' },
        { x: kx - 10, y: ky - 10, al: 'right' }, { x: kx - 10, y: ky + 18, al: 'right' },
        { x: kx + 10, y: ky + 38, al: 'left' }, { x: kx - 10, y: ky + 38, al: 'right' },
        { x: kx + 10, y: ky - 34, al: 'left' }, { x: kx - 10, y: ky - 34, al: 'right' },
      ], placed, SC);
    }

    const lines = [
      ['a', fvec(d.v, 3), COL.b],
      ['Scalar k', fnum(d.k, 3), COL.eDark],
      ['k a', fvec(d.kv, 3), COL.e],
      ['|a|', fnum(d.V, 4), COL.b],
      ['|k a|', fnum(d.KV, 4), COL.e],
      ['Ratio |k a| / |a|  (equals |k|)', d.vzero ? '— (a = 0)' : fnum(d.ratio, 4), COL.muted],
      ['Direction of k a', d.vzero ? '— (a = 0)' : d.sense, d.k < 0 ? COL.f : d.zero ? COL.muted : COL.j],
    ];
    infoPanel(ctx, 446, 22, 300, 'Scaling a vector', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'k > 0: same direction, length × k.', 446, 200, { size: 10.6, color: COL.ink2 });
    note(ctx, 'k < 0: opposite direction, length × |k|.', 446, 224, { size: 10.6, color: COL.ink2 });
    note(ctx, 'k = 0: the zero vector (no direction).', 446, 248, { size: 10.6, color: COL.ink2 });
    note(ctx, 'Parallel vectors are scalar multiples of each other;', 446, 276, { size: 10.6, color: COL.muted });
    note(ctx, 'k a always stays on the dashed line through a.', 446, 294, { size: 10.6, color: COL.muted });
    note(ctx, 'Ticks split k a into |k| steps, each of length |a|.', 446, 320, { size: 10.6, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Scaled vector k a', fvec(d.kv, 4), '', COL.e),
      ro('|k a|', fnum(d.KV, 4), '', COL.e),
      ro('|a|', fnum(d.V, 4), '', COL.b),
      ro('Direction of k a relative to a', d.vzero ? '—' : d.sense, '', d.k < 0 ? COL.f : COL.j),
      ro('Length ratio |k a| / |a|', d.vzero ? '—' : fnum(d.ratio, 4), '', COL.muted),
      ro('Scalar k', fnum(d.k, 3), '', COL.eDark),
      ro('Components of k a', fvec(d.kv, 3), '', COL.e),
    ];
  },
  equations: (p, d) => [
    { tag: 'Scalar multiplication acts on each component', tex: 'k\\mathbf{a}=(k a_x)\\,\\hat{\\mathbf{x}}+(k a_y)\\,\\hat{\\mathbf{y}}' },
    { tag: 'The length is multiplied by |k|', tex: '|k\\mathbf{a}|=|k|\\,|\\mathbf{a}|' },
    { tag: 'Current values', tex: 'k\\mathbf{a}=' + fnum(d.k, 3) + '\\cdot(' + fnum(d.v[0], 3) + ',' + fnum(d.v[1], 3) + ')=(' + fnum(d.kv[0], 3) + ',' + fnum(d.kv[1], 3) + ')' },
    { tag: 'Lengths', tex: '|k\\mathbf{a}|=' + fnum(d.KV, 4) + '=|k|\\,|\\mathbf{a}|=' + fnum(Math.abs(d.k), 3) + '\\times' + fnum(d.V, 3) },
    { tag: 'Parallel vectors are proportional', tex: '\\mathbf{b}\\parallel\\mathbf{a}\\iff \\mathbf{b}=k\\mathbf{a}\\ \\text{for some scalar }k' },
  ],
  presets: [
    { label: 'k = 2 stretches a = (2, 1) to (4, 2)', params: { k: 2, vx: 2, vy: 1 } },
    { label: 'k = 0.5 halves a = (4, 2)', params: { k: 0.5, vx: 4, vy: 2 } },
    { label: 'k = −1 reverses a = (3, 2) to (−3, −2)', params: { k: -1, vx: 3, vy: 2 } },
    { label: 'k = −2 flips and stretches a = (1, 2)', params: { k: -2, vx: 1, vy: 2 } },
    { label: 'k = 0 gives the zero vector', params: { k: 0, vx: 3, vy: -2 } },
  ],
  steps: [
    { title: 'Stretch by k = 2', params: { k: 2, vx: 2, vy: 1 }, text: 'The blue vector is \\(\\mathbf{a}=(2,1)\\), length \\(\\sqrt{5}\\approx2.24\\). With \\(k=2\\) the orange vector is \\(k\\mathbf{a}=(4,2)\\): both components doubled, so the arrow points the same way and is exactly twice as long. The readout confirms \\(|k\\mathbf{a}|/|\\mathbf{a}|=2\\).' },
    { title: 'Factors between 0 and 1 shorten it', params: { k: 0.5, vx: 4, vy: 2 }, text: 'Set \\(k=0.5\\). Now \\(k\\mathbf{a}\\) is half as long as a and still points along the same dashed line: \\((4,2)\\) becomes \\((2,1)\\). When \\(0&lt;k&lt;1\\) the scaled vector shrinks; when \\(k&gt;1\\) it stretches.' },
    { title: 'A negative scalar reverses the direction', params: { k: -1, vx: 3, vy: 2 }, text: 'With \\(k=-1\\) you get \\(-\\mathbf{a}=(-3,-2)\\): the orange arrow lies on the opposite side of O, on the same dashed line, with the same length. The length formula uses \\(|k|\\), so the sign only affects direction. Any parallel vector, in either sense, is a scalar multiple of a.' },
    { title: 'Flip and stretch at once', params: { k: -2, vx: 1, vy: 2 }, text: 'At \\(k=-2\\) two things happen together: the direction reverses (\\(k&lt;0\\)) and the length doubles (\\(|k|=2\\)). For \\(\\mathbf{a}=(1,2)\\), \\(k\\mathbf{a}=(-2,-4)\\), which has length \\(2\\sqrt{5}\\). The listed ratio \\(|k\\mathbf{a}|/|\\mathbf{a}|\\) is 2, never −2.' },
    { title: 'k = 0 collapses everything to zero', params: { k: 0, vx: 3, vy: -2 }, text: 'Multiplying any vector by 0 gives the zero vector: both arrows collapse to the origin and the readouts report magnitude 0 with no direction. Drag the tip of a to change a while \\(k=0\\): whatever a is, \\(0\\,\\mathbf{a}=\\mathbf{0}\\).' },
  ],
});
