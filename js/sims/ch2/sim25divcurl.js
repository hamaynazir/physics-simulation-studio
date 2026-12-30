// 2.5 Exploration - divergence and curl of 2D electric fields.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, W, clamp } from './_shared.js';

const MODES = {
  radial: { label: 'Radial source', expr: 'E = k(x, y, 0)', field: (k) => (x, y) => [k * x, k * y, 0], div: (k) => 2 * k, curl: () => 0, verdict: 'divergence 2k ≠ 0, curl 0: lines start on a source' },
  swirl: { label: 'Swirl (rotating)', expr: 'E = k(−y, x, 0)', field: (k) => (x, y) => [-k * y, k * x, 0], div: () => 0, curl: (k) => 2 * k, verdict: 'divergence 0, curl 2k ≠ 0: circulating, not electrostatic' },
  saddle: { label: 'Saddle', expr: 'E = k(x, −y, 0)', field: (k) => (x, y) => [k * x, -k * y, 0], div: () => 0, curl: () => 0, verdict: 'divergence 0, curl 0: source-free and conservative' },
};

const derive = (p) => {
  const key = MODES[p.mode] ? p.mode : 'radial';
  const M = MODES[key], k = p.k, px = p.px, py = p.py;
  const field = M.field(k);
  const E = field(px, py);
  const Emag = C2.vecMag(E);
  const div = C2.numericalDivergence((x, y) => field(x, y), [px, py, 0]);
  const curl = C2.numericalCurl((x, y) => field(x, y), [px, py, 0]);
  return { key, M, k, px, py, field, E, Emag, div, curlZ: curl[2], Ex: E[0], Ey: E[1], divExact: M.div(k), curlExact: M.curl(k) };
};

export default defineSim({
  id: 'sim25divcurl', title: 'Divergence and curl of a 2D electric field',
  kicker: 'Exploration · §2.5',
  sub: 'The divergence ∇·E at a point measures how much flux spreads out of a tiny region there (a source or sink of field lines, tied to charge by ∇·E = ρ/ε₀). The curl ∇×E measures how much the field circulates around a tiny loop. An electrostatic field must have zero curl everywhere: only then can it be written as E = −∇V.',
  hint: 'Drag the probe across the arrow field to measure divergence and curl at different points',
  params: [
    { key: 'mode', type: 'seg', label: 'Field pattern', value: 'radial', options: [{ value: 'radial', label: 'Radial source' }, { value: 'swirl', label: 'Swirl' }, { value: 'saddle', label: 'Saddle' }] },
    { key: 'k', label: 'Strength constant <span class="sym">k</span>', min: 0.5, max: 5, step: 0.5, value: 2, unit: 'V/m²' },
    { key: 'px', label: 'Probe position <span class="sym">x</span>', min: -2, max: 2, step: 0.1, value: 0.6, unit: 'm' },
    { key: 'py', label: 'Probe position <span class="sym">y</span>', min: -2, max: 2, step: 0.1, value: 0.5, unit: 'm' },
  ],
  drag: { x: 'px', y: 'py' },
  legend: [
    { color: COL.b, label: 'Field arrows' }, { color: COL.a, label: 'Probe P' }, { color: COL.e, label: 'Field E at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 190, cy = 240, sc = 74;
    // axes
    line(ctx, cx - 160, cy, cx + 160, cy, { color: COL.line, width: 1.3 });
    line(ctx, cx, cy + 160, cx, cy - 160, { color: COL.line, width: 1.3 });
    text(ctx, 'x', cx + 164, cy + 4, { size: 11.5, weight: 800, color: COL.muted });
    text(ctx, 'y', cx + 8, cy - 164, { size: 11.5, weight: 800, color: COL.muted });
    const col = d.key === 'radial' ? COL.b : d.key === 'swirl' ? COL.m : COL.v;
    // quiver grid
    for (let gx = -2; gx <= 2.001; gx += 0.5) for (let gy = -2; gy <= 2.001; gy += 0.5) {
      const v = d.field(gx, gy), mag = Math.hypot(v[0], v[1]);
      if (mag < 1e-9) { circle(ctx, cx + gx * sc, cy - gy * sc, 2.2, { color: col, fill: col }); continue; }
      const ux = v[0] / mag, uy = -v[1] / mag;
      const len = 11 + 11 * Math.min(1, mag / (d.k * 2.4));
      const X = cx + gx * sc, Y = cy - gy * sc;
      arrow(ctx, X - ux * len / 2, Y - uy * len / 2, X + ux * len / 2, Y + uy * len / 2, { color: col, width: 1.8, head: 6, alpha: 0.6 });
    }
    // probe
    const PX = cx + p.px * sc, PY = cy - p.py * sc;
    line(ctx, PX, cy, PX, PY, { color: 'rgba(124,58,237,.5)', width: 1.2, dash: [4, 4] });
    line(ctx, cx, PY, PX, PY, { color: 'rgba(124,58,237,.5)', width: 1.2, dash: [4, 4] });
    const vlen = 16 + 36 * Math.min(1.2, d.Emag / (d.k * 2.6) + 0.15);
    if (d.Emag > 1e-9) arrow(ctx, PX, PY, PX + d.Ex / d.Emag * vlen, PY - d.Ey / d.Emag * vlen, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    probe(ctx, PX, PY, 'P', COL.a, 7);
    text(ctx, d.M.label + ':  ' + d.M.expr, 24, 30, { size: 12.5, weight: 800, color: col, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // panel
    const lines = [
      ['|E| at the probe', `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Components (E_x, E_y)', `(${fnum(d.Ex, 3)}, ${fnum(d.Ey, 3)}) V/m`, COL.muted],
      ['Divergence ∇·E', `${fnum(d.div, 4)} V/m²`, COL.a],
      ['Curl z-component (∇×E)_z', `${fnum(d.curlZ, 4)} V/m²`, COL.j],
      ['Exact values: ∇·E, (∇×E)_z', `${fnum(d.divExact, 3)}, ${fnum(d.curlExact, 3)} V/m²`, COL.ink2],
      ['Probe position (x, y)', `(${fnum(p.px, 3)}, ${fnum(p.py, 3)}) m`, COL.a],
    ];
    infoPanel(ctx, 418, 22, 326, 'Divergence and curl at the probe', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, d.M.verdict, 418, 190, { size: 10.8, weight: 800, color: d.key === 'radial' ? COL.b : d.key === 'swirl' ? COL.f : COL.j });
    note(ctx, 'Radial: field lines spread out from the origin → ∇·E = 2k.', 418, 216, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Swirl: lines close into circles → curl = 2k ≠ 0,', 418, 238, { size: 10.5, color: COL.ink2 });
    note(ctx, 'so no potential V exists.', 418, 253, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Saddle: lines enter along y and leave along x →', 418, 274, { size: 10.5, color: COL.ink2 });
    note(ctx, 'both divergence and curl are zero.', 418, 289, { size: 10.5, color: COL.ink2 });
    note(ctx, 'An electrostatic field needs ∇×E = 0 everywhere', 418, 312, { size: 10.5, color: COL.muted });
    note(ctx, '(E = −∇V); divergence gives ρ = ε₀∇·E.', 418, 327, { size: 10.5, color: COL.muted });
    text(ctx, 'Drag the probe: for these linear fields ∇·E and ∇×E are the same everywhere; the E arrow changes.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void infoPanel; void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field at the probe |E|', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Divergence ∇·E', fnum(d.div, 4), 'V/m²', COL.a),
      ro('Curl z-component (∇×E)_z', fnum(d.curlZ, 4), 'V/m²', COL.j),
      ro('Field pattern', d.M.label, '', d.key === 'radial' ? COL.b : d.key === 'swirl' ? COL.m : COL.v),
      ro('Probe position (x, y)', `(${fnum(p.px, 3)}, ${fnum(p.py, 3)})`, 'm', COL.a),
      ro('Strength constant k', fnum(p.k, 3), 'V/m²', COL.muted),
    ];
  },
  equations: (p, d) => {
    const byMode = d.key === 'radial'
      ? { tag: 'Current mode: radial field E = k(x, y, 0)', tex: String.raw`\nabla\cdot\vE=\frac{\partial(kx)}{\partial x}+\frac{\partial(ky)}{\partial y}=2k=${fnum(2 * d.k, 3)}\ \text{V/m}^2,\qquad (\nabla\times\vE)_z=0` }
      : d.key === 'swirl'
      ? { tag: 'Current mode: swirl field E = k(−y, x, 0)', tex: String.raw`\nabla\cdot\vE=\frac{\partial(-ky)}{\partial x}+\frac{\partial(kx)}{\partial y}=0,\qquad (\nabla\times\vE)_z=k-(-k)=2k=${fnum(2 * d.k, 3)}\ \text{V/m}^2` }
      : { tag: 'Current mode: saddle field E = k(x, −y, 0)', tex: String.raw`\nabla\cdot\vE=k+(-k)=0,\qquad (\nabla\times\vE)_z=\frac{\partial(-ky)}{\partial x}-\frac{\partial(kx)}{\partial y}=0` };
    return [
      { tag: 'Divergence: net flux out of a tiny box, per unit volume', tex: String.raw`\nabla\cdot\vE=\frac{\partial E_x}{\partial x}+\frac{\partial E_y}{\partial y}+\frac{\partial E_z}{\partial z}` },
      { tag: 'Curl: circulation around a tiny loop, per unit area', tex: String.raw`(\nabla\times\vE)_z=\frac{\partial E_y}{\partial x}-\frac{\partial E_x}{\partial y}` },
      byMode,
      { tag: 'Electrostatics requires zero curl; divergence gives the charge density', tex: String.raw`\nabla\times\vE=0\quad(\vE=-\nabla V),\qquad \nabla\cdot\vE=\frac{\rho}{\varepsilon_0}` },
      { tag: 'Measured at the probe by central differences', tex: String.raw`\nabla\cdot\vE=${fnum(d.div, 4)},\qquad (\nabla\times\vE)_z=${fnum(d.curlZ, 4)}\ \text{V/m}^2` },
    ];
  },
  presets: [
    { label: 'Radial source (k = 2 V/m²)', params: { mode: 'radial', k: 2, px: 0.6, py: 0.5 } },
    { label: 'Swirl: div = 0, curl ≠ 0 (k = 2 V/m²)', params: { mode: 'swirl', k: 2, px: 0.6, py: 0.5 } },
    { label: 'Saddle: div = 0, curl = 0 (k = 2 V/m²)', params: { mode: 'saddle', k: 2, px: 0.6, py: 0.5 } },
    { label: 'Stronger radial field, probe in the third quadrant', params: { mode: 'radial', k: 4, px: -1.2, py: -0.8 } },
    { label: 'Faster swirl, probe in the second quadrant', params: { mode: 'swirl', k: 3.5, px: -1, py: 1.4 } },
  ],
  steps: [
    { title: 'A radial field: lines spread out', params: { mode: 'radial', k: 2, px: 0.6, py: 0.5 }, text: 'In the radial pattern \\(\\vE=k(x,y,0)\\), arrows point away from the origin and grow longer farther out. A tiny box around any point has field leaving on its outer faces faster than it enters on its inner faces: the divergence is \\(2k\\), positive everywhere. The field does not circulate, so the curl is zero.' },
    { title: 'A swirl: lines circulate', params: { mode: 'swirl', k: 2, px: 0.6, py: 0.5 }, text: 'Now \\(\\vE=k(-y,x,0)\\): the arrows go round the origin like a vortex. Whatever enters a tiny box on one side leaves on the other, so \\(\\nabla\\cdot\\vE=0\\). But a tiny paddle wheel placed in the flow would spin: \\((\\nabla\\times\\vE)_z=2k\\ne0\\). Such a field cannot be written as \\(-\\nabla V\\): it is not electrostatic.' },
    { title: 'A saddle: source-free and curl-free', params: { mode: 'saddle', k: 2, px: 0.6, py: 0.5 }, text: 'For \\(\\vE=k(x,-y,0)\\) the arrows converge along the y-axis and diverge along the x-axis. The spreading in x is exactly cancelled by the convergence in y: \\(\\nabla\\cdot\\vE=k-k=0\\). Nothing circulates either, so the curl is zero too — in this region the field could be the electrostatic field of some charge distribution elsewhere.' },
    { title: 'Move the probe', params: { mode: 'radial', k: 4, px: -1.2, py: -0.8 }, text: 'These three fields are linear in \\((x,y)\\), so their divergence and curl are constants: the readouts stay the same wherever you drag the violet probe. What changes is the field itself — at \\((-1.2,-0.8)\\) m the arrow points toward the third quadrant and is longer than near the origin.' },
    { title: 'What the two derivatives mean', params: { mode: 'swirl', k: 3.5, px: -1, py: 1.4 }, text: 'Divergence tells you where field lines begin or end: in electrostatics \\(\\nabla\\cdot\\vE=\\rho/\\varepsilon_0\\), so positive divergence means positive charge. Curl tells you whether the field circulates: electrostatics forbids it, \\(\\nabla\\times\\vE=0\\), which is what makes a potential \\(V\\) exist. The swirl fails the curl test and is therefore not an electric field at all.' },
  ],
});