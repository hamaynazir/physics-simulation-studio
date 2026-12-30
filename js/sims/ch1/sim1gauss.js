// 1.7 Exploration - divergence theorem lab (flux of F out of a closed surface vs volume integral of div F).
import { COL, bg, text, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, vec3, line3, label3, path3, sceneTitle, defaultOrbit, W } from './_shared.js';

const tiny = (v) => (Math.abs(v) < 1e-9 ? 0 : v);

const FIELDS = {
  source: {
    label: 'F = (x, y, z)', short: 'Source: F = (x, y, z),  ∇·F = 3',
    base: (x, y, z) => [x, y, z], divBase: () => 3, divTex: '\\nabla\\cdot\\mathbf{F}=3k', singular: false,
  },
  rot: {
    label: 'F = (−y, x, 0)', short: 'Rotation: F = (−y, x, 0),  ∇·F = 0',
    base: (x, y, z) => [-y, x, 0], divBase: () => 0, divTex: '\\nabla\\cdot\\mathbf{F}=0', singular: false,
  },
  radial: {
    label: 'F = r / r³', short: 'Point source: F = r / r³,  ∇·F = 0 away from O',
    base: (x, y, z) => {
      const r2 = x * x + y * y + z * z;
      if (r2 < 1e-18) return [0, 0, 0];
      const f = Math.pow(r2, -1.5);
      return [f * x, f * y, f * z];
    },
    divBase: () => 0, divTex: '\\nabla\\cdot\\mathbf{F}=0\\quad (r>0)', singular: true,
  },
  mixed: {
    label: 'F = (xy, yz, zx)', short: 'Mixed: F = (xy, yz, zx),  ∇·F = x + y + z',
    base: (x, y, z) => [x * y, y * z, z * x], divBase: (x, y, z) => x + y + z, divTex: '\\nabla\\cdot\\mathbf{F}=k(x+y+z)', singular: false,
  },
};

/** Closed ring of radius R in a coordinate plane. */
const ringPts = (R, plane, z0, n = 64) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a) * R, s = Math.sin(a) * R;
    if (plane === 'xy') pts.push([c, s, z0]);
    else if (plane === 'xz') pts.push([c, z0, s]);
    else pts.push([z0, c, s]);
  }
  return pts;
};

const derive = (p) => {
  const key = FIELDS[p.field] ? p.field : 'source';
  const F = FIELDS[key];
  const shape = p.shape === 'cube' ? 'cube' : 'sphere';
  const R = p.R, a = p.a, k = p.k;
  const V = (x, y, z) => C.vscale(F.base(x, y, z), k);
  // For the radial field div F = 0 everywhere except the singular origin, which no sample hits.
  const divV = (x, y, z) => k * F.divBase(x, y, z);
  // divergenceTheorem treats 'cube' as [-a, a]^3, so pass the half-side to get a cube of side a.
  const shapeObj = shape === 'sphere' ? { kind: 'sphere', R } : { kind: 'cube', a: a / 2 };
  const th = C.divergenceTheorem(V, divV, shapeObj);
  const flux = tiny(th.flux), volInt = tiny(th.volume), diff = tiny(flux - volInt);
  const volGeom = tiny(th.vol);
  let relErr;
  if (Math.abs(volInt) < 1e-9) relErr = Math.abs(flux) < 1e-9 ? 0 : null;
  else relErr = Math.abs(diff) / Math.abs(volInt);
  let expected;
  if (key === 'source') expected = k * 3 * volGeom;
  else if (key === 'radial') expected = k * 4 * Math.PI;
  else expected = 0;
  expected = tiny(expected);
  const size = shape === 'sphere' ? R : a;
  const sample = [0.35 * size, -0.2 * size, 0.25 * size];
  const divS = tiny(divV(sample[0], sample[1], sample[2]));
  const dims = shape === 'sphere' ? 'R = ' + fnum(R, 3) + ' m' : 'a = ' + fnum(a, 3) + ' m';
  return {
    key, F, shape, R, a, k, V, flux, volInt, diff, relErr, volGeom, expected, sample, divS, dims,
    singular: F.singular, shapeLabel: shape === 'sphere' ? 'Sphere' : 'Cube', dims,
  };
};

/** Surface points and local field arrows for the flux picture. */
const surfaceArrows = (d) => {
  const out = [];
  if (d.shape === 'sphere') {
    const dirs = [[1, 0.15, 0.2], [-0.85, 0.45, 0.25], [0.05, -1, 0.3], [-0.3, -0.5, -0.8], [0.55, 0.6, -0.55], [-0.6, -0.25, 0.75], [0.15, 0.55, 0.82], [0.7, -0.6, 0.35]];
    for (let i = 0; i < dirs.length; i++) {
      const u = dirs[i], m = Math.hypot(u[0], u[1], u[2]);
      const nrm = [u[0] / m, u[1] / m, u[2] / m];
      out.push({ p: C.vscale(nrm, d.R), n: nrm });
    }
  } else {
    const h = d.a / 2;
    const pts = [
      [[h, 0.15 * h, 0.2 * h], [1, 0, 0]], [[-h, 0.4 * h, 0.3 * h], [-1, 0, 0]],
      [[0.2 * h, h, 0.3 * h], [0, 1, 0]], [[-0.3 * h, -h, -0.2 * h], [0, -1, 0]],
      [[0.25 * h, 0.3 * h, h], [0, 0, 1]], [[-0.2 * h, 0.35 * h, -h], [0, 0, -1]],
      [[h, -0.45 * h, -0.35 * h], [1, 0, 0]], [[0.4 * h, h, -0.3 * h], [0, 1, 0]],
    ];
    for (let i = 0; i < pts.length; i++) out.push({ p: pts[i][0], n: pts[i][1] });
  }
  return out;
};

export default defineSim({
  id: 'sim1gauss', title: 'Divergence theorem lab', kicker: 'Exploration · §1.7',
  sub: 'The divergence theorem turns the flux of a field out of a closed surface into the volume integral of its divergence inside: ∮ F · dA = ∫ (∇ · F) dV. Pick a field and a closed region and compare the two sides. For the point source r / r³ the divergence vanishes away from the origin, yet the flux through any closed surface around the origin is 4πk.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; pick a field and a region with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'field', type: 'seg', label: 'Vector field', value: 'source', options: [
      { value: 'source', label: 'F = (x, y, z)  (div F = 3)' },
      { value: 'rot', label: 'F = (−y, x, 0)  (div F = 0)' },
      { value: 'radial', label: 'F = r / r³  (point source at origin)' },
      { value: 'mixed', label: 'F = (xy, yz, zx)  (div F = x + y + z)' },
    ] },
    { key: 'shape', type: 'seg', label: 'Closed region', value: 'sphere', options: [
      { value: 'sphere', label: 'Sphere of radius R at the origin' },
      { value: 'cube', label: 'Cube of side a centred at the origin' },
    ] },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 0.5, max: 2, step: 0.25, value: 1, unit: 'm' },
    { key: 'a', label: 'Cube side <span class="sym">a</span>', min: 0.5, max: 2.5, step: 0.25, value: 2, unit: 'm' },
    { key: 'k', label: 'Field strength <span class="sym">k</span>', min: 0.5, max: 2, step: 0.25, value: 1, unit: '' },
  ],
  legend: [
    { color: COL.b, label: 'Wireframe of the closed surface S' },
    { color: COL.e, label: 'Field arrows at surface samples pointing outward' },
    { color: COL.a, label: 'Field arrows pointing inward (entering the region)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const pr = projector(S.orbit, 202, 262, 56);

    // Thin coordinate axes.
    const AX = 2.55;
    const axisDef = [
      { e: [AX, 0, 0], n: 'x', col: '#dc2626' },
      { e: [0, AX, 0], n: 'y', col: '#16a34a' },
      { e: [0, 0, AX], n: 'z', col: '#2563eb' },
    ];
    for (let i = 0; i < axisDef.length; i++) {
      const A = axisDef[i];
      line3(ctx, pr, A.e.map((c) => -c), [0, 0, 0], { color: A.col, width: 1, alpha: 0.22, dash: [4, 4] });
      line3(ctx, pr, [0, 0, 0], A.e, { color: A.col, width: 1.2, alpha: 0.5 });
      label3(ctx, pr, A.e.map((c) => c * 1.1), A.n, { color: A.col, size: 12.5, italic: true, family: FONT.serif });
    }

    // Wireframe of the closed region.
    if (d.shape === 'sphere') {
      path3(ctx, pr, ringPts(d.R, 'xy', 0), { color: COL.b, width: 2 });
      path3(ctx, pr, ringPts(d.R, 'xz', 0), { color: COL.b, width: 2 });
      path3(ctx, pr, ringPts(d.R, 'yz', 0), { color: COL.b, width: 2 });
    } else {
      const q = d.a / 2;
      const cor = [];
      for (let i = 0; i < 8; i++) cor.push([(i & 1) ? q : -q, (i & 2) ? q : -q, (i & 4) ? q : -q]);
      for (let i = 0; i < 8; i++) {
        for (let j = i + 1; j < 8; j++) {
          let dd = 0;
          for (let b = 0; b < 3; b++) if (cor[i][b] !== cor[j][b]) dd++;
          if (dd === 1) line3(ctx, pr, cor[i], cor[j], { color: COL.b, width: 2 });
        }
      }
    }

    // Field arrows at surface sample points: the actual field direction there.
    const arrows = surfaceArrows(d);
    for (let i = 0; i < arrows.length; i++) {
      const q = arrows[i];
      const f = d.V(q.p[0], q.p[1], q.p[2]);
      const fm = C.vmag(f);
      if (!(fm > 1e-9)) continue;
      const u = C.vscale(f, 1 / fm);
      const len = 0.5;
      const col = C.vdot(u, q.n) >= 0 ? COL.e : COL.a;
      vec3(ctx, pr, q.p, C.vadd(q.p, C.vscale(u, len)), col, { width: 2.6, head: 9 });
      const a0 = pr.p(q.p);
      ctx.save();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(a0[0], a0[1], 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Titles and headline.
    sceneTitle(ctx, d.F.short + ',  k = ' + fnum(d.k, 3), COL.ink2);
    tag(ctx, 'Region: ' + d.shapeLabel.toLowerCase() + ' (' + d.dims + ')', 18, 46, COL.b, { size: 11.5 });
    tag(ctx, 'Flux out of S = ' + fnum(d.flux, 5) + '   |   Volume integral of div F = ' + fnum(d.volInt, 5), 14, h - 14, COL.ink, { size: 11.5 });

    const lines = [
      ['Field', d.F.label, COL.f],
      ['Region', d.shapeLabel + '  (' + d.dims + ')', COL.b],
      ['Surface flux over the closed surface S', fnum(d.flux, 5), COL.eDark],
      ['Volume integral of div F', fnum(d.volInt, 5), COL.e],
      ['Difference flux − volume integral', fnum(d.diff, 3), Math.abs(d.diff) < 1e-9 ? COL.jDark : COL.f],
      ['Analytical expectation', fnum(d.expected, 5), COL.a],
      ['Relative error', d.relErr == null ? '- (singular at the origin)' : fnum(d.relErr, 3), COL.muted],
      ['div F at sample (' + fnum(d.sample[0], 2) + ', ' + fnum(d.sample[1], 2) + ', ' + fnum(d.sample[2], 2) + ')', fnum(d.divS, 4), COL.f],
    ];
    infoPanel(ctx, 446, 22, 300, 'Divergence theorem at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 22;
    if (d.singular) {
      note(ctx, 'The point source is singular at the origin: div F = 0', 446, y, { size: 10.5, color: COL.f });
      y += 17;
      note(ctx, 'everywhere else, but the flux is 4πk = ' + fnum(d.expected, 4) + '.', 446, y, { size: 10.5, color: COL.f });
      y += 17;
      note(ctx, 'All field lines start at the origin, so the flux does', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, 'not depend on R: every surface around the origin gets 4πk.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
    } else if (d.key === 'rot') {
      note(ctx, 'Rigid rotation: field lines circle the z-axis.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, 'What enters the surface also leaves it: net flux 0.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
    } else if (d.key === 'mixed') {
      note(ctx, 'div F = x + y + z is odd in each coordinate, so its', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, 'integral over a centred region cancels to 0, as does', 446, y, { size: 10.5, color: COL.ink2 });
      y += 17;
      note(ctx, 'the flux through every face of the region.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
    } else {
      note(ctx, 'Uniform divergence: flux out = 3k × volume enclosed.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 22;
    }
    note(ctx, 'Blue wireframe: closed surface S. Orange arrows: field', 446, y, { size: 10.5, color: COL.muted });
    y += 17;
    note(ctx, 'pointing outward at the surface; purple arrows point in.', 446, y, { size: 10.5, color: COL.muted });
    y += 17;
    note(ctx, 'Drag the scene to rotate it; scroll to zoom.', 446, y, { size: 10.5, color: COL.muted });
    void W;
    void fvec;
    void text;
  },
  readouts(p, d) {
    return [
      ro('Surface flux over the closed surface', fnum(d.flux, 5), '', COL.eDark),
      ro('Volume integral of div F', fnum(d.volInt, 5), '', COL.e),
      ro('Difference (flux − volume integral)', fnum(d.diff, 3), '', Math.abs(d.diff) < 1e-9 ? COL.jDark : COL.f),
      ro('Analytical value', fnum(d.expected, 5), '', COL.a),
      ro('div F at the sample point', fnum(d.divS, 4), '', COL.f),
      ro('Relative error', d.relErr == null ? '- (singular at origin)' : fnum(d.relErr, 3), '', COL.muted),
      ro('Dimensions', d.shapeLabel + ', ' + d.dims, '', COL.ink2),
    ];
  },
  equations: (p, d) => {
    let expTex;
    if (d.key === 'source' && d.shape === 'sphere') expTex = '\\Phi=4\\pi kR^3=' + fnum(d.expected, 5);
    else if (d.key === 'source') expTex = '\\Phi=3ka^3=' + fnum(d.expected, 5);
    else if (d.key === 'radial') expTex = '\\Phi=4\\pi k=' + fnum(d.expected, 5);
    else if (d.key === 'rot') expTex = '\\Phi=0\\quad(\\nabla\\cdot\\mathbf{F}=0)';
    else expTex = '\\Phi=0\\quad(\\text{by symmetry})';
    return [
      { tag: 'Divergence theorem', tex: '\\int_V (\\nabla\\cdot\\mathbf{F})\\,dV=\\oint_S \\mathbf{F}\\cdot d\\mathbf{A}' },
      { tag: 'Divergence of the chosen field', tex: d.F.divTex },
      { tag: 'Flux expected for this field and region', tex: expTex },
      { tag: 'Current numbers', tex: '\\oint_S\\mathbf{F}\\cdot d\\mathbf{A}=' + fnum(d.flux, 5) + ',\\quad \\int_V\\nabla\\cdot\\mathbf{F}\\,dV=' + fnum(d.volInt, 5) },
      { tag: 'Flux minus volume integral', tex: '\\Phi-\\int_V(\\nabla\\cdot\\mathbf{F})\\,dV=' + fnum(d.diff, 3) },
    ];
  },
  presets: [
    { label: 'Source field in a sphere R = 1: both sides = 4π ≈ 12.566', params: { field: 'source', shape: 'sphere', R: 1, a: 2, k: 1 } },
    { label: 'Rotation field in a sphere: flux 0, volume integral 0', params: { field: 'rot', shape: 'sphere', R: 1, a: 2, k: 1 } },
    { label: 'Point source r / r³ in a sphere R = 1: flux 4π, volume integral 0', params: { field: 'radial', shape: 'sphere', R: 1, a: 2, k: 1 } },
    { label: 'Source field in a cube of side a = 2: both sides = 3a³ = 24', params: { field: 'source', shape: 'cube', R: 1, a: 2, k: 1 } },
    { label: 'Mixed field (xy, yz, zx) in a cube: flux 0, volume integral 0', params: { field: 'mixed', shape: 'cube', R: 1, a: 2, k: 1 } },
  ],
  steps: [
    { title: 'Read the divergence theorem off the lab', params: { field: 'source', shape: 'sphere', R: 1, a: 2, k: 1 }, text: 'The divergence theorem says that the flux of a field out of a closed surface equals the volume integral of its divergence inside: \(\oint_S\mathbf{F}\cdot d\mathbf{A}=\int_V\nabla\cdot\mathbf{F}\,dV\). For \(\mathbf{F}=(x,y,z)\) we have \(\nabla\cdot\mathbf{F}=3\), and the sphere of radius \(R=1\) encloses \(V=\tfrac{4}{3}\pi\approx4.189\ \text{m}^3\), so both sides are \(3\times4.189=4\pi\approx12.566\).' },
    { title: 'Source field: flux = 3 × volume', params: { field: 'source', shape: 'cube', R: 1, a: 2, k: 1 }, text: 'The field \(\mathbf{F}=(x,y,z)\) points outward everywhere and its divergence is the constant 3. The flux through any closed surface is therefore 3 times the enclosed volume: for a sphere \(3\times\tfrac{4}{3}\pi R^3=4\pi R^3\), and for a cube of side \(a\) it is \(3a^3\). With \(a=2\) the volume is 8 and the flux is 24, matching the volume integral term by term.' },
    { title: 'Rotational field: zero divergence, zero flux', params: { field: 'rot', shape: 'sphere', R: 1, a: 2, k: 1 }, text: 'Take \(\mathbf{F}=(-y,x,0)\), a rigid rotation about the z-axis. Its divergence is \(\nabla\cdot\mathbf{F}=\partial(-y)/\partial x+\partial x/\partial y=0\) at every point, so the volume integral is 0. The arrows on the sphere circulate around the z-axis: every arrow that enters the sphere on one side leaves it on the other, so the net flux is 0 as well. Both readouts agree.' },
    { title: 'Point source: flux 4πk although div F = 0', params: { field: 'radial', shape: 'sphere', R: 1, a: 2, k: 1 }, text: 'Here \(\mathbf{F}=\mathbf{r}/r^3\). Away from the origin its divergence is 0, so the volume integral is 0. Yet the flux through the sphere is \(4\pi k\approx12.566\), independent of \(R\): every field line begins at the singular point inside. The point source carries a delta-function divergence \(4\pi\delta(\mathbf{r})\) at the origin that the ordinary volume integral misses; this is Gauss\'s law for a point charge.' },
    { title: 'Mixed field in a cube: both sides vanish', params: { field: 'mixed', shape: 'cube', R: 1, a: 2, k: 1 }, text: 'For \(\mathbf{F}=(xy,yz,zx)\) the divergence is \(\nabla\cdot\mathbf{F}=x+y+z\). Over the cube of side \(a=2\) centred at the origin, each of \(x\), \(y\) and \(z\) is odd in its own coordinate, so the three integrals cancel and the volume integral is 0. On every face the flux integrand is likewise odd in one in-plane coordinate, so the surface flux is 0 too. The theorem reads \(0=0\).' },
  ],
});
