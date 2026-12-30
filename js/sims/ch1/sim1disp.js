// 1.4 Exploration - position, displacement and distance.
import { COL, bg, text, line } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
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
}

const derive = (p) => {
  const rA = [p.ax, p.ay, 0], rB = [p.bx, p.by, 0];
  const dr = C.vsub(rB, rA);
  const magA = C.vmag(rA), magB = C.vmag(rB), dist = C.vmag(dr);
  const path = magA + magB;
  const gap = Math.max(0, path - dist);
  return { rA, rB, dr, magA, magB, dist, path, gap, same: dist < 1e-12, azero: magA < 1e-12, bzero: magB < 1e-12 };
};

const GRID = { cx: 220, cy: 240, sc: 39 };
const qHalf = (v) => Math.round(v * 2) / 2;
const clampHalf = (v) => Math.max(-5, Math.min(5, qHalf(v)));

/** Nearest of A and B to a canvas point (pixel distance). */
function nearestPoint(S, x, y) {
  const ax = GRID.cx + S.p.ax * GRID.sc, ay = GRID.cy - S.p.ay * GRID.sc;
  const bx = GRID.cx + S.p.bx * GRID.sc, by = GRID.cy - S.p.by * GRID.sc;
  return Math.hypot(x - ax, y - ay) <= Math.hypot(x - bx, y - by) ? 'a' : 'b';
}

/** Move the selected point (A or B) to the pointer position, snapped to 0.5 grid steps. */
function movePoint(S, x, y) {
  if (x > 440) return;                       // pointer over the side panel: leave the points alone
  const key = S._dragPt === 'a' ? ['ax', 'ay'] : ['bx', 'by'];
  const nx = clampHalf((x - GRID.cx) / GRID.sc), ny = clampHalf((GRID.cy - y) / GRID.sc);
  if (S.p[key[0]] !== nx || S.p[key[1]] !== ny) {
    S.p[key[0]] = nx; S.p[key[1]] = ny;
    S.d = derive(S.p);
  }
}

export default defineSim({
  id: 'sim1disp', title: 'Position, displacement and distance', kicker: 'Exploration · §1.4',
  sub: 'A position vector runs from the chosen origin O to a point. The displacement Δr = rB − rA runs from A to B and does not depend on the origin: it is the tip minus the tail. Its length |Δr| is the straight distance between the two points, never longer than the detour A → O → B.',
  hint: 'Drag point A or B on the grid — the point nearest the pointer follows it; the controls fine-tune either point',
  onDown(S, x, y) {
    if (x > 440) return;
    S._dragPt = nearestPoint(S, x, y);
    movePoint(S, x, y);
  },
  onMove(S, x, y) {
    if (!S._dragPt) S._dragPt = nearestPoint(S, x, y);
    movePoint(S, x, y);
  },
  onUp(S) { S._dragPt = null; },
  params: [
    { key: 'ax', label: 'Point <span class="sym">A</span>: x coordinate', min: -5, max: 5, step: 0.5, value: 1, unit: '' },
    { key: 'ay', label: 'Point <span class="sym">A</span>: y coordinate', min: -5, max: 5, step: 0.5, value: 1, unit: '' },
    { key: 'bx', label: 'Point <span class="sym">B</span>: x coordinate', min: -5, max: 5, step: 0.5, value: 4, unit: '' },
    { key: 'by', label: 'Point <span class="sym">B</span>: y coordinate', min: -5, max: 5, step: 0.5, value: 3, unit: '' },
  ],
  drag: { x: 'bx', y: 'by' },
  legend: [
    { color: COL.j, label: 'Position vector rA from O to A' },
    { color: COL.b, label: 'Position vector rB from O to B' },
    { color: COL.e, label: 'Displacement Δr = rB − rA' },
    { color: COL.jDark, label: 'Detour A → O → B has length |r_A| + |r_B|' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(GRID.cx, GRID.cy, GRID.sc);
    axes2(ctx, m, [-5.5, 5.5], [-5.5, 5.5], { step: 1, xLabel: '' });
    // keep-out boxes: axis tick strips, the origin label, the top note strip and the bottom summary strip
    const placed = [
      { x0: m.X(0) - 34, x1: m.X(0) - 2, y0: 2, y1: 468 },
      { x0: 2, x1: 438, y0: m.Y(0) + 3, y1: m.Y(0) + 23 },
      { x0: m.X(0) - 24, x1: m.X(0) - 2, y0: m.Y(0) + 5, y1: m.Y(0) + 21 },
      { x0: 6, x1: 432, y0: h - 28, y1: h - 2 },
    ];
    if (!d.same && d.gap < 1e-9) placed.push({ x0: 4, x1: 184, y0: 396, y1: 444 });

    // Dashed underlays repeat the two position vectors that start at O.
    if (!d.azero) line(ctx, m.X(0), m.Y(0), m.X(d.rA[0]), m.Y(d.rA[1]), { color: COL.j, width: 7, alpha: 0.14, dash: [7, 6] });
    if (!d.bzero) line(ctx, m.X(0), m.Y(0), m.X(d.rB[0]), m.Y(d.rB[1]), { color: COL.b, width: 7, alpha: 0.14, dash: [7, 6] });
    if (!d.bzero) v2(ctx, m, 0, 0, d.rB[0], d.rB[1], COL.b, { width: 3.0, head: 11, glow: 3 });
    if (!d.azero) v2(ctx, m, 0, 0, d.rA[0], d.rA[1], COL.j, { width: 3.0, head: 11, glow: 3 });

    // The displacement starts at A and ends at B, independent of the origin.
    if (!d.same) {
      line(ctx, m.X(d.rA[0]), m.Y(d.rA[1]), m.X(d.rB[0]), m.Y(d.rB[1]), { color: 'rgba(249,115,22,.2)', width: 11 });
      v2(ctx, m, d.rA[0], d.rA[1], d.rB[0], d.rB[1], COL.e, { width: 4.4, head: 14, glow: 7 });
    }

    pt2(ctx, m, 0, 0, 'O', COL.ink2, { dx: -16, dy: 14, r: 3.4 });
    pt2(ctx, m, d.rA[0], d.rA[1], '', COL.j, { r: 4.4 });
    pt2(ctx, m, d.rB[0], d.rB[1], '', COL.b, { r: 4.4 });

    // Length labels on the two legs of the detour A → O → B: try both sides of each leg.
    const legLabel = (rx, ry, len, col) => {
      const L = Math.hypot(rx, ry);
      if (L < 0.4) return;
      const ux = rx / L, uy = ry / L;
      const off = Math.min(0.42, 0.3 + L * 0.05);
      const cands = [];
      for (const side of [1, -1]) {
        for (const along of [1, 0.35, 0.68]) {
          const lx = m.X(rx * 0.5 * along - uy * off * side), ly = m.Y(ry * 0.5 * along + ux * off * side);
          for (const [dx, dy, al] of [[8, 0, 'left'], [-8, 0, 'right'], [0, -17, 'center'], [0, 17, 'center']]) {
            cands.push({ x: lx + dx, y: ly + dy, al });
          }
        }
      }
      placeTag(ctx, '|r| = ' + fnum(len, 3), col, 10.5, cands, placed, { weight: 700 });
    };
    legLabel(d.rA[0], d.rA[1], d.magA, COL.jDark);
    legLabel(d.rB[0], d.rB[1], d.magB, COL.bDark);

    // Δr label at the midpoint of A → B.
    if (!d.same) {
      const mx = (d.rA[0] + d.rB[0]) / 2, my = (d.rA[1] + d.rB[1]) / 2;
      const px = m.X(mx), py = m.Y(my);
      placeTag(ctx, 'Δr', COL.eDark, 12, [
        { x: px + 12, y: py - 14, al: 'left' }, { x: px - 16, y: py - 14, al: 'right' },
        { x: px + 12, y: py + 17, al: 'left' }, { x: px - 16, y: py + 17, al: 'right' },
        { x: px + 12, y: py - 38, al: 'left' }, { x: px - 16, y: py - 38, al: 'right' },
        { x: px + 12, y: py + 40, al: 'left' }, { x: px - 16, y: py + 40, al: 'right' },
      ], placed);
    }
    // Point labels: stay inside the canvas even when a point sits on the left edge.
    const ptTag = (str, wx, wy, col) => {
      const ax = m.X(wx), ay = m.Y(wy);
      const nearR = ax > 380, nearL = ax < 46, nearT = ay < 40, nearD = ay > 428;
      const cands = [
        { x: ax + (nearR ? -12 : 12), y: ay + (nearD ? -12 : 17), al: nearR ? 'right' : 'left' },
        { x: ax + (nearL ? 14 : -14), y: ay + (nearD ? -12 : 17), al: nearL ? 'left' : 'right' },
        { x: ax + (nearR ? -12 : 12), y: ay - 16, al: nearR ? 'right' : 'left' },
        { x: ax + (nearL ? 14 : -14), y: ay - 16, al: nearL ? 'left' : 'right' },
        { x: ax + 12, y: ay + 34, al: 'left' },
        { x: ax - 12, y: ay + 34, al: 'right' },
        { x: ax + 12, y: ay - 34, al: 'left' },
        { x: ax - 12, y: ay - 34, al: 'right' },
        { x: clamp(ax + 26, 20, 418), y: clamp(ay + 28, 30, 440), al: 'center' },
      ];
      void nearT;
      placeTag(ctx, str, col, 11, cands, placed);
    };
    ptTag(d.same ? 'A = B' : 'A', d.rA[0], d.rA[1], COL.jDark);
    if (!d.same) ptTag('B', d.rB[0], d.rB[1], COL.bDark);

    if (d.same) tag(ctx, 'A = B: displacement Δr = 0, distance = 0', 14, h - 14, COL.f, { size: 11.2 });
    else tag(ctx, 'Δr = B − A = ' + fvec(d.dr, 3) + '   |Δr| = ' + fnum(d.dist, 4), 14, h - 14, COL.ink, { size: 11.2 });
    if (!d.same && d.gap < 1e-9) {
      // collinear case: two short lines left of the y-axis tick gutter, above the summary
      tag(ctx, 'A, O, B lie on one line:', 14, h - 52, COL.jDark, { size: 10.5 });
      tag(ctx, 'detour |r_A| + |r_B| = |Δr|', 14, h - 36, COL.jDark, { size: 10.5 });
    }

    const lines = [
      ['Displacement Δr = B − A', fvec(d.dr, 3), COL.eDark],
      ['Distance |Δr|', fnum(d.dist, 4), COL.e],
      ['|r_A| and |r_B|', fnum(d.magA, 3) + ', ' + fnum(d.magB, 3), COL.ink2],
      ['Position vector r_A', fvec(d.rA, 3), COL.j],
      ['Position vector r_B', fvec(d.rB, 3), COL.b],
      ['Path via origin |r_A| + |r_B|', fnum(d.path, 4), COL.muted],
      ['Detour excess (path − distance)', fnum(d.gap, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Points, position vectors and displacement', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'The faint dashed arrows lie along r_A and r_B, both from O.', 446, 210, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Displacement Δr is drawn from A to B: tip minus tail.', 446, 234, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The detour A → O → B is never shorter than going A → B.', 446, 264, { size: 10.5, color: COL.muted });
    note(ctx, 'Drag the point nearest the pointer (A or B);', 446, 288, { size: 10.5, color: COL.muted });
    note(ctx, 'the sliders fine-tune either point.', 446, 305, { size: 10.5, color: COL.muted });
    void text;
  },

  readouts(p, d) {
    return [
      ro('Displacement Δr = B − A', fvec(d.dr, 4), '', COL.e),
      ro('Distance |Δr|', fnum(d.dist, 4), '', COL.e),
      ro('Position lengths |r_A| and |r_B|', fnum(d.magA, 4) + ', ' + fnum(d.magB, 4), '', COL.ink2),
      ro('Position vector r_A', fvec(d.rA, 3), '', COL.j),
      ro('Position vector r_B', fvec(d.rB, 3), '', COL.b),
      ro('Path via origin |r_A| + |r_B|', fnum(d.path, 4), '', COL.muted),
      ro('Detour excess over |Δr|', fnum(d.gap, 4), '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Position vectors from the origin', tex: '\\mathbf{r}_A=(x_A,y_A,0),\\quad \\mathbf{r}_B=(x_B,y_B,0)' },
    { tag: 'Displacement: tip minus tail', tex: '\\Delta\\mathbf{r}=\\mathbf{r}_B-\\mathbf{r}_A=(x_B-x_A,\\,y_B-y_A,0)' },
    { tag: 'Distance between the two points', tex: '|\\Delta\\mathbf{r}|=\\sqrt{(x_B-x_A)^2+(y_B-y_A)^2}' },
    { tag: 'Triangle inequality for the detour via O', tex: '|\\mathbf{r}_A|+|\\mathbf{r}_B|\\ge|\\Delta\\mathbf{r}|' },
    { tag: 'Current numbers', tex: '\\Delta\\mathbf{r}=(' + fnum(d.dr[0], 3) + ',' + fnum(d.dr[1], 3) + ',0),\\quad |\\Delta\\mathbf{r}|=' + fnum(d.dist, 4) },
  ],
  presets: [
    { label: 'Default: A = (1, 1), B = (4, 3) → Δr = (3, 2, 0)', params: { ax: 1, ay: 1, bx: 4, by: 3 } },
    { label: 'A at the origin, B = (3, 4): distance 5', params: { ax: 0, ay: 0, bx: 3, by: 4 } },
    { label: 'B at the origin from A = (2, −3): displacement points back to O', params: { ax: 2, ay: -3, bx: 0, by: 0 } },
    { label: 'B is 3 units right of A: Δr = (3, 0, 0)', params: { ax: 1, ay: 1, bx: 4, by: 1 } },
    { label: 'Long diagonal: A = (−4, −3), B = (2, 4)', params: { ax: -4, ay: -3, bx: 2, by: 4 } },
  ],
  steps: [
    { title: 'Position vectors depend on the origin', params: { ax: 1, ay: 1, bx: 4, by: 3 }, text: 'Apply the default setup: \\(A=(1,1)\\) and \\(B=(4,3)\\). From the origin O, \\(\\mathbf{r}_A=(1,1,0)\\) has length \\(\\sqrt{2}\\approx1.414\\), while \\(\\mathbf{r}_B=(4,3,0)\\) has length 5. These arrows would change if you moved the origin, because a position vector is measured from O; the pair of points alone does not fix them.' },
    { title: 'Subtract components to get displacement', params: { ax: 1, ay: 1, bx: 4, by: 3 }, text: 'Subtract coordinates tip minus tail: \\(\\Delta\\mathbf{r}=\\mathbf{r}_B-\\mathbf{r}_A=(4-1,3-1,0)=(3,2,0)\\). The orange arrow starts at A and ends at B, so it does not depend on where the origin sits. If you drag B to \\((4,1)\\), the y component becomes zero and the displacement is \\((3,0,0)\\).' },
    { title: 'Distance is the length of the displacement', params: { ax: 0, ay: 0, bx: 3, by: 4 }, text: 'Put A at the origin and B at \\((3,4)\\). Now \\(\\mathbf{r}_A=(0,0,0)\\), so \\(\\Delta\\mathbf{r}=\\mathbf{r}_B=(3,4,0)\\) and the distance is \\(\\sqrt{3^2+4^2}=5\\). The path via the origin is \\(0+5=5\\), exactly the direct distance, because A already is the origin and no detour is added.' },
    { title: 'The detour via O is longer', params: { ax: 1, ay: 1, bx: 4, by: 3 }, text: 'For the default points, the detour through O has length \\(|\\mathbf{r}_A|+|\\mathbf{r}_B|=\\sqrt{2}+5\\approx6.414\\), while the straight displacement has length \\(|\\Delta\\mathbf{r}|=\\sqrt{13}\\approx3.606\\). The gap is about 2.809: the direct arrow from A to B is always the shortest route, with equality only when O lies on the segment from A to B.' },
    { title: 'B at the origin reverses the displacement', params: { ax: 2, ay: -3, bx: 0, by: 0 }, text: 'Move B to the origin and keep \\(A=(2,-3)\\). Then \\(\\mathbf{r}_B=(0,0,0)\\) and \\(\\Delta\\mathbf{r}=(-2,3,0)=-\\mathbf{r}_A\\): the displacement points from A back to O and is exactly opposite to the position vector of A. Both lengths equal \\(\\sqrt{13}\\approx3.606\\), so the path via O adds no extra distance.' },
  ],
});
