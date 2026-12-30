// 1.5 Exploration - scalar and vector field lab.
import { COL, bg, text, arrow, circle, line } from '../../core/draw.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, FONT, clamp, W, H } from './_shared.js';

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
  return pick;
}

/** Limit an arrow from (px, py) along (ux, uy) so its tip stays inside the scene area. */
function fitArrow(px, py, ux, uy, len) {
  const X0 = 8, X1 = 433, Y0 = 8, Y1 = 462;
  let t = len;
  if (ux > 1e-9) t = Math.min(t, (X1 - px) / ux); else if (ux < -1e-9) t = Math.min(t, (X0 - px) / ux);
  if (uy > 1e-9) t = Math.min(t, (Y1 - py) / uy); else if (uy < -1e-9) t = Math.min(t, (Y0 - py) / uy);
  return Math.max(0, t);
}

const H_STEP = 1e-3;
const FIELDS = {
  'scalar-quad': {
    kind: 'scalar', label: 'Scalar: T = x² + y²', color: COL.eDark, scale: 12.5, gradScale: 7.1,
    T: (x, y) => x * x + y * y,
    grad: (x, y) => [2 * x, 2 * y, 0],
  },
  'scalar-bell': {
    kind: 'scalar', label: 'Scalar: T = e^−(x²+y²)', color: COL.eDark, scale: 1, gradScale: 0.86,
    T: (x, y) => Math.exp(-(x * x + y * y)),
    grad: (x, y) => { const t = Math.exp(-(x * x + y * y)); return [-2 * x * t, -2 * y * t, 0]; },
  },
  'scalar-wave': {
    kind: 'scalar', label: 'Scalar: T = sin x cos y', color: COL.eDark, scale: 1, gradScale: 1,
    T: (x, y) => Math.sin(x) * Math.cos(y),
    grad: (x, y) => [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y), 0],
  },
  'vector-source': {
    kind: 'vector', label: 'Vector: V = (x, y) (outward)', color: COL.b, scale: 3.6,
    V: (x, y) => [x, y, 0],
  },
  'vector-rot': {
    kind: 'vector', label: 'Vector: V = (−y, x) (rotation)', color: COL.a, scale: 3.6,
    V: (x, y) => [-y, x, 0],
  },
  'vector-shear': {
    kind: 'vector', label: 'Vector: V = (y, 0) (shear)', color: COL.j, scale: 2.5,
    V: (x, y) => [y, 0, 0],
  },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const heatFill = (val, scale) => {
  const a = clamp01(Math.abs(val) / scale);
  if (val > 1e-9) return 'rgba(249, 115, 22, ' + (0.06 + 0.46 * a).toFixed(3) + ')';
  if (val < -1e-9) return 'rgba(37, 99, 235, ' + (0.06 + 0.46 * a).toFixed(3) + ')';
  return 'rgba(255, 255, 255, 0.55)';
};
const dirStr = (mag, ang, zeroText) => (mag > 1e-9 ? fnum(ang, 4) : zeroText);

/** Marching-squares segments of the level curve f(x, y) = level on [x0, x1] × [y0, y1]. */
function contourSegs(f, level, x0, x1, y0, y1, n) {
  const segs = [];
  const dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  const at = (i, j) => f(x0 + i * dx, y0 + j * dy) - level;
  const lerp = (va, vb, ax, ay, bx, by) => { const t = va / (va - vb); return [ax + (bx - ax) * t, ay + (by - ay) * t]; };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const xa = x0 + i * dx, xb = xa + dx, ya = y0 + j * dy, yb = ya + dy;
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

/** Draw one contour of f on the displayed square through the world → pixel mapper m. */
function drawLevel(ctx, m, f, level, color, width, dash) {
  const segs = contourSegs(f, level, -2.5, 2.5, -2.5, 2.5, 44);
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
  const key = FIELDS[p.field] ? p.field : 'scalar-quad';
  const M = FIELDS[key];
  const x = p.x, y = p.y;
  const base = { key, M, kind: M.kind, x, y, color: M.color };
  if (M.kind === 'scalar') {
    const value = M.T(x, y);
    const g = [
      (M.T(x + H_STEP, y) - M.T(x - H_STEP, y)) / (2 * H_STEP),
      (M.T(x, y + H_STEP) - M.T(x, y - H_STEP)) / (2 * H_STEP),
      0,
    ];
    const gmag = Math.hypot(g[0], g[1]);
    const gana = M.grad(x, y);
    return { ...base, value, g, gmag, gana, gdir: gmag > 1e-9 ? Math.atan2(g[1], g[0]) * 180 / Math.PI : NaN, zeroVal: M.T(0, 0) };
  }
  const vec = M.V(x, y);
  const mag = Math.hypot(vec[0], vec[1]);
  const zvec = M.V(0, 0);
  const zmag = Math.hypot(zvec[0], zvec[1]);
  return { ...base, value: mag, vec, mag, vdir: mag > 1e-9 ? Math.atan2(vec[1], vec[0]) * 180 / Math.PI : NaN, zeroVec: zvec, zeroMag: zmag };
};

export default defineSim({
  id: 'sim1fields', title: 'Scalar and vector field lab', kicker: 'Exploration · §1.5',
  sub: 'A scalar field assigns one number T(x, y) to every point; its gradient ∇T points toward the steepest increase. A vector field assigns an arrow V(x, y) to every point, with its own magnitude and direction. Switch fields and drag the probe P to read the field and its local behaviour.',
  hint: 'Drag the probe P; switch between scalar and vector fields with the field buttons',
  params: [
    { key: 'field', type: 'seg', label: 'Field', value: 'scalar-quad', options: [
      { value: 'scalar-quad', label: 'Scalar: T = x² + y²' },
      { value: 'scalar-bell', label: 'Scalar: T = e^−(x²+y²)' },
      { value: 'scalar-wave', label: 'Scalar: T = sin x cos y' },
      { value: 'vector-source', label: 'Vector: V = (x, y) (outward)' },
      { value: 'vector-rot', label: 'Vector: V = (−y, x) (rotation)' },
      { value: 'vector-shear', label: 'Vector: V = (y, 0) (shear)' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2.5, max: 2.5, step: 0.1, value: 1, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2.5, max: 2.5, step: 0.1, value: 0.5, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: (P, d) => (d && d.kind === 'vector'
    ? [
        { color: d.M.color, label: 'Grid arrows: V sampled on an 11 × 11 grid' },
        { color: COL.e, label: 'Field vector V(P) at the probe' },
        { color: COL.a, label: 'Probe P (dragged)' },
        { color: 'rgba(124,58,237,.6)', label: 'Dashed guides: probe coordinates in metres' },
      ]
    : [
        { color: 'rgba(249,115,22,.55)', label: 'Warm cells: T > 0 (deeper = larger |T|)' },
        { color: 'rgba(37,99,235,.55)', label: 'Blue cells: T < 0' },
        { color: 'rgba(43,58,87,.55)', label: 'Dashed curves: contours of constant T' },
        { color: COL.jDark, label: 'Small arrows: gradient ∇T on a 9 × 9 grid' },
        { color: COL.e, label: 'Gradient ∇T(P) at the probe' },
        { color: COL.a, label: 'Probe P (dragged); violet dashes: level tangent' },
      ]),
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);
    const M = d.M;

    // Scalar fields get a warm/cool value map behind the axes.
    if (d.kind === 'scalar') {
      const n = 24, x0 = -2.5, span = 5, cell = span / n;
      ctx.save();
      ctx.beginPath(); ctx.rect(m.X(-2.5), m.Y(2.5), span * m.sc, span * m.sc); ctx.clip();
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const wx = x0 + (i + 0.5) * cell, wy = x0 + (j + 0.5) * cell;
          ctx.fillStyle = heatFill(M.T(wx, wy), M.scale);
          ctx.fillRect(Math.floor(m.X(x0 + i * cell)), Math.floor(m.Y(x0 + (j + 1) * cell)), Math.ceil(cell * m.sc) + 1, Math.ceil(cell * m.sc) + 1);
        }
      }
      ctx.restore();
    }

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });
    // keep-out boxes: field title, y- and x-axis tick strips, origin label and bottom headline
    const placed = [
      { x0: 4, x1: 224, y0: 4, y1: 36 },
      { x0: m.X(0) - 36, x1: m.X(0) - 2, y0: 2, y1: 468 },
      { x0: 2, x1: 438, y0: m.Y(0) + 3, y1: m.Y(0) + 21 },
      { x0: m.X(0) - 28, x1: m.X(0) - 4, y0: m.Y(0) + 4, y1: m.Y(0) + 20 },
      { x0: 4, x1: 434, y0: h - 30, y1: h - 2 },
    ];
    let probeTip = [m.X(p.x), m.Y(p.y)];

    // Contours of constant T for every scalar field (marching squares on a fine grid).
    if (d.kind === 'scalar') {
      const lv = d.key === 'scalar-quad' ? [1, 2, 4, 6, 8, 10] : d.key === 'scalar-bell' ? [0.15, 0.3, 0.5, 0.7, 0.85] : [-0.75, -0.4, 0.4, 0.75];
      for (let i = 0; i < lv.length; i++) drawLevel(ctx, m, (x, y) => M.T(x, y), lv[i], 'rgba(43,58,87,.34)', 1.1, [4, 3]);
    }

    // Coordinate guides from the probe P to the axes.
    line(ctx, m.X(p.x), m.Y(p.y), m.X(p.x), m.Y(0), { color: COL.a, width: 1.3, dash: [5, 4], alpha: 0.7 });
    line(ctx, m.X(p.x), m.Y(p.y), m.X(0), m.Y(p.y), { color: COL.a, width: 1.3, dash: [5, 4], alpha: 0.7 });

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 440, h); ctx.clip();

    if (d.kind === 'vector') {
      // 11 x 11 arrow grid of the vector field.
      for (let i = 0; i <= 10; i++) {
        for (let j = 0; j <= 10; j++) {
          const gx = -2.5 + i * 0.5, gy = -2.5 + j * 0.5;
          const v = M.V(gx, gy), mag = Math.hypot(v[0], v[1]);
          if (mag < 1e-9) continue;
          const t = clamp01(mag / M.scale);
          const len = 7 + 17 * t;
          const half = len / (2 * m.sc);
          const ux = v[0] / mag, uy = v[1] / mag;
          v2(ctx, m, gx - ux * half, gy - uy * half, gx + ux * half, gy + uy * half, M.color, { width: 1.3 + 1.0 * t, head: 5 + 2 * t, alpha: 0.28 + 0.55 * t });
        }
      }
      if (d.mag > 1e-9) {
        const ux = d.vec[0] / d.mag, uy = -d.vec[1] / d.mag;
        const len = fitArrow(m.X(p.x), m.Y(p.y), ux, uy, 22 + 56 * clamp01(d.mag / M.scale));
        if (len > 12) {
          v2(ctx, m, p.x, p.y, p.x + (ux * len) / m.sc, p.y - (uy * len) / m.sc, COL.e, { width: 3.8, head: 12, glow: 6 });
          probeTip = [m.X(p.x) + ux * len, m.Y(p.y) + uy * len];
        }
      }
    } else {
      // 9 x 9 gradient arrows, then the gradient at the probe.
      for (let i = -4; i <= 4; i++) {
        for (let j = -4; j <= 4; j++) {
          const gx = i * 0.5, gy = j * 0.5;
          const g = M.grad(gx, gy), gm = Math.hypot(g[0], g[1]);
          if (gm < 1e-9) continue;
          const t = clamp01(gm / M.gradScale);
          const len = 6 + 14 * t;
          const half = len / (2 * m.sc);
          const ux = g[0] / gm, uy = g[1] / gm;
          v2(ctx, m, gx - ux * half, gy - uy * half, gx + ux * half, gy + uy * half, COL.jDark, { width: 1.2 + 0.8 * t, head: 5, alpha: 0.3 + 0.5 * t });
        }
      }
      if (d.gmag > 1e-9) {
        const ux = d.g[0] / d.gmag, uy = d.g[1] / d.gmag;
        // level-curve tangent at P: perpendicular to the gradient
        const tl = 0.85;
        line(ctx, m.X(p.x + uy * tl), m.Y(p.y - ux * tl), m.X(p.x - uy * tl), m.Y(p.y + ux * tl), { color: COL.aDark, width: 2, dash: [6, 4], alpha: 0.9 });
        const len = fitArrow(m.X(p.x), m.Y(p.y), ux, -uy, 22 + 56 * clamp01(d.gmag / M.gradScale));
        if (len > 12) {
          v2(ctx, m, p.x, p.y, p.x + (ux * len) / m.sc, p.y + (uy * len) / m.sc, COL.e, { width: 3.8, head: 12, glow: 6 });
          probeTip = [m.X(p.x) + ux * len, m.Y(p.y) - uy * len];
        }
      }
    }
    ctx.restore();

    // Read the probe coordinates off the axes (metres); tags pick the first clear spot.
    const ax = m.X(p.x), ay = m.Y(p.y);
    const xStr = 'x = ' + fnum(p.x, 2) + ' m', yStr = 'y = ' + fnum(p.y, 2) + ' m';
    placeTag(ctx, xStr, COL.aDark, 10, [
      { x: ax, y: m.Y(0) + 33, al: 'center' }, { x: ax, y: m.Y(0) + 54, al: 'center' },
      { x: ax - 26, y: m.Y(0) + 33, al: 'center' }, { x: ax + 26, y: m.Y(0) + 33, al: 'center' },
      { x: clamp(ax, 70, 390), y: m.Y(0) - m.sc * 0.75, al: 'center' }, { x: clamp(ax, 70, 390), y: m.Y(0) + 84, al: 'center' },
      { x: 70, y: m.Y(0) + 33, al: 'left' }, { x: 400, y: m.Y(0) + 33, al: 'right' },
    ], placed);
    const yc = clamp(ay, 44, 436);
    placeTag(ctx, yStr, COL.aDark, 10, [
      { x: m.X(0) - 31, y: yc, al: 'right' }, { x: m.X(0) - 31, y: yc - 18, al: 'right' }, { x: m.X(0) - 31, y: yc + 18, al: 'right' },
      { x: m.X(0) - 31, y: yc - 36, al: 'right' }, { x: m.X(0) - 31, y: yc + 36, al: 'right' },
      { x: m.X(0) + 31, y: yc, al: 'left' }, { x: m.X(0) + 31, y: yc - 18, al: 'left' }, { x: m.X(0) + 31, y: yc + 18, al: 'left' },
      { x: m.X(0) + 31, y: yc - 36, al: 'left' }, { x: m.X(0) + 31, y: yc + 36, al: 'left' },
    ], placed);
    // Probe ring and label: try spots around the point and near the arrow tip, clear of the axis tags.
    const pc = [
      { x: ax + (p.x > 1.8 ? -12 : 12), y: ay + (p.y > 1.8 ? 16 : -12), al: p.x > 1.8 ? 'right' : 'left' },
      { x: ax + (p.x > 1.8 ? -12 : 12), y: ay + (p.y > 1.8 ? -14 : 15), al: p.x > 1.8 ? 'right' : 'left' },
      { x: ax + (p.x > 1.8 ? 12 : -12), y: ay + (p.y > 1.8 ? 16 : -12), al: p.x > 1.8 ? 'left' : 'right' },
      { x: ax + (p.x > 1.8 ? 12 : -12), y: ay + (p.y > 1.8 ? -14 : 15), al: p.x > 1.8 ? 'left' : 'right' },
      { x: ax, y: ay + 25, al: 'center' }, { x: ax, y: ay - 25, al: 'center' },
      { x: ax + 25, y: ay, al: 'left' }, { x: ax - 25, y: ay, al: 'right' },
      { x: probeTip[0] + 10, y: probeTip[1] - 10, al: 'left' }, { x: probeTip[0] - 10, y: probeTip[1] - 10, al: 'right' },
    ];
    placeTag(ctx, 'P', COL.a, 11.5, pc, placed);
    pt2(ctx, m, p.x, p.y, '', COL.a, { ring: 11, r: 4.8 });
    tag(ctx, M.label, 16, 21, M.color, { size: 12.2 });

    if (d.kind === 'scalar') {
      if (d.gmag > 1e-9) tag(ctx, 'T(P) = ' + fnum(d.value, 4) + '   ∇T = ' + fvec(d.g, 3), 14, h - 14, COL.ink, { size: 11.2 });
      else tag(ctx, 'T(P) = ' + fnum(d.value, 4) + '   ∇T = (0, 0, 0): no uphill direction', 14, h - 14, COL.ink, { size: 11.2 });
    } else if (d.mag > 1e-9) {
      tag(ctx, 'V(P) = ' + fvec(d.vec, 3) + '   |V| = ' + fnum(d.mag, 4), 14, h - 14, COL.ink, { size: 11.2 });
    } else {
      tag(ctx, 'V(P) = (0, 0, 0): zero vector at P, direction undefined', 14, h - 14, COL.ink, { size: 11.2 });
    }

    let lines;
    if (d.kind === 'scalar') {
      lines = [
        ['Probe P = (x, y)', '(' + fnum(p.x, 2) + ', ' + fnum(p.y, 2) + ') m', COL.a],
        ['Value T(P)', fnum(d.value, 4), COL.eDark],
        ['Gradient ∇T at P', fvec(d.g, 3), COL.e],
        ['Magnitude |∇T|', fnum(d.gmag, 4), COL.e],
        ['Direction of ∇T from +x', d.gmag > 1e-9 ? fnum(d.gdir, 4) + '°' : '— (flat point)', COL.muted],
        ['Value at origin T(0, 0)', fnum(d.zeroVal, 4), COL.muted],
        ['Field kind', 'Scalar field', COL.ink2],
      ];
    } else {
      lines = [
        ['Probe P = (x, y)', '(' + fnum(p.x, 2) + ', ' + fnum(p.y, 2) + ') m', COL.a],
        ['Vector V(P)', fvec(d.vec, 3), COL.e],
        ['Magnitude |V(P)|', fnum(d.mag, 4), COL.e],
        ['Direction of V(P) from +x', d.mag > 1e-9 ? fnum(d.vdir, 4) + '°' : '— (zero vector)', COL.muted],
        ['Vector at origin V(0, 0)', fvec(d.zeroVec, 3), COL.muted],
        ['Magnitude at origin', fnum(d.zeroMag, 4), COL.muted],
        ['Field kind', 'Vector field', COL.ink2],
      ];
    }
    infoPanel(ctx, 446, 22, 300, 'Field value at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    if (d.kind === 'scalar') {
      note(ctx, 'Warm cells: T > 0; blue cells: T < 0; white: near 0.', 446, 212, { size: 10.5, color: COL.ink2 });
      note(ctx, 'Dashed curves join points with the same value of T.', 446, 236, { size: 10.5, color: COL.ink2 });
      note(ctx, 'Green arrows: ∇T on the grid; orange: ∇T at P.', 446, 260, { size: 10.5, color: COL.ink2 });
      note(ctx, 'At P the orange gradient is perpendicular to the', 446, 288, { size: 10.5, color: COL.muted });
      note(ctx, 'violet tangent of the contour, and points uphill.', 446, 306, { size: 10.5, color: COL.muted });
      note(ctx, 'Dashed guides drop from P to the axes, in metres.', 446, 334, { size: 10.5, color: COL.muted });
    } else {
      note(ctx, 'Small arrows show V on an 11 × 11 grid inside the axes.', 446, 212, { size: 10.5, color: COL.ink2 });
      note(ctx, 'Longer, darker arrows mark larger magnitudes |V|.', 446, 236, { size: 10.5, color: COL.ink2 });
      note(ctx, 'The thick orange arrow is the field vector V at P.', 446, 266, { size: 10.5, color: COL.ink2 });
      note(ctx, 'Dashed violet guides drop from P to the axes so you', 446, 292, { size: 10.5, color: COL.muted });
      note(ctx, 'can read its coordinates in metres.', 446, 310, { size: 10.5, color: COL.muted });
      note(ctx, 'Drag P to compare vectors at different points.', 446, 338, { size: 10.5, color: COL.muted });
    }
    void arrow;
  },
  readouts(p, d) {
    if (d.kind === 'scalar') {
      return [
        ro('Field', d.M.label, '', d.color),
        ro('Value at P, T(P)', fnum(d.value, 4), '', COL.eDark),
        ro('Gradient direction at P', dirStr(d.gmag, d.gdir, '— (flat point)'), d.gmag > 1e-9 ? '°' : '', COL.e),
        ro('Gradient ∇T at P', fvec(d.g, 4), '', COL.e),
        ro('Gradient magnitude |∇T|', fnum(d.gmag, 4), '', COL.e),
        ro('Value at origin T(0, 0)', fnum(d.zeroVal, 4), '', COL.muted),
        ro('Probe position (x, y)', '(' + fnum(p.x, 3) + ', ' + fnum(p.y, 3) + ')', 'm', COL.a),
      ];
    }
    return [
      ro('Field', d.M.label, '', d.color),
      ro('Vector at P, V(P)', fvec(d.vec, 4), '', COL.e),
      ro('Magnitude |V(P)|', fnum(d.mag, 4), '', COL.e),
      ro('Direction of V(P) from +x', dirStr(d.mag, d.vdir, '— (zero vector)'), d.mag > 1e-9 ? '°' : '', COL.muted),
      ro('Components (V_x, V_y, V_z)', fvec(d.vec, 3), '', COL.muted),
      ro('Magnitude at origin |V(0, 0)|', fnum(d.zeroMag, 4), '', COL.muted),
      ro('Probe position (x, y)', '(' + fnum(p.x, 3) + ', ' + fnum(p.y, 3) + ')', 'm', COL.a),
    ];
  },
  equations: (p, d) => {
    if (d.kind === 'scalar') {
      return [
        { tag: 'Scalar field: one number at each point', tex: 'T=T(x,y),\\qquad T(P)=' + fnum(d.value, 4) },
        { tag: 'Gradient in the plane z = 0', tex: '\\nabla T=\\frac{\\partial T}{\\partial x}\\hat{\\mathbf{x}}+\\frac{\\partial T}{\\partial y}\\hat{\\mathbf{y}}' },
        { tag: 'Central difference with h = 10⁻³', tex: '\\partial_xT\\approx\\frac{T(x+h,y)-T(x-h,y)}{2h}' },
        { tag: 'Gradient measured at the probe', tex: '\\nabla T=(' + fnum(d.g[0], 3) + ',' + fnum(d.g[1], 3) + ',0),\\quad |\\nabla T|=' + fnum(d.gmag, 4) },
        { tag: 'Direction of steepest increase', tex: '\\theta_{\\nabla T}=' + (d.gmag > 1e-9 ? fnum(d.gdir, 4) + '^\\circ' : '\\text{undefined}') + ',\\quad \\nabla T\\perp\\{\\text{level curve}\\}' },
      ];
    }
    return [
      { tag: 'Vector field: an arrow at each point (slice z = 0)', tex: '\\mathbf{V}(x,y,0)=(' + fnum(d.vec[0], 3) + ',' + fnum(d.vec[1], 3) + ',0)' },
      { tag: 'Magnitude in the xy-plane', tex: '|\\mathbf{V}|=\\sqrt{V_x^2+V_y^2}=' + fnum(d.mag, 4) },
      { tag: 'Direction angle measured from +x', tex: '\\theta=\\text{atan2}(V_y,V_x)=' + (d.mag > 1e-9 ? fnum(d.vdir, 4) + '^\\circ' : '\\text{undefined}') },
      { tag: 'Magnitude at the origin for comparison', tex: '|\\mathbf{V}(0,0,0)|=' + fnum(d.zeroMag, 4) + ',\\quad |\\mathbf{V}(P)|=' + fnum(d.mag, 4) },
      { tag: 'The field pattern changes from point to point', tex: '\\mathbf{V}=\\mathbf{V}(x,y,0)\\ \\text{is a vector field}' },
    ];
  },
  presets: [
    { label: 'Quadratic scalar field at P = (1, 0.5)', params: { field: 'scalar-quad', x: 1, y: 0.5 } },
    { label: 'Bell scalar field at P = (0.7, 0.7)', params: { field: 'scalar-bell', x: 0.7, y: 0.7 } },
    { label: 'Wave scalar field at P = (1.2, 0.8)', params: { field: 'scalar-wave', x: 1.2, y: 0.8 } },
    { label: 'Outward vector field at P = (1, 1)', params: { field: 'vector-source', x: 1, y: 1 } },
    { label: 'Rotating vector field at P = (1, 0.5)', params: { field: 'vector-rot', x: 1, y: 0.5 } },
  ],
  steps: [
    { title: 'Read the value and gradient of a scalar field', params: { field: 'scalar-quad', x: 1, y: 0.5 }, text: 'In the quadratic field \\(T=x^2+y^2\\), the warm colour grows away from the origin, where \\(T(0,0)=0\\). At \\(P=(1,0.5)\\) the value is \\(T=1^2+0.5^2=1.25\\). The gradient there is \\(\\nabla T=(2,1,0)\\) with magnitude \\(\\sqrt{5}\\approx2.236\\) and direction about \\(26.57^\\circ\\); the thick arrow climbs straight out from the origin.' },
    { title: 'Probe the bell-shaped scalar field', params: { field: 'scalar-bell', x: 0.7, y: 0.7 }, text: 'Switch to \\(T=e^{-(x^2+y^2)}\\). At \\(P=(0.7,0.7)\\) the value is \\(e^{-0.98}\\approx0.3753\\), and the gradient is about \\((-0.5254,-0.5254,0)\\) with magnitude 0.7431 and direction \\(-135^\\circ\\). It points toward the origin, the peak of the bell, perpendicular to the dashed circular contour through P.' },
    { title: 'Read magnitude and direction of a vector field', params: { field: 'vector-source', x: 1, y: 1 }, text: 'Now the arrows belong to the vector field \\(\\mathbf{V}=(x,y,0)\\). At \\(P=(1,1)\\) the field vector is \\(\\mathbf{V}(P)=(1,1,0)\\), with magnitude \\(\\sqrt{2}\\approx1.414\\) and direction \\(45^\\circ\\) from the +x axis. At the origin the field is the zero vector, so the arrows grow outward as you move away from O.' },
    { title: 'Compare gradient arrows with vector arrows', params: { field: 'scalar-wave', x: 1.2, y: 0.8 }, text: 'In the wave field \\(T=\\sin x\\cos y\\), the probe at \\((1.2,0.8)\\) gives \\(T\\approx0.6494\\). Its gradient \\(\\nabla T\\approx(0.2525,-0.6686,0)\\) has magnitude 0.7147 and direction about \\(-69.31^\\circ\\). The green arrows show this uphill direction at each point, perpendicular to the wave crests; a vector field instead assigns its own arrow to every point.' },
    { title: 'Rotation versus shear', params: { field: 'vector-shear', x: 1, y: 0.5 }, text: 'In the shear field \\(\\mathbf{V}=(y,0,0)\\) at \\((1,0.5)\\) the vector is \\((0.5,0,0)\\), with magnitude 0.5 and direction \\(0^\\circ\\); all arrows are horizontal and vanish on the x-axis. Compare the rotation field at the same point: \\(\\mathbf{V}=(-0.5,1,0)\\), magnitude about 1.118 and direction \\(116.57^\\circ\\). Rotation turns around O, while shear slides parallel to the x-axis.' },
  ],
});
