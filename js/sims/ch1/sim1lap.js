// 1.6 Exploration - Laplacian of a scalar field.
import { COL, bg, circle, dot } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const RHO = 0.35;
const NS = 24;
const H_LAP = 1e-3;
const H_GRAD = 1e-5;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const FIELDS = {
  quad: { S: C.SCALAR_FIELDS.quad, label: 'T = x² + y² + z²   (slice z = 0)' },
  saddle: { S: C.SCALAR_FIELDS.saddle, label: 'T = x² − y²   (independent of z)' },
  bell: { S: C.SCALAR_FIELDS.bell, label: 'T = e^−(x²+y²+z²)   (slice z = 0)' },
  wave: { S: C.SCALAR_FIELDS.wave, label: 'T = sin x cos y   (in x and y)' },
};

const derive = (p) => {
  const key = FIELDS[p.field] ? p.field : 'quad';
  const G = FIELDS[key], S = G.S;
  const T = (a, b, c) => S.T(a, b, c ?? 0);
  const x = p.x, y = p.y;
  const Tp = T(x, y, 0);
  const lapA = S.lap(x, y, 0);
  const lapN = C.numLaplacian(T, [x, y, 0], H_LAP);
  const diff = Math.abs(lapA - lapN);
  // Mean of T over a circle of radius RHO around P in the z = 0 plane (24 samples).
  let sum = 0;
  for (let k = 0; k < NS; k++) {
    const a = ((k + 0.5) / NS) * Math.PI * 2;
    sum += T(x + RHO * Math.cos(a), y + RHO * Math.sin(a), 0);
  }
  const mean = sum / NS;
  const meanMinus = mean - Tp;
  // Gradient at P (central differences, 3-D field evaluated in the z = 0 plane).
  const g = C.numGrad(T, [x, y, 0], H_GRAD);
  const gmag = C.vmag(g);
  // Laplacian restricted to the xy-plane: subtract the z second derivative.
  const h = H_LAP;
  const Tzz = (T(x, y, h) - 2 * T(x, y, 0) + T(x, y, -h)) / (h * h);
  const lap2d = lapN - Tzz;
  const pred = (RHO * RHO / 4) * lap2d;
  return { key, G, S, x, y, Tp, lapA, lapN, diff, mean, meanMinus, g, gmag, lap2d, pred };
};

export default defineSim({
  id: 'sim1lap', title: 'Laplacian of a scalar field', kicker: 'Exploration · §1.6',
  sub: 'The Laplacian ∇²T = ∇·(∇T) is the divergence of the gradient: it adds the three second derivatives of T. Positive where T sits in a bowl (below its surroundings), negative where T peaks, zero for a saddle. It also fixes how much the average of T over a small circle differs from its centre value.',
  hint: 'Drag the probe P; switch scalar fields to compare their Laplacians and the circle average',
  params: [
    { key: 'field', type: 'seg', label: 'Scalar field', value: 'quad', options: [
      { value: 'quad', label: 'T = x² + y² + z² (z = 0)' },
      { value: 'saddle', label: 'T = x² − y²' },
      { value: 'bell', label: 'T = e^−(x²+y²+z²)' },
      { value: 'wave', label: 'T = sin x cos y' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 0.8, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.6, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: [
    { color: COL.a, label: 'Probe P and 24 circle samples (ρ = 0.35)' },
    { color: COL.e, label: 'Gradient ∇T at P' },
    { color: COL.faint, label: 'Dashed test circle around P' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);
    const T = (a, b) => d.S.T(a, b, 0);

    // Colour map of T on a 31 x 31 grid over [-2.5, 2.5]: orange positive, blue negative.
    const n = 31, x0 = -2.5, span = 5, cell = span / n;
    const vals = [];
    let vmax = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = T(x0 + (i + 0.5) * cell, x0 + (j + 0.5) * cell);
        vals.push(v);
        if (Math.abs(v) > vmax) vmax = Math.abs(v);
      }
    }
    const vref = Math.max(vmax, 1e-9);
    ctx.save();
    ctx.beginPath(); ctx.rect(m.X(-2.5), m.Y(2.5), span * m.sc, span * m.sc); ctx.clip();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = vals[i * n + j];
        const a = clamp01(Math.abs(v) / vref);
        ctx.fillStyle = v > 1e-9 ? 'rgba(249, 115, 22, ' + (0.05 + 0.5 * a).toFixed(3) + ')' : v < -1e-9 ? 'rgba(37, 99, 235, ' + (0.05 + 0.5 * a).toFixed(3) + ')' : 'rgba(255, 255, 255, 0.6)';
        ctx.fillRect(Math.floor(m.X(x0 + i * cell)), Math.floor(m.Y(x0 + (j + 1) * cell)), Math.ceil(cell * m.sc) + 1, Math.ceil(cell * m.sc) + 1);
      }
    }
    ctx.restore();

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });

    // Reference gradient magnitude on a 9 x 9 grid, used to scale the arrow at P.
    let gref = 0;
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const gv = d.S.grad(i * 0.5, j * 0.5, 0);
        const gm = Math.hypot(gv[0], gv[1]);
        if (gm > gref) gref = gm;
      }
    }
    gref = Math.max(gref, 1e-9);

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 444, h); ctx.clip();
    // The test circle around P with its 24 sample points.
    const px = m.X(p.x), py = m.Y(p.y);
    for (let k = 0; k < NS; k++) {
      const a = ((k + 0.5) / NS) * Math.PI * 2;
      dot(ctx, m.X(p.x + RHO * Math.cos(a)), m.Y(p.y + RHO * Math.sin(a)), 1.9, COL.a, { alpha: 0.6 });
    }
    circle(ctx, px, py, RHO * m.sc, { color: COL.faint, width: 1.6, dash: [5, 4] });
    // Gradient at P (points toward increasing T).
    if (d.gmag > 1e-9) {
      const len = 20 + 52 * clamp01(d.gmag / gref);
      const ux = d.g[0] / d.gmag, uy = d.g[1] / d.gmag;
      v2(ctx, m, p.x, p.y, p.x + ux * len / m.sc, p.y + uy * len / m.sc, COL.e, { width: 3.9, head: 13, glow: 7 });
    }
    ctx.restore();

    const offX = p.x > 1.5 ? -22 : 12, offY = p.y > 1.5 ? 18 : -12;
    pt2(ctx, m, p.x, p.y, 'P', COL.a, { ring: 11, dx: offX, dy: offY, r: 4.8 });
    tag(ctx, FIELDS[d.key].label, 16, 21, COL.ink2, { size: 12.2 });
    tag(ctx, '∇²T = ' + fnum(d.lapA, 3) + '   T(P) = ' + fnum(d.Tp, 4) + '   |∇T| = ' + fnum(d.gmag, 4) + '   circle avg − T(P) = ' + fnum(d.meanMinus, 4), 14, h - 14, COL.ink, { size: 11.1 });

    const lines = [
      ['Laplacian ∇²T (analytic)', fnum(d.lapA, 4), COL.a],
      ['Numerical Laplacian', fnum(d.lapN, 4), COL.e],
      ['Gradient magnitude |∇T|', fnum(d.gmag, 4), COL.e],
      ['Scalar value T(P)', fnum(d.Tp, 4), COL.b],
      ['Circle average − T(P)', fnum(d.meanMinus, 4), COL.j],
      ['Predicted (ρ²/4)(T_xx + T_yy)', fnum(d.pred, 4), COL.j],
      ['Difference |analytic − numeric|', fnum(d.diff, 3), COL.muted],
      ['Gradient ∇T(P)', fvec(d.g, 3), COL.e],
    ];
    infoPanel(ctx, 446, 22, 300, 'Laplacian at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Blue: negative T; orange: positive T; deeper = larger |T|.', 446, 234, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Dashed circle ρ = 0.35; purple dots are the 24 samples.', 446, 258, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Orange arrow: gradient ∇T at P, pointing uphill.', 446, 282, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Circle mean − T(P) ≈ (ρ²/4)(T_xx + T_yy) in the xy-plane.', 446, 310, { size: 10.5, color: COL.muted });
    note(ctx, 'Larger ρ brings in higher-order corrections.', 446, 334, { size: 10.5, color: COL.muted });
    void W;
  },
  readouts(p, d) {
    return [
      ro('Laplacian ∇²T (analytic)', fnum(d.lapA, 4), '', COL.a),
      ro('Numerical Laplacian (h = 10⁻³)', fnum(d.lapN, 4), '', COL.e),
      ro('Gradient magnitude |∇T|', fnum(d.gmag, 4), '', COL.e),
      ro('Scalar value T(P)', fnum(d.Tp, 4), '', COL.b),
      ro('Circle average − T(P)', fnum(d.meanMinus, 4), '', COL.j),
      ro('Difference |analytic − numeric|', fnum(d.diff, 3), '', COL.muted),
      ro('Predicted (ρ²/4)(T_xx + T_yy)', fnum(d.pred, 4), '', COL.j),
      ro('Gradient ∇T(P)', fvec(d.g, 4), '', COL.e),
    ];
  },
  equations: (p, d) => {
    let second;
    if (d.key === 'quad') second = { tag: 'Quadratic field: T = x² + y² + z²', tex: '\\nabla^2T=2+2+2=6' };
    else if (d.key === 'saddle') second = { tag: 'Saddle field: T = x² − y²', tex: '\\nabla^2T=2-2+0=0\\quad\\text{(harmonic)}' };
    else if (d.key === 'bell') second = { tag: 'Bell field: r² = x² + y² + z²', tex: '\\nabla^2T=(4r^2-6)\\,e^{-r^2}' };
    else second = { tag: 'Wave field: T = sin x cos y', tex: '\\nabla^2T=-\\sin x\\cos y-\\sin x\\cos y=-2\\sin x\\cos y' };
    return [
      { tag: 'Laplacian: divergence of the gradient', tex: '\\nabla^2T=\\nabla\\cdot(\\nabla T)=\\frac{\\partial^2T}{\\partial x^2}+\\frac{\\partial^2T}{\\partial y^2}+\\frac{\\partial^2T}{\\partial z^2}' },
      second,
      { tag: 'Mean-value property for a small circle of radius ρ', tex: '\\frac{1}{2\\pi}\\int_0^{2\\pi}T\\,d\\theta=T(P)+\\frac{\\rho^2}{4}\\,\\nabla^2_{xy}T' },
      { tag: 'Analytic and numerical Laplacian at P (h = 10⁻³)', tex: '\\nabla^2T=' + fnum(d.lapA, 3) + ',\\quad \\text{numeric }' + fnum(d.lapN, 4) },
      { tag: 'Circle average minus centre value at P', tex: '\\bar{T}-T(P)=' + fnum(d.meanMinus, 4) + ',\\quad \\frac{\\rho^2}{4}\\,\\nabla^2_{xy}T=' + fnum(d.pred, 4) },
    ];
  },
  presets: [
    { label: 'Quadratic T = x² + y² + z² at (0.8, 0.6): ∇²T = 6', params: { field: 'quad', x: 0.8, y: 0.6 } },
    { label: 'Quadratic field at the origin: T = 0, but ∇²T = 6', params: { field: 'quad', x: 0, y: 0 } },
    { label: 'Saddle T = x² − y² at (1, 0.5): ∇²T = 0', params: { field: 'saddle', x: 1, y: 0.5 } },
    { label: 'Bell T = e^−(x²+y²+z²) at (0.5, 0.5): ∇²T ≈ −2.426', params: { field: 'bell', x: 0.5, y: 0.5 } },
    { label: 'Wave T = sin x cos y at (1.2, 0.8): ∇²T ≈ −1.299', params: { field: 'wave', x: 1.2, y: 0.8 } },
  ],
  steps: [
    { title: 'The Laplacian is the divergence of the gradient', params: { field: 'quad', x: 0.8, y: 0.6 }, text: 'At \\(P=(0.8,0.6)\\) in \\(T=x^2+y^2+z^2\\) the scalar value is \\(T=0.64+0.36=1\\), the gradient is \\(\\nabla T=(1.6,1.2,0)\\) of length 2, and the Laplacian is \\(\\nabla^2T=\\nabla\\cdot\\nabla T=2+2+2=6\\). The central-difference estimate with \\(h=10^{-3}\\) also gives 6, so the difference shown in the panel is only rounding error.' },
    { title: 'Quadratic field: 2 + 2 + 2 = 6 everywhere', params: { field: 'quad', x: 0, y: 0 }, text: 'Move the probe to the origin. Each second derivative of \\(T=x^2+y^2+z^2\\) is 2, so \\(\\nabla^2T=6\\) at every point of space: this field sits in a bowl and any point lies below the average of its neighbours. At the origin \\(T=0\\) and \\(\\nabla T=(0,0,0)\\), yet the circle average minus \\(T(P)\\) is still positive, about 0.1225, matching \\((\\rho^2/4)(T_{xx}+T_{yy})=0.0306\\times4\\) for \\(\\rho=0.35\\).' },
    { title: 'Saddle: a harmonic field with zero Laplacian', params: { field: 'saddle', x: 1, y: 0.5 }, text: 'For \\(T=x^2-y^2\\) at \\((1,0.5)\\) the value is \\(1-0.25=0.75\\) and the gradient is \\((2,-1,0)\\) with length \\(\\sqrt{5}\\approx2.236\\). The second derivatives are \\(T_{xx}=2\\), \\(T_{yy}=-2\\) and \\(T_{zz}=0\\), so \\(\\nabla^2T=2-2=0\\): the rise along x is cancelled by the fall along y. Such a field is called harmonic; around P the circle average minus the centre value reads exactly 0.' },
    { title: 'Peak of the bell: negative Laplacian', params: { field: 'bell', x: 0, y: 0 }, text: 'At the peak of \\(T=e^{-(x^2+y^2+z^2)}\\) the value is 1 and \\(r^2=0\\), so \\(\\nabla^2T=(4\\cdot0-6)e^{0}=-6\\): strongly negative, as expected at a maximum. The circle average minus the centre value is negative too, about \\(-0.1153\\) (exactly \\(e^{-0.1225}-1\\)), while the small-circle prediction \\((\\rho^2/4)\\nabla^2_{xy}T\\) gives \\(-0.1225\\). The gap is the fourth-order term, because \\(\\rho=0.35\\) is not very small.' },
    { title: 'The circle average follows the Laplacian', params: { field: 'wave', x: 1.2, y: 0.8 }, text: 'For the wave \\(T=\\sin x\\cos y\\) at \\((1.2,0.8)\\) each second derivative equals \\(-T\\), so \\(\\nabla^2T=-2\\sin1.2\\cos0.8\\approx-1.299\\) and \\(T(P)\\approx0.6494\\). Because the Laplacian is negative, the circle average lies below the centre value: the panel reads about \\(-0.0392\\), close to the prediction \\((\\rho^2/4)\\nabla^2_{xy}T\\approx-0.0398\\); the small gap is the next higher-order term. In the saddle the Laplacian is 0 and the two sides balance; in the bowl it is positive and the average lies above.' },
  ],
});