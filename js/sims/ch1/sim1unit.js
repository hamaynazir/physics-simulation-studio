// 1.3 Exploration - unit vectors and direction cosines (3-D orbit).
import { COL, bg, text, dot, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, path3, dot3, sceneTitle, defaultOrbit, clamp } from './_shared.js';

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

const AXIS_COL = ['#dc2626', '#16a34a', '#2563eb'];
const deg2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '—');

const derive = (p) => {
  const v = [p.vx, p.vy, p.vz];
  const m = C.vmag(v);
  const zero = m < 1e-12;
  const u = C.vunit(v);
  const cos = C.directionCosines(v);
  const ang = C.directionAnglesDeg(v);
  const check = cos ? cos[0] * cos[0] + cos[1] * cos[1] + cos[2] * cos[2] : NaN;
  return { v, m, zero, u, cos, ang, check };
};

export default defineSim({
  id: 'sim1unit', title: 'Unit vectors and direction cosines', kicker: 'Exploration · §1.3',
  sub: 'Dividing a vector v by its length gives the unit vector v̂ = v / |v|, which points the same way and has length 1. Its components are the direction cosines cos α, cos β, cos γ of the angles measured from the +x, +y and +z axes. Because v̂ is a unit vector, cos²α + cos²β + cos²γ = 1.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; change the components of v with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'vx', label: 'Vector <span class="sym">v</span>: x component', min: -6, max: 6, step: 0.5, value: 2, unit: '' },
    { key: 'vy', label: 'Vector <span class="sym">v</span>: y component', min: -6, max: 6, step: 0.5, value: 3, unit: '' },
    { key: 'vz', label: 'Vector <span class="sym">v</span>: z component', min: -6, max: 6, step: 0.5, value: 6, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'Vector v from the origin' },
    { color: COL.e, label: 'Unit vector v̂ = v / |v| (length 1)' },
    { color: '#9fb0c8', label: 'Dashed projection lines onto the x, y and z axes' },
    { color: COL.aDark, label: 'Arcs from the +x, +y, +z axes to v̂ mark α, β, γ' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    // Zoom out just enough that the tip of v always stays inside the scene area.
    const fit = 3.6 / Math.max(d.m, 3.6);
    const pr = projector({ yaw: S.orbit.yaw, pitch: S.orbit.pitch, zoom: (S.orbit.zoom ?? 1) * fit }, 210, 250, 56);
    const AX = 3.5;
    const axisEnds = [[AX, 0, 0], [0, AX, 0], [0, 0, AX]];
    const names = ['x', 'y', 'z'];
    // keep-out boxes: panel, title, headline and the axis name labels
    const placed = [{ x0: 440, x1: 760, y0: 0, y1: 470 }, { x0: 4, x1: 440, y0: 2, y1: 36 }, { x0: 4, x1: 440, y0: h - 32, y1: h - 2 }];
    for (let i = 0; i < 3; i++) {
      const col = AXIS_COL[i];
      const neg = axisEnds[i].map((c) => -c);
      line3(ctx, pr, [0, 0, 0], neg, { color: col, width: 1.1, alpha: 0.3, dash: [4, 4] });
      arrow3(ctx, pr, [0, 0, 0], axisEnds[i], { color: col, width: 1.7, head: 8, alpha: 0.9 });
      for (let t = 1; t <= 3; t++) {
        const q = axisEnds[i].map((c) => (c * t) / AX);
        const px = pr.p(q);
        dot(ctx, px[0], px[1], 2.2, col, { alpha: 0.5 });
      }
      const tip = pr.p(axisEnds[i]);
      const lx = tip[0] + (i === 2 ? -13 : 11);
      const ly = tip[1] + (i === 2 ? -5 : i === 1 ? -9 : 11);
      text(ctx, names[i], lx, ly, { size: 13.5, weight: 800, italic: true, family: FONT.serif, color: col, align: 'center' });
      placed.push({ x0: lx - 12, x1: lx + 12, y0: ly - 11, y1: ly + 11 });
    }
    // Dashed projection lines: each component is the shadow of v on one axis.
    if (!d.zero) {
      for (let i = 0; i < 3; i++) {
        const foot = d.v.map((c, j) => (i === j ? c : 0));
        line3(ctx, pr, d.v, foot, { color: '#9fb0c8', width: 1.3, dash: [5, 4], alpha: 0.9 });
        const fp = pr.p(foot);
        dot(ctx, fp[0], fp[1], 4, AXIS_COL[i], { ring: '#ffffff', ringW: 1.6 });
      }
      // Direction-angle arcs from each +axis to v̂, each drawn in the plane spanned by that axis and v̂.
      if (d.u) {
        const u = d.u;
        const arcNames = ['α', 'β', 'γ'];
        const R = 0.95;
        const arcs = [];
        for (let i = 0; i < 3; i++) {
          const cA = Math.max(-1, Math.min(1, u[i]));
          const th = Math.acos(cA);
          if (th < 0.14 || th > Math.PI - 0.14) continue;
          const e = [0, 0, 0]; e[i] = 1;
          const prRaw = [u[0] - cA * e[0], u[1] - cA * e[1], u[2] - cA * e[2]];
          const pl = Math.hypot(prRaw[0], prRaw[1], prRaw[2]);
          if (pl < 1e-9) continue;
          const pp = prRaw.map((c) => c / pl);
          const pts = [];
          for (let k = 0; k <= 24; k++) {
            const t = (k / 24) * th, ct = Math.cos(t), st = Math.sin(t);
            pts.push([R * (ct * e[0] + st * pp[0]), R * (ct * e[1] + st * pp[1]), R * (ct * e[2] + st * pp[2])]);
          }
          path3(ctx, pr, pts, { color: AXIS_COL[i], width: 2.4, alpha: 0.85 });
          arcs.push({ i, e, pp, th });
        }
        // vector v, then the unit vector v-hat drawn thicker from the same origin
        arrow3(ctx, pr, [0, 0, 0], d.v, { color: COL.b, width: 3.4, head: 12 });
        if (d.u) {
          line3(ctx, pr, [0, 0, 0], d.u, { color: 'rgba(249,115,22,.25)', width: 11 });
          arrow3(ctx, pr, [0, 0, 0], d.u, { color: COL.e, width: 4.4, head: 11 });
        }
        const ptip = pr.p(d.v);
        placeTag(ctx, 'v', COL.b, 13, [
          { x: ptip[0] + 11, y: ptip[1] - 10, al: 'left' }, { x: ptip[0] - 11, y: ptip[1] - 10, al: 'right' },
          { x: ptip[0] + 11, y: ptip[1] + 14, al: 'left' }, { x: ptip[0] - 11, y: ptip[1] + 14, al: 'right' },
          { x: ptip[0] + 11, y: ptip[1] - 30, al: 'left' }, { x: ptip[0] - 11, y: ptip[1] - 30, al: 'right' },
        ], placed);
        if (d.u) {
          const pu = pr.p(d.u);
          placeTag(ctx, 'v̂', COL.eDark, 13, [
            { x: pu[0] + 10, y: pu[1] + 15, al: 'left' }, { x: pu[0] - 10, y: pu[1] + 15, al: 'right' },
            { x: pu[0] + 10, y: pu[1] - 14, al: 'left' }, { x: pu[0] - 10, y: pu[1] - 14, al: 'right' },
            { x: pu[0] + 10, y: pu[1] + 34, al: 'left' }, { x: pu[0] - 10, y: pu[1] + 34, al: 'right' },
          ], placed);
        }
        // direction-angle labels: try several radii along the arc bisector and both sides
        for (const arc of arcs) {
          const { i, e, pp, th } = arc;
          const tm = th / 2, ct = Math.cos(tm), st = Math.sin(tm);
          const cands = [];
          for (const mult of [1.24, 1.55, 1.9, 2.3, 2.9, 3.6, 4.4]) {
            const RL = R * mult;
            const lp = pr.p([RL * (ct * e[0] + st * pp[0]), RL * (ct * e[1] + st * pp[1]), RL * (ct * e[2] + st * pp[2])]);
            for (const [dx, dy, al] of [[6, -8, 'left'], [-6, -8, 'right'], [6, 10, 'left'], [-6, 10, 'right'], [0, -18, 'center'], [0, 20, 'center'], [0, -36, 'center'], [0, 38, 'center']]) {
              cands.push({ x: lp[0] + dx, y: lp[1] + dy, al });
            }
          }
          // last-resort slots across the scene so a crowded cluster never forces an overlap
          for (let gy = 56; gy <= 420; gy += 34) {
            for (const gx of [16, 214, 420]) cands.push({ x: gx, y: gy, al: gx === 16 ? 'left' : gx === 420 ? 'right' : 'center' });
          }
          placeTag(ctx, arcNames[i] + ' = ' + deg2(d.ang[i]) + '°', AXIS_COL[i], 10, cands, placed);
        }
      } else {
        arrow3(ctx, pr, [0, 0, 0], d.v, { color: COL.b, width: 3.4, head: 12 });
      }
    }
    dot3(ctx, pr, [0, 0, 0], COL.ink2, 3.6);
    if (d.zero) {
      sceneTitle(ctx, 'v = (0, 0, 0): the zero vector', COL.f);
      tag(ctx, 'v = 0 has no direction, so v̂ is undefined', 32, 54, COL.f, { size: 12 });
    } else {
      sceneTitle(ctx, 'v, its unit vector v̂ and the axes');
    }
    // headline
    if (d.zero) {
      tag(ctx, 'v = (0, 0, 0),  |v| = 0  →  v̂ = v / |v| is undefined', 16, h - 18, COL.f, { size: 11.5 });
    } else {
      tag(ctx, 'v̂ = v / |v| = ' + fvec(d.u, 3) + '   with   |v| = ' + fnum(d.m, 4), 16, h - 18, COL.ink, { size: 11.5 });
    }

    const lines = [
      ['v = (v_x, v_y, v_z)', fvec(d.v, 3), COL.b],
      ['|v|', fnum(d.m, 4), COL.b],
      ['Unit vector v̂ = v / |v|', d.u ? fvec(d.u, 4) : '— (zero vector)', COL.e],
      ['cos α, cos β, cos γ', d.cos ? d.cos.map((c) => fnum(c, 4)).join(', ') : '—', COL.a],
      ['α, β, γ', d.ang ? d.ang.map((x) => deg2(x) + '°').join(', ') : '—', COL.a],
      ['cos²α + cos²β + cos²γ', d.zero ? '—' : fnum(d.check, 6), d.zero ? COL.muted : COL.eDark],
    ];
    infoPanel(ctx, 446, 22, 300, 'Unit vector at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 18;
    if (d.zero) {
      note(ctx, 'v is the zero vector: it has magnitude 0 and no', 446, y, { size: 10.5, color: COL.f });
      note(ctx, 'direction, so v̂ and the cosines are undefined.', 446, y + 17, { size: 10.5, color: COL.f });
      y += 40;
    } else {
      note(ctx, 'v̂ points the same way as v and has length 1.', 446, y, { size: 10.5, color: COL.ink2 });
      note(ctx, 'Its components are the direction cosines:', 446, y + 20, { size: 10.5, color: COL.ink2 });
      note(ctx, 'cos α = v_x/|v|,  cos β = v_y/|v|,  cos γ = v_z/|v|', 446, y + 38, { size: 10.5, color: COL.aDark });
      y += 62;
    }
    note(ctx, 'α, β, γ are measured from the +x, +y and +z axes.', 446, y, { size: 10.5, color: COL.muted });
    note(ctx, 'Squaring and adding: cos²α + cos²β + cos²γ = 1,', 446, y + 20, { size: 10.5, color: COL.muted });
    note(ctx, 'because v̂ is a unit vector: its length is 1.', 446, y + 38, { size: 10.5, color: COL.muted });
    note(ctx, 'Dots on the axes mark 1, 2 and 3 units.', 446, y + 62, { size: 10.5, color: COL.faint });
    note(ctx, 'Arcs show each angle α, β, γ from the + axis to v̂.', 446, y + 82, { size: 10.5, color: COL.muted });
    void p;
  },
  readouts(p, d) {
    return [
      ro('Unit vector v̂', d.u ? fvec(d.u, 4) : '— (zero vector has no direction)', '', COL.e),
      ro('Direction angles α, β, γ', d.ang ? d.ang.map((x) => deg2(x) + '°').join(', ') : '—', '', COL.a),
      ro('Direction cosines cos α, cos β, cos γ', d.cos ? d.cos.map((c) => fnum(c, 4)).join(', ') : '—', '', COL.a),
      ro('Magnitude |v|', fnum(d.m, 4), '', COL.b),
      ro('Check cos²α + cos²β + cos²γ', d.zero ? '—' : fnum(d.check, 6), '', COL.eDark),
      ro('Components (v_x, v_y, v_z)', fvec(d.v, 3), '', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Unit vector in the direction of v', tex: '\\hat{\\mathbf{v}}=\\frac{\\mathbf{v}}{|\\mathbf{v}|}' },
    { tag: 'Length of v', tex: '|\\mathbf{v}|=\\sqrt{v_x^2+v_y^2+v_z^2}' },
    { tag: 'Direction cosines', tex: '\\cos\\alpha=\\frac{v_x}{|\\mathbf{v}|},\\quad \\cos\\beta=\\frac{v_y}{|\\mathbf{v}|},\\quad \\cos\\gamma=\\frac{v_z}{|\\mathbf{v}|}' },
    { tag: 'Identity they always satisfy', tex: '\\cos^2\\alpha+\\cos^2\\beta+\\cos^2\\gamma=1' },
    { tag: 'Current numbers', tex: d.zero ? '\\mathbf{v}=(0,0,0):\\quad \\hat{\\mathbf{v}}\\text{ undefined}' : '\\hat{\\mathbf{v}}=(' + fnum(d.u[0], 3) + ',' + fnum(d.u[1], 3) + ',' + fnum(d.u[2], 3) + ')' },
  ],
  presets: [
    { label: 'Default: v = (2, 3, 6) → |v| = 7', params: { vx: 2, vy: 3, vz: 6 } },
    { label: 'Along +x: v = (3, 0, 0) → α = 0°', params: { vx: 3, vy: 0, vz: 0 } },
    { label: 'Cube diagonal: v = (2, 2, 2) → α = β = γ = 54.74°', params: { vx: 2, vy: 2, vz: 2 } },
    { label: 'Negative x: v = (−2, 3, 6) → obtuse α', params: { vx: -2, vy: 3, vz: 6 } },
    { label: 'Zero vector: v = (0, 0, 0) → direction undefined', params: { vx: 0, vy: 0, vz: 0 } },
  ],
  steps: [
    { title: 'Divide the vector by its magnitude', params: { vx: 2, vy: 3, vz: 6 }, text: 'For \\(\\mathbf{v}=(2,3,6)\\) the length is \\(|\\mathbf{v}|=\\sqrt{2^2+3^2+6^2}=\\sqrt{49}=7\\). Dividing each component by 7 gives the unit vector \\(\\hat{\\mathbf{v}}=(2/7,\\,3/7,\\,6/7)\\approx(0.286,\\,0.429,\\,0.857)\\). It points along v, and its length is \\(\\sqrt{2^2+3^2+6^2}/7=1\\): the orange arrow is the blue vector shrunk to length 1.' },
    { title: 'Direction cosines are component ratios', params: { vx: 2, vy: 3, vz: 6 }, text: 'The components of \\(\\hat{\\mathbf{v}}\\) are the direction cosines: \\(\\cos\\alpha=2/7\\approx0.286\\), \\(\\cos\\beta=3/7\\approx0.429\\) and \\(\\cos\\gamma=6/7\\approx0.857\\). Taking inverse cosines gives the direction angles: \\(\\alpha\\approx73.40^\\circ\\) from +x, \\(\\beta\\approx64.62^\\circ\\) from +y and \\(\\gamma\\approx31.00^\\circ\\) from +z. The smallest angle goes with the largest component.' },
    { title: 'The squares of the cosines add to 1', params: { vx: 2, vy: 3, vz: 6 }, text: 'Square each direction cosine: \\((2/7)^2=4/49\\), \\((3/7)^2=9/49\\) and \\((6/7)^2=36/49\\). Their sum is \\((4+9+36)/49=49/49=1\\). That is the identity \\(\\cos^2\\alpha+\\cos^2\\beta+\\cos^2\\gamma=1\\): a unit vector cannot have a length other than 1. The check row keeps the value 1 for every choice of components.' },
    { title: 'A vector along one axis', params: { vx: 3, vy: 0, vz: 0 }, text: 'Take \\(\\mathbf{v}=(3,0,0)\\), pointing straight along +x. Its length is 3 and \\(\\hat{\\mathbf{v}}=(1,0,0)\\). So \\(\\cos\\alpha=1\\) with \\(\\alpha=0^\\circ\\), while \\(\\cos\\beta=\\cos\\gamma=0\\) give \\(\\beta=\\gamma=90^\\circ\\). A vector along +z behaves the same way with \\(\\gamma=0^\\circ\\); try \\((0,0,4)\\) and watch the orange arrow turn upward.' },
    { title: 'The zero vector has no direction', params: { vx: 0, vy: 0, vz: 0 }, text: 'Set all three components to zero. Then \\(|\\mathbf{v}|=0\\) and the formula \\(\\hat{\\mathbf{v}}=\\mathbf{v}/|\\mathbf{v}|\\) would divide by zero, so the unit vector, the direction cosines and the angles are all undefined. Only the origin is drawn. A vector with zero length has no direction to normalise, so the readouts show a dash instead of a number.' },
  ],
});