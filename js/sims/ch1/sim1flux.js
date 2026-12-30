// 1.7 Exploration - surface integral and flux through a tilted rectangle.
import { COL, bg, text } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, vec3, line3, label3, path3, face3, sceneTitle, defaultOrbit } from './_shared.js';

const tiny = (v) => (Math.abs(v) < 1e-9 ? 0 : v);

const derive = (p) => {
  const E0 = p.E0, L = p.L, theta = p.theta;
  const side = p.side === 'back' ? 'back' : 'front';
  const sgn = side === 'back' ? -1 : 1;
  const th = theta * Math.PI / 180;
  const ct = tiny(Math.cos(th)), st = tiny(Math.sin(th));
  // Front normal: n = (cos theta, 0, -sin theta).  Back: swap u and v to reverse it.
  const n = [sgn * ct, 0, -sgn * st];
  const frontN = [ct, 0, -st];
  const uFront = [0, L, 0], vFront = [L * st, 0, L * ct];
  const u = side === 'front' ? uFront : vFront;
  const v = side === 'front' ? vFront : uFront;
  const origin = [0, 0, 0];
  const E = () => [E0, 0, 0];
  const flux = tiny(C.fluxRect(E, { origin, u, v }));
  const area = L * L;
  const En = tiny(E0 * n[0]);
  const expected = tiny(sgn * E0 * area * ct);
  const diff = tiny(flux - expected);
  const corners = [
    [-u[0] / 2 - v[0] / 2, -u[1] / 2 - v[1] / 2, -u[2] / 2 - v[2] / 2],
    [u[0] / 2 - v[0] / 2, u[1] / 2 - v[1] / 2, u[2] / 2 - v[2] / 2],
    [u[0] / 2 + v[0] / 2, u[1] / 2 + v[1] / 2, u[2] / 2 + v[2] / 2],
    [-u[0] / 2 + v[0] / 2, -u[1] / 2 + v[1] / 2, -u[2] / 2 + v[2] / 2],
  ];
  const sign = flux > 1e-9 ? 'positive' : flux < -1e-9 ? 'negative' : 'zero';
  return { E0, L, theta, th, side, sgn, ct, st, n, frontN, u, v, origin, corners, area, flux, En, expected, diff, sign, magE: E0 };
};

export default defineSim({
  id: 'sim1flux', title: 'Surface integral and flux', kicker: 'Exploration · §1.7',
  sub: 'Flux is the amount of field crossing a surface: the component of E along the unit normal times the area, Φ = (E · n) A. For a uniform field along +x and a flat rectangle tilted about the y-axis, E · n = E₀ cos θ, so the flux follows cos θ: largest when the sheet faces the field, zero edge-on, and negative when the normal is reversed.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; tilt the sheet and flip its normal with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'side', type: 'seg', label: 'Oriented side of the rectangle', value: 'front', options: [
      { value: 'front', label: 'Normal tilted from +x toward −z (θ = 0 faces the field)' },
      { value: 'back', label: 'Reverse the normal (flux changes sign)' },
    ] },
    { key: 'E0', label: 'Field strength <span class="sym">E</span>₀', min: 0.5, max: 3, step: 0.5, value: 2, unit: 'N/C' },
    { key: 'theta', label: 'Tilt angle <span class="sym">θ</span> of the normal', min: 0, max: 90, step: 5, value: 30, unit: '°' },
    { key: 'L', label: 'Rectangle side <span class="sym">L</span>', min: 0.5, max: 2, step: 0.25, value: 1.5, unit: 'm' },
  ],
  legend: [
    { color: COL.b, label: 'Uniform field E = (E₀, 0, 0) along +x' },
    { color: COL.e, label: 'Flat rectangle of side L, tilted by θ' },
    { color: COL.f, label: 'Unit normal n of the chosen side' },
    { color: COL.a, label: 'Purple arc: tilt θ from +x to the front normal (θ = 0 faces the field)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const pr = projector(S.orbit, 202, 262, 56);

    // Parallel field arrows along +x on a grid in the yz-plane.
    const pos = [-1.25, 0, 1.25];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const yy = pos[i], zz = pos[j];
        const through = (Math.abs(yy) < 1e-9 && Math.abs(zz) < 1e-9);
        vec3(ctx, pr, [-1.75, yy, zz], [1.75, yy, zz], COL.b, { width: through ? 2.2 : 1.8, head: 8, alpha: through ? 0.62 : 0.4 });
      }
    }
    // +x reference axis and the tilt arc from +x to the front normal.
    line3(ctx, pr, [0, 0, 0], [1.0, 0, 0], { color: COL.muted, width: 1.4, dash: [4, 3], alpha: 0.7 });
    if (d.th > 1e-6) {
      const arc = [];
      for (let i = 0; i <= 24; i++) {
        const a = (d.th * i) / 24;
        arc.push([Math.cos(a) * 0.72, 0, -Math.sin(a) * 0.72]);
      }
      path3(ctx, pr, arc, { color: COL.a, width: 2.2 });
    }
    const pm = pr.p([Math.cos(d.th / 2) * 0.98, 0, -Math.sin(d.th / 2) * 0.98]);
    tag(ctx, 'θ = ' + fnum(d.theta, 3) + '°', pm[0] - 22, pm[1] - 12, COL.aDark, { size: 11 });

    // The rectangle and its outline.
    face3(ctx, pr, d.corners, 'rgba(249,115,22,.18)', null, 1);
    path3(ctx, pr, d.corners.concat([d.corners[0]]), { color: COL.e, width: 2.4 });
    const pv = pr.p([d.v[0] / 2, d.v[1] / 2, d.v[2] / 2]);
    tag(ctx, 'L', pv[0] + 10, pv[1] + 6, COL.eDark, { size: 11.5 });

    // Normal: faint dashed front normal when the back side is selected, then the chosen normal.
    if (d.side === 'back') {
      vec3(ctx, pr, [0, 0, 0], [d.frontN[0] * 1.25, 0, d.frontN[2] * 1.25], COL.faint, { width: 1.8, head: 8, dash: [5, 4], alpha: 0.9 });
    }
    vec3(ctx, pr, [0, 0, 0], [d.n[0] * 1.25, 0, d.n[2] * 1.25], COL.f, { width: 3.4, head: 11 });
    const pn = pr.p([d.n[0] * 1.25, 0, d.n[2] * 1.25]);
    tag(ctx, 'n', pn[0] + (d.n[0] >= 0 ? 8 : -20), pn[1] - 10, COL.f, { size: 12.5 });

    // Titles and the flux sign.
    sceneTitle(ctx, 'Uniform field E = (' + fnum(d.E0, 3) + ', 0, 0) through a rectangle of side L', COL.ink2);
    tag(ctx, 'Flux sign: ' + d.sign + (d.side === 'back' ? '  (normal reversed)' : ''), 18, 46, d.sign === 'negative' ? COL.f : d.sign === 'zero' ? COL.muted : COL.eDark, { size: 11.5 });
    tag(ctx, 'Φ = (E · n) A = ' + fnum(d.En, 4) + ' × ' + fnum(d.area, 4) + ' = ' + fnum(d.flux, 4), 14, h - 14, COL.ink, { size: 11.5 });

    const lines = [
      ['Field E', '(' + fnum(d.E0, 3) + ', 0, 0) N/C', COL.b],
      ['Tilt θ of the normal from +x', fnum(d.theta, 3) + '°', COL.a],
      ['Side L and area A = L²', fnum(d.L, 3) + ' m, ' + fnum(d.area, 4) + ' m²', COL.e],
      ['Oriented side', d.side === 'front' ? 'Front (normal tilted toward −z)' : 'Back (u and v swapped)', COL.f],
      ['Unit normal n', fvec(d.n, 3), COL.f],
      ['E · n (signed)', fnum(d.En, 4), COL.f],
      ['Flux Φ = (E · n) A', fnum(d.flux, 4), d.flux < -1e-9 ? COL.f : COL.eDark],
      ['Expected ±E₀ L² cos θ', fnum(d.expected, 4), COL.eDark],
      ['|Φ − expected|', fnum(Math.abs(d.diff), 3), COL.jDark],
    ];
    infoPanel(ctx, 446, 22, 300, 'Flux at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 22;
    note(ctx, 'Blue arrows: uniform field E = E₀ along +x.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 20;
    note(ctx, 'Orange sheet: rectangle; red arrow: unit normal n.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 20;
    if (d.side === 'back') {
      note(ctx, 'Purple arc: tilt θ from +x to the front normal (dashed', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, 'red arrow). The chosen normal n is its reverse.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
    } else {
      note(ctx, 'Purple arc: tilt θ between +x and the normal n.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 24;
    }
    note(ctx, 'Flux = (E · n) × area = E₀ A cos θ.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 18;
    note(ctx, 'At θ = 90° the sheet is edge-on and the flux is 0.', 446, y, { size: 10.5, color: COL.muted });
    y += 18;
    note(ctx, 'Reversing the normal flips the sign of the flux.', 446, y, { size: 10.5, color: COL.muted });
    void text;
  },
  readouts(p, d) {
    return [
      ro('Flux through the rectangle', fnum(d.flux, 4), 'N·m²/C', d.flux < -1e-9 ? COL.f : COL.eDark),
      ro('E · n (field along the normal)', fnum(d.En, 4), 'N/C', COL.f),
      ro('Area A = L²', fnum(d.area, 4), 'm²', COL.e),
      ro('Tilt angle θ', fnum(d.theta, 3), '°', COL.a),
      ro('Field strength E₀', fnum(d.E0, 3), 'N/C', COL.b),
      ro('|flux − E₀ L² cos θ|', fnum(Math.abs(d.diff), 3), '', COL.jDark),
      ro('Oriented side', d.side === 'front' ? 'front' : 'back (reversed normal)', '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Flux through a surface', tex: '\\Phi=\\int_S \\mathbf{E}\\cdot d\\mathbf{A}' },
    { tag: 'Uniform field through a flat sheet', tex: '\\Phi=(\\mathbf{E}\\cdot\\hat{\\mathbf{n}})\\,A' },
    { tag: 'Tilted rectangle about the y-axis', tex: '\\hat{\\mathbf{n}}=(\\cos\\theta,0,-\\sin\\theta),\\quad \\Phi=E_0L^2\\cos\\theta' },
    { tag: 'Current numbers', tex: '\\Phi=(\\mathbf{E}\\cdot\\hat{\\mathbf{n}})A=' + fnum(d.En, 4) + '\\times ' + fnum(d.area, 4) + '=' + fnum(d.flux, 4) },
    d.side === 'back'
      ? { tag: 'Current flux: the normal is reversed', tex: '\\Phi=-\\Phi_{\\text{front}}=' + fnum(d.flux, 4) + '\\quad\\text{(field enters the chosen side)}' }
      : { tag: 'Flux if the normal were reversed', tex: '-\\Phi=' + fnum(tiny(-d.flux), 4) + '\\quad\\text{(back side chosen instead)}' },
  ],
  presets: [
    { label: 'Default: θ = 30°, E₀ = 2 N/C, L = 1.5 m, front → Φ = 3.897', params: { side: 'front', E0: 2, theta: 30, L: 1.5 } },
    { label: 'Facing the field: θ = 0° → Φ = E₀ L² = 4.5', params: { side: 'front', E0: 2, theta: 0, L: 1.5 } },
    { label: 'Edge-on: θ = 90° → Φ = 0', params: { side: 'front', E0: 2, theta: 90, L: 1.5 } },
    { label: 'Reversed normal at θ = 30° → Φ = −3.897', params: { side: 'back', E0: 2, theta: 30, L: 1.5 } },
    { label: 'θ = 60°, E₀ = 3 N/C, L = 1 m → Φ = 1.5', params: { side: 'front', E0: 3, theta: 60, L: 1 } },
  ],
  steps: [
    { title: 'Flux is (E · n) times the area', params: { side: 'front', E0: 2, theta: 30, L: 1.5 }, text: 'The rectangle has area \(A=L^2=1.5^2=2.25\ \text{m}^2\). Its normal is tilted by \(\theta=30^\circ\) from the field, so the field along the normal is \(E_0\cos\theta=2\cos30^\circ\approx1.732\ \text{N/C}\). Multiplying gives the flux \(\Phi=(E_0\cos\theta)A\approx1.732\times2.25\approx3.897\ \text{N·m}^2/\text{C}\), the same value the numerical surface integral returns.' },
    { title: 'The cosine projects the field onto the normal', params: { side: 'front', E0: 3, theta: 60, L: 1 }, text: 'With \(\theta=60^\circ\), \(E_0=3\ \text{N/C}\) and \(L=1\ \text{m}\), the area is \(1\ \text{m}^2\) and \(\cos60^\circ=0.5\). So \(E_0\cos\theta=1.5\ \text{N/C}\) and \(\Phi=1.5\ \text{N·m}^2/\text{C}\). Only the component of E along the normal crosses the sheet; the component lying in the sheet slides along it and contributes nothing to the flux.' },
    { title: 'Edge-on: the flux vanishes', params: { side: 'front', E0: 2, theta: 90, L: 1.5 }, text: 'Set \(\theta=90^\circ\): the normal now points along \(-\hat{\mathbf{z}}\), perpendicular to the field, so \(\mathbf{E}\cdot\hat{\mathbf{n}}=2\cos90^\circ=0\). The field arrows run parallel to the sheet and never pass through it, hence \(\Phi=0\) even though the area is still \(2.25\ \text{m}^2\) and the field is still \(2\ \text{N/C}\).' },
    { title: 'Reversing the normal flips the sign', params: { side: 'back', E0: 2, theta: 30, L: 1.5 }, text: 'Switch to the back side: the same physical sheet is now oriented by \(\hat{\mathbf{n}}=(-\cos30^\circ,0,\sin30^\circ)\), so \(\mathbf{E}\cdot\hat{\mathbf{n}}=-1.732\ \text{N/C}\) and \(\Phi=-1.732\times2.25\approx-3.897\ \text{N·m}^2/\text{C}\). A negative flux means the field enters through the chosen positive side. The magnitude is unchanged; only the orientation reverses.' },
    { title: 'Scaling with E₀ and L²', params: { side: 'front', E0: 3, theta: 0, L: 2 }, text: 'Face the field squarely, \(\theta=0^\circ\), with \(E_0=3\ \text{N/C}\) and \(L=2\ \text{m}\). Then \(\cos\theta=1\), the area is \(2^2=4\ \text{m}^2\) and \(\Phi=3\times4=12\ \text{N·m}^2/\text{C}\). Compare the default facing case \(E_0=2\), \(L=1.5\): \(\Phi=2\times2.25=4.5\). Raising \(E_0\) by a factor \(1.5\) and \(L\) by a factor \(2/1.5\) (area factor \((2/1.5)^2=16/9\)) multiplies the flux by \(1.5\times16/9=8/3\): \(4.5\times8/3=12\), as the readout shows.' },
  ],
});
