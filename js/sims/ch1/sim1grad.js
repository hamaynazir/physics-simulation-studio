// 1.5 Exploration - gradient of a scalar field.
import { COL, bg, line } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, rightAngle, infoPanel, note, FONT, clamp, W, H } from './_shared.js';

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

/** Limit an arrow from (px, py) along (ux, uy) so its tip stays inside the scene area. */
function fitArrow(px, py, ux, uy, len) {
  const X0 = 8, X1 = 433, Y0 = 8, Y1 = 462;
  let t = len;
  if (ux > 1e-9) t = Math.min(t, (X1 - px) / ux); else if (ux < -1e-9) t = Math.min(t, (X0 - px) / ux);
  if (uy > 1e-9) t = Math.min(t, (Y1 - py) / uy); else if (uy < -1e-9) t = Math.min(t, (Y0 - py) / uy);
  return Math.max(0, t);
}

const H_STEP = 1e-4;
const GROUPS = {
  quad: { F: C.SCALAR_FIELDS.quad, label: 'T = x² + y² (z = 0)', visMax: 12.5 },
  saddle: { F: C.SCALAR_FIELDS.saddle, label: 'T = x² − y²', visMax: 6.25 },
  bell: { F: C.SCALAR_FIELDS.bell, label: 'T = e^−(x²+y²+z²) (z = 0)', visMax: 1 },
  wave: { F: C.SCALAR_FIELDS.wave, label: 'T = sin x cos y', visMax: 1 },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const heatFill = (val, scale) => {
  const a = clamp01(Math.abs(val) / scale);
  if (val > 1e-9) return 'rgba(249, 115, 22, ' + (0.06 + 0.46 * a).toFixed(3) + ')';
  if (val < -1e-9) return 'rgba(37, 99, 235, ' + (0.06 + 0.46 * a).toFixed(3) + ')';
  return 'rgba(255, 255, 255, 0.55)';
};

/** Marching-squares segments of the level curve f(x, y) = level on [-2.5, 2.5]². */
function contourSegs(f, level, n) {
  const segs = [];
  const x0 = -2.5, y0 = -2.5, step = 5 / n;
  const at = (i, j) => f(x0 + i * step, y0 + j * step) - level;
  const lerp = (va, vb, ax, ay, bx, by) => { const t = va / (va - vb); return [ax + (bx - ax) * t, ay + (by - ay) * t]; };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const xa = x0 + i * step, xb = xa + step, ya = y0 + j * step, yb = ya + step;
      const v00 = at(i, j), v10 = at(i + 1, j), v11 = at(i + 1, j + 1), v01 = at(i, j + 1);
      const pts = [];
      if ((v00 > 0) !== (v10 > 0)) pts.push(lerp(v00, v10, xa, ya, xb, ya));
      if ((v10 > 0) !== (v11 > 0)) pts.push(lerp(v10, v11, xb, ya, xb, yb));
      if ((v01 > 0) !== (v11 > 0)) pts.push(lerp(v01, v11, xa, yb, xb, yb));
      if ((v00 > 0) !== (v01 > 0)) pts.push(lerp(v00, v01, xa, ya, xa, yb));
      if (pts.length === 2) segs.push([pts[0], pts[1]]);
      else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
    }
  }
  return segs;
}

/** Stroke one contour of f through the world → pixel mapper m. */
function drawLevel(ctx, m, f, level, color, width, dash) {
  const segs = contourSegs(f, level, 44);
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  for (let k = 0; k < segs.length; k++) {
    const s = segs[k];
    ctx.moveTo(m.X(s[0][0]), m.Y(s[0][1])); ctx.lineTo(m.X(s[1][0]), m.Y(s[1][1]));
  }
  ctx.stroke();
  ctx.restore();
}

const derive = (p) => {
  const key = GROUPS[p.field] ? p.field : 'quad';
  const G = GROUPS[key], F = G.F;
  const T = (a, b, c) => F.T(a, b, c ?? 0);
  const x = p.x, y = p.y;
  const Tp = T(x, y, 0);
  const g = C.numGrad(T, [x, y, 0], H_STEP);
  const gana = F.grad(x, y, 0);
  const gmag = C.vmag(g);
  const diff = Math.hypot(g[0] - gana[0], g[1] - gana[1], g[2] - gana[2]);
  const gdir = gmag > 1e-9 ? Math.atan2(g[1], g[0]) * 180 / Math.PI : NaN;
  return { key, G, F, x, y, Tp, g, gana, gmag, diff, gdir, zero: gmag < 1e-9 };
};

export default defineSim({
  id: 'sim1grad', title: 'Gradient of a scalar field', kicker: 'Exploration · §1.5',
  sub: 'The gradient ∇T of a scalar field T(x, y, z) is a vector that points in the direction of steepest increase of T. Its magnitude is the rate of increase per unit distance, and it is always perpendicular to the level surface or level curve through the point.',
  hint: 'Drag the probe P; switch scalar fields to compare their gradient patterns',
  params: [
    { key: 'field', type: 'seg', label: 'Scalar field', value: 'quad', options: [
      { value: 'quad', label: 'T = x² + y² (z = 0)' },
      { value: 'saddle', label: 'T = x² − y²' },
      { value: 'bell', label: 'T = e^−(x²+y²+z²) (z = 0)' },
      { value: 'wave', label: 'T = sin x cos y' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 1, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.5, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: [
    { color: COL.e, label: 'Gradient ∇T at the probe P' },
    { color: COL.j, label: 'Gradient arrows on a 5 × 5 grid' },
    { color: COL.aDark, label: 'Contour through P, with its tangent (right angle)' },
    { color: COL.a, label: 'Probe P (dragged)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);
    const F = d.F, G = d.G;

    // Value map of T over the displayed square.
    const n = 24, x0 = -2.5, span = 5, cell = span / n;
    ctx.save();
    ctx.beginPath(); ctx.rect(m.X(-2.5), m.Y(2.5), span * m.sc, span * m.sc); ctx.clip();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const wx = x0 + (i + 0.5) * cell, wy = x0 + (j + 0.5) * cell;
        ctx.fillStyle = heatFill(F.T(wx, wy, 0), G.visMax);
        ctx.fillRect(Math.floor(m.X(x0 + i * cell)), Math.floor(m.Y(x0 + (j + 1) * cell)), Math.ceil(cell * m.sc) + 1, Math.ceil(cell * m.sc) + 1);
      }
    }
    ctx.restore();

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });
    // keep-out boxes: field title, axis tick strips, origin label and bottom headline
    const placed = [
      { x0: 4, x1: 250, y0: 4, y1: 36 },
      { x0: m.X(0) - 36, x1: m.X(0) - 2, y0: 2, y1: 468 },
      { x0: 2, x1: 438, y0: m.Y(0) + 3, y1: m.Y(0) + 21 },
      { x0: m.X(0) - 28, x1: m.X(0) - 4, y0: m.Y(0) + 4, y1: m.Y(0) + 20 },
      { x0: 4, x1: 434, y0: h - 30, y1: h - 2 },
    ];
    let probeTip = [m.X(p.x), m.Y(p.y)];

    // Contours of constant T for every field, then the one contour that passes through P (thick violet).
    const levels = d.key === 'quad' ? [1, 2, 4, 6, 8, 10] : d.key === 'saddle' ? [-4, -2, 2, 4] : d.key === 'bell' ? [0.15, 0.3, 0.5, 0.7, 0.85] : [-0.75, -0.4, 0.4, 0.75];
    for (let i = 0; i < levels.length; i++) drawLevel(ctx, m, (x, y) => F.T(x, y, 0), levels[i], 'rgba(43,58,87,.34)', 1.1, [4, 3]);
    drawLevel(ctx, m, (x, y) => F.T(x, y, 0), d.Tp, COL.aDark, 2.2, []);

    // Gradient arrows on a 5 x 5 subgrid over [-2, 2] x [-2, 2].
    const arrows = [];
    let gmax = 0;
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const gx = i * 0.5, gy = j * 0.5;
        const gv = F.grad(gx, gy, 0), gm = Math.hypot(gv[0], gv[1]);
        arrows.push({ gx, gy, gv, gm });
        if (gm > gmax) gmax = gm;
      }
    }
    const ref = Math.max(gmax, 1e-9);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 440, h); ctx.clip();
    for (let i = 0; i < arrows.length; i++) {
      const a = arrows[i];
      if (a.gm < 1e-9) continue;
      const t = clamp01(a.gm / ref);
      const len = 6 + 14 * t;
      const half = len / (2 * m.sc);
      const ux = a.gv[0] / a.gm, uy = a.gv[1] / a.gm;
      v2(ctx, m, a.gx - ux * half, a.gy - uy * half, a.gx + ux * half, a.gy + uy * half, COL.jDark, { width: 1.2 + 0.8 * t, head: 5, alpha: 0.3 + 0.5 * t });
    }
    if (d.gmag > 1e-9) {
      const ux = d.g[0] / d.gmag, uy = d.g[1] / d.gmag;
      // tangent to the contour at P (perpendicular to ∇T) with a right-angle mark
      const tl = 0.9;
      const tx0 = m.X(p.x + uy * tl), ty0 = m.Y(p.y - ux * tl), tx1 = m.X(p.x - uy * tl), ty1 = m.Y(p.y + ux * tl);
      line(ctx, tx0, ty0, tx1, ty1, { color: COL.aDark, width: 2.2, dash: [6, 4] });
      rightAngle(ctx, m, p.x, p.y, [uy, -ux], [ux, uy], 10, COL.aDark);
      // keep the probe arrow tip inside the scene area so it is never cut off by the clip
      const len = fitArrow(m.X(p.x), m.Y(p.y), ux, -uy, 22 + 56 * clamp01(d.gmag / ref));
      if (len > 12) {
        v2(ctx, m, p.x, p.y, p.x + (ux * len) / m.sc, p.y + (uy * len) / m.sc, COL.e, { width: 3.9, head: 13, glow: 7 });
        probeTip = [m.X(p.x) + ux * len, m.Y(p.y) - uy * len];
      }
    }
    ctx.restore();

    // Probe ring and label: try spots around the point and near the arrow tip, clear of the title and tick strips.
    const ax = m.X(p.x), ay = m.Y(p.y);
    const pc = [
      { x: ax + (p.x > 1.5 ? -12 : 12), y: ay + (p.y > 1.5 ? 17 : -12), al: p.x > 1.5 ? 'right' : 'left' },
      { x: ax + (p.x > 1.5 ? -12 : 12), y: ay + (p.y > 1.5 ? -14 : 16), al: p.x > 1.5 ? 'right' : 'left' },
      { x: ax + (p.x > 1.5 ? 12 : -12), y: ay + (p.y > 1.5 ? 17 : -12), al: p.x > 1.5 ? 'left' : 'right' },
      { x: ax + (p.x > 1.5 ? 12 : -12), y: ay + (p.y > 1.5 ? -14 : 16), al: p.x > 1.5 ? 'left' : 'right' },
      { x: ax, y: ay + 24, al: 'center' }, { x: ax, y: ay - 24, al: 'center' },
      { x: ax + 24, y: ay, al: 'left' }, { x: ax - 24, y: ay, al: 'right' },
      { x: ax + 26, y: ay + 28, al: 'left' }, { x: ax - 26, y: ay + 28, al: 'right' },
      { x: probeTip[0] + 10, y: probeTip[1] - 10, al: 'left' }, { x: probeTip[0] - 10, y: probeTip[1] - 10, al: 'right' },
      { x: probeTip[0] + 10, y: probeTip[1] + 14, al: 'left' }, { x: probeTip[0] - 10, y: probeTip[1] + 14, al: 'right' },
    ];
    placeTag(ctx, 'P', COL.a, 11.5, pc, placed);
    pt2(ctx, m, p.x, p.y, '', COL.a, { ring: 11, r: 4.8 });
    tag(ctx, G.label, 16, 21, COL.eDark, { size: 12.2 });
    if (d.gmag > 1e-9) tag(ctx, '∇T(P) = ' + fvec(d.g, 3) + '   |∇T| = ' + fnum(d.gmag, 4), 14, h - 14, COL.ink, { size: 11.2 });
    else tag(ctx, '∇T(P) = (0, 0, 0): zero gradient, no uphill direction', 14, h - 14, COL.ink, { size: 11.2 });

    const lines = [
      ['Probe P = (x, y, 0)', '(' + fnum(p.x, 2) + ', ' + fnum(p.y, 2) + ', 0)', COL.a],
      ['Scalar value T(P)', fnum(d.Tp, 4), COL.ink2],
      ['Gradient ∇T at P (numeric)', fvec(d.g, 3), COL.e],
      ['Magnitude |∇T|', fnum(d.gmag, 4), COL.e],
      ['Direction of ∇T from +x', d.zero ? '— (zero gradient)' : fnum(d.gdir, 4) + '°', COL.muted],
      ['Analytic gradient', fvec(d.gana, 3), COL.jDark],
      ['|numeric − analytic|', fnum(d.diff, 3), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Gradient at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Background colour maps T: orange positive, blue negative.', 446, 212, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Dashed curves are contours of constant T; the violet', 446, 236, { size: 10.5, color: COL.ink2 });
    note(ctx, 'curve is the specific contour that passes through P.', 446, 254, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Green arrows: ∇T on a 5 × 5 grid. Orange: ∇T at P.', 446, 282, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At P the gradient is perpendicular to the violet tangent', 446, 310, { size: 10.5, color: COL.muted });
    note(ctx, 'of the contour, and it points toward higher T.', 446, 328, { size: 10.5, color: COL.muted });
    note(ctx, 'Drag P to compute the gradient somewhere else.', 446, 356, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Gradient ∇T at P', fvec(d.g, 4), '', COL.e),
      ro('Magnitude |∇T|', fnum(d.gmag, 4), '', COL.e),
      ro('Scalar value T(P)', fnum(d.Tp, 4), '', COL.b),
      ro('Direction of ∇T from +x', d.zero ? '— (zero gradient)' : fnum(d.gdir, 4), d.zero ? '' : '°', COL.muted),
      ro('Analytic gradient', fvec(d.gana, 4), '', COL.jDark),
      ro('|numeric − analytic|', fnum(d.diff, 3), '', COL.muted),
      ro('Components (∇T)_x, (∇T)_y, (∇T)_z', fnum(d.g[0], 4) + ', ' + fnum(d.g[1], 4) + ', ' + fnum(d.g[2], 4), '', COL.e),
    ];
  },
  equations: (p, d) => {
    let third;
    if (d.key === 'quad') {
      third = { tag: 'Quadratic field: T = x² + y² at z = 0', tex: '\\nabla T=(2x,2y,0)=(' + fnum(d.gana[0], 3) + ',' + fnum(d.gana[1], 3) + ',0)' };
    } else if (d.key === 'saddle') {
      third = { tag: 'Saddle field: T = x² − y²', tex: '\\nabla T=(2x,-2y,0)=(' + fnum(d.gana[0], 3) + ',' + fnum(d.gana[1], 3) + ',0)' };
    } else if (d.key === 'bell') {
      third = { tag: 'Bell field at z = 0', tex: '\\nabla T=-2e^{-(x^2+y^2)}(x,y,0)' };
    } else {
      third = { tag: 'Wave field: T = sin x cos y', tex: '\\nabla T=(\\cos x\\cos y,-\\sin x\\sin y,0)' };
    }
    return [
      { tag: 'Gradient in Cartesian coordinates', tex: '\\nabla T=\\partial_xT\\,\\hat{\\mathbf{x}}+\\partial_yT\\,\\hat{\\mathbf{y}}+\\partial_zT\\,\\hat{\\mathbf{z}}' },
      { tag: 'Central-difference estimate (h = 10⁻⁴)', tex: '\\partial_xT\\approx\\frac{T(x+h,y,0)-T(x-h,y,0)}{2h}' },
      third,
      { tag: 'Gradient measured at the probe', tex: '\\nabla T=(' + fnum(d.g[0], 3) + ',' + fnum(d.g[1], 3) + ',0),\\quad |\\nabla T|=' + fnum(d.gmag, 4) },
      { tag: 'Geometric meaning', tex: '\\nabla T\\perp\\text{level curve},\\quad \\Delta T\\approx\\nabla T\\cdot\\Delta\\mathbf{r}' },
    ];
  },
  presets: [
    { label: 'Quadratic field at (1, 0.5): ∇T = (2, 1, 0)', params: { field: 'quad', x: 1, y: 0.5 } },
    { label: 'Quadratic field at (−1, 1): ∇T = (−2, 2, 0)', params: { field: 'quad', x: -1, y: 1 } },
    { label: 'Saddle at (1, 0.5): ∇T = (2, −1, 0)', params: { field: 'saddle', x: 1, y: 0.5 } },
    { label: 'Bell at (0.8, 0.6): gradient climbs toward the peak', params: { field: 'bell', x: 0.8, y: 0.6 } },
    { label: 'Wave at (1.2, 0.8): gradient turns with the wave', params: { field: 'wave', x: 1.2, y: 0.8 } },
  ],
  steps: [
    { title: 'Gradient points toward steepest increase', params: { field: 'quad', x: 1, y: 0.5 }, text: 'In \\(T=x^2+y^2\\) at \\(z=0\\), the heat map is warm away from the origin and white there. At \\(P=(1,0.5)\\) the value is \\(T=1.25\\) and the gradient is \\(\\nabla T=(2,1,0)\\), with magnitude \\(\\sqrt{5}\\approx2.236\\) and direction about \\(26.57^\\circ\\). The thick arrow is perpendicular to the circular level curve \\(x^2+y^2=1.25\\) through P.' },
    { title: 'Compute the quadratic gradient from components', params: { field: 'quad', x: -1, y: 1 }, text: 'For \\(T=x^2+y^2\\) at \\(z=0\\) the analytic gradient is \\(\\nabla T=(2x,2y,0)\\). At \\((-1,1)\\) this gives \\((-2,2,0)\\), with magnitude \\(2\\sqrt{2}\\approx2.828\\) and direction \\(135^\\circ\\) from +x. The numeric readout agrees to about \\(10^{-12}\\) or better; the arrow points up and left, directly away from the minimum at the origin.' },
    { title: 'A saddle: up in x, down in y', params: { field: 'saddle', x: 1, y: 0.5 }, text: 'For \\(T=x^2-y^2\\) the gradient is \\(\\nabla T=(2x,-2y,0)\\). At \\((1,0.5)\\) the scalar value is \\(0.75\\) and \\(\\nabla T=(2,-1,0)\\), with magnitude \\(\\sqrt{5}\\approx2.236\\) and direction about \\(-26.57^\\circ\\). The positive x component climbs out of the valley and the negative y component climbs down the hill; along the line \\(y=x\\) the surface is flat.' },
    { title: 'The bell gradient points toward the peak', params: { field: 'bell', x: 0.8, y: 0.6 }, text: 'At \\((0.8,0.6)\\) we have \\(x^2+y^2=1\\), so \\(T=e^{-1}\\approx0.3679\\). The gradient is \\(-2e^{-1}(0.8,0.6,0)\\approx(-0.5886,-0.4415,0)\\), with magnitude \\(2e^{-1}\\approx0.7358\\) and direction about \\(-143.13^\\circ\\). It points toward the origin, the peak of the bell, and is perpendicular to the dashed circular contour through P.' },
    { title: 'Where the gradient vanishes', params: { field: 'quad', x: 0, y: 0 }, text: 'Move the probe to the origin with \\(T=x^2+y^2\\) selected. Then \\(T(0,0)=0\\), \\(\\nabla T=(0,0,0)\\) and the magnitude is 0, so the direction readout shows a dash. The origin is the minimum of the field, and no uphill arrow exists there. Everywhere else the gradient points radially outward and grows linearly with distance from O.' },
  ],
});
