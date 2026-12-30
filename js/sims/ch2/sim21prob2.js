// 2.1 Problem 2 - choose q2 so that Ey(P) = 0.
import { COL, bg, text, arrow, line, circle } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, charge, probe, ro, fnum, infoPanel, note, quantize, W } from './_shared.js';

const PX = (xcm) => 142 + (xcm + 0.5) * 108;
const PY = (ycm) => 408 - (ycm + 0.5) * 74;

const derive = (p) => {
  const q1 = p.q1 * 1e-6;
  const solve = p.mode === 'solve';
  const q2req = C2.prob2RequiredQ2(q1);
  const q2 = solve ? q2req : p.q2m * 1e-6;
  const E = C2.prob2FieldAtP(q1, q2);
  const E1 = C2.fieldSuperposition([{ q: q1, pos: C2.PROB2.p1 }], C2.PROB2.pField);
  const E2 = C2.fieldSuperposition([{ q: q2, pos: C2.PROB2.p2 }], C2.PROB2.pField);
  return {
    q1, q2, q2req, q2reqU: q2req * 1e6, q2U: q2 * 1e6, solve,
    E, Ex: E[0], Ey: E[1], E1, E2, Emag: C2.vecMag(E),
    E1mag: C2.vecMag(E1), E2mag: C2.vecMag(E2),
    q2rU: p.q2m, residual: E[1],
  };
};

const params = [
  { key: 'mode', type: 'seg', label: 'q₂ mode', options: [{ value: 'manual', label: 'Set q₂ manually' }, { value: 'solve', label: 'Solve for q₂' }], value: 'manual' },
  { key: 'q1', label: 'Charge <span class="sym">q₁</span> at (1, 1, 0) cm', min: 1, max: 8, step: 0.1, value: 4, unit: 'µC' },
  { key: 'q2m', label: 'Charge <span class="sym">q₂</span> at (0, 0, 4) cm', min: -100, max: 20, step: 0.1, value: -63.2, unit: 'µC' },
];

const cfg = defineSim({
  id: 'sim21prob2', title: 'Problem 2 — find q₂ so the field at P has no y component', kicker: 'Worked problem · §2.1',
  sub: 'q₁ = 4 µC sits at (1, 1, 0) cm and q₂ at (0, 0, 4) cm. At P(0, 2, 0) cm the y component of E must vanish. Solving E_y(q₁) + E_y(q₂) = 0 gives q₂ ≈ −63.2456 µC, and the x component survives.',
  hint: 'Drag horizontally: sets q₂ in manual mode, q₁ in solve mode',
  params,
  livePointer: true, draggable: true,
  legend: [
    { color: COL.pos, label: 'Positive charge' }, { color: COL.neg, label: 'Negative charge' },
    { color: COL.b, label: 'Field of q₁ at P' }, { color: COL.m, label: 'Field of q₂ at P' },
    { color: COL.e, label: 'Total field at P' },
  ],
  onMove(S, x) {
    const key = S.p.mode === 'solve' ? 'q1' : 'q2m';
    const def = params.find((q) => q.key === key);
    const t = Math.min(1, Math.max(0, (x - 24) / (W - 48)));
    const v = quantize(def.min + t * (def.max - def.min), def);
    if (S.p[key] !== v) { S.p[key] = v; S.d = derive(S.p); }
  },
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    // x-y grid (metres/centimetres top view)
    for (let gx = -0.5; gx <= 4.5; gx += 0.5) line(ctx, PX(gx), PY(-0.5), PX(gx), PY(4.5), { color: gx === 0 ? COL.line : COL.grid, width: gx === 0 ? 1.4 : 1 });
    for (let gy = -0.5; gy <= 4.5; gy += 0.5) line(ctx, PX(-0.5), PY(gy), PX(4.5), PY(gy), { color: gy === 0 ? COL.line : COL.grid, width: gy === 0 ? 1.4 : 1 });
    text(ctx, 'x (cm)', PX(4.5), PY(-0.5) + 16, { size: 10.5, weight: 700, color: COL.muted, align: 'right' });
    text(ctx, 'y (cm)', PX(4.5), PY(4.5) - 6, { size: 10.5, weight: 700, color: COL.muted, align: 'right' });
    const xP = PX(0), yP = PY(2), x1 = PX(1), y1 = PY(1), x2 = PX(0), y2 = PY(0);
    // field-point construction lines
    line(ctx, x1, y1, xP, yP, { color: 'rgba(37,99,235,.45)', width: 1.3, dash: [5, 5] });
    line(ctx, x2, y2, xP, yP, { color: 'rgba(219,39,119,.45)', width: 1.3, dash: [5, 5] });
    // which side of P is each charge?
    line(ctx, xP, yP, xP, y1, { color: COL.line, width: 1, dash: [3, 4] });
    // field vectors (x right, y up). Scale each group consistently.
    const fscale = 96 / Math.max(d.E1mag, d.E2mag, d.Emag, 1e-9);
    const v2 = (E, color, w, head, alpha = 1) => {
      const ax = E[0] * fscale, ay = -E[1] * fscale;
      if (Math.hypot(ax, ay) > 1.2) arrow(ctx, xP, yP, xP + ax, yP + ay, { color, width: w, head, alpha });
    };
    v2(d.E1, COL.b, 2.4, 8); v2(d.E2, COL.m, 2.4, 8); v2(d.E, COL.e, 3.4, 11);
    charge(ctx, x1, y1, d.q1, 13);
    charge(ctx, x2, y2, d.q2, 13);
    text(ctx, `q₁ = ${fmt(p.q1, 3)} µC  (1, 1, 0)`, x1 + 18, y1 + 20, { size: 11, weight: 800, color: COL.pos, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `q₂ = ${fnum(d.q2U, 4)} µC  (0, 0, 4 cm)`, x2 + 18, y2 - 20, { size: 11, weight: 800, color: d.q2 > 0 ? COL.pos : COL.neg, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    probe(ctx, xP, yP, 'P(0, 2, 0)', COL.e, 7);
    note(ctx, 'x–y view at z = 0; q₂ sits 4 cm above the origin.', 16, H - 16, { size: 10.5, color: COL.muted });
    infoPanel(ctx, 16, 14, 356, 'Cancellation of the y component at P', [
      ['q₂ needed (E_y = 0)', `${fnum(d.q2reqU, 5)} µC`, COL.v],
      ['q₂ currently used', `${fnum(d.q2U, 4)} µC`, d.q2 > 0 ? COL.pos : d.q2 < 0 ? COL.neg : COL.muted],
      ['E_y at P (residual)', `${fnum(d.Ey / 1e6, 4)} MV/m`, Math.abs(d.Ey) < 5e5 ? COL.j : COL.f],
      ['E_x at P (does not cancel)', `${fnum(d.Ex / 1e6, 4)} MV/m`, COL.e],
    ], { h: 112 });
    void circle;
  },
  readouts(p, d) {
    return [
      ro('Required q₂ (E_y at P = 0)', fnum(d.q2reqU, 5), 'µC', COL.v),
      ro('q₂ in use', fnum(d.q2U, 4), 'µC', d.q2 > 0 ? COL.pos : d.q2 < 0 ? COL.neg : COL.muted),
      ro('E_x at P', fnum(d.Ex / 1e6, 4), 'MV/m', COL.e),
      ro('E_y at P (residual)', fnum(d.Ey / 1e6, 4), 'MV/m', Math.abs(d.Ey) < 5e5 ? COL.j : COL.f),
      ro('Field magnitude |E| at P', fnum(d.Emag / 1e6, 4), 'MV/m', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Separations from P(0, 2, 0) cm', tex: String.raw`\vr_1=(-1,1,0)\ \text{cm},\ r_1=\sqrt2\ \text{cm};\qquad \vr_2=(0,2,-4)\ \text{cm},\ r_2=\sqrt{20}\ \text{cm}` },
    { tag: 'y component from q₁ at (1, 1, 0) cm', tex: String.raw`E_{y1}=\frac{kq_1(1\ \text{cm})}{r_1^3}=\frac{kq_1(0.01)}{(0.01\sqrt2)^3}=${fnum(d.E1[1] / 1e6, 4)}\ \text{MV/m}` },
    { tag: 'y component from q₂ at (0, 0, 4) cm', tex: String.raw`E_{y2}=\frac{kq_2(0.02)}{(0.02\sqrt{5})^3}` },
    { tag: 'Setting E_y = 0 gives the required q₂', tex: String.raw`q_2=-\frac{E_{y1}\,r_2^3}{k(0.02)}=-5\sqrt{10}\,q_1\approx ${fnum(d.q2reqU, 5)}\ \mu\text{C}` },
    { tag: 'The x component is left over', tex: String.raw`E_x=\frac{kq_1(-0.01)}{r_1^3}=${fnum(d.Ex / 1e6, 4)}\ \text{MV/m}\neq 0` },
  ],
  presets: [
    { label: 'Manual q₂ = −63.2 µC (lecture value)', params: { mode: 'manual', q1: 4, q2m: -63.2 } },
    { label: 'Exact solved q₂ ≈ −63.2456 µC (q₁ = 4 µC)', params: { mode: 'solve', q1: 4, q2m: -63.2 } },
    { label: 'No q₂ (q₂ = 0): y components do not cancel', params: { mode: 'manual', q1: 4, q2m: 0 } },
    { label: 'Solve with double q₁ (q₁ = 8 µC)', params: { mode: 'solve', q1: 8, q2m: -63.2 } },
  ],
  steps: [
    { title: 'Read the geometry', params: { mode: 'manual', q1: 4, q2m: -63.2 }, text: 'Take coordinates in centimetres. \\(q_1=4\\) µC sits at \\((1,1,0)\\), \\(q_2\\) at \\((0,0,4)\\), and the field point is \\(P(0,2,0)\\). The vector from \\(q_1\\) to \\(P\\) is \\((-1,1,0)\\) cm with length \\(\\sqrt2\\) cm; from \\(q_2\\) to \\(P\\) it is \\((0,2,-4)\\) cm with length \\(\\sqrt{20}\\) cm.' },
    { title: 'y component from q₁', params: { mode: 'manual', q1: 4, q2m: 0 }, text: 'The field of \\(q_1\\) points along \\((-1,1,0)\\) because \\(q_1\\) is positive. Its y component is \\(E_{y1}=kq_1(0.01\\,\\text{m})/r_1^3\\), about \\(+127\\) kV/m. With no \\(q_2\\) the total field at \\(P\\) points up and to the left.' },
    { title: 'What q₂ must contribute', params: { mode: 'manual', q1: 4, q2m: -63.2 }, text: 'The field of \\(q_2\\) at \\(P\\) must have \\(E_{y2}=-E_{y1}\\). Since \\(q_2\\) sits below \\(P\\) and the y component has to point down, \\(q_2\\) must be large and negative. Try \\(q_2=-63.2\\) µC: the readout shows \\(E_y\\) is already very small.' },
    { title: 'Solve exactly', params: { mode: 'solve', q1: 4, q2m: -63.2 }, text: 'Setting \\(E_{y1}+E_{y2}=0\\) gives \\(q_2=-5\\sqrt{10}\\,q_1\\). For \\(q_1=4\\) µC that is \\(-20\\sqrt{10}\\) µC ≈ \\(-63.2456\\) µC (the lecture prints −63.2455 µC after rounding). The exact value is \\(-63.2455532\\) µC, and Solve mode uses it.' },
    { title: 'The x component survives', params: { mode: 'solve', q1: 8, q2m: -63.2 }, text: 'Even with \\(E_y=0\\), the x component is not zero: \\(q_1\\) pushes left and \\(q_2\\) pulls straight along \\(\\pm y\\) with no x part in this rounded geometry — the exact \\(E_x\\) is shown in the readout (about \\(-127\\) kV/m for \\(q_1=4\\) µC). Solving for \\(q_2\\) removes only the y component, not the whole field.' },
  ],
});
export default cfg;