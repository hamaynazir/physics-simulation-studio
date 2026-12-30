// 1.1 Exploration - vector addition and subtraction (triangle construction).
import { COL, bg, text, line, dot } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const derive = (p) => {
  const a = [p.ax, p.ay, 0], b = [p.bx, p.by, 0];
  const diff = p.op === 'diff';
  const bUsed = diff ? C.vneg(b) : b;
  const r = diff ? C.vsub(a, b) : C.vadd(a, b);
  const A = C.vmag(a), B = C.vmag(b), R = C.vmag(r);
  const ang = R > 1e-12 ? Math.atan2(r[1], r[0]) / (Math.PI / 180) : NaN;
  return {
    a, b, diff, bUsed, r, A, B, R, ang,
    slack: A + B - R, bzero: B < 1e-12, rzero: R < 1e-12, azero: A < 1e-12,
  };
};

export default defineSim({
  id: 'sim1add', title: 'Vector addition and subtraction on a grid', kicker: 'Exploration · §1.1',
  sub: 'To add b to a, place the tail of b at the tip of a: the resultant r = a + b runs from the tail of a to the tip of b. To subtract, r = a − b = a + (−b): add the reversed vector −b instead. Compare the triangle with the component sums in the readouts.',
  hint: 'Drag to move the tip of a; change the components of b with the controls',
  params: [
    { key: 'op', type: 'seg', label: 'Operation', value: 'sum', options: [{ value: 'sum', label: 'a + b' }, { value: 'diff', label: 'a − b' }] },
    { key: 'ax', label: 'Vector <span class="sym">a</span>: x component', min: -5, max: 5, step: 0.5, value: 3, unit: '' },
    { key: 'ay', label: 'Vector <span class="sym">a</span>: y component', min: -5, max: 5, step: 0.5, value: 2, unit: '' },
    { key: 'bx', label: 'Vector <span class="sym">b</span>: x component', min: -5, max: 5, step: 0.5, value: 1, unit: '' },
    { key: 'by', label: 'Vector <span class="sym">b</span>: y component', min: -5, max: 5, step: 0.5, value: 3, unit: '' },
  ],
  drag: { x: 'ax', y: 'ay' },
  legend: [
    { color: COL.b, label: 'Vector a (dragged)' }, { color: COL.j, label: 'Vector b (or −b)' }, { color: COL.e, label: 'Resultant r' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 240, 39);
    axes2(ctx, m, [-5.4, 5.4], [-5.2, 5.2], { step: 1 });
    // b (or -b) from the origin as a faded reference
    if (!d.bzero) v2(ctx, m, 0, 0, d.bUsed[0], d.bUsed[1], COL.j, { width: 2.2, head: 9, alpha: 0.38, dash: [6, 5] });
    // triangle: a from O, then b (or -b) from the tip of a, resultant from O
    if (!d.bzero) {
      line(ctx, m.X(d.a[0]), m.Y(d.a[1]), m.X(d.a[0] + d.bUsed[0]), m.Y(d.a[1] + d.bUsed[1]), { color: 'rgba(22,163,74,.22)', width: 8 });
      v2(ctx, m, d.a[0], d.a[1], d.a[0] + d.bUsed[0], d.a[1] + d.bUsed[1], COL.j, { width: 3.2, head: 11 });
    }
    if (!d.rzero) v2(ctx, m, 0, 0, d.r[0], d.r[1], COL.e, { width: 4, head: 14, glow: 8 });
    if (!d.azero) v2(ctx, m, 0, 0, d.a[0], d.a[1], COL.b, { width: 3.6, head: 12, glow: 5 });
    pt2(ctx, m, 0, 0, 'O', COL.ink2, { dx: -16, dy: 14, r: 3.6 });
    if (!d.azero) tag(ctx, 'a', m.X(d.a[0] / 2) - 10, m.Y(d.a[1] / 2) - 10, COL.b);
    if (!d.bzero) {
      const mx = d.a[0] + d.bUsed[0] / 2, my = d.a[1] + d.bUsed[1] / 2;
      tag(ctx, d.diff ? '−b' : 'b', m.X(mx) + 8, m.Y(my) + 4, COL.jDark);
    }
    if (!d.rzero) tag(ctx, 'r', m.X(d.r[0]) + 12, m.Y(d.r[1]) - 12, COL.eDark);
    if (d.rzero) tag(ctx, 'the vectors cancel: r = 0', m.X(0) + 14, m.Y(0) + 30, COL.f, { size: 11.5 });

    // headline with the component sums
    tag(ctx, 'r = a ' + (d.diff ? '−' : '+') + ' b = (' + fnum(d.a[0], 2) + (d.diff ? ' − ' : ' + ') + fnum(d.b[0], 2) + ', ' + fnum(d.a[1], 2) + (d.diff ? ' − ' : ' + ') + fnum(d.b[1], 2) + ') = ' + fvec(d.r, 3), 16, h - 18, COL.ink, { size: 11.5 });

    // right panel
    const lines = [
      ['a = (a_x, a_y)', fvec(d.a, 3), COL.b],
      ['b = (b_x, b_y)', fvec(d.b, 3), COL.j],
      [d.diff ? 'r = a − b' : 'r = a + b', fvec(d.r, 3), COL.e],
      ['|a|', fnum(d.A, 4), COL.b],
      ['|b|', fnum(d.B, 4), COL.j],
      ['|r|', fnum(d.R, 4), COL.e],
      ['Direction of r from +x', d.rzero ? '— (zero vector)' : fnum(d.ang, 4) + '°', COL.e],
      ['|a| + |b| − |r|', fnum(d.slack, 4), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Triangle of vectors', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Components add separately: r_x = a_x ± b_x, r_y = a_y ± b_y.', 446, 222, { size: 10.6, color: COL.ink2 });
    note(ctx, 'Triangle inequality: |r| ≤ |a| + |b|, with equality only when', 446, 246, { size: 10.6, color: COL.ink2 });
    note(ctx, 'a and b point the same way (slack = 0).', 446, 264, { size: 10.6, color: COL.ink2 });
    note(ctx, 'In subtraction the arrow for b is reversed to −b before adding.', 446, 292, { size: 10.6, color: COL.muted });
    note(ctx, d.diff ? 'The faded dashed arrow is −b (the reversed b), for comparison.' : 'The faded dashed arrow is b itself, reused from the tip of a.', 446, 316, { size: 10.6, color: COL.muted });
    void dot;
  },
  readouts(p, d) {
    return [
      ro('Resultant r = (r_x, r_y)', fvec(d.r, 4), '', COL.e),
      ro('Magnitude |r|', fnum(d.R, 4), '', COL.e),
      ro('|a| and |b|', fnum(d.A, 3) + ', ' + fnum(d.B, 3), '', COL.b),
      ro('Direction of r from +x', d.rzero ? '—' : fnum(d.ang, 4), '°', COL.e),
      ro('Triangle slack |a| + |b| − |r|', fnum(d.slack, 4), '', COL.muted),
      ro('Operation', d.diff ? 'a − b' : 'a + b', '', COL.ink2),
    ];
  },
  equations: (p, d) => [
    { tag: 'Component form of the sum or difference', tex: '\\mathbf{r}=\\mathbf{a}\\pm\\mathbf{b}=(a_x\\pm b_x)\\,\\hat{\\mathbf{x}}+(a_y\\pm b_y)\\,\\hat{\\mathbf{y}}' },
    { tag: 'Magnitude from components', tex: '|\\mathbf{r}|=\\sqrt{r_x^2+r_y^2}' },
    { tag: 'Current vectors', tex: '\\mathbf{a}=(' + fnum(d.a[0], 3) + ',' + fnum(d.a[1], 3) + '),\\quad \\mathbf{b}=(' + fnum(d.b[0], 3) + ',' + fnum(d.b[1], 3) + ')' },
    { tag: 'Resultant and its length', tex: '\\mathbf{r}=(' + fnum(d.r[0], 3) + ',' + fnum(d.r[1], 3) + '),\\quad |\\mathbf{r}|=' + fnum(d.R, 4) },
    { tag: 'Triangle inequality', tex: '|\\mathbf{a}' + (d.diff ? '-' : '+') + '\\mathbf{b}|\\le|\\mathbf{a}|+|\\mathbf{b}|:\\quad ' + fnum(d.R, 4) + '\\le ' + fnum(d.A, 3) + '+' + fnum(d.B, 3) },
  ],
  presets: [
    { label: 'a = (3, 2) plus b = (1, 3) → r = (4, 5)', params: { op: 'sum', ax: 3, ay: 2, bx: 1, by: 3 } },
    { label: 'Right-angled legs: (3, 0) + (0, 4)', params: { op: 'sum', ax: 3, ay: 0, bx: 0, by: 4 } },
    { label: 'Opposite vectors cancel: (2, 1) + (−2, −1) = 0', params: { op: 'sum', ax: 2, ay: 1, bx: -2, by: -1 } },
    { label: 'Subtraction: (3, 2) − (1, 3) = (2, −1)', params: { op: 'diff', ax: 3, ay: 2, bx: 1, by: 3 } },
    { label: 'Third-quadrant vectors: (−4, −3) + (2, −1)', params: { op: 'sum', ax: -4, ay: -3, bx: 2, by: -1 } },
  ],
  steps: [
    { title: 'Add by walking along the arrows', params: { op: 'sum', ax: 3, ay: 2, bx: 1, by: 3 }, text: 'Start at O and walk along \\(\\mathbf{a}=(3,2)\\): 3 right, 2 up. From that tip walk along \\(\\mathbf{b}=(1,3)\\): 1 more right, 3 more up. You end at \\((4,5)\\), and the orange arrow \\(\\mathbf{r}\\) from O to that point is \\(\\mathbf{a}+\\mathbf{b}\\). The order does not matter: walking along b first and then a ends at the same point.' },
    { title: 'Components add separately', params: { op: 'sum', ax: 3, ay: 2, bx: 1, by: 3 }, text: 'The x components give \\(r_x=3+1=4\\) and the y components give \\(r_y=2+3=5\\). So \\(\\mathbf{r}=(4,5)\\) and \\(|\\mathbf{r}|=\\sqrt{4^2+5^2}=\\sqrt{41}\\approx6.40\\). Check both numbers in the panel: they always match the triangle on the grid.' },
    { title: 'Perpendicular legs and the triangle inequality', params: { op: 'sum', ax: 3, ay: 0, bx: 0, by: 4 }, text: 'Now a is 3 along x and b is 4 along y. The triangle is right-angled, so \\(|\\mathbf{r}|=\\sqrt{3^2+4^2}=5\\). Compare with \\(|\\mathbf{a}|+|\\mathbf{b}|=7\\): the gap \\(|\\mathbf{a}|+|\\mathbf{b}|-|\\mathbf{r}|=2\\) is the slack in the triangle inequality. The shortest path between two points is the straight resultant, never the two legs.' },
    { title: 'Opposite vectors cancel', params: { op: 'sum', ax: 2, ay: 1, bx: -2, by: -1 }, text: 'Here b is exactly \\(-\\mathbf{a}\\). After walking along a you walk straight back, ending at O. The resultant is the zero vector, its magnitude is 0 and it has no direction. The slack reaches its largest value for these lengths: \\(|\\mathbf{a}|+|\\mathbf{b}|=2|\\mathbf{a}|\\).' },
    { title: 'Subtraction means adding the negative', params: { op: 'diff', ax: 3, ay: 2, bx: 1, by: 3 }, text: 'Switch the operation to \\(\\mathbf{a}-\\mathbf{b}\\). The green arrow now drawn from the tip of a is \\(-\\mathbf{b}=(-1,-3)\\), the b arrow reversed. The resultant is \\((3-1,\\,2-3)=(2,-1)\\). Note that \\(\\mathbf{a}-\\mathbf{b}\\) and \\(\\mathbf{b}-\\mathbf{a}\\) are opposite vectors of the same length: drag the tip of a and watch \\(\\mathbf{r}\\) swing around.' },
  ],
});
