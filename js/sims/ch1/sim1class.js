// 1.9 Exploration - classify vector fields from divergence and curl (2-D slice z = 0).
import { COL, bg, circle } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const H_STEP = 1e-4;
const TOL = 1e-3;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const vtex = (v) => '(' + v.map((c) => fnum(c, 3)).join(',\\,') + ')';

const FIELDS = {
  source: {
    option: 'F = (x, y, z)', short: 'F = (x, y, z)', obj: C.VECTOR_FIELDS.source,
    singular: false, simplyConnected: true, domain: 'all of space (simply connected)',
    global: 'F = −∇V with V = −½(x² + y² + z²)',
    eqDiv: '\\nabla\\cdot\\mathbf{F}=1+1+1=3',
    eqCurl: '\\nabla\\times\\mathbf{F}=(0,0,0)',
  },
  rot: {
    option: 'F = (−y, x, 0)', short: 'F = (−y, x, 0)', obj: C.VECTOR_FIELDS.rot,
    singular: false, simplyConnected: true, domain: 'all of space (simply connected)',
    global: 'curl F = (0, 0, 2) everywhere',
    eqDiv: '\\nabla\\cdot\\mathbf{F}=0+0+0=0',
    eqCurl: '\\nabla\\times\\mathbf{F}=(0,0,1-(-1))=(0,0,2)',
  },
  mixed: {
    option: 'F = (xy, yz, zx)', short: 'F = (xy, yz, zx)', obj: C.VECTOR_FIELDS.mixed,
    singular: false, simplyConnected: true, globallyIrrotational: false, domain: 'all of space (simply connected)',
    global: 'curl F = (−y, −z, −x) is zero only at the origin',
    eqDiv: '\\nabla\\cdot\\mathbf{F}=y+z+x=x+y+z',
    eqCurl: '\\nabla\\times\\mathbf{F}=(-y,-z,-x)',
  },
  radial: {
    option: 'F = r / r^3 (singular at the origin)', short: 'F = r / r³', obj: C.VECTOR_FIELDS.radial,
    singular: true, simplyConnected: true, conservative: true, domain: 'space minus the origin (simply connected in 3D)',
    global: 'F = −∇V with V = 1/r on space minus the origin',
    eqDiv: '\\nabla\\cdot\\mathbf{F}=0\\quad(r>0)',
    eqCurl: '\\nabla\\times\\mathbf{F}=(0,0,0)\\quad(r>0)',
  },
  vortex: {
    option: 'F = (−y, x, 0) / rho^2 (singular on the z-axis)', short: 'F = (−y, x, 0) / ρ²', obj: C.VECTOR_FIELDS.vortex,
    singular: true, simplyConnected: false, conservative: false, domain: 'space minus the z-axis (not simply connected)',
    global: '∮F·dl = 2π around any loop linking the z-axis',
    eqDiv: '\\nabla\\cdot\\mathbf{F}=0\\quad(\\rho>0)',
    eqCurl: '\\nabla\\times\\mathbf{F}=(0,0,0)\\quad(\\rho>0)',
  },
};

const SHORT_CLASS = {
  'solenoidal and irrotational': 'solenoidal + irrotational',
  'solenoidal, rotational': 'solenoidal, rotational',
  'irrotational, not solenoidal': 'irrotational, not solenoidal',
  'neither solenoidal nor irrotational': 'neither (div, curl ≠ 0)',
};

const derive = (p) => {
  const key = FIELDS[p.field] ? p.field : 'source';
  const M = FIELDS[key];
  const x = p.x, y = p.y;
  const P = [x, y, 0];
  const V = (xx, yy, zz) => M.obj.V(xx, yy, zz);
  const Fp = V(x, y, 0);
  const divA = M.obj.div(x, y, 0);
  const curlA = M.obj.curl(x, y, 0);
  const singularP = !(Number.isFinite(divA) && curlA.every(Number.isFinite) && Fp.every(Number.isFinite));
  const Fmag = singularP ? NaN : C.vmag(Fp);
  const divN = singularP ? NaN : C.numDiv(V, P, H_STEP);
  const curlN = singularP ? [NaN, NaN, NaN] : C.numCurl(V, P, H_STEP);
  const cls = singularP ? null : C.classifyField(divA, curlA, {
    tol: TOL, simplyConnected: M.simplyConnected, conservative: M.conservative, globallyIrrotational: M.globallyIrrotational,
  });
  const classLong = singularP ? '— (singular point: field undefined)'
    : cls.label + ' — ' + (cls.conservative ? 'conservative' : 'not conservative') + ' (' + M.global + ')';
  const classShort = singularP ? '— (singular point)' : SHORT_CLASS[cls.label] || cls.label;
  // A caveat block is needed for a singularity or for a field whose zero curl at
  // this one point does not make it conservative (mixed at the origin).
  const caveat = M.singular || (M.globallyIrrotational === false && cls && cls.irrotational);
  return { key, M, x, y, P, V, Fp, Fmag, divA, curlA, divN, curlN, cls, classLong, classShort, singularP, caveat, Fzero: Fmag < 1e-12 };
};

export default defineSim({
  id: 'sim1class', title: 'Vector field classification lab', kicker: 'Exploration · §1.9',
  sub: 'At a point P the divergence ∇·F and the curl ∇×F describe the field locally. Zero divergence means solenoidal; zero curl means irrotational. A conservative field needs zero curl throughout a simply connected region: F = r/r³ is conservative on space minus the origin (V = 1/r) even though its flux is 4π, while the vortex around an excluded axis is the non-conservative counterexample.',
  hint: 'Drag the probe P; switch fields to compare divergence, curl and the classification at the probe',
  params: [
    { key: 'field', type: 'seg', label: 'Vector field', value: 'source', options: [
      { value: 'source', label: 'F = (x, y, z)' },
      { value: 'rot', label: 'F = (−y, x, 0)' },
      { value: 'mixed', label: 'F = (xy, yz, zx)' },
      { value: 'radial', label: 'F = r / r^3 (singular at the origin)' },
      { value: 'vortex', label: 'F = (−y, x, 0) / rho^2 (singular on the z-axis)' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 1, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.5, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: [
    { color: COL.b, label: 'Field arrows F(x, y, 0) on an 11 × 11 grid in the slice z = 0' },
    { color: COL.e, label: 'Field F(P) at the probe (dashed red ring: singular point)' },
    { color: COL.a, label: 'Probe P (dragged)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });

    // 11 x 11 arrow grid of the field in the slice z = 0 (samples near a singularity are skipped).
    const arrows = [];
    let vmax = 0;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const gx = -2.5 + i * 0.5, gy = -2.5 + j * 0.5;
        if (d.key === 'vortex' && Math.abs(gx) < 0.25) continue;
        if (d.key === 'radial' && Math.hypot(gx, gy) < 0.3) continue;
        const v = d.V(gx, gy, 0);
        if (!v || !v.every(Number.isFinite)) continue;
        const mag = Math.hypot(v[0], v[1]);
        if (!Number.isFinite(mag)) continue;
        arrows.push({ gx, gy, v, mag });
        if (mag > vmax) vmax = mag;
      }
    }
    const vref = Math.max(vmax, 1e-9);

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 440, h); ctx.clip();
    for (let i = 0; i < arrows.length; i++) {
      const a = arrows[i];
      if (a.mag < 1e-9) continue;
      const t = clamp01(a.mag / vref);
      const len = 9 + 15 * t;
      const half = len / (2 * m.sc);
      const ux = a.v[0] / a.mag, uy = a.v[1] / a.mag;
      v2(ctx, m, a.gx - ux * half, a.gy - uy * half, a.gx + ux * half, a.gy + uy * half, COL.b, { width: 1.3 + 0.9 * t, head: 5 + 2 * t, alpha: 0.3 + 0.5 * t });
    }

    // Field vector at the probe, drawn thick.
    if (!d.singularP && d.Fmag > 1e-9) {
      const t = clamp01(d.Fmag / vref);
      const len = (18 + 42 * t) / m.sc;
      const ux = d.Fp[0] / d.Fmag, uy = d.Fp[1] / d.Fmag;
      v2(ctx, m, d.x, d.y, d.x + ux * len, d.y + uy * len, COL.e, { width: 3.8, head: 12, glow: 6 });
    }
    if (d.singularP) circle(ctx, m.X(d.x), m.Y(d.y), 15, { color: COL.f, width: 2, dash: [3, 3] });
    ctx.restore();

    // Probe ring and label (kept inside the scene).
    const offX = d.x > 1.5 ? -22 : 12, offY = d.y > 1.5 ? 20 : -12;
    pt2(ctx, m, d.x, d.y, 'P', COL.a, { ring: 11, dx: offX, dy: offY, r: 4.8 });

    tag(ctx, d.M.option, 16, 21, COL.ink2, { size: 12.2 });
    if (d.singularP) tag(ctx, 'P is a singular point of this field: F, ∇·F and ∇×F are undefined there', 14, h - 14, COL.f, { size: 11.1 });
    else tag(ctx, 'F(P) = ' + fvec(d.Fp, 3) + '   ∇·F = ' + fnum(d.divA, 3) + '   ∇×F = ' + fvec(d.curlA, 3), 14, h - 14, COL.ink, { size: 11.1 });

    const fpTxt = d.singularP ? '— (singular point)' : fvec(d.Fp, 3);
    const divTxt = d.singularP ? '— (singular point)' : fnum(d.divA, 4);
    const curlTxt = d.singularP ? '— (singular point)' : fvec(d.curlA, 4);
    const numDivTxt = d.singularP ? '— (singular point)' : fnum(d.divN, 4);
    const numCurlTxt = d.singularP ? '— (singular point)' : fvec(d.curlN, 4);

    const lines = [
      ['Field', d.M.short, COL.ink2],
      ['F(P)', fpTxt, COL.e],
      ['Divergence ∇·F at P', divTxt, COL.a],
      ['Curl ∇×F at P', curlTxt, COL.j],
      ['Classification', d.classShort, d.M.singular ? COL.f : COL.eDark],
      ['Numeric divergence', numDivTxt, COL.a],
      ['Numeric curl', numCurlTxt, COL.j],
    ];
    infoPanel(ctx, 446, 22, 300, 'Field classification at the probe', lines, { h: 30 + lines.length * 19 + 8 });

    let y = 210;
    if (d.caveat) {
      if (d.key === 'radial') {
        note(ctx, 'Globally conservative: F = −∇V with V = 1/r', 446, y, { size: 10.5, weight: 800, color: COL.eDark });
        y += 17;
        note(ctx, 'Flux through any sphere about the origin is 4π, yet', 446, y, { size: 10.5, color: COL.ink2 });
        y += 17;
        note(ctx, '∇·F = 0 everywhere away from the removed origin.', 446, y, { size: 10.5, color: COL.ink2 });
        y += 22;
        note(ctx, 'R³ minus the origin is simply connected in 3D, so', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'zero curl there does guarantee a potential.', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'Grid arrows within r < 0.3 of the origin are not drawn.', 446, y, { size: 10.5, color: COL.muted });
      } else if (d.key === 'vortex') {
        note(ctx, 'NOT conservative: a loop around the z-axis gives 2π', 446, y, { size: 10.5, weight: 800, color: COL.f });
        y += 17;
        note(ctx, 'although ∇×F = 0 at every point off the z-axis.', 446, y, { size: 10.5, color: COL.ink2 });
        y += 22;
        note(ctx, 'The domain is space minus the z-axis (not simply', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'connected), so zero curl does not imply a potential.', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'Grid arrows on the column |x| < 0.25 are not drawn.', 446, y, { size: 10.5, color: COL.muted });
      } else {
        note(ctx, 'Zero curl at this single point is not enough:', 446, y, { size: 10.5, weight: 800, color: COL.f });
        y += 17;
        note(ctx, 'curl F = (−y, −z, −x) vanishes only at the origin.', 446, y, { size: 10.5, color: COL.ink2 });
        y += 17;
        note(ctx, 'Elsewhere curl ≠ 0, so F is not conservative.', 446, y, { size: 10.5, color: COL.ink2 });
        y += 22;
        note(ctx, 'Move the probe off (0, 0, 0) and curl becomes non-zero.', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'The domain is simply connected; the field is not', 446, y, { size: 10.5, color: COL.muted });
        y += 17;
        note(ctx, 'globally irrotational.', 446, y, { size: 10.5, color: COL.muted });
      }
    } else {
      // Notes follow the actual classification at P, so the rotating field is
      // never described as irrotational or conservative.
      const cl = d.cls || { solenoidal: false, irrotational: false, conservative: false };
      note(ctx, cl.solenoidal ? 'Zero divergence: solenoidal (no source or sink at P).' : 'Non-zero divergence: not solenoidal — P is a source or sink.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, cl.irrotational ? 'Zero curl at P: irrotational (a paddle wheel does not spin).' : 'Non-zero curl at P: rotational — a paddle wheel would spin.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, cl.conservative ? 'Zero curl throughout a simply connected region: conservative.'
        : cl.irrotational ? 'Zero curl here is not enough: F is not conservative.'
          : 'Non-zero curl means no potential: F is not conservative.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
      note(ctx, 'Tolerance: |div| ≤ 10⁻³ and |curl| ≤ 10⁻³ count as zero.', 446, y, { size: 10.5, color: COL.muted });
      y += 17;
      note(ctx, 'Numeric derivatives use central differences with h = 10⁻⁴.', 446, y, { size: 10.5, color: COL.muted });
      y += 17;
      if (d.singularP) note(ctx, 'P lies on the singularity: the field is undefined there.', 446, y, { size: 10.5, color: COL.f });
      else if (d.key === 'mixed') note(ctx, 'Drag the probe P: the curl of the mixed field changes with P.', 446, y, { size: 10.5, color: COL.muted });
      else note(ctx, 'Move the probe P: for this field both derivatives are constant.', 446, y, { size: 10.5, color: COL.muted });
    }
    void W;
  },
  readouts(p, d) {
    const fpTxt = d.singularP ? '— (singular point)' : fvec(d.Fp, 4);
    const divTxt = d.singularP ? '— (singular point)' : fnum(d.divA, 4);
    const curlTxt = d.singularP ? '— (singular point)' : fvec(d.curlA, 4);
    const numDivTxt = d.singularP ? '— (singular point)' : fnum(d.divN, 4);
    const numCurlTxt = d.singularP ? '— (singular point)' : fvec(d.curlN, 4);
    return [
      ro('Field', d.M.option, '', COL.ink2),
      ro('Divergence ∇·F at P (analytic)', divTxt, '', COL.a),
      ro('Curl ∇×F at P (analytic)', curlTxt, '', COL.j),
      ro('Classification at P', d.classLong, '', d.M.singular ? COL.f : COL.eDark),
      ro('Numeric divergence (h = 10⁻⁴)', numDivTxt, '', COL.a),
      ro('Numeric curl (h = 10⁻⁴)', numCurlTxt, '', COL.j),
      ro('Vector F(P)', fpTxt, '', COL.e),
      ro('Probe position P = (x, y, 0)', '(' + fnum(d.x, 2) + ', ' + fnum(d.y, 2) + ', 0)', 'm', COL.a),
    ];
  },
  equations: (p, d) => {
    const curDiv = d.singularP ? '\\text{—}' : fnum(d.divA, 3);
    const curCurl = d.singularP ? '\\text{—}' : vtex(d.curlA);
    let last;
    if (d.key === 'radial') last = { tag: 'Globally conservative V = 1/r; flux 4π comes from the removed origin', tex: '\\mathbf{F}=\\frac{\\mathbf{r}}{r^3}=-\\nabla\\!\\left(\\frac{1}{r}\\right),\\qquad \\oint_S\\mathbf{F}\\cdot d\\mathbf{A}=4\\pi\\quad(r>0)' };
    else if (d.key === 'vortex') last = { tag: 'Global test: circulation around the z-axis (not conservative)', tex: '\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}=2\\pi\\quad\\text{although}\\quad\\nabla\\times\\mathbf{F}=0\\ (\\rho>0)' };
    else if (d.key === 'mixed') last = { tag: 'Curl vanishes only at the origin — not globally irrotational', tex: '\\nabla\\times\\mathbf{F}=(-y,-z,-x)\\neq\\mathbf{0}\\quad\\text{unless}\\quad x=y=z=0' };
    else last = { tag: 'Simply connected region: zero curl gives a conservative field', tex: '\\nabla\\times\\mathbf{F}=0\\quad\\text{and simply connected}\\quad\\Rightarrow\\quad\\mathbf{F}=-\\nabla V' };
    return [
      { tag: 'Divergence: scalar, flux per unit volume', tex: '\\nabla\\cdot\\mathbf{F}=\\frac{\\partial F_x}{\\partial x}+\\frac{\\partial F_y}{\\partial y}+\\frac{\\partial F_z}{\\partial z}' },
      { tag: 'Curl: vector, circulation per unit area', tex: '\\nabla\\times\\mathbf{F}=\\left(\\partial_yF_z-\\partial_zF_y,\\ \\partial_zF_x-\\partial_xF_z,\\ \\partial_xF_y-\\partial_yF_x\\right)' },
      { tag: 'Analytic derivatives of the chosen field', tex: d.M.eqDiv + ',\\qquad ' + d.M.eqCurl },
      { tag: 'Values at the probe (P lies in the slice z = 0)', tex: '\\nabla\\cdot\\mathbf{F}=' + curDiv + ',\\qquad \\nabla\\times\\mathbf{F}=' + curCurl },
      last,
    ];
  },
  presets: [
    { label: 'Source field at (1, 0.5): div 3, curl 0 → irrotational, not solenoidal', params: { field: 'source', x: 1, y: 0.5 } },
    { label: 'Rotating field at (1, 0.5): div 0, curl (0, 0, 2) → solenoidal, rotational', params: { field: 'rot', x: 1, y: 0.5 } },
    { label: 'Mixed field at (1, 0.5): div 1.5, curl (−0.5, 0, −1) → neither', params: { field: 'mixed', x: 1, y: 0.5 } },
    { label: 'Radial field r/r³ at (1, 0.5): div 0, curl 0 → conservative (V = 1/r); flux 4π', params: { field: 'radial', x: 1, y: 0.5 } },
    { label: 'Vortex field at (1, 0.5): div 0, curl 0 off-axis → not conservative; circulation 2π', params: { field: 'vortex', x: 1, y: 0.5 } },
  ],
  steps: [
    { title: 'How to classify a field from div and curl', params: { field: 'source', x: 1, y: 0.5 }, text: 'Two derivatives decide the local type of a field at P: the scalar divergence \\(\\nabla\\cdot\\mathbf{F}\\) and the vector curl \\(\\nabla\\times\\mathbf{F}\\). At \\(P=(1,0.5,0)\\) the field \\(\\mathbf{F}=(x,y,z)\\) gives \\(\\mathbf{F}(P)=(1,0.5,0)\\), \\(\\nabla\\cdot\\mathbf{F}=3\\) and \\(\\nabla\\times\\mathbf{F}=(0,0,0)\\). Comparing with the tolerance \\(10^{-3}\\): zero curl makes it irrotational, non-zero divergence makes it not solenoidal, so the classification reads irrotational, not solenoidal.' },
    { title: 'Source field: divergence 3, curl 0', params: { field: 'source', x: 1, y: 0.5 }, text: 'The source field \\(\\mathbf{F}=(x,y,z)\\) has \\(F_x=x\\), \\(F_y=y\\) and \\(F_z=z\\). Each component contributes 1 to the divergence, so \\(\\nabla\\cdot\\mathbf{F}=1+1+1=3\\) everywhere, and every cross derivative cancels: \\(\\nabla\\times\\mathbf{F}=(0,0,0)\\). At \\(P=(1,0.5,0)\\) the numeric derivatives agree, giving 3.000 and \\((0,0,0)\\). The field is irrotational but not solenoidal: arrows spread outward from every point.' },
    { title: 'Rotating field: divergence 0, curl (0, 0, 2)', params: { field: 'rot', x: 1, y: 0.5 }, text: 'For \\(\\mathbf{F}=(-y,x,0)\\) the divergence is \\(0+0+0=0\\), but \\((\\nabla\\times\\mathbf{F})_z=\\partial F_y/\\partial x-\\partial F_x/\\partial y=1-(-1)=2\\). At \\(P=(1,0.5,0)\\) the field vector is \\((-0.5,1,0)\\), and the readouts show \\(\\nabla\\times\\mathbf{F}=(0,0,2)\\), reproduced numerically as \\((0,0,2)\\). Zero divergence makes it solenoidal and non-zero curl makes it rotational; the arrows circle the origin and no potential exists.' },
    { title: 'Radial field r / r³: conservative with V = 1/r', params: { field: 'radial', x: 1, y: 0.5 }, text: 'Away from the origin the inverse-square field \\(\\mathbf{F}=\\mathbf{r}/r^3\\) has \\(\\nabla\\cdot\\mathbf{F}=0\\) and \\(\\nabla\\times\\mathbf{F}=(0,0,0)\\). At \\(P=(1,0.5,0)\\) it is solenoidal and irrotational; more importantly, curl vanishes everywhere on its domain, space minus the origin. That domain is simply connected in three dimensions (a loop can slip off the missing point), so \\(\\mathbf{F}\\) is conservative: \\(\\mathbf{F}=-\\nabla V\\) with \\(V=1/r\\). The flux through any sphere around the origin is \\(4\\pi\\) — that is the source at the removed point, not a circulation obstruction. The field is not source-free at the origin, but it is conservative everywhere else.' },
    { title: 'Vortex field: zero curl, yet circulation 2π — not conservative', params: { field: 'vortex', x: 1, y: 0.5 }, text: 'The vortex field \\(\\mathbf{F}=(-y,x,0)/\\rho^2\\) has \\(\\nabla\\cdot\\mathbf{F}=0\\) and \\(\\nabla\\times\\mathbf{F}=(0,0,0)\\) everywhere off the z-axis, so at \\(P=(1,0.5,0)\\) the local classification is again solenoidal and irrotational. But a loop encircling the z-axis gives \\(\\oint\\mathbf{F}\\cdot d\\mathbf{l}=2\\pi\\), independent of its radius and shape. The domain, space minus the z-axis, is not simply connected: the loop cannot shrink to a point without crossing the excluded axis, so zero curl does not imply a potential. This is the genuine non-conservative example.' },
  ],
});