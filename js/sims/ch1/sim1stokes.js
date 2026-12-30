// 1.7 Exploration - Stokes' theorem: circulation around a loop equals the flux of curl through a disk.
import { COL, bg, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, label3, path3, face3,
  sceneTitle, defaultOrbit,
} from './_shared.js';

const H_STEP = 1e-4;
const Z0 = 1;

const FIELDS = {
  rot: { label: 'F = (−y, x, 0)', curlTex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,2)\\quad\\text{at every point}', analytic: (R) => 2 * Math.PI * R * R },
  shear: { label: 'F = (y, 0, 0)', curlTex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,-1)\\quad\\text{at every point}', analytic: (R) => -Math.PI * R * R },
  uniform: { label: 'F = (1, 0, 0)', curlTex: '\\nabla\\times\\mathbf{F}=(0,\\,0,\\,0)', analytic: () => 0 },
  circ: { label: 'F = (−yz, xz, 0)', curlTex: '\\nabla\\times\\mathbf{F}=(-x,-y,2z),\\quad (\\nabla\\times\\mathbf{F})_z=2', analytic: (R) => 2 * Math.PI * R * R },
};

const derive = (p) => {
  const key = FIELDS[p.field] ? p.field : 'rot';
  const M = FIELDS[key];
  const R = p.R;
  const normalSign = p.normal === 'down' ? -1 : 1;
  const VF = (x, y, z) => C.VECTOR_FIELDS[key].V(x, y, z);
  const loop = (t) => [R * Math.cos(t), R * Math.sin(t), Z0];
  const curlF = (x, y, z) => C.numCurl(VF, [x, y, z], H_STEP);
  // Both sides share the oriented disk helper: normal +z gives the CCW boundary
  // (seen from +z), normal -z gives the CW boundary.  The arrowheads follow that
  // fixed right-hand orientation, never the sign of the circulation (SCI-03).
  const st = C.stokesDisk(VF, curlF, { center: [0, 0, Z0], radius: R, normal: [0, 0, normalSign] });
  const circ = st.circ, flux = st.flux, diff = circ - flux;
  const analytic = M.analytic(R) * normalSign;
  const curlCentre = curlF(0, 0, Z0);
  const orientation = st.orientation; // +1: CCW in the xy-plane; -1: CW
  const sense = orientation;
  const curlSamples = [];
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    const q = [0.5 * R * Math.cos(a), 0.5 * R * Math.sin(a), Z0];
    curlSamples.push({ p: q, v: curlF(q[0], q[1], q[2]) });
  }
  const ok = Math.abs(diff) < 1e-6;
  return { key, M, R, normalSign, orientation, VF, loop, circ, flux, diff, analytic, curlCentre, sense, curlSamples, ok };
};

export default defineSim({
  id: 'sim1stokes', title: "Stokes' theorem lab", kicker: 'Exploration · §1.7',
  sub: "Stokes' theorem says the circulation of a vector field around a closed loop equals the flux of its curl through any surface the loop bounds. Here the loop is the circle of radius R in the plane z = 1 and the surface is the flat disk it encloses. Choose a field, change R, and flip the normal n̂: reversing n̂ reverses both integrals and the sense of the boundary.",
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; switch the field and change the loop radius with the controls',
  orbit: defaultOrbit(-0.95, 0.42, 1),
  params: [
    { key: 'field', type: 'seg', label: 'Vector field', value: 'rot', options: [
      { value: 'rot', label: 'F = (−y, x, 0)' },
      { value: 'shear', label: 'F = (y, 0, 0)' },
      { value: 'uniform', label: 'F = (1, 0, 0)' },
      { value: 'circ', label: 'F = (−yz, xz, 0)' },
    ] },
    { key: 'R', label: 'Loop radius <span class="sym">R</span>', min: 0.5, max: 2, step: 0.25, value: 1, unit: 'm' },
    { key: 'normal', type: 'seg', label: 'Oriented disk normal', value: 'up', options: [
      { value: 'up', label: 'n̂ = +ẑ (boundary CCW from +z)' },
      { value: 'down', label: 'n̂ = −ẑ (boundary CW from +z)' },
    ] },
  ],
  legend: [
    { color: COL.e, label: 'Boundary loop C in the right-hand sense about n̂' },
    { color: 'rgba(37,99,235,.5)', label: 'Flat disk S (radius R at z = 1), normal n̂' },
    { color: COL.j, label: 'Small arrows: curl ∇×F sampled on the disk' },
    { color: COL.a, label: 'Normal n̂ at the disk centre' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const pr = projector(S.orbit, 202, 262, 56);
    const R = d.R;

    // pale coordinate axes
    const L = 3.2;
    const pale = { color: 'rgba(147,161,184,.55)', width: 1.2 };
    line3(ctx, pr, [-L, 0, 0], [L, 0, 0], pale);
    line3(ctx, pr, [0, -L, 0], [0, L, 0], pale);
    line3(ctx, pr, [0, 0, -L], [0, 0, L], pale);
    const axisText = { color: COL.muted, size: 12.5, italic: true, family: FONT.serif };
    label3(ctx, pr, [L + 0.3, 0, 0], 'x', axisText);
    label3(ctx, pr, [0, L + 0.3, 0], 'y', axisText);
    label3(ctx, pr, [0, 0, L + 0.3], 'z', axisText);

    // flat disk S in the plane z = 1 (48-point polygon)
    const disk = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      disk.push([R * Math.cos(a), R * Math.sin(a), Z0]);
    }
    face3(ctx, pr, disk, 'rgba(37,99,235,.11)', 'rgba(37,99,235,.45)', 1);

    // boundary loop C, thick orange
    const loop = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      loop.push([R * Math.cos(a), R * Math.sin(a), Z0]);
    }
    path3(ctx, pr, loop, { color: COL.e, width: 3.4, close: true });

    // Boundary arrowheads follow the right-hand orientation about n̂: CCW seen
    // from +z for n̂ = +ẑ, CW for n̂ = −ẑ.  They never depend on the sign of the
    // circulation, so a zero or negative result still shows the oriented boundary.
    for (let k = 0; k < 4; k++) {
      const a0 = k * (Math.PI / 2) + 0.35;
      const a1 = a0 + d.orientation * 0.34;
      arrow3(ctx, pr, [R * Math.cos(a0), R * Math.sin(a0), Z0], [R * Math.cos(a1), R * Math.sin(a1), Z0], { color: COL.eDark, width: 3.4, head: 11 });
    }

    // small curl arrows at four points of the disk
    const kc = 0.22;
    for (let i = 0; i < d.curlSamples.length; i++) {
      const q = d.curlSamples[i];
      if (!(C.vmag(q.v) > 1e-9)) continue;
      arrow3(ctx, pr, q.p, [q.p[0] + q.v[0] * kc, q.p[1] + q.v[1] * kc, q.p[2] + q.v[2] * kc], { color: COL.j, width: 2.2, head: 8 });
    }

    // right-hand normal n̂ at the centre of the disk: +z or −z
    arrow3(ctx, pr, [0, 0, Z0], [0, 0, Z0 + d.normalSign * 0.8], { color: COL.a, width: 2.6, head: 9 });
    label3(ctx, pr, [0, 0, Z0 + d.normalSign * 0.98], d.normalSign > 0 ? 'n̂' : '−n̂', { color: COL.aDark, size: 12.5, bg: 'rgba(255,255,255,.85)' });

    // labels for loop, surface and origin
    label3(ctx, pr, [(R + 0.3) * Math.cos(3.55), (R + 0.3) * Math.sin(3.55), Z0], 'C', { color: COL.eDark, size: 13.5, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
    label3(ctx, pr, [0.62 * R * Math.cos(-0.8), 0.62 * R * Math.sin(-0.8), Z0], 'S', { color: COL.bDark, size: 13, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
    label3(ctx, pr, [0, 0, 0], 'O', { color: COL.ink2, size: 11.5, dx: -10, dy: 10 });

    sceneTitle(ctx, "Stokes' theorem: loop C bounds disk S at z = 1", COL.ink2);
    tag(ctx, 'n̂ = ' + (d.normalSign > 0 ? '+ẑ' : '−ẑ') + ': boundary runs ' + (d.orientation > 0 ? 'counter-clockwise' : 'clockwise') + ' seen from +z', 18, 46, COL.aDark, { size: 10.6, weight: 700 });

    // headline with both sides
    tag(ctx, '∮ F · dl = ' + fnum(d.circ, 4) + '   ∬ (∇×F) · n̂ dA = ' + fnum(d.flux, 4) + '   diff = ' + fnum(d.diff, 3), 16, h - 18, COL.ink, { size: 11.2 });

    const lines = [
      ['Circulation ∮ F · dl around C', fnum(d.circ, 4), COL.e],
      ['Flux of curl ∬ (∇×F) · n̂ dA', fnum(d.flux, 4), COL.b],
      ['Difference (circulation − flux)', fnum(d.diff, 3), d.ok ? COL.jDark : COL.f],
      ['Analytical value', fnum(d.analytic, 4), COL.a],
      ['Curl at disk centre (0, 0, 1)', fvec(d.curlCentre, 3), COL.j],
      ['Loop radius R', fnum(R, 3) + ' m', COL.a],
      ['Oriented normal n̂', d.normalSign > 0 ? '+ẑ (boundary CCW)' : '−ẑ (boundary CW)', COL.a],
      ['Field', d.M.label, COL.ink2],
    ];
    infoPanel(ctx, 446, 22, 300, 'Circulation and curl flux', lines, { h: 30 + lines.length * 19 + 8 });

    note(ctx, 'Stokes: ∮ F · dl = ∬ (∇×F) · n̂ dA.', 446, 235, { size: 10.5, weight: 700, color: COL.ink2 });
    note(ctx, 'The chosen normal n̂ = ' + (d.normalSign > 0 ? '+ẑ' : '−ẑ') + ' fixes the sense:', 446, 259, { size: 10.5, color: COL.ink2 });
    note(ctx, d.orientation > 0 ? 'counter-clockwise from +z is positive.' : 'clockwise seen from +z is positive.', 446, 277, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Orange arrowheads show the boundary sense set by n̂,', 446, 305, { size: 10.5, color: COL.muted });
    note(ctx, 'even when the net circulation is negative or zero.', 446, 323, { size: 10.5, color: COL.muted });
    note(ctx, 'Green arrows: curl vectors at four disk points (none', 446, 351, { size: 10.5, color: COL.muted });
    note(ctx, 'are drawn when the curl is zero everywhere).', 446, 369, { size: 10.5, color: COL.muted });
    note(ctx, 'On this disk (z = 1) the component (∇×F)_z = ' + fnum(d.curlCentre[2], 3) + ' has the', 446, 397, { size: 10.5, color: COL.muted });
    note(ctx, 'same value everywhere, so the flux is (∇×F)_z × πR².', 446, 415, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    return [
      ro('Circulation ∮ F · dl around the boundary', fnum(d.circ, 4), '', COL.e),
      ro('Flux of curl ∬ (∇×F) · n̂ dA through the disk', fnum(d.flux, 4), '', COL.b),
      ro('Difference: circulation − flux', fnum(d.diff, 3), '', d.ok ? COL.jDark : COL.f),
      ro('Analytical expectation', fnum(d.analytic, 4), '', COL.a),
      ro('Curl at disk centre (0, 0, 1)', fvec(d.curlCentre, 3), '', COL.j),
      ro('Loop radius R', fnum(d.R, 3), 'm', COL.a),
      ro('Oriented normal n̂', d.normalSign > 0 ? '+ẑ (boundary CCW from +z)' : '−ẑ (boundary CW from +z)', '', COL.a),
      ro('Field', d.M.label, '', COL.ink2),
    ];
  },
  equations: (p, d) => {
    const R = d.R;
    const up = d.normalSign > 0;
    const eqAnalytic = d.key === 'shear'
      ? (up ? '-\\pi R^2' : '+\\pi R^2') + '=' + (up ? '-' : '') + '\\pi(' + fnum(R, 2) + ')^2=' + fnum(d.analytic, 4)
      : d.key === 'uniform'
      ? '0\\quad\\text{(the curl is zero everywhere)}'
      : (up ? '2\\pi R^2' : '-2\\pi R^2') + '=' + (up ? '' : '-') + '2\\pi(' + fnum(R, 2) + ')^2=' + fnum(d.analytic, 4);
    return [
      { tag: "Stokes' theorem", tex: '\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}=\\iint_S(\\nabla\\times\\mathbf{F})\\cdot\\hat{\\mathbf{n}}\\,dA' },
      { tag: 'Loop in the plane z = 1 and right-hand normal', tex: '\\mathbf{r}(t)=(' + fnum(R, 3) + '\\cos t,\\,' + (up ? '' : '-') + fnum(R, 3) + '\\sin t,\\,1),\\qquad \\hat{\\mathbf{n}}=' + (up ? '+' : '-') + '\\hat{\\mathbf{z}}' },
      { tag: 'Curl of the chosen field', tex: d.M.curlTex },
      { tag: 'Two sides at the current radius', tex: '\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}=' + fnum(d.circ, 4) + ',\\qquad \\iint_S(\\nabla\\times\\mathbf{F})\\cdot\\hat{\\mathbf{n}}\\,dA=' + fnum(d.flux, 4) },
      { tag: 'Analytical value', tex: eqAnalytic },
    ];
  },
  presets: [
    { label: 'Rotating field, R = 1, n̂ = +ẑ: both sides 2π ≈ 6.283', params: { field: 'rot', R: 1, normal: 'up' } },
    { label: 'Shear field, R = 1, n̂ = +ẑ: both sides −π ≈ −3.142 (curl against n̂)', params: { field: 'shear', R: 1, normal: 'up' } },
    { label: 'Uniform field, R = 1, n̂ = +ẑ: both sides 0 (boundary still CCW)', params: { field: 'uniform', R: 1, normal: 'up' } },
    { label: 'Field F = (−yz, xz, 0), R = 1, n̂ = +ẑ: both sides 2π ≈ 6.283', params: { field: 'circ', R: 1, normal: 'up' } },
    { label: 'Rotating field, R = 2, n̂ = −ẑ: both sides −8π ≈ −25.133 (boundary CW)', params: { field: 'rot', R: 2, normal: 'down' } },
  ],
  steps: [
    { title: "Stokes' theorem turns a loop into a surface", params: { field: 'rot', R: 1 }, text: "Stokes' theorem converts a line integral around a closed loop \\(C\\) into a surface integral of the curl over any surface \\(S\\) bounded by \\(C\\): \\(\\oint_C\\mathbf{F}\\cdot d\\mathbf{l}=\\iint_S(\\nabla\\times\\mathbf{F})\\cdot\\hat{\\mathbf{n}}\\,dA\\). Here \\(C\\) is the orange circle of radius \\(R=1\\) in the plane \\(z=1\\), and \\(S\\) is the blue disk it encloses. The right-hand rule with \\(\\hat{\\mathbf{n}}=\\hat{\\mathbf{z}}\\) makes counter-clockwise (seen from +z) the positive sense." },
    { title: 'Rotating field: both sides equal 2πR²', params: { field: 'rot', R: 1 }, text: "With \\(\\mathbf{F}=(-y,x,0)\\) on the loop, \\(\\mathbf{F}\\cdot d\\mathbf{l}=R^2\\,dt\\), so the circulation is \\(2\\pi R^2=2\\pi\\approx6.283\\). The curl is the constant vector \\(\\nabla\\times\\mathbf{F}=(0,0,2)\\), so its flux through the disk is \\(2\\times\\pi R^2=2\\pi\\approx6.283\\). Both readouts agree; the difference of about \\(-1.7\\times10^{-10}\\) is only quadrature rounding." },
    { title: 'Shear field: a negative value, with the boundary still CCW', params: { field: 'shear', R: 1 }, text: "Now \\(\\mathbf{F}=(y,0,0)\\). Its curl is \\(\\nabla\\times\\mathbf{F}=(0,0,-1)\\), pointing against \\(\\hat{\\mathbf{n}}=\\hat{\\mathbf{z}}\\), so the flux is \\(-\\pi R^2=-\\pi\\approx-3.142\\). The boundary integral returns the same negative number. The orange arrowheads still run counter-clockwise seen from +z: the orientation of the loop is fixed by the right-hand rule about \\(\\hat{\\mathbf{n}}\\), not by the sign of the result. The negative sign comes from \\(\\mathbf{F}\\) itself opposing the traversal." },
    { title: 'Uniform field: both sides are zero', params: { field: 'uniform', R: 1 }, text: "For \\(\\mathbf{F}=(1,0,0)\\) every arrow is identical, so the curl is zero throughout the disk and the flux of the curl is exactly 0. The circulation around the closed circle is also 0: the field enters on one side and leaves on the other. The tiny residual is numerical rounding. The orange arrowheads remain on the loop, marking the counter-clockwise boundary sense fixed by \\(\\hat{\\mathbf{n}}=\\hat{\\mathbf{z}}\\), even though the net circulation is zero." },
    { title: 'Flipping n̂ reverses both sides', params: { field: 'rot', R: 1, normal: 'down' }, text: "Choose \\(\\hat{\\mathbf{n}}=-\\hat{\\mathbf{z}}\\). The right-hand rule about \\(-\\hat{\\mathbf{z}}\\) reverses the boundary, so the orange arrowheads now run clockwise seen from +z. Both integrals change sign: circulation \\(-2\\pi R^2\\approx-6.283\\) and flux \\(-2\\pi R^2\\approx-6.283\\) at \\(R=1\\), and the equality still holds. The normal arrow at the centre points down. Doubling \\(R\\) would multiply both sides by 4." },
    { title: 'Doubling R multiplies both sides by 4', params: { field: 'rot', R: 2 }, text: "Keep the rotating field and \\(\\hat{\\mathbf{n}}=\\hat{\\mathbf{z}}\\), and increase the radius from \\(R=1\\) to \\(R=2\\). Both the circulation and the curl flux equal \\(2\\pi R^2\\), the curl component 2 times the disk area \\(\\pi R^2\\). Doubling \\(R\\) multiplies the area by 4, so both sides grow from \\(2\\pi\\approx6.283\\) to \\(8\\pi\\approx25.133\\). The curl at the centre is still \\((0,0,2)\\): a larger loop simply encloses more of the same uniform curl." },
  ],
});
