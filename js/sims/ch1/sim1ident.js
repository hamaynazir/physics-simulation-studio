// 1.6 Exploration - checking differential vector identities numerically.
import { COL, bg } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const Z0 = 0.25;
const H_DIFF = 1e-4;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const vtex = (v) => '(' + v.map((c) => fnum(c, 3)).join(',\\,') + ')';

const IDENTS = {
  divfG: {
    label: 'div(f G) = f div G + G · ∇f',
    short: 'div(f G)',
    lhsName: 'LHS: div(f G)',
    rhsName: 'RHS: f div G + G · ∇f',
  },
  curlfG: {
    label: 'curl(f G) = f curl G + ∇f × G',
    short: 'curl(f G)',
    lhsName: 'LHS: curl(f G)',
    rhsName: 'RHS: f curl G + ∇f × G',
  },
  divcurl: {
    label: 'div(curl G) = 0',
    short: 'div(curl G)',
    lhsName: 'LHS: div(curl G)',
    rhsName: 'RHS: zero',
  },
  curlgrad: {
    label: 'curl(∇f) = 0',
    short: 'curl(∇f)',
    lhsName: 'LHS: curl(∇f)',
    rhsName: 'RHS: zero vector',
  },
};

const derive = (p) => {
  const key = IDENTS[p.ident] ? p.ident : 'divfG';
  const k = p.k, x = p.x, y = p.y;
  const P = [x, y, Z0];
  // Scalar field f and vector field G = (xy, yz, zx), plus their compositions.
  const f = (a, b, c) => k * (a * a + b * b + 0.5 * c * c);
  const G = (a, b, c) => [a * b, b * c, c * a];
  const fG = (a, b, c) => { const s = f(a, b, c), v = G(a, b, c); return [s * v[0], s * v[1], s * v[2]]; };
  const gradF = (a, b, c) => C.numGrad(f, [a, b, c], H_DIFF);
  const curlGv = (a, b, c) => C.numCurl(G, [a, b, c], H_DIFF);

  const fp = f(x, y, Z0), Gp = G(x, y, Z0);
  const gradf = C.numGrad(f, P, H_DIFF);
  const divG = C.numDiv(G, P, H_DIFF);
  const curlG = C.numCurl(G, P, H_DIFF);
  const isVec = key === 'curlfG' || key === 'curlgrad';
  let lhs, rhs;
  if (key === 'divfG') {
    lhs = C.numDiv(fG, P, H_DIFF);
    rhs = fp * divG + C.vdot(Gp, gradf);
  } else if (key === 'curlfG') {
    lhs = C.numCurl(fG, P, H_DIFF);
    rhs = C.vadd(C.vscale(curlG, fp), C.vcross(gradf, Gp));
  } else if (key === 'divcurl') {
    lhs = C.numDiv(curlGv, P, H_DIFF);
    rhs = 0;
  } else {
    lhs = C.numCurl(gradF, P, H_DIFF);
    rhs = [0, 0, 0];
  }
  const diff = isVec ? C.vmag(C.vsub(lhs, rhs)) : Math.abs(lhs - rhs);
  return { key, k, x, y, z: Z0, P, fp, Gp, gradf, divG, curlG, isVec, lhs, rhs, diff };
};

export default defineSim({
  id: 'sim1ident', title: 'Checking differential vector identities', kicker: 'Exploration · §1.6',
  sub: 'Each step checks one differential identity numerically on the pair f = k(x² + y² + ½z²) and G = (xy, yz, zx), evaluated at the fixed height z = 0.25. The left-hand side and the right-hand side are computed separately from the analytic fields, and their difference should be zero.',
  hint: 'Drag the probe P; switch identities or the strength k to see both sides stay equal',
  params: [
    { key: 'ident', type: 'seg', label: 'Identity to check', value: 'divfG', options: [
      { value: 'divfG', label: 'div(f G) = f div G + G · grad f' },
      { value: 'curlfG', label: 'curl(f G) = f curl G + grad f × G' },
      { value: 'divcurl', label: 'div(curl G) = 0' },
      { value: 'curlgrad', label: 'curl(grad f) = 0' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 0.8, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.6, unit: 'm' },
    { key: 'k', label: 'Strength constant <span class="sym">k</span> in f', min: 0.5, max: 2, step: 0.25, value: 1, unit: '' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: [
    { color: COL.v, label: 'Field G = (xy, yz, zx) in the slice z = 0.25' },
    { color: COL.e, label: 'Gradient ∇f at P (shown for the two product rules)' },
    { color: COL.a, label: 'Probe P (dragged, z = 0.25 fixed)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });

    // 11 x 11 arrow grid of the slice of G at z = 0.25: (G_x, G_y) = (xy, 0.25 y).
    const arrows = [];
    let vmax = 0;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const gx = -2.5 + i * 0.5, gy = -2.5 + j * 0.5;
        const v = C.VECTOR_FIELDS.mixed.V(gx, gy, Z0);
        const mag = Math.hypot(v[0], v[1]);
        arrows.push({ gx, gy, v, mag });
        if (mag > vmax) vmax = mag;
      }
    }
    const vref = Math.max(vmax, 1e-9);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 444, h); ctx.clip();
    for (let i = 0; i < arrows.length; i++) {
      const a = arrows[i];
      if (a.mag < 1e-9) continue;
      const t = clamp01(a.mag / vref);
      const len = 8 + 15 * t;
      const half = len / (2 * m.sc);
      const ux = a.v[0] / a.mag, uy = a.v[1] / a.mag;
      v2(ctx, m, a.gx - ux * half, a.gy - uy * half, a.gx + ux * half, a.gy + uy * half, COL.v, { width: 1.3 + 0.9 * t, head: 5 + 2 * t, alpha: 0.3 + 0.5 * t });
    }

    // Gradient of f at P (drawn only for the two product-rule identities).
    if (d.key === 'divfG' || d.key === 'curlfG') {
      const gm = Math.hypot(d.gradf[0], d.gradf[1]);
      if (gm > 1e-9) {
        const gref = 2 * p.k * 2.5 * Math.SQRT2;
        const len = 18 + 48 * clamp01(gm / gref);
        const ux = d.gradf[0] / gm, uy = d.gradf[1] / gm;
        v2(ctx, m, p.x, p.y, p.x + ux * len / m.sc, p.y + uy * len / m.sc, COL.e, { width: 3.9, head: 13, glow: 7 });
      }
    }
    ctx.restore();

    const offX = p.x > 1.5 ? -22 : 12, offY = p.y > 1.5 ? 18 : -12;
    pt2(ctx, m, p.x, p.y, 'P', COL.a, { ring: 11, dx: offX, dy: offY, r: 4.8 });
    tag(ctx, IDENTS[d.key].label + '   (z = 0.25)', 16, 21, COL.ink2, { size: 12.2 });
    const lhsTxt = d.isVec ? fvec(d.lhs, 3) : fnum(d.lhs, 4);
    const rhsTxt = d.isVec ? fvec(d.rhs, 3) : fnum(d.rhs, 4);
    tag(ctx, 'LHS = ' + lhsTxt + '   RHS = ' + rhsTxt + '   |LHS − RHS| = ' + fnum(d.diff, 3), 14, h - 14, COL.ink, { size: 11.2 });

    const lines = [
      [IDENTS[d.key].lhsName, d.isVec ? fvec(d.lhs, 4) : fnum(d.lhs, 4), COL.a],
      [IDENTS[d.key].rhsName, d.isVec ? fvec(d.rhs, 4) : fnum(d.rhs, 4), COL.a],
      ['Difference |LHS − RHS|', fnum(d.diff, 3), COL.f],
      ['Scalar f(P)', fnum(d.fp, 4), COL.b],
      ['Gradient ∇f(P)', fvec(d.gradf, 3), COL.e],
      ['Divergence ∇·G(P)', fnum(d.divG, 4), COL.j],
      ['Curl ∇×G(P)', fvec(d.curlG, 3), COL.j],
      ['Vector G(P)', fvec(d.Gp, 3), COL.v],
    ];
    infoPanel(ctx, 446, 22, 300, 'Identity check at P', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Slice shown: z = 0.25; arrows are (G_x, G_y) on the grid.', 446, 214, { size: 10.5, color: COL.ink2 });
    note(ctx, 'f = k(x² + y² + ½z²),  G = (xy, yz, zx),  k = ' + fnum(p.k, 3) + '.', 446, 238, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Both sides use central differences with h = 10⁻⁴.', 446, 262, { size: 10.5, color: COL.muted });
    note(ctx, 'Identities hold at every point: the residual is rounding.', 446, 286, { size: 10.5, color: COL.muted });
    if (d.key === 'curlgrad') note(ctx, 'curl(grad f) = 0 because mixed partials commute.', 446, 314, { size: 10.5, color: COL.muted });
    else if (d.key === 'divcurl') note(ctx, 'div(curl G) = 0 because mixed partials commute.', 446, 314, { size: 10.5, color: COL.muted });
    else note(ctx, 'The product rule works term by term on f and G.', 446, 314, { size: 10.5, color: COL.muted });
    void W;
  },
  readouts(p, d) {
    const I = IDENTS[d.key];
    const sixth = d.key === 'divfG'
      ? ro('Divergence ∇·G at P', fnum(d.divG, 4), '', COL.j)
      : ro('Curl ∇×G at P', fvec(d.curlG, 4), '', COL.j);
    return [
      ro(I.lhsName, d.isVec ? fvec(d.lhs, 4) : fnum(d.lhs, 4), '', COL.a),
      ro(I.rhsName, d.isVec ? fvec(d.rhs, 4) : fnum(d.rhs, 4), '', COL.a),
      ro('Difference |LHS − RHS|', fnum(d.diff, 3), '', COL.f),
      ro('Scalar f(P)', fnum(d.fp, 4), '', COL.b),
      ro('Gradient ∇f at P', fvec(d.gradf, 4), '', COL.e),
      sixth,
      ro('Vector G(P)', fvec(d.Gp, 4), '', COL.v),
      ro('Probe P (x, y, z)', '(' + fnum(p.x, 3) + ', ' + fnum(p.y, 3) + ', 0.25)', '', COL.a),
    ];
  },
  equations: (p, d) => {
    let first, fifth;
    if (d.key === 'divfG') {
      first = { tag: 'Product rule for the divergence of f G', tex: '\\nabla\\cdot(f\\mathbf{G})=f\\,\\nabla\\cdot\\mathbf{G}+\\mathbf{G}\\cdot\\nabla f' };
      fifth = { tag: 'Left side, right side and their difference at P', tex: '\\text{LHS}=' + fnum(d.lhs, 4) + ',\\quad \\text{RHS}=' + fnum(d.rhs, 4) + ',\\quad |\\text{diff}|=' + fnum(d.diff, 3) };
    } else if (d.key === 'curlfG') {
      first = { tag: 'Product rule for the curl of f G', tex: '\\nabla\\times(f\\mathbf{G})=f\\,\\nabla\\times\\mathbf{G}+\\nabla f\\times\\mathbf{G}' };
      fifth = { tag: 'Difference of the two sides at P (vectors, h = 10⁻⁴)', tex: '|\\text{LHS}-\\text{RHS}|=\\left|' + vtex(d.lhs) + '-' + vtex(d.rhs) + '\\right|=' + fnum(d.diff, 3) };
    } else if (d.key === 'divcurl') {
      first = { tag: 'Divergence of a curl always vanishes', tex: '\\nabla\\cdot(\\nabla\\times\\mathbf{G})=0' };
      fifth = { tag: 'Left side at P: divergence of the curl of G', tex: '\\nabla\\cdot(\\nabla\\times\\mathbf{G})=' + fnum(d.lhs, 3) + ',\\quad \\text{RHS}=0' };
    } else {
      first = { tag: 'Curl of a gradient always vanishes', tex: '\\nabla\\times(\\nabla f)=\\mathbf{0}' };
      fifth = { tag: 'Left side at P: curl of the gradient of f', tex: '\\nabla\\times(\\nabla f)=' + vtex(d.lhs) + ',\\quad \\text{RHS}=(0,0,0)' };
    }
    return [
      first,
      { tag: 'Fields used, evaluated at z = 0.25', tex: 'f=k\\left(x^2+y^2+\\tfrac{1}{2}z^2\\right),\\quad \\mathbf{G}=(xy,\\,yz,\\,zx)' },
      { tag: 'Derivatives of the scalar field and divergence of G', tex: '\\nabla f=k\\,(2x,\\,2y,\\,z),\\quad \\nabla\\cdot\\mathbf{G}=x+y+z' },
      { tag: 'Curl of G (mixed partials commute against the gradient)', tex: '\\nabla\\times\\mathbf{G}=(-y,\\,-z,\\,-x)' },
      fifth,
    ];
  },
  presets: [
    { label: 'div(f G) = f div G + G · ∇f at (0.8, 0.6), k = 1', params: { ident: 'divfG', x: 0.8, y: 0.6, k: 1 } },
    { label: 'curl(f G) = f curl G + ∇f × G at (0.8, 0.6), k = 1', params: { ident: 'curlfG', x: 0.8, y: 0.6, k: 1 } },
    { label: 'div(curl G) = 0 at (0.8, 0.6), k = 1', params: { ident: 'divcurl', x: 0.8, y: 0.6, k: 1 } },
    { label: 'curl(∇f) = 0 at (0.8, 0.6), k = 1', params: { ident: 'curlgrad', x: 0.8, y: 0.6, k: 1 } },
    { label: 'div(f G) at (−1, 0.5) with the stronger field k = 2', params: { ident: 'divfG', x: -1, y: 0.5, k: 2 } },
  ],
  steps: [
    { title: 'The product rule for div(f G)', params: { ident: 'divfG', x: 0.8, y: 0.6, k: 1 }, text: 'Both sides are computed independently at \\(P=(0.8,0.6,0.25)\\). The left side differentiates the product \\(f\\mathbf{G}\\) directly; the right side uses \\(f\\,\\nabla\\cdot\\mathbf{G}+\\mathbf{G}\\cdot\\nabla f\\). Here \\(\\nabla\\cdot\\mathbf{G}=x+y+z=1.65\\) and \\(\\nabla f=(1.6,1.2,0.25)\\). The readouts give 2.7 for both sides and a difference of \\(1.25\\times10^{-8}\\), which is just the error of the central differences with \\(h=10^{-4}\\).' },
    { title: 'The curl product rule needs ∇f × G', params: { ident: 'curlfG', x: 0.8, y: 0.6, k: 1 }, text: 'For the curl the product rule is \\(\\nabla\\times(f\\mathbf{G})=f\\,\\nabla\\times\\mathbf{G}+\\nabla f\\times\\mathbf{G}\\). The order in the cross product matters: it is \\(\\nabla f\\times\\mathbf{G}\\), not \\(\\mathbf{G}\\times\\nabla f\\), which would have the opposite sign. At \\(P=(0.8,0.6,0.25)\\) with \\(k=1\\), \\(\\nabla\\times\\mathbf{G}=(-0.6,-0.25,-0.8)\\); both sides give the same vector to four significant figures, and their difference has length \\(8.90\\times10^{-9}\\).' },
    { title: 'div(curl G) = 0', params: { ident: 'divcurl', x: 0.8, y: 0.6, k: 1 }, text: 'The vector field \\(\\mathbf{G}=(xy,yz,zx)\\) has \\(\\nabla\\times\\mathbf{G}=(-y,-z,-x)\\), which is not zero. Take its divergence anyway: \\(\\partial(-y)/\\partial x+\\partial(-z)/\\partial y+\\partial(-x)/\\partial z=0\\). The derivative of a curl is always divergence-free because each term is a mixed second derivative that cancels its partner, whatever the field \\(\\mathbf{G}\\) is. At P the numeric left side comes out exactly 0, because \\(\\nabla\\times\\mathbf{G}\\) is linear in the coordinates, so the central differences are exact and the three terms cancel.' },
    { title: 'curl(∇f) = 0', params: { ident: 'curlgrad', x: 0.8, y: 0.6, k: 1 }, text: 'The gradient \\(\\nabla f=k(2x,2y,z)\\) is a vector field built from \\(f\\). Computing its curl gives terms such as \\(\\partial(z)/\\partial y-\\partial(2y)/\\partial z=0-0\\): every component cancels because mixed partial derivatives commute. Drag the probe anywhere or change \\(k\\): the numeric curl of the gradient comes out exactly \\((0,0,0)\\) at every probe position, as the readout shows.' },
    { title: 'Both sides stay equal as the setup changes', params: { ident: 'divfG', x: -1, y: 0.5, k: 2 }, text: 'With \\(k=2\\) at \\((-1,0.5,0.25)\\) the fields double in size: \\(f(P)=2(1+0.25+0.03125)=2.5625\\), \\(\\mathbf{G}(P)=(-0.5,0.125,-0.25)\\) and \\(\\nabla f=(-4,2,0.5)\\). The left and right sides of the divergence product rule both change, yet their difference stays at the rounding level of the central differences. Try the other three identities at this point as well: each residual is tiny, so all four identities hold pointwise.' },
  ],
});