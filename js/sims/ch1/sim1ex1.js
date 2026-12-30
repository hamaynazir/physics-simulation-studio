// 1.3 Worked example - angle between two face diagonals of a cube.
import { COL, bg, dot } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, path3, face3, dot3, sceneTitle, defaultOrbit, clamp, FONT } from './_shared.js';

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

const deg2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '—');

const derive = (p) => {
  const a = p.a;
  let u, v, u0, v0;
  if (p.pair === 'sameface') {
    u = [a, a, 0]; u0 = [0, 0, 0];
    v = [a, -a, 0]; v0 = [0, a, 0];
  } else if (p.pair === 'parallel') {
    u = [a, a, 0]; u0 = [0, 0, 0];
    v = [a, a, 0]; v0 = [0, 0, a];
  } else {
    u = [a, a, 0]; u0 = [0, 0, 0];
    v = [0, a, a]; v0 = [0, 0, 0];
  }
  const lu = C.vmag(u), lv = C.vmag(v);
  const dotp = C.vdot(u, v);
  const cosRaw = dotp / (lu * lv);
  // pin round-off at parallel (cos = 1) and opposite (cos = -1) so the angle is exact
  const cos = Math.abs(1 - Math.abs(cosRaw)) < 1e-12 ? Math.sign(cosRaw) : cosRaw;
  const theta = (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
  return { a, pair: p.pair, u, v, u0, v0, lu, lv, dotp, cos, theta, diag: a * Math.SQRT2 };
};

export default defineSim({
  id: 'sim1ex1', title: 'Worked example: angle between face diagonals of a cube', kicker: 'Worked example · §1.3',
  sub: 'Two face diagonals of a cube are each a√2 long. Drawn from a shared corner on adjacent faces, u = (a, a, 0) and v = (0, a, a), the dot product is a² and cos θ = a²/(a√2 · a√2) = 1/2, so θ = 60°. The same two lengths on one face give 90°; parallel diagonals on opposite faces give 0°. The side a cancels every time.',
  hint: 'Drag to rotate the cube, scroll to zoom, double-click to reset; switch the pair of diagonals and the side a with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'pair', type: 'seg', label: 'Pair of face diagonals', value: 'adjacent', options: [
      { value: 'adjacent', label: 'Adjacent faces (from a shared corner)' },
      { value: 'sameface', label: 'Same face (crossing diagonals)' },
      { value: 'parallel', label: 'Opposite faces (parallel diagonals)' },
    ] },
    { key: 'a', label: 'Cube side <span class="sym">a</span>', min: 1, max: 3, step: 0.5, value: 2, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'Diagonal u (arrow along its direction)' },
    { color: COL.e, label: 'Diagonal v (arrow along its direction)' },
    { color: '#c3cfe2', label: 'Cube edges (side a)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const a = d.a;
    const pr = projector(S.orbit, 202, 250, 62);
    // keep-out boxes: panel, scene title and the bottom headline
    const placed = [{ x0: 440, x1: 760, y0: 0, y1: 470 }, { x0: 4, x1: 440, y0: 2, y1: 36 }, { x0: 4, x1: 440, y0: h - 32, y1: h - 2 }];
    const F = (i, j, k) => [(i - 0.5) * a, (j - 0.5) * a, (k - 0.5) * a];
    // faint highlight of the faces that carry the chosen diagonals
    if (d.pair === 'adjacent') {
      face3(ctx, pr, [F(0, 0, 0), F(1, 0, 0), F(1, 1, 0), F(0, 1, 0)], 'rgba(37,99,235,.08)');
      face3(ctx, pr, [F(0, 0, 1), F(0, 1, 1), F(0, 1, 0), F(0, 0, 0)], 'rgba(249,115,22,.10)');
    } else if (d.pair === 'sameface') {
      face3(ctx, pr, [F(0, 0, 0), F(1, 0, 0), F(1, 1, 0), F(0, 1, 0)], 'rgba(124,58,237,.08)');
    } else {
      face3(ctx, pr, [F(0, 0, 0), F(1, 0, 0), F(1, 1, 0), F(0, 1, 0)], 'rgba(37,99,235,.08)');
      face3(ctx, pr, [F(0, 0, 1), F(1, 0, 1), F(1, 1, 1), F(0, 1, 1)], 'rgba(249,115,22,.10)');
    }
    // the 12 cube edges
    for (let i = 0; i <= 1; i++) {
      for (let j = 0; j <= 1; j++) {
        for (let k = 0; k <= 1; k++) {
          if (i === 0) line3(ctx, pr, F(0, j, k), F(1, j, k), { color: '#c3cfe2', width: 1.7 });
          if (j === 0) line3(ctx, pr, F(i, 0, k), F(i, 1, k), { color: '#c3cfe2', width: 1.7 });
          if (k === 0) line3(ctx, pr, F(i, j, 0), F(i, j, 1), { color: '#c3cfe2', width: 1.7 });
        }
      }
    }
    // the two face diagonals as thick arrows from their real starting corners
    const C3 = (q) => [q[0] - a / 2, q[1] - a / 2, q[2] - a / 2];
    const uA = C3(d.u0), uB = C3(C.vadd(d.u0, d.u));
    const vA = C3(d.v0), vB = C3(C.vadd(d.v0, d.v));
    line3(ctx, pr, uA, uB, { color: 'rgba(37,99,235,.16)', width: 10 });
    line3(ctx, pr, vA, vB, { color: 'rgba(249,115,22,.18)', width: 10 });
    arrow3(ctx, pr, uA, uB, { color: COL.b, width: 3.4, head: 12 });
    arrow3(ctx, pr, vA, vB, { color: COL.e, width: 3.4, head: 12 });
    dot3(ctx, pr, uA, COL.b, 3.8);
    dot3(ctx, pr, vA, COL.e, 3.8);
    // right-angle marker where the same-face diagonals cross
    if (d.pair === 'sameface') {
      const cpt = C3([a / 2, a / 2, 0]);
      const e1 = C.vunit(d.u), e2 = C.vunit(d.v);
      const s = 0.16 * a;
      const m1 = C.vadd(cpt, C.vscale(e1, s));
      const m2 = C.vadd(cpt, C.vscale(C.vadd(e1, e2), s));
      const m3 = C.vadd(cpt, C.vscale(e2, s));
      path3(ctx, pr, [m1, m2, m3], { color: COL.aDark, width: 1.8 });
      const cm = pr.p(cpt);
      dot(ctx, cm[0], cm[1], 3.2, COL.aDark, { ring: '#ffffff', ringW: 1.4 });
    }
    // Angle cue drawn where the angle actually sits.
    if (d.pair === 'adjacent') {
      const centre = uA;
      const e1 = C.vunit(d.u), e2 = C.vunit(d.v);
      const R = 0.62 * a;
      const c12 = Math.max(-1, Math.min(1, C.vdot(e1, e2)));
      const th = Math.acos(c12);
      const ppRaw = C.vsub(e2, C.vscale(e1, c12));
      const ppl = C.vmag(ppRaw);
      if (ppl > 1e-9) {
        const pp = C.vscale(ppRaw, 1 / ppl);
        const pts = [];
        for (let k = 0; k <= 24; k++) {
          const t = (k / 24) * th, ct = Math.cos(t), st = Math.sin(t);
          pts.push(C.vadd(centre, C.vadd(C.vscale(e1, R * ct), C.vscale(pp, R * st))));
        }
        path3(ctx, pr, pts, { color: COL.aDark, width: 2.4, alpha: 0.95 });
        const tm = th / 2, ct = Math.cos(tm), st = Math.sin(tm);
        const thCands = [];
        for (const mult of [1.28, 1.6, 1.95, 2.3]) {
          const lp = pr.p(C.vadd(centre, C.vadd(C.vscale(e1, R * mult * ct), C.vscale(pp, R * mult * st))));
          for (const [dx, dy, al] of [[8, 2, 'left'], [-8, 2, 'right'], [8, -16, 'left'], [-8, -16, 'right'], [8, 18, 'left'], [-8, 18, 'right']]) thCands.push({ x: lp[0] + dx, y: lp[1] + dy, al });
        }
        placeTag(ctx, 'θ = ' + deg2(d.theta) + '°', COL.aDark, 11.5, thCands, placed);
      }
      dot3(ctx, pr, centre, COL.aDark, 5);
    } else if (d.pair === 'parallel') {
      // The same vector shifted to the opposite face: dashed connector between the two start corners.
      line3(ctx, pr, uA, vA, { color: COL.aDark, width: 1.6, dash: [5, 4], alpha: 0.85 });
      const pmid = pr.p(C.vscale(C.vadd(uA, vA), 0.5));
      placeTag(ctx, 'shifted by a', COL.aDark, 10.5, [
        { x: pmid[0] + 8, y: pmid[1] + 12, al: 'left' }, { x: pmid[0] - 8, y: pmid[1] + 12, al: 'right' },
        { x: pmid[0] + 8, y: pmid[1] - 14, al: 'left' }, { x: pmid[0] - 8, y: pmid[1] - 14, al: 'right' },
        { x: pmid[0] + 8, y: pmid[1] + 34, al: 'left' }, { x: pmid[0] - 8, y: pmid[1] + 34, al: 'right' },
      ], placed);
    }
    // labels at the tips first, then the angle cue at the face centre
    const pu = pr.p(uB), pv = pr.p(vB);
    placeTag(ctx, 'u', COL.b, 13, [
      { x: pu[0] + (pu[0] > 330 ? -10 : 11), y: pu[1] + (pu[0] > 330 ? -12 : -10), al: pu[0] > 330 ? 'right' : 'left' },
      { x: pu[0] + (pu[0] > 330 ? -10 : 11), y: pu[1] + (pu[0] > 330 ? 14 : 16), al: pu[0] > 330 ? 'right' : 'left' },
      { x: pu[0] + (pu[0] > 330 ? -10 : 11), y: pu[1] - 32, al: pu[0] > 330 ? 'right' : 'left' },
    ], placed);
    placeTag(ctx, 'v', COL.eDark, 13, [
      { x: pv[0] + (pv[0] > 330 ? -10 : 11), y: pv[1] + (pv[0] > 330 ? -12 : -10), al: pv[0] > 330 ? 'right' : 'left' },
      { x: pv[0] + (pv[0] > 330 ? -10 : 11), y: pv[1] + (pv[0] > 330 ? 14 : 16), al: pv[0] > 330 ? 'right' : 'left' },
      { x: pv[0] + (pv[0] > 330 ? -10 : 11), y: pv[1] - 32, al: pv[0] > 330 ? 'right' : 'left' },
      { x: pv[0] + (pv[0] > 330 ? -10 : 11), y: pv[1] + 34, al: pv[0] > 330 ? 'right' : 'left' },
    ], placed);
    if (d.pair === 'sameface') {
      const cmid = pr.p(C3([a / 2, a / 2, 0]));
      placeTag(ctx, 'θ = 90°', COL.aDark, 11, [
        { x: cmid[0] + 12, y: cmid[1] + 18, al: 'left' }, { x: cmid[0] - 12, y: cmid[1] + 18, al: 'right' },
        { x: cmid[0] + 12, y: cmid[1] - 18, al: 'left' }, { x: cmid[0] - 12, y: cmid[1] - 18, al: 'right' },
        { x: cmid[0] + 12, y: cmid[1] + 40, al: 'left' }, { x: cmid[0] - 12, y: cmid[1] + 40, al: 'right' },
        { x: cmid[0] + 12, y: cmid[1] - 40, al: 'left' }, { x: cmid[0] - 12, y: cmid[1] - 40, al: 'right' },
        { x: cmid[0] + 12, y: cmid[1] + 62, al: 'left' }, { x: cmid[0] - 12, y: cmid[1] + 62, al: 'right' },
      ], placed);
    }
    sceneTitle(ctx, 'Cube of side a = ' + fnum(a, 3) + ' with two face diagonals');

    // headline with the computation for the current pair
    let head;
    if (d.pair === 'sameface') head = 'cos θ = (a² − a²) / (a√2 · a√2) = 0  →  θ = 90°';
    else if (d.pair === 'parallel') head = 'cos θ = 2a² / (a√2 · a√2) = 1  →  θ = 0°';
    else head = 'cos θ = a² / (a√2 · a√2) = 1/2  →  θ = 60°';
    tag(ctx, head, 16, h - 18, COL.ink, { size: 11.5 });

    const lines = [
      ['Side a', fnum(d.a, 3), COL.ink2],
      ['u (from its start corner)', fvec(d.u, 3), COL.b],
      ['v (from its start corner)', fvec(d.v, 3), COL.eDark],
      ['Dot product u · v', fnum(d.dotp, 4), COL.eDark],
      ['|u| and |v|', fnum(d.lu, 4) + ', ' + fnum(d.lv, 4), COL.muted],
      ['cos θ = u · v / (|u||v|)', fnum(d.cos, 4), COL.a],
      ['Angle θ', deg2(d.theta) + '°', COL.a],
      ['Face diagonal a√2', fnum(d.diag, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Angle between the two diagonals', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 18;
    note(ctx, 'Every face diagonal has length a√2.', 446, y, { size: 10.5, color: COL.ink2 });
    if (d.pair === 'sameface') note(ctx, 'They cross at the centre of one face: u · v = 0.', 446, y + 20, { size: 10.5, color: COL.aDark });
    else if (d.pair === 'parallel') note(ctx, 'On opposite faces, pointing the same way: 0°.', 446, y + 20, { size: 10.5, color: COL.aDark });
    else note(ctx, 'They share one corner, one on each face: 60°.', 446, y + 20, { size: 10.5, color: COL.aDark });
    y += 46;
    note(ctx, 'The angle does not depend on the cube side a:', 446, y, { size: 10.5, color: COL.muted });
    note(ctx, 'rescaling u and v by a: a² cancels in cos θ.', 446, y + 19, { size: 10.5, color: COL.muted });
    y += 44;
    note(ctx, 'The arrows fix the sense of each diagonal; reversing', 446, y, { size: 10.5, color: COL.faint });
    note(ctx, 'one arrow would replace θ by 180° − θ.', 446, y + 17, { size: 10.5, color: COL.faint });
    void p;
  },
  readouts(p, d) {
    return [
      ro('Angle θ between the diagonals', deg2(d.theta), '°', COL.a),
      ro('cos θ', fnum(d.cos, 4), '', COL.a),
      ro('Dot product u · v', fnum(d.dotp, 4), '', COL.eDark),
      ro('|u| and |v|', fnum(d.lu, 4) + ', ' + fnum(d.lv, 4), '', COL.muted),
      ro('Face diagonal length a√2', fnum(d.diag, 4), '', COL.muted),
      ro('Side a', fnum(d.a, 3), '', COL.ink2),
    ];
  },
  equations: (p, d) => [
    { tag: 'The two diagonals as vectors', tex: '\\mathbf{u}=(' + fnum(d.u[0], 3) + ',' + fnum(d.u[1], 3) + ',' + fnum(d.u[2], 3) + '),\\quad \\mathbf{v}=(' + fnum(d.v[0], 3) + ',' + fnum(d.v[1], 3) + ',' + fnum(d.v[2], 3) + ')' },
    { tag: 'Dot product of the diagonals', tex: d.pair === 'sameface' ? '\\mathbf{u}\\cdot\\mathbf{v}=a^2-a^2=0' : d.pair === 'parallel' ? '\\mathbf{u}\\cdot\\mathbf{v}=a^2+a^2=2a^2' : '\\mathbf{u}\\cdot\\mathbf{v}=a^2' },
    { tag: 'Both diagonals are face diagonals', tex: '|\\mathbf{u}|=|\\mathbf{v}|=a\\sqrt{2}' },
    { tag: 'Angle from the dot product', tex: '\\cos\\theta=\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{|\\mathbf{u}||\\mathbf{v}|}=\\frac{' + fnum(d.dotp, 3) + '}{' + fnum(d.lu, 3) + '\\times' + fnum(d.lv, 3) + '}=' + fnum(d.cos, 4) },
    { tag: 'Result for this pair', tex: '\\theta=' + deg2(d.theta) + '^\\circ\\quad\\text{for every } a>0' },
  ],
  presets: [
    { label: 'Default: adjacent faces, a = 2 → 60°', params: { pair: 'adjacent', a: 2 } },
    { label: 'Adjacent faces, a = 1 → still 60°', params: { pair: 'adjacent', a: 1 } },
    { label: 'Same face: crossing diagonals, a = 2 → 90°', params: { pair: 'sameface', a: 2 } },
    { label: 'Opposite faces: parallel diagonals, a = 2 → 0°', params: { pair: 'parallel', a: 2 } },
    { label: 'Same face, a = 3 → still 90°', params: { pair: 'sameface', a: 3 } },
  ],
  steps: [
    { title: 'Place the cube in coordinates', params: { pair: 'adjacent', a: 2 }, text: 'Put one corner at \\((0,0,0)\\) and the three edges along the axes; the cube of side \\(a\\) then fills \\(0\\le x,y,z\\le a\\). On the bottom face \\(z=0\\), the diagonal from \\((0,0,0)\\) to \\((a,a,0)\\) is \\(\\mathbf{u}=(a,a,0)\\). On the face \\(x=0\\), the diagonal from the same corner to \\((0,a,a)\\) is \\(\\mathbf{v}=(0,a,a)\\). With \\(a=2\\): \\(\\mathbf{u}=(2,2,0)\\) and \\(\\mathbf{v}=(0,2,2)\\).' },
    { title: 'Adjacent faces: the angle is 60°', params: { pair: 'adjacent', a: 2 }, text: 'The dot product is \\(\\mathbf{u}\\cdot\\mathbf{v}=a\\cdot0+a\\cdot a+0\\cdot a=a^2\\), which is 4 for \\(a=2\\). Each diagonal is a face diagonal, so \\(|\\mathbf{u}|=|\\mathbf{v}|=a\\sqrt{2}\\approx2.83\\). Hence \\(\\cos\\theta=a^2/(a\\sqrt{2}\\cdot a\\sqrt{2})=a^2/2a^2=1/2\\), and \\(\\theta=60^\\circ\\). The shared corner is the tail of both arrows.' },
    { title: 'Same face: crossing diagonals are perpendicular', params: { pair: 'sameface', a: 2 }, text: 'Now take both diagonals on the bottom face: \\(\\mathbf{u}=(a,a,0)\\) from \\((0,0,0)\\) to \\((a,a,0)\\), and \\(\\mathbf{v}=(a,-a,0)\\) from \\((0,a,0)\\) to \\((a,0,0)\\). Then \\(\\mathbf{u}\\cdot\\mathbf{v}=a^2-a^2+0=0\\), so \\(\\cos\\theta=0\\) and \\(\\theta=90^\\circ\\). The two diagonals of a square bisect each other at right angles, as the square marker at their crossing shows.' },
    { title: 'Parallel diagonals on opposite faces', params: { pair: 'parallel', a: 2 }, text: 'Move the second diagonal to the top face: \\(\\mathbf{v}=(a,a,0)\\) from \\((0,0,a)\\) to \\((a,a,a)\\). It is the same vector as \\(\\mathbf{u}\\), only shifted upward. Then \\(\\mathbf{u}\\cdot\\mathbf{v}=a^2+a^2=2a^2\\) and \\(|\\mathbf{u}||\\mathbf{v}|=2a^2\\), so \\(\\cos\\theta=1\\) and \\(\\theta=0^\\circ\\). Parallel vectors pointing the same way enclose zero angle.' },
    { title: 'Changing the side a leaves the angle unchanged', params: { pair: 'adjacent', a: 3 }, text: 'Increase the side to \\(a=3\\): \\(\\mathbf{u}=(3,3,0)\\), \\(\\mathbf{v}=(0,3,3)\\), \\(\\mathbf{u}\\cdot\\mathbf{v}=9\\) and \\(|\\mathbf{u}|=|\\mathbf{v}|=3\\sqrt{2}\\approx4.24\\). Then \\(\\cos\\theta=9/18=1/2\\), so \\(\\theta=60^\\circ\\) again. Scaling both vectors by the same factor multiplies numerator and denominator of \\(\\cos\\theta\\) alike, so only the directions of the diagonals matter, never the size of the cube.' },
  ],
});