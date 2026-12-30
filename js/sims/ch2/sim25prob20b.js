// 2.5 Problem 20B - which field cannot be electrostatic? E1 has nonzero curl, E2 has zero curl.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const which = p.field === 'E2' ? 'E2' : 'E1';
  const k = p.k, pos = [p.px, p.py, p.pz];
  const field = which === 'E1' ? (x, y, z) => C2.fieldE1(x, y, z, k) : (x, y, z) => C2.fieldE2(x, y, z, k);
  const E = field(pos[0], pos[1], pos[2]);
  const Emag = C2.vecMag(E);
  const curl = which === 'E1' ? C2.curlE1(pos[0], pos[1], pos[2], k) : C2.curlE2(pos[0], pos[1], pos[2], k);
  const curlMag = C2.vecMag(curl);
  const div = which === 'E1' ? C2.divE1(pos[0], pos[1], pos[2], k) : C2.divE2(pos[0], pos[1], pos[2], k);
  const V = which === 'E2' ? C2.potentialE2(pos[0], pos[1], pos[2], k) : NaN;
  // circulation around a small square loop of half-side h in the z = pz plane
  const h = 0.05;
  const loop = [[p.px - h, p.py - h, p.pz], [p.px + h, p.py - h, p.pz], [p.px + h, p.py + h, p.pz], [p.px - h, p.py + h, p.pz], [p.px - h, p.py - h, p.pz]];
  const circ = C2.lineIntegral(field, loop, 60);
  // field magnitude along x at the probe's y and z (used for the in-scene plot)
  const scanX = (xv) => C2.vecMag(field(xv, p.py, p.pz));
  return { which, k, pos, field, E, Emag, curl, curlMag, div, V, circ, loop, scanX, isE1: which === 'E1' };
};

export default defineSim({
  id: 'sim25prob20b', title: 'Problem 20B: which field cannot be electrostatic?',
  kicker: 'Worked problem · §2.5',
  sub: 'Two candidate fields: E₁ = k(xy, 2yz, 3xz) and E₂ = k(y², 2xy + z², 2yz). An electrostatic field must satisfy ∇×E = 0 everywhere, because the work it does around any closed loop is zero. For E₁, ∇×E₁ = k(−2y, −3z, −x), which is not zero in general, so E₁ is impossible. For E₂, ∇×E₂ = 0, and indeed E₂ = −∇V with V = −k(xy² + yz²) + const.',
  hint: 'Drag the probe across the x–y plane; the arrow and the small loop follow it',
  params: [
    { key: 'field', type: 'seg', label: 'Candidate field', value: 'E1', options: [{ value: 'E1', label: 'E₁ = k(xy, 2yz, 3xz)' }, { value: 'E2', label: 'E₂ = k(y², 2xy+z², 2yz)' }] },
    { key: 'k', label: 'Constant <span class="sym">k</span>', min: 1, max: 3, step: 0.1, value: 1.5, unit: 'V/m²' },
    { key: 'px', label: 'Probe <span class="sym">x</span>', min: -1, max: 1, step: 0.05, value: 0.4, unit: 'm' },
    { key: 'py', label: 'Probe <span class="sym">y</span>', min: -1, max: 1, step: 0.05, value: 0.3, unit: 'm' },
    { key: 'pz', label: 'Probe <span class="sym">z</span>', min: -1, max: 1, step: 0.05, value: 0.2, unit: 'm' },
  ],
  drag: { x: 'px', y: 'py' },
  legend: [
    { color: COL.a, label: 'Probe P and small loop' }, { color: COL.e, label: 'Field E at P' }, { color: COL.j, label: 'Loop circulation' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 192, cy = 236, sc = 104;
    const X = (xv) => cx + xv * sc, Y = (yv) => cy - yv * sc;
    // grid of field arrows in the z = pz plane
    for (let gx = -1; gx <= 1.001; gx += 0.25) for (let gy = -1; gy <= 1.001; gy += 0.25) {
      const v = d.field(gx, gy, p.pz), mag = Math.hypot(v[0], v[1]);
      if (mag < 1e-9) { circle(ctx, X(gx), Y(gy), 2, { color: COL.b, fill: COL.b }); continue; }
      const ux = v[0] / mag, uy = -v[1] / mag;
      const len = 9 + 10 * Math.min(1, mag / (d.k * 2.2));
      arrow(ctx, X(gx) - ux * len / 2, Y(gy) - uy * len / 2, X(gx) + ux * len / 2, Y(gy) + uy * len / 2, { color: 'rgba(37,99,235,.5)', width: 1.7, head: 5.5 });
    }
    // axes
    line(ctx, X(-1), cy, cx + 160, cy, { color: COL.line, width: 1.3 });
    line(ctx, cx, cy + 160, cx, Y(1) - 4, { color: COL.line, width: 1.3 });
    text(ctx, 'x', cx + 166, cy + 4, { size: 11.5, weight: 800, color: COL.muted });
    text(ctx, 'y', cx + 8, Y(1) - 4, { size: 11.5, weight: 800, color: COL.muted });
    // small loop in the x-y plane at z = pz (in-plane part of the 3D square loop)
    const h = 0.09;
    const lx = [X(p.px - h), Y(p.py - h), X(p.px + h), Y(p.py + h)];
    ctx.save(); ctx.fillStyle = 'rgba(22,163,74,.10)'; ctx.strokeStyle = COL.j; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.rect(lx[0], lx[1], lx[2] - lx[0], lx[3] - lx[1]); ctx.fill(); ctx.stroke(); ctx.restore();
    // circulation arrows around the loop
    const midY = (lx[1] + lx[3]) / 2, midX = (lx[0] + lx[2]) / 2;
    const cw = d.circ >= 0;
    arrow(ctx, midX - 16, lx[3] + 12, midX + 16, lx[3] + 12, { color: COL.j, width: 2.1, head: 7, alpha: 0.9 });
    // circulation readout sits beside the loop (left if it fits, otherwise right) so it never runs under the probe
    const circStr = `∮E·dl = ${fnum(d.circ, 3)} V`;
    const leftFits = lx[0] - 8 - 122 >= 8;
    text(ctx, circStr, leftFits ? lx[0] - 8 : lx[2] + 8, lx[1] - 4, { size: 10.8, weight: 800, color: COL.j, align: leftFits ? 'right' : 'left', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    // probe and field arrow
    const PX = X(p.px), PY = Y(p.py);
    const vlen = 22 + 52 * Math.min(1.3, d.Emag / (d.k * 2.2) + 0.2);
    if (d.Emag > 1e-9) arrow(ctx, PX, PY, PX + (d.E[0] / d.Emag) * vlen, PY - (d.E[1] / d.Emag) * vlen, { color: COL.e, width: 3.8, head: 12, glow: 6 });
    probe(ctx, PX, PY, 'P', COL.a, 7);
    // panel
    const bad = d.isE1;
    const lines = bad
      ? [
        ['Field: E₁ = k(xy, 2yz, 3xz)', 'curl ≠ 0', COL.f],
        ['∇×E₁ = k(−2y, −3z, −x)', `(${fnum(d.curl[0], 3)}, ${fnum(d.curl[1], 3)}, ${fnum(d.curl[2], 3)}) V/m²`, COL.f],
        ['|∇×E₁|', `${fnum(d.curlMag, 4)} V/m²`, COL.f],
        ['∇·E₁', `${fnum(d.div, 4)} V/m²`, COL.muted],
        ['Loop circulation ∮E₁·dl (10 cm loop)', `${fnum(d.circ, 4)} V`, COL.j],
        ['Verdict', 'impossible as an electrostatic field', COL.f],
      ]
      : [
        ['Field: E₂ = k(y², 2xy + z², 2yz)', 'curl = 0', COL.j],
        ['∇×E₂', '(0, 0, 0) V/m²', COL.j],
        ['Potential V = −k(xy² + yz²)', `${fnum(d.V, 4)} V`, COL.a],
        ['∇·E₂', `${fnum(d.div, 4)} V/m²`, COL.muted],
        ['Loop circulation ∮E₂·dl (10 cm loop)', `${fnum(d.circ, 4)} V`, COL.j],
        ['Verdict', 'allowed: E₂ = −∇V', COL.j],
      ];
    infoPanel(ctx, 414, 22, 330, 'Curl test for an electrostatic field', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, bad ? 'E₁ fails: its curl depends on position and vanishes' : 'E₂ passes: its curl is zero everywhere,', 414, 190, { size: 10.6, weight: 800, color: bad ? COL.f : COL.j });
    note(ctx, bad ? 'only on the z-axis.' : 'and V above reproduces it.', 414, 208, { size: 10.6, weight: 800, color: bad ? COL.f : COL.j });
    note(ctx, 'An electrostatic field must have ∮E·dl = 0 around every closed loop;', 414, 234, { size: 10.5, color: COL.ink2 });
    note(ctx, 'then the circulation of a tiny loop (∮E·dl)/area is (∇×E)·n̂.', 414, 256, { size: 10.5, color: COL.ink2 });
    note(ctx, bad ? 'Here the 10 cm loop gets a nonzero circulation, so no potential exists.' : 'Here the 10 cm loop gets zero circulation; the potential is consistent.', 414, 282, { size: 10.5, color: bad ? COL.f : COL.j });
    note(ctx, 'Drag P in the x–y plane; change z with the slider.', 414, 310, { size: 10.5, color: COL.muted });
    text(ctx, 'The arrows show the field in the plane z = probe z. Compare ∮E·dl for the two candidates.', 16, H - 16, { size: 10.3, weight: 600, color: COL.muted });
    void midY; void cw; void TAU; void clamp;
  },
  readouts(p, d) {
    const bad = d.isE1;
    return [
      ro('Candidate field', bad ? 'E₁ = k(xy, 2yz, 3xz)' : 'E₂ = k(y², 2xy + z², 2yz)', '', bad ? COL.f : COL.j),
      ro('Curl ∇×E at the probe', `(${fnum(d.curl[0], 3)}, ${fnum(d.curl[1], 3)}, ${fnum(d.curl[2], 3)})`, 'V/m²', bad ? COL.f : COL.j),
      ro('Curl magnitude |∇×E|', fnum(d.curlMag, 4), 'V/m²', bad ? COL.f : COL.j),
      ro('Divergence ∇·E', fnum(d.div, 4), 'V/m²', COL.muted),
      ro('Loop circulation ∮E·dl (10 cm loop)', fnum(d.circ, 4), 'V', COL.j),
      ro('Potential V (E₂ only)', bad ? 'does not exist' : fnum(d.V, 4), bad ? '' : 'V', COL.a),
    ];
  },
  equations: (p, d) => {
    const key = d.isE1
      ? { tag: 'Curl of E₁: at least one component is nonzero away from the origin', tex: String.raw`\nabla\times\vE_1=k\left(\frac{\partial(3xz)}{\partial y}-\frac{\partial(2yz)}{\partial z}\right)\hat x+\dots=k\,(-2y,\,-3z,\,-x)` }
      : { tag: 'Curl of E₂: every component cancels identically', tex: String.raw`\nabla\times\vE_2=k\,(0-0,\ 0-0,\ 0-0)=\mathbf{0}` };
    return [
      { tag: 'An electrostatic field must be curl-free: zero circulation around every closed loop', tex: String.raw`\nabla\times\vE=0\quad\Longleftrightarrow\quad \oint\vE\cdot d\boldsymbol{\ell}=0\quad\Longleftrightarrow\quad \vE=-\nabla V` },
      { tag: 'Curl components in Cartesian coordinates', tex: String.raw`\nabla\times\vE=\left(\frac{\partial E_z}{\partial y}-\frac{\partial E_y}{\partial z},\ \frac{\partial E_x}{\partial z}-\frac{\partial E_z}{\partial x},\ \frac{\partial E_y}{\partial x}-\frac{\partial E_x}{\partial y}\right)` },
      key,
      d.isE1
        ? { tag: 'At the probe the curl is generally not zero', tex: String.raw`\nabla\times\vE_1=${`(${fnum(d.curl[0], 3)},\\ ${fnum(d.curl[1], 3)},\\ ${fnum(d.curl[2], 3)})\\ \\text{V/m}^2`}\ne\mathbf{0}\quad\Rightarrow\quad \text{not electrostatic}` }
        : { tag: 'E₂ is minus the gradient of V = −k(xy² + yz²) + const', tex: String.raw`-\nabla V=k\,(y^2,\ 2xy+z^2,\ 2yz)=\vE_2,\qquad V=${fnum(d.V, 4)}\ \text{V at the probe}` },
      { tag: 'Independent check: circulation around the small 10 cm square loop (half-side h = 5 cm)', tex: String.raw`\oint_{\text{loop}}\vE\cdot d\boldsymbol{\ell}=${fnum(d.circ, 4)}\ \text{V}\qquad\left(\frac{\oint\vE\cdot d\boldsymbol{\ell}}{\text{area}}\to(\nabla\times\vE)\cdot\hat{\mathbf{n}}\right)` },
    ];
  },
  presets: [
    { label: 'Candidate E₁ at (0.4, 0.3, 0.2) m — curl ≠ 0', params: { field: 'E1', k: 1.5, px: 0.4, py: 0.3, pz: 0.2 } },
    { label: 'Candidate E₂ at the same point — curl = 0', params: { field: 'E2', k: 1.5, px: 0.4, py: 0.3, pz: 0.2 } },
    { label: 'E₁ at the origin: curl happens to vanish there', params: { field: 'E1', k: 1, px: 0, py: 0, pz: 0 } },
    { label: 'E₁ larger k, probe pulled toward +y and +z', params: { field: 'E1', k: 2.5, px: -0.5, py: 0.8, pz: 0.7 } },
    { label: 'E₂ larger k, probe pulled toward −y and +x', params: { field: 'E2', k: 2.5, px: 0.8, py: -0.6, pz: 0.5 } },
    { label: 'E₁ with probe at negative z', params: { field: 'E1', k: 2, px: 0.6, py: -0.4, pz: -0.7 } },
  ],
  steps: [
    { title: 'The test: zero curl everywhere', params: { field: 'E1', k: 1.5, px: 0.4, py: 0.3, pz: 0.2 }, text: 'An electrostatic field must do zero net work around every closed path, which is equivalent to \\(\\nabla\\times\\vE=\\mathbf{0}\\) at every point and to \\(\\vE=-\\nabla V\\). Test each candidate by computing its curl. The small green loop at the probe estimates \\(\\oint\\vE\\cdot d\\boldsymbol{\\ell}\\) directly.' },
    { title: 'Curl of E₁', params: { field: 'E1', k: 1.5, px: 0.4, py: 0.3, pz: 0.2 }, text: 'For \\(\\vE_1=k(xy,\\,2yz,\\,3xz)\\): the x-component of the curl is \\(\\partial_y(3xz)-\\partial_z(2yz)=-2ky\\); the y-component is \\(\\partial_z(kxy)-\\partial_x(3xz)=-3kz\\); the z-component is \\(\\partial_x(2kyz)-\\partial_y(kxy)=-kx\\). So \\(\\nabla\\times\\vE_1=k(-2y,-3z,-x)\\), nonzero at the probe.' },
    { title: 'E₁ fails the loop test', params: { field: 'E1', k: 2.5, px: -0.5, py: 0.8, pz: 0.7 }, text: 'The circulation around the little square follows the curl through its centre. Away from the z-axis it is nonzero, so E₁ cannot be written as \\(-\\nabla V\\): no potential exists for it and it cannot be produced by any static charge distribution. Only on the z-axis \\((x=y=z=0\\) for the first two components, but \\(-kx\\) needs \\(x=0\\), so only the origin) does its curl vanish — too little to save it.' },
    { title: 'Curl of E₂', params: { field: 'E2', k: 1.5, px: 0.4, py: 0.3, pz: 0.2 }, text: 'Switch to \\(\\vE_2=k(y^2,\\,2xy+z^2,\\,2yz)\\). The three curl components are \\(\\partial_y(2yz)-\\partial_z(2xy+z^2)=2kz-2kz=0\\), \\(\\partial_z(ky^2)-\\partial_x(2yz)=0\\), and \\(\\partial_x(2xy+z^2)-\\partial_y(ky^2)=2ky-2ky=0\\). Everywhere \\(\\nabla\\times\\vE_2=\\mathbf{0}\\), and the loop circulation at the probe is zero.' },
    { title: 'The potential of E₂', params: { field: 'E2', k: 2.5, px: 0.8, py: -0.6, pz: 0.5 }, text: 'Because its curl vanishes, E₂ must be the gradient of some potential. Try \\(V=-k(xy^2+yz^2)\\): \\(-\\partial_xV=ky^2\\), \\(-\\partial_yV=k(2xy+z^2)\\), \\(-\\partial_zV=2kyz\\). They match E₂ exactly, so E₂ is a perfectly legal electrostatic field. (Adding any constant to \\(V\\) changes nothing.)' },
  ],
});