// 1.5 Exploration - curl of a vector field.
import { COL, bg, circle, dot, line, text } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const H_STEP = 1e-4;
const RHO = 0.2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const vtex = (v) => '(' + v.map((c) => fnum(c, 3)).join(',\\,') + ')';

const FIELDS = {
  rot: { label: 'F = (−y, x, 0)', lines: ['Rotating field: curl = (0, 0, 2) at every point.'] },
  shear: { label: 'F = (y, 0, 0)', lines: ['Shear flow: curl = (0, 0, −1), clockwise, everywhere.'] },
  uniform: { label: 'F = (1, 0, 0)', lines: ['Uniform field: nothing circulates, curl = 0 everywhere.'] },
  source: { label: 'F = (x, y, z) on z = 0', lines: ['Radial slice: nothing circulates, curl = 0 everywhere.'] },
};

const derive = (p) => {
  const key = C.VECTOR_FIELDS[p.field] ? p.field : 'rot';
  const F = C.VECTOR_FIELDS[key];
  const x = p.x, y = p.y;
  const P = [x, y, 0];
  const Fp = F.V(x, y, 0);
  const Fmag = C.vmag(Fp);
  const curlA = F.curl(x, y, 0);
  const curlN = C.numCurl(F.V, P, H_STEP);
  const diff = Math.hypot(curlN[0] - curlA[0], curlN[1] - curlA[1], curlN[2] - curlA[2]);
  const loop = (t) => [x + RHO * Math.cos(t), y + RHO * Math.sin(t), 0];
  const circ = C.circulation(F.V, loop, 120);
  const area = Math.PI * RHO * RHO;
  const curlCirc = circ / area;
  const curlAz = curlA[2];
  const sense = curlAz > 1e-9 ? 1 : curlAz < -1e-9 ? -1 : 0;
  return { key, F, x, y, Fp, Fmag, curlA, curlAz, curlN, diff, circ, area, curlCirc, sense };
};

// Curl symbol: dot = out of the page (+z), cross = into the page (-z).
const curlMark = (ctx, cx, cy, r, sense, color) => {
  circle(ctx, cx, cy, r, { color, width: 2.2, fill: 'rgba(255,255,255,.92)', dash: sense === 0 ? [4, 3] : undefined });
  if (sense > 0) dot(ctx, cx, cy, Math.max(1.9, r * 0.3), color);
  else if (sense < 0) {
    const q = r * 0.46;
    line(ctx, cx - q, cy - q, cx + q, cy + q, { color, width: 2.2 });
    line(ctx, cx + q, cy - q, cx - q, cy + q, { color, width: 2.2 });
  }
};

export default defineSim({
  id: 'sim1curl', title: 'Curl of a vector field', kicker: 'Exploration · §1.5',
  sub: 'The curl ∇×F of a vector field is the circulation of F around a tiny closed loop, divided by the loop area, with its direction given by the right-hand rule along the loop axis. A field that circulates like a vortex has a non-zero curl; a uniform or purely radial field has none.',
  hint: 'Drag the probe P; switch vector fields to compare how the field circulates around the loop',
  params: [
    { key: 'field', type: 'seg', label: 'Vector field', value: 'rot', options: [
      { value: 'rot', label: 'F = (−y, x, 0)' },
      { value: 'shear', label: 'F = (y, 0, 0)' },
      { value: 'uniform', label: 'F = (1, 0, 0)' },
      { value: 'source', label: 'F = (x, y, z) on z = 0' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 0.8, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.6, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: [
    { color: COL.b, label: 'Field F = (F_x, F_y, 0) in the slice z = 0' },
    { color: COL.e, label: 'Loop of radius ρ = 0.2 around P and circulation sense' },
    { color: COL.a, label: 'Probe P (dragged)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);
    const F = d.F, FL = FIELDS[d.key];

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });

    // 11 x 11 arrow grid of the 2-D field (F_x, F_y) sampled at z = 0.
    const arrows = [];
    let vmax = 0;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const gx = -2.5 + i * 0.5, gy = -2.5 + j * 0.5;
        const v = F.V(gx, gy, 0);
        const mag = Math.hypot(v[0], v[1]);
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
      const len = 8 + 15 * t;
      const half = len / (2 * m.sc);
      const ux = a.v[0] / a.mag, uy = a.v[1] / a.mag;
      v2(ctx, m, a.gx - ux * half, a.gy - uy * half, a.gx + ux * half, a.gy + uy * half, COL.b, { width: 1.3 + 0.9 * t, head: 5 + 2 * t, alpha: 0.3 + 0.5 * t });
    }

    // The tiny loop around P and small arrows showing the circulation sense.
    const px = m.X(p.x), py = m.Y(p.y), lr = RHO * m.sc;
    circle(ctx, px, py, lr, { color: COL.faint, width: 1.6, dash: [5, 4] });
    if (d.sense !== 0) {
      const da = 0.42 * d.sense;
      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * Math.PI * 2 + 0.3;
        const sx = p.x + RHO * Math.cos(a0), sy = p.y + RHO * Math.sin(a0);
        const ex = p.x + RHO * Math.cos(a0 + da), ey = p.y + RHO * Math.sin(a0 + da);
        v2(ctx, m, sx, sy, ex, ey, COL.e, { width: 2.3, head: 6, alpha: 0.95 });
      }
    }

    // Field vector at the probe, drawn thick.
    if (d.Fmag > 1e-9) {
      const t = clamp01(d.Fmag / vref);
      const len = (16 + 26 * t) / m.sc;
      const ux = d.Fp[0] / d.Fmag, uy = d.Fp[1] / d.Fmag;
      v2(ctx, m, p.x, p.y, p.x + ux * len, p.y + uy * len, COL.bDark, { width: 3.4, head: 11, glow: 5 });
    }

    // Curl symbol near P: out of the page (dot) or into the page (cross).
    const markR = 7 + 4 * clamp01(Math.abs(d.curlAz) / 2);
    const mx = Math.min(418, Math.max(34, px + 40));
    const my = Math.min(442, Math.max(34, py - 40));
    const markCol = d.sense > 0 ? COL.j : d.sense < 0 ? COL.f : COL.faint;
    curlMark(ctx, mx, my, markR, d.sense, markCol);
    const markTxt = d.sense > 0 ? 'curl out of page (+z)' : d.sense < 0 ? 'curl into page (−z)' : 'curl = 0';
    if (mx > 330) tag(ctx, markTxt, mx - markR - 7, my, markCol, { size: 10.5, align: 'right' });
    else tag(ctx, markTxt, mx + markR + 7, my, markCol, { size: 10.5 });
    ctx.restore();

    const offX = p.x > 1.5 ? -22 : 12, offY = p.y > 1.5 ? 18 : -12;
    pt2(ctx, m, p.x, p.y, 'P', COL.a, { ring: 11, dx: offX, dy: offY, r: 4.8 });
    tag(ctx, FL.label + '   (slice z = 0)', 16, 21, COL.ink2, { size: 12.2 });
    tag(ctx, 'F(P) = ' + fvec(d.Fp, 3) + '   (∇×F)_z = ' + fnum(d.curlAz, 3) + '   circulation ÷ area = ' + fnum(d.curlCirc, 4), 14, h - 14, COL.ink, { size: 11.2 });

    const lines = [
      ['Curl ∇×F (analytic)', fvec(d.curlA, 3), COL.a],
      ['Curl z-component (∇×F)_z', fnum(d.curlAz, 4), COL.a],
      ['Circulation ÷ loop area', fnum(d.curlCirc, 4), COL.e],
      ['Numerical curl', fvec(d.curlN, 3), COL.j],
      ['|analytic − numeric|', fnum(d.diff, 3), COL.muted],
      ['Vector at P, F(P)', fvec(d.Fp, 3), COL.b],
      ['Magnitude |F(P)|', fnum(d.Fmag, 4), COL.b],
    ];
    infoPanel(ctx, 446, 22, 300, 'Curl at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Curl = circulation of F around a tiny loop ÷ its area.', 446, 214, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Loop ρ = 0.2; orange arrows show the circulation sense.', 446, 238, { size: 10.5, color: COL.ink2 });
    note(ctx, FL.lines[0], 446, 262, { size: 10.5, color: COL.ink2 });
    note(ctx, '⊙ = curl out of the page (+z); ⊗ = curl into the page (−z).', 446, 290, { size: 10.5, color: COL.muted });
    note(ctx, 'Drag P: these fields have the same curl at every point.', 446, 314, { size: 10.5, color: COL.muted });
    void text; void W;
  },
  readouts(p, d) {
    return [
      ro('Curl ∇×F (analytic)', fvec(d.curlA, 4), '', COL.a),
      ro('Curl z-component (∇×F)_z', fnum(d.curlAz, 4), '', COL.a),
      ro('Circulation ÷ loop area', fnum(d.curlCirc, 4), '', COL.e),
      ro('Numerical curl (h = 10⁻⁴)', fvec(d.curlN, 4), '', COL.j),
      ro('|analytic − numeric|', fnum(d.diff, 3), '', COL.muted),
      ro('Vector at P, F(P)', fvec(d.Fp, 4), '', COL.b),
      ro('Magnitude |F(P)|', fnum(d.Fmag, 4), '', COL.b),
      ro('Field', FIELDS[d.key].label, '', COL.ink2),
    ];
  },
  equations: (p, d) => {
    let third;
    if (d.key === 'rot') third = { tag: 'Rotating field F = (−y, x, 0)', tex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,1-(-1))=(0,0,2)' };
    else if (d.key === 'shear') third = { tag: 'Shear field F = (y, 0, 0)', tex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,0-1)=(0,0,-1)' };
    else if (d.key === 'uniform') third = { tag: 'Uniform field F = (1, 0, 0)', tex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,0-0)=(0,0,0)' };
    else third = { tag: 'Radial field F = (x, y, z) evaluated on z = 0', tex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,1-1)=(0,0,0)' };
    return [
      { tag: 'Curl: circulation per unit area of a tiny loop', tex: '(\\nabla\\times\\mathbf{F})\\cdot\\hat{\\mathbf{n}}=\\lim_{\\Delta A\\to0}\\frac{1}{\\Delta A}\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}' },
      { tag: 'For a field in the xy-plane only the z-component survives', tex: '(\\nabla\\times\\mathbf{F})_z=\\frac{\\partial F_y}{\\partial x}-\\frac{\\partial F_x}{\\partial y}' },
      third,
      { tag: 'Circulation ÷ area of the loop at P (ρ = 0.2)', tex: '\\frac{\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}}{\\pi\\rho^2}=\\frac{' + fnum(d.circ, 4) + '}{' + fnum(d.area, 4) + '}=' + fnum(d.curlCirc, 4) },
      { tag: 'Analytic and numerical curl at P', tex: '\\nabla\\times\\mathbf{F}=' + vtex(d.curlA) + ',\\quad \\text{numeric }' + vtex(d.curlN) },
    ];
  },
  presets: [
    { label: 'Rotating field F = (−y, x, 0) at (0.8, 0.6): curl = (0, 0, 2)', params: { field: 'rot', x: 0.8, y: 0.6 } },
    { label: 'Rotating field probed at the origin: F = 0, curl still (0, 0, 2)', params: { field: 'rot', x: 0, y: 0 } },
    { label: 'Shear field F = (y, 0, 0) at (1, 0.5): curl = (0, 0, −1)', params: { field: 'shear', x: 1, y: 0.5 } },
    { label: 'Uniform field F = (1, 0, 0) at the origin: curl = 0', params: { field: 'uniform', x: 0, y: 0 } },
    { label: 'Radial field F = (x, y, z) at (1, 0.5) on z = 0: curl = 0', params: { field: 'source', x: 1, y: 0.5 } },
  ],
  steps: [
    { title: 'Curl is circulation per unit area', params: { field: 'rot', x: 0.8, y: 0.6 }, text: 'In the rotating field \\(\\mathbf{F}=(-y,x,0)\\) the orange arrows run counter-clockwise around the dashed loop of radius \\(\\rho=0.2\\) centred on P. Summing \\(\\mathbf{F}\\cdot d\\mathbf{l}\\) once around the loop gives about 0.2513, while the enclosed area is \\(\\pi\\rho^2\\approx0.1257\\). Dividing gives circulation ÷ area \\(=2.000\\), the z-component of the curl. The symbol near P is a dot: the curl points out of the page.' },
    { title: 'Rotating field: curl = (0, 0, 2)', params: { field: 'rot', x: 0, y: 0 }, text: 'Drag the probe to the origin, where \\(\\mathbf{F}(P)=(0,0,0)\\). Even though the field vector vanishes there, the loop still encloses circulating arrows: circulation ÷ area is 2, and the central-difference curl reads \\((0,0,2)\\). Analytically \\((\\nabla\\times\\mathbf{F})_z=\\partial F_y/\\partial x-\\partial F_x/\\partial y=1-(-1)=2\\) at every point of the plane.' },
    { title: 'Shear flow: curl = (0, 0, −1)', params: { field: 'shear', x: 1, y: 0.5 }, text: 'Switch to \\(\\mathbf{F}=(y,0,0)\\). Above the x-axis the arrows point right and below it they point left, so a small paddle wheel at P turns clockwise: the circulation around the loop is negative and circulation ÷ area reads −1. Only \\(-\\partial F_x/\\partial y=-1\\) survives, so \\(\\nabla\\times\\mathbf{F}=(0,0,-1)\\) and the symbol near P is a cross: the curl points into the page.' },
    { title: 'Uniform and radial fields have zero curl', params: { field: 'uniform', x: 0, y: 0 }, text: 'For the uniform field \\(\\mathbf{F}=(1,0,0)\\) every arrow has the same length and direction. Whatever enters the loop on the left leaves on the right, so the circulation vanishes (up to quadrature rounding near 10⁻¹⁰) and the curl is exactly \\((0,0,0)\\); the loop has no circulation arrows. Choose the radial field \\(\\mathbf{F}=(x,y,z)\\) on \\(z=0\\) at \\((1,0.5)\\): its arrows spread straight out of P with nothing going round, and again the curl is 0.' },
    { title: 'The curl is the same at every point', params: { field: 'rot', x: -1.5, y: -1 }, text: 'Drag the probe to \\((-1.5,-1)\\): the field vector there is \\(\\mathbf{F}(P)=(1,-1.5,0)\\), so the thick arrow swings to point up and left with length about 1.803. Yet the circulation ÷ area still reads 2.000 and the numerical curl is still \\((0,0,2)\\). Both this field and the shear field are linear in \\((x,y)\\), so their curl is a constant vector; only a field with a non-linear pattern would show a curl that changes from point to point.' },
  ],
});
