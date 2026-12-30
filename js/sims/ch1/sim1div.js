// 1.5 Exploration - divergence of a vector field.
import { COL, bg } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note, W, H } from './_shared.js';

const H_STEP = 1e-4;
const H_BOX = 0.2;
const STYLES = {
  source: { color: COL.b },
  uniform: { color: COL.m },
  stretch: { color: COL.v },
  mixed: { color: COL.a },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const vec2len = (v) => Math.hypot(v[0], v[1]);

const derive = (p) => {
  const key = C.VECTOR_FIELDS[p.field] ? p.field : 'source';
  const F = C.VECTOR_FIELDS[key];
  const x = p.x, y = p.y, h = H_BOX;
  const Vp = F.V(x, y, 0);
  const Vmag = C.vmag(Vp);
  const divAna = F.div(x, y, 0);
  const divNum = C.numDiv(F.V, [x, y, 0], H_STEP);
  const diff = Math.abs(divAna - divNum);
  const flux = C.fluxBox(F.V, { x0: x - h, x1: x + h, y0: y - h, y1: y + h, z0: -h, z1: h, n: 4 });
  const vol = 8 * h * h * h;
  const divFlux = flux / vol;
  const V0 = F.V(0, 0, 0);
  return { key, F, color: STYLES[key].color, x, y, h, Vp, Vmag, divAna, divNum, diff, flux, vol, divFlux, V0, V0mag: C.vmag(V0) };
};

export default defineSim({
  id: 'sim1div', title: 'Divergence of a vector field', kicker: 'Exploration · §1.5',
  sub: 'The divergence ∇·V at a point is the net outward flux of V through an infinitesimal closed surface, divided by the volume it encloses. Positive divergence means a source, negative divergence a sink, and zero divergence means the flow in balances the flow out.',
  hint: 'Drag the probe P; switch vector fields to compare their divergence',
  params: [
    { key: 'field', type: 'seg', label: 'Vector field', value: 'source', options: [
      { value: 'source', label: 'V = (x, y, z)' },
      { value: 'uniform', label: 'V = (1, 0, 0)' },
      { value: 'stretch', label: 'V = (x, 0, 0)' },
      { value: 'mixed', label: 'V = (xy, yz, zx)' },
    ] },
    { key: 'x', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 0.8, unit: 'm' },
    { key: 'y', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.6, unit: 'm' },
  ],
  drag: { x: 'x', y: 'y' },
  legend: (P, d) => [
    { color: (d && d.color) || COL.b, label: 'Field arrows in the slice z = 0' },
    { color: COL.a, label: 'Probe P (dragged)' },
    { color: COL.j, label: 'Dashed test cube (half-size h = 0.2 m)' },
    { color: COL.e, label: 'Orange arrow: outward flux across a side face' },
    { color: COL.b, label: 'Blue arrow: inward flux across a side face' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(222, 238, 82);
    const F = d.F;

    axes2(ctx, m, [-2.5, 2.5], [-2.5, 2.5], { step: 0.5 });

    // Sample the 2-D slice of the field on an 11 x 11 grid.
    const samples = [];
    let vmax = 0;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const gx = -2.5 + i * 0.5, gy = -2.5 + j * 0.5;
        const v = F.V(gx, gy, 0), mag = vec2len(v);
        samples.push({ gx, gy, v, mag });
        if (mag > vmax) vmax = mag;
      }
    }
    const vref = Math.max(vmax, 1e-9);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 440, h); ctx.clip();
    for (let i = 0; i < samples.length; i++) {
      const a = samples[i];
      if (a.mag < 1e-9) continue;
      const t = clamp01(a.mag / vref);
      const len = 8 + 16 * t;
      const half = len / (2 * m.sc);
      const ux = a.v[0] / a.mag, uy = a.v[1] / a.mag;
      v2(ctx, m, a.gx - ux * half, a.gy - uy * half, a.gx + ux * half, a.gy + uy * half, d.color, { width: 1.3 + 1.0 * t, head: 5 + 2 * t, alpha: 0.28 + 0.55 * t });
    }

    // Small cube (drawn as its z = 0 square) centred on the probe.
    const x0 = p.x - d.h, x1 = p.x + d.h, y0 = p.y - d.h, y1 = p.y + d.h;
    ctx.save();
    ctx.fillStyle = 'rgba(22,163,74,.10)';
    ctx.strokeStyle = COL.j; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.rect(m.X(x0), m.Y(y1), (x1 - x0) * m.sc, (y1 - y0) * m.sc); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Thick field vector at the probe.
    if (d.Vmag > 1e-9) {
      const len = 16 + 30 * clamp01(d.Vmag / vref);
      const ux = d.Vp[0] / d.Vmag, uy = d.Vp[1] / d.Vmag;
      v2(ctx, m, p.x, p.y, p.x + ux * len / m.sc, p.y + uy * len / m.sc, COL.e, { width: 3.4, head: 11, glow: 5 });
    }

    // Outward / inward arrows at the four side-face centres in the slice.
    const faces = [
      { fx: x1, fy: p.y, nx: 1, ny: 0 },
      { fx: x0, fy: p.y, nx: -1, ny: 0 },
      { fx: p.x, fy: y1, nx: 0, ny: 1 },
      { fx: p.x, fy: y0, nx: 0, ny: -1 },
    ];
    const comps = [];
    let cmax = 0;
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const v = F.V(f.fx, f.fy, 0);
      const c = v[0] * f.nx + v[1] * f.ny;
      comps.push(c);
      if (Math.abs(c) > cmax) cmax = Math.abs(c);
    }
    const cref = Math.max(cmax, 1e-9);
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i], c = comps[i];
      if (Math.abs(c) < 1e-9) continue;
      const t = clamp01(Math.abs(c) / cref);
      const len = (6 + 20 * t) / m.sc;
      const sgn = c > 0 ? 1 : -1;
      const col = c > 0 ? COL.e : COL.b;
      v2(ctx, m, f.fx, f.fy, f.fx + f.nx * sgn * len, f.fy + f.ny * sgn * len, col, { width: 2.5, head: 8, alpha: 0.95 });
    }
    ctx.restore();

    const offX = p.x > 1.5 ? -22 : 12, offY = p.y > 1.5 ? 18 : -12;
    pt2(ctx, m, p.x, p.y, 'P', COL.a, { ring: 11, dx: offX, dy: offY, r: 4.8 });
    tag(ctx, F.label, 16, 21, d.color, { size: 12.2 });
    tag(ctx, '∇·V = ' + fnum(d.divAna, 3) + '   V(P) = ' + fvec(d.Vp, 3) + '   |V| = ' + fnum(d.Vmag, 4), 14, h - 14, COL.ink, { size: 11.1 });

    const lines = [
      ['Analytic divergence ∇·V', fnum(d.divAna, 4), COL.a],
      ['Numerical divergence (h = 10⁻⁴)', fnum(d.divNum, 4), COL.e],
      ['Cube flux ÷ volume (h = ' + fnum(d.h, 2) + ')', fnum(d.divFlux, 4), COL.j],
      ['|analytic − numeric|', fnum(d.diff, 3), COL.muted],
      ['Test cube volume ΔV = 8h³ (m³)', fnum(d.vol, 3), COL.muted],
      ['Vector V(P)', fvec(d.Vp, 3), COL.b],
      ['Magnitude |V(P)|', fnum(d.Vmag, 4), COL.b],
      ['Field', F.label, COL.ink2],
    ];
    infoPanel(ctx, 446, 22, 300, 'Divergence at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Flux is summed over all six faces of the small cube.', 446, 230, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Positive divergence: net outflow; negative: net inflow.', 446, 250, { size: 10.5, color: COL.ink2 });
    note(ctx, 'The dashed square is the z = 0 slice of the cube; the', 446, 274, { size: 10.5, color: COL.muted });
    note(ctx, 'hidden top and bottom faces also carry flux outward.', 446, 292, { size: 10.5, color: COL.muted });
    note(ctx, 'Shrinking h makes flux ÷ volume approach ∇·V.', 446, 316, { size: 10.5, color: COL.muted });

    // Outward component V · n at the four side-face centres (the four arrows in the slice).
    const compsTxt = (c) => (c > 1e-9 ? '+' : '') + fnum(c, 3);
    const faceLines = [
      ['Right face (+x)', compsTxt(comps[0]), comps[0] > 1e-9 ? COL.eDark : comps[0] < -1e-9 ? COL.bDark : COL.muted],
      ['Left face (−x)', compsTxt(comps[1]), comps[1] > 1e-9 ? COL.eDark : comps[1] < -1e-9 ? COL.bDark : COL.muted],
      ['Top face (+y)', compsTxt(comps[2]), comps[2] > 1e-9 ? COL.eDark : comps[2] < -1e-9 ? COL.bDark : COL.muted],
      ['Bottom face (−y)', compsTxt(comps[3]), comps[3] > 1e-9 ? COL.eDark : comps[3] < -1e-9 ? COL.bDark : COL.muted],
    ];
    infoPanel(ctx, 446, 334, 300, 'Outward component V · n at the side faces', faceLines, { h: 30 + 4 * 19 + 8 });
  },
  readouts(p, d) {
    return [
      ro('Divergence ∇·V (analytic)', fnum(d.divAna, 4), '', COL.a),
      ro('Numerical divergence', fnum(d.divNum, 4), '', COL.e),
      ro('Flux through cube ÷ volume (h = ' + fnum(d.h, 2) + ' m)', fnum(d.divFlux, 4), '', COL.j),
      ro('Residual |analytic − numeric|', fnum(d.diff, 3), '', COL.muted),
      ro('Vector at P, V(P)', fvec(d.Vp, 4), '', COL.b),
      ro('Magnitude |V(P)|', fnum(d.Vmag, 4), '', COL.b),
      ro('Field', d.F.label, '', COL.ink2),
    ];
  },
  equations: (p, d) => {
    let third;
    if (d.key === 'source') {
      third = { tag: 'Source field: V = (x, y, z)', tex: '\\nabla\\cdot\\mathbf{V}=1+1+1=3' };
    } else if (d.key === 'uniform') {
      third = { tag: 'Uniform field: V = (1, 0, 0)', tex: '\\nabla\\cdot\\mathbf{V}=0+0+0=0' };
    } else if (d.key === 'stretch') {
      third = { tag: 'Stretch field: V = (x, 0, 0)', tex: '\\nabla\\cdot\\mathbf{V}=1+0+0=1' };
    } else {
      third = { tag: 'Mixed field: V = (xy, yz, zx)', tex: '\\nabla\\cdot\\mathbf{V}=y+z+x' };
    }
    return [
      { tag: 'Divergence in Cartesian coordinates', tex: '\\nabla\\cdot\\mathbf{V}=\\frac{\\partial V_x}{\\partial x}+\\frac{\\partial V_y}{\\partial y}+\\frac{\\partial V_z}{\\partial z}' },
      { tag: 'Divergence as flux per unit volume', tex: '\\nabla\\cdot\\mathbf{V}=\\lim_{\\Delta V\\to0}\\frac{\\Phi_{\\text{out}}}{\\Delta V}' },
      third,
      { tag: 'Analytic and central-difference values (h = 10⁻⁴)', tex: '\\nabla\\cdot\\mathbf{V}=' + fnum(d.divAna, 3) + ',\\quad \\text{numeric }' + fnum(d.divNum, 4) },
      { tag: 'Flux through the test cube divided by its volume', tex: '\\frac{\\Phi_{\\text{cube}}}{\\Delta V}=' + fnum(d.divFlux, 4) + ',\\quad \\Delta V=8h^3=' + fnum(d.vol, 3) },
    ];
  },
  presets: [
    { label: 'Source field at (0.8, 0.6): ∇·V = 3', params: { field: 'source', x: 0.8, y: 0.6 } },
    { label: 'Source field probed at the origin: V = 0, but ∇·V = 3', params: { field: 'source', x: 0, y: 0 } },
    { label: 'Uniform field at (−1.2, 0.9): rigid translation, ∇·V = 0', params: { field: 'uniform', x: -1.2, y: 0.9 } },
    { label: 'Stretch along x at (1, −0.5): ∇·V = 1', params: { field: 'stretch', x: 1, y: -0.5 } },
    { label: 'Mixed field at (1, 0.8) in the z = 0 slice: ∇·V = 1.8', params: { field: 'mixed', x: 1, y: 0.8 } },
  ],
  steps: [
    { title: 'Divergence is flux per unit volume', params: { field: 'source', x: 0.8, y: 0.6 }, text: 'In the source field \\(\\mathbf{V}=(x,y,z)\\), the probe at \\((0.8,0.6,0)\\) has \\(\\mathbf{V}(P)=(0.8,0.6,0)\\) of magnitude 1. The test cube has half-size \\(h=0.2\\), so \\(\\Delta V=8h^3=0.064\\). Summing outward flux over its six faces gives flux divided by volume equal to 3.000, while the analytic divergence is exactly 3.' },
    { title: 'Source field: ∇·V = 1 + 1 + 1 = 3', params: { field: 'source', x: 0, y: 0 }, text: 'For \\(\\mathbf{V}=(x,y,z)\\) each component contributes one: \\(\\partial V_x/\\partial x=1\\), \\(\\partial V_y/\\partial y=1\\) and \\(\\partial V_z/\\partial z=1\\), so \\(\\nabla\\cdot\\mathbf{V}=3\\) everywhere. Move the probe to the origin: the vector \\(\\mathbf{V}(0,0,0)\\) is zero there, yet the flux per unit volume is still 3 because the arrows spread outward on every face of the cube.' },
    { title: 'Uniform flow has zero divergence', params: { field: 'uniform', x: -1.2, y: 0.9 }, text: 'Now \\(\\mathbf{V}=(1,0,0)\\) is the same at every point: rigid translation with no spreading. The same amount of flux enters the left face of the test cube as leaves the right face, so the net outward flux is 0 and \\(\\nabla\\cdot\\mathbf{V}=0\\). The analytic, numerical and cube-flux estimates all read zero, no matter where you drag the probe.' },
    { title: 'Stretch along x only: divergence 1', params: { field: 'stretch', x: 1, y: -0.5 }, text: 'For \\(\\mathbf{V}=(x,0,0)\\) at \\((1,-0.5,0)\\) the vector is \\((1,0,0)\\). Only the x component depends on position, and \\(\\partial V_x/\\partial x=1\\), so \\(\\nabla\\cdot\\mathbf{V}=1\\). The cube flux divided by volume is also 1.000. The field expands along x while staying unchanged along y and z; drag the probe to \\(x=0\\) and both x faces still push flux outward.' },
    { title: 'Mixed field: divergence x + y + z', params: { field: 'mixed', x: 1, y: 0.8 }, text: 'For \\(\\mathbf{V}=(xy,yz,zx)\\) the divergence is \\(\\nabla\\cdot\\mathbf{V}=y+z+x\\). At \\((1,0.8,0)\\) this is \\(1+0.8+0=1.8\\), matching the cube-flux estimate 1.800. In the z = 0 slice the vector is \\((0.8,0,0)\\), so the 2-D arrows look purely horizontal, yet all three partial derivatives contribute to the 3-D divergence.' },
  ],
});
