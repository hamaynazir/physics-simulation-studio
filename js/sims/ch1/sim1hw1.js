// 1.3 Homework - angle between two body diagonals of a cube (no answer in the lecture).
import { COL, bg, dot } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, face3, dot3, sceneTitle, defaultOrbit } from './_shared.js';

const deg2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '—');

const derive = (p) => {
  const a = p.a;
  const toward = p.sense === 'toward';
  const u = [a, a, a];
  // Diagonal 1: (0,0,0) -> (a,a,a).  Diagonal 2 joins (0,0,a) and (a,a,0).
  // As lines the acute angle uses v = (a,a,-a); reversing the second arrow gives v = (-a,-a,a).
  const v = toward ? [-a, -a, a] : [a, a, -a];
  const u0 = [0, 0, 0];
  const v0 = toward ? [a, a, 0] : [0, 0, a];
  const lu = C.vmag(u), lv = C.vmag(v);
  const dotp = C.vdot(u, v);
  const cosRaw = dotp / (lu * lv);
  const cos = Math.abs(1 - Math.abs(cosRaw)) < 1e-12 ? Math.sign(cosRaw) : cosRaw;
  const theta = (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
  return { a, toward, u, v, u0, v0, lu, lv, dotp, cos, theta, diag: a * Math.sqrt(3) };
};

export default defineSim({
  id: 'sim1hw1', title: 'Homework: angle between body diagonals of a cube', kicker: 'Worked problem · §1.3',
  sub: 'A body diagonal of a cube of side a runs between opposite corners, for example u = (a, a, a) from (0, 0, 0) to (a, a, a). A second body diagonal joins (0, 0, a) and (a, a, 0); its vector is either (a, a, −a) or (−a, −a, a) depending on the sense chosen. With v = (a, a, −a): u · v = a², |u| = |v| = a√3 and cos θ = 1/3, so θ = 70.53°. Reversing the second arrow gives the obtuse supplement, 109.47°.',
  hint: 'Drag to rotate the cube, scroll to zoom, double-click to reset; switch the sense of the second arrow and the side a with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'sense', type: 'seg', label: 'Sense of the second diagonal', value: 'diverging', options: [
      { value: 'diverging', label: 'Diagonals as lines · acute (70.53°)' },
      { value: 'toward', label: 'Second arrow reversed · obtuse (109.47°)' },
    ] },
    { key: 'a', label: 'Cube side <span class="sym">a</span>', min: 1, max: 3, step: 0.5, value: 2, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'u: body diagonal (0, 0, 0) → (a, a, a)' },
    { color: COL.e, label: 'v: body diagonal joining (0, 0, a) and (a, a, 0)' },
    { color: '#c3cfe2', label: 'Cube edges (side a)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const a = d.a;
    const pr = projector(S.orbit, 202, 250, 62);
    const F = (i, j, k) => [(i - 0.5) * a, (j - 0.5) * a, (k - 0.5) * a];
    // the plane y = x slices the cube in a rectangle of sides a and a*sqrt(2); both diagonals are its diagonals
    face3(ctx, pr, [F(0, 0, 0), F(1, 1, 0), F(1, 1, 1), F(0, 0, 1)], 'rgba(124,58,237,.08)');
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
    const C3 = (q) => [q[0] - a / 2, q[1] - a / 2, q[2] - a / 2];
    const uA = C3(d.u0), uB = C3(C.vadd(d.u0, d.u));
    const vA = C3(d.v0), vB = C3(C.vadd(d.v0, d.v));
    // both body diagonals pass through the cube centre
    line3(ctx, pr, uA, uB, { color: 'rgba(37,99,235,.16)', width: 10 });
    line3(ctx, pr, vA, vB, { color: 'rgba(249,115,22,.18)', width: 10 });
    arrow3(ctx, pr, uA, uB, { color: COL.b, width: 3.4, head: 12 });
    arrow3(ctx, pr, vA, vB, { color: COL.e, width: 3.4, head: 12 });
    dot3(ctx, pr, uA, COL.b, 3.8);
    dot3(ctx, pr, vA, COL.e, 3.8);
    const cpt = pr.p([0, 0, 0]);
    dot(ctx, cpt[0], cpt[1], 3.4, COL.aDark, { ring: '#ffffff', ringW: 1.5 });
    tag(ctx, 'centre', cpt[0] + 9, cpt[1] + 15, COL.aDark, { size: 10 });
    // labels at the tips
    const pu = pr.p(uB), pv = pr.p(vB);
    tag(ctx, 'u', pu[0] + (pu[0] > 330 ? -10 : 11), pu[1] + (pu[0] > 330 ? -12 : -10), COL.b, { size: 13, align: pu[0] > 330 ? 'right' : 'left' });
    tag(ctx, 'v', pv[0] + (pv[0] > 330 ? -10 : 11), pv[1] + (pv[0] > 330 ? -12 : -10), COL.eDark, { size: 13, align: pv[0] > 330 ? 'right' : 'left' });
    sceneTitle(ctx, 'Cube of side a = ' + fnum(a, 3) + ': two body diagonals cross at the centre');

    const head = d.toward
      ? 'cos θ = a²(−1 − 1 + 1) / (3a²) = −1/3  →  θ = 109.47°'
      : 'cos θ = a²(1 + 1 − 1) / (3a²) = 1/3  →  θ = 70.53°';
    tag(ctx, head, 16, h - 18, COL.ink, { size: 11.5 });

    const lines = [
      ['Side a', fnum(d.a, 3), COL.ink2],
      ['u', fvec(d.u, 3), COL.b],
      ['v', fvec(d.v, 3), COL.eDark],
      ['Dot product u · v', fnum(d.dotp, 4), COL.eDark],
      ['|u| and |v|', fnum(d.lu, 4) + ', ' + fnum(d.lv, 4), COL.muted],
      ['cos θ = u · v / (|u||v|)', fnum(d.cos, 4), COL.a],
      ['Angle θ', deg2(d.theta) + '°', COL.a],
      ['Body diagonal a√3', fnum(d.diag, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Angle between the body diagonals', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 18;
    note(ctx, 'Each body diagonal has length a√3.', 446, y, { size: 10.5, color: COL.ink2 });
    if (d.toward) note(ctx, 'v is reversed: u · v = a²(−1 − 1 + 1) = −a².', 446, y + 20, { size: 10.5, color: COL.aDark });
    else note(ctx, 'u · v = a²(1 + 1 − 1) = a² for these arrows.', 446, y + 20, { size: 10.5, color: COL.aDark });
    y += 46;
    note(ctx, 'Both diagonals are diagonals of the shaded', 446, y, { size: 10.5, color: COL.muted });
    note(ctx, 'rectangle with sides a and a√2 (plane y = x).', 446, y + 19, { size: 10.5, color: COL.muted });
    y += 44;
    note(ctx, 'As two lines crossing at the centre, the acute', 446, y, { size: 10.5, color: COL.faint });
    note(ctx, 'angle is 70.53°; directed arrows may give 109.47°.', 446, y + 17, { size: 10.5, color: COL.faint });
    note(ctx, 'The side a cancels: only directions matter.', 446, y + 40, { size: 10.5, color: COL.faint });
    void p;
  },
  readouts(p, d) {
    return [
      ro('Angle θ between u and v', deg2(d.theta), '°', COL.a),
      ro('cos θ', fnum(d.cos, 4), '', COL.a),
      ro('Dot product u · v', fnum(d.dotp, 4), '', COL.eDark),
      ro('|u| and |v|', fnum(d.lu, 4) + ', ' + fnum(d.lv, 4), '', COL.muted),
      ro('Body diagonal length a√3', fnum(d.diag, 4), '', COL.muted),
      ro('Side a', fnum(d.a, 3), '', COL.ink2),
      ro('Second arrow', d.toward ? 'reversed: (−a, −a, a)' : 'as drawn: (a, a, −a)', '', COL.eDark),
    ];
  },
  equations: (p, d) => [
    { tag: 'Body diagonals as vectors', tex: '\\mathbf{u}=(a,a,a),\\quad \\mathbf{v}=(' + (d.toward ? '-a,-a,a' : 'a,a,-a') + ')' },
    { tag: 'Dot product', tex: d.toward ? '\\mathbf{u}\\cdot\\mathbf{v}=a^2(-1-1+1)=-a^2' : '\\mathbf{u}\\cdot\\mathbf{v}=a^2(1+1-1)=a^2' },
    { tag: 'Length of a body diagonal', tex: '|\\mathbf{u}|=|\\mathbf{v}|=\\sqrt{3a^2}=a\\sqrt{3}' },
    { tag: 'Cosine of the angle', tex: '\\cos\\theta=\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{|\\mathbf{u}||\\mathbf{v}|}=' + (d.toward ? '-\\frac{1}{3}' : '\\frac{1}{3}') },
    { tag: 'Angle for the current sense', tex: '\\theta=\\arccos\\left(' + (d.toward ? '-\\frac{1}{3}' : '\\frac{1}{3}') + '\\right)=' + deg2(d.theta) + '^\\circ' },
  ],
  presets: [
    { label: 'Default: diagonals as lines, a = 2 → 70.53°', params: { sense: 'diverging', a: 2 } },
    { label: 'Diagonals as lines, a = 1 → 70.53°', params: { sense: 'diverging', a: 1 } },
    { label: 'Second arrow reversed, a = 2 → 109.47°', params: { sense: 'toward', a: 2 } },
    { label: 'Second arrow reversed, a = 3 → 109.47°', params: { sense: 'toward', a: 3 } },
    { label: 'Diagonals as lines, a = 3 → 70.53°', params: { sense: 'diverging', a: 3 } },
  ],
  steps: [
    { title: 'Write both body diagonals as vectors', params: { sense: 'diverging', a: 2 }, text: 'Place the cube with one corner at \\((0,0,0)\\) and edges along the axes, so \\(0\\le x,y,z\\le a\\). The first body diagonal joins \\((0,0,0)\\) to \\((a,a,a)\\): \\(\\mathbf{u}=(a,a,a)\\). The second joins \\((0,0,a)\\) to \\((a,a,0)\\): \\(\\mathbf{v}=(a,a,-a)\\). With \\(a=2\\) they are \\(\\mathbf{u}=(2,2,2)\\) and \\(\\mathbf{v}=(2,2,-2)\\). Both lines pass through the cube centre.' },
    { title: 'Dot product and lengths give cos θ = 1/3', params: { sense: 'diverging', a: 2 }, text: 'Multiply matching components: \\(\\mathbf{u}\\cdot\\mathbf{v}=a\\cdot a+a\\cdot a+a\\cdot(-a)=a^2(1+1-1)=a^2\\), which is 4 for \\(a=2\\). Each diagonal has length \\(\\sqrt{a^2+a^2+a^2}=a\\sqrt{3}\\), about 3.46. So \\(\\cos\\theta=a^2/(a\\sqrt{3}\\cdot a\\sqrt{3})=1/3\\), and \\(\\theta=\\arccos(1/3)\\approx70.53^\\circ\\).' },
    { title: 'Reversing one arrow gives the supplement', params: { sense: 'toward', a: 2 }, text: 'Now take the second diagonal in the opposite sense, from \\((a,a,0)\\) to \\((0,0,a)\\): \\(\\mathbf{v}=(-a,-a,a)\\). Then \\(\\mathbf{u}\\cdot\\mathbf{v}=a^2(-1-1+1)=-a^2\\), so \\(\\cos\\theta=-1/3\\) and \\(\\theta=\\arccos(-1/3)\\approx109.47^\\circ\\). The two angles add to \\(180^\\circ\\): reversing one vector replaces \\(\\theta\\) by its supplement.' },
    { title: 'Lines in space versus directed vectors', params: { sense: 'toward', a: 2 }, text: 'The two body diagonals are the diagonals of the shaded rectangle with sides \\(a\\) and \\(a\\sqrt{2}\\), so they cross at its centre. Two crossing lines make a pair of equal acute angles and a pair of equal obtuse angles. By convention the angle between two lines is the acute one, \\(70.53^\\circ\\); the angle between directed vectors is \\(70.53^\\circ\\) or \\(109.47^\\circ\\) depending on the arrows.' },
    { title: 'The side a cancels out', params: { sense: 'diverging', a: 3 }, text: 'Try \\(a=3\\): \\(\\mathbf{u}=(3,3,3)\\), \\(\\mathbf{v}=(3,3,-3)\\), \\(\\mathbf{u}\\cdot\\mathbf{v}=9\\), \\(|\\mathbf{u}|=|\\mathbf{v}|=3\\sqrt{3}\\approx5.20\\). Then \\(\\cos\\theta=9/(3\\sqrt{3}\\cdot3\\sqrt{3})=9/27=1/3\\), so \\(\\theta\\approx70.53^\\circ\\) again. Every cube, whatever its size, has the same angle between its body diagonals; a wireframe of a unit cube would give the identical result.' },
  ],
});