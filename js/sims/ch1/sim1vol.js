// 1.7 Exploration - volume integral of a constant charge density.
import { COL, bg, text, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, tag, note, infoPanel, projector, line3, label3, path3, sceneTitle, defaultOrbit } from './_shared.js';

const SHAPES = {
  sphere: { label: 'Sphere', tex: 'Q=\\rho_0\\,\\tfrac{4}{3}\\pi R^3', plain: 'Q = ρ₀ · (4/3) π R³' },
  box: { label: 'Cube', tex: 'Q=\\rho_0\\,a^3', plain: 'Q = ρ₀ · a³' },
  cylinder: { label: 'Cylinder', tex: 'Q=\\rho_0\\,\\pi R^2H', plain: 'Q = ρ₀ · π R² H' },
};

const derive = (p) => {
  const shape = p.shape === 'box' || p.shape === 'cylinder' ? p.shape : 'sphere';
  const rho0 = p.rho0, R = p.R, a = p.a, H = p.H;
  const rho = () => rho0;
  let volGeom, Qnum, dims;
  if (shape === 'sphere') {
    volGeom = (4 / 3) * Math.PI * R * R * R;
    Qnum = C.volumeIntegralSphere(rho, { radius: R });
    dims = 'R = ' + fnum(R, 3) + ' m';
  } else if (shape === 'box') {
    volGeom = a * a * a;
    Qnum = C.volumeIntegralBox(rho, { x0: -a / 2, x1: a / 2, y0: -a / 2, y1: a / 2, z0: -a / 2, z1: a / 2 });
    dims = 'a = ' + fnum(a, 3) + ' m';
  } else {
    volGeom = Math.PI * R * R * H;
    Qnum = C.volumeIntegralCylinder(rho, { cx: 0, cy: 0, radius: R, z0: -H / 2, z1: H / 2 });
    dims = 'R = ' + fnum(R, 3) + ' m, H = ' + fnum(H, 3) + ' m';
  }
  const Qana = rho0 * volGeom;
  const relErr = Math.abs(Qnum - Qana) / Math.abs(Qana);
  return { shape, rho0, R, a, H, volGeom, Qana, Qnum, relErr, dims, label: SHAPES[shape].label, plain: SHAPES[shape].plain, tex: SHAPES[shape].tex };
};

/** Closed circle of radius R in a coordinate plane, as world points. */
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

/** Small '+' markers at fixed interior points of the region. */
const chargeMarks = (d) => {
  const marks = [];
  if (d.shape === 'sphere') {
    const dirs = [[0.9, 0.25, 0.2], [-0.5, 0.85, 0.3], [0.1, -0.9, -0.35], [-0.65, -0.25, 0.7], [0.35, 0.3, -0.85], [0.65, -0.55, 0.5], [-0.25, 0.4, -0.8], [0.15, 0.55, 0.75]];
    for (let i = 0; i < dirs.length; i++) {
      const u = dirs[i], m = Math.hypot(u[0], u[1], u[2]), r = 0.52 * d.R;
      marks.push([(u[0] / m) * r, (u[1] / m) * r, (u[2] / m) * r]);
    }
  } else if (d.shape === 'box') {
    const q = d.a * 0.25;
    const picks = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1], [1, 1, -1], [-1, -1, -1], [-1, 1, 1], [1, -1, 1]];
    for (let i = 0; i < picks.length; i++) marks.push([picks[i][0] * q, picks[i][1] * q, picks[i][2] * q]);
  } else {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const rad = (i % 2 === 0 ? 0.58 : 0.32) * d.R;
      const z = (i % 2 === 0 ? 0.27 : -0.27) * d.H;
      marks.push([rad * Math.cos(ang), rad * Math.sin(ang), z]);
    }
  }
  return marks;
};

export default defineSim({
  id: 'sim1vol', title: 'Volume integral of a charge density', kicker: 'Exploration · §1.7',
  sub: 'The total charge in a region is the volume integral of the charge density, Q = ∫ ρ dV. When the density ρ₀ is the same at every point it comes outside the integral and only the volume of the region remains: Q = ρ₀ V. Compare the formula for a sphere, a cube and a cylinder with the numerical sum over small cells.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; switch the region and change its dimensions with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'shape', type: 'seg', label: 'Region', value: 'sphere', options: [
      { value: 'sphere', label: 'Sphere of radius R (centred at origin)' },
      { value: 'box', label: 'Cube of side a (centred at origin)' },
      { value: 'cylinder', label: 'Cylinder: radius R, height H (centred, along z)' },
    ] },
    { key: 'rho0', label: 'Charge density <span class="sym">ρ</span>₀', min: 0.5, max: 3, step: 0.5, value: 1.5, unit: 'C/m³' },
    { key: 'R', label: 'Radius <span class="sym">R</span> (sphere, cylinder)', min: 0.5, max: 2, step: 0.25, value: 1, unit: 'm' },
    { key: 'a', label: 'Cube side <span class="sym">a</span>', min: 0.5, max: 2.5, step: 0.25, value: 1.5, unit: 'm' },
    { key: 'H', label: 'Cylinder height <span class="sym">H</span>', min: 0.5, max: 2.5, step: 0.25, value: 2, unit: 'm' },
  ],
  legend: [
    { color: COL.b, label: 'Wireframe of the region V' },
    { color: COL.pos, label: '+  positive charge spread through V (density ρ₀)' },
    { color: '#9fb0c8', label: 'Coordinate axes x, y, z through the centre' },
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

    // Wireframe of the region.
    if (d.shape === 'sphere') {
      path3(ctx, pr, ringPts(d.R, 'xy', 0), { color: COL.b, width: 2 });
      path3(ctx, pr, ringPts(d.R, 'xz', 0), { color: COL.b, width: 2 });
      path3(ctx, pr, ringPts(d.R, 'yz', 0), { color: COL.b, width: 2 });
    } else if (d.shape === 'box') {
      const q = d.a / 2;
      const cor = [];
      for (let i = 0; i < 8; i++) cor.push([(i & 1) ? q : -q, (i & 2) ? q : -q, (i & 4) ? q : -q]);
      for (let i = 0; i < 8; i++) {
        for (let j = i + 1; j < 8; j++) {
          let diff = 0;
          for (let b = 0; b < 3; b++) if (cor[i][b] !== cor[j][b]) diff++;
          if (diff === 1) line3(ctx, pr, cor[i], cor[j], { color: COL.b, width: 2 });
        }
      }
    } else {
      path3(ctx, pr, ringPts(d.R, 'xy', d.H / 2), { color: COL.b, width: 2 });
      path3(ctx, pr, ringPts(d.R, 'xy', -d.H / 2), { color: COL.b, width: 2 });
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const x = d.R * Math.cos(a), y = d.R * Math.sin(a);
        line3(ctx, pr, [x, y, -d.H / 2], [x, y, d.H / 2], { color: COL.b, width: 2 });
      }
    }

    // Small '+' charge markers inside the region.
    const marks = chargeMarks(d);
    for (let i = 0; i < marks.length; i++) {
      const p = pr.p(marks[i]);
      text(ctx, '+', p[0], p[1], { size: 13, weight: 800, color: COL.pos, align: 'center', alpha: 0.92 });
    }

    // Titles and headline.
    sceneTitle(ctx, 'Uniform charge density ρ₀ = ' + fnum(d.rho0, 3) + ' C/m³ inside a ' + d.label.toLowerCase(), COL.ink2);
    tag(ctx, d.plain, 18, 46, COL.aDark, { size: 11.5 });
    tag(ctx, '+  positive charge', 18, 66, COL.pos, { size: 10.5 });
    tag(ctx, 'Q = ρ₀ V = ' + fnum(d.rho0, 3) + ' × ' + fnum(d.volGeom, 4) + ' = ' + fnum(d.Qana, 5) + ' C', 14, h - 14, COL.ink, { size: 11.5 });

    const lines = [
      ['Region', d.label + '  (' + d.dims + ')', COL.b],
      ['Charge density ρ₀', fnum(d.rho0, 3) + ' C/m³', COL.pos],
      ['Volume of the region', fnum(d.volGeom, 4) + ' m³', COL.a],
      ['Q analytical = ρ₀ × volume', fnum(d.Qana, 5) + ' C', COL.eDark],
      ['Q numerical (quadrature)', fnum(d.Qnum, 5) + ' C', COL.e],
      ['Relative error', fnum(d.relErr, 3), COL.jDark],
    ];
    infoPanel(ctx, 446, 22, 300, 'Total charge at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 22;
    note(ctx, 'Blue wireframe: the region V; + marks positive charge.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 20;
    note(ctx, 'Constant ρ₀: Q = ρ₀ × volume, whatever the shape.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 20;
    note(ctx, 'The numerical integral adds ρ₀ dV cell by cell;', 446, y, { size: 10.5, color: COL.ink2 });
    y += 18;
    note(ctx, 'it agrees with the formula to many digits.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 24;
    note(ctx, 'Sphere V = (4/3)πR³;  cube V = a³;', 446, y, { size: 10.5, color: COL.muted });
    y += 18;
    note(ctx, 'cylinder V = πR²H.', 446, y, { size: 10.5, color: COL.muted });
    y += 22;
    note(ctx, 'Doubling R multiplies a sphere\'s charge by 2³ = 8.', 446, y, { size: 10.5, color: COL.aDark });
  },
  readouts(p, d) {
    return [
      ro('Total charge Q (analytical)', fnum(d.Qana, 5), 'C', COL.eDark),
      ro('Total charge Q (numerical integral)', fnum(d.Qnum, 5), 'C', COL.e),
      ro('Volume of the region', fnum(d.volGeom, 4), 'm³', COL.a),
      ro('Relative error', fnum(d.relErr, 3), '', COL.jDark),
      ro('Charge density ρ₀', fnum(d.rho0, 3), 'C/m³', COL.pos),
      ro('Dimensions', d.dims, '', COL.ink2),
      ro('Region', d.label, '', COL.b),
    ];
  },
  equations: (p, d) => [
    { tag: 'Total charge as a volume integral', tex: 'Q=\\int_V \\rho\\,dV' },
    { tag: 'Constant density comes outside the integral', tex: 'Q=\\rho_0\\int_V dV=\\rho_0 V' },
    { tag: 'Sphere of radius R', tex: SHAPES.sphere.tex },
    { tag: 'Cube of side a and cylinder of radius R, height H', tex: 'Q=\\rho_0a^3,\\qquad Q=\\rho_0\\pi R^2H' },
    { tag: 'Current numbers', tex: 'Q=' + fnum(d.rho0, 3) + '\\times ' + fnum(d.volGeom, 4) + '=' + fnum(d.Qana, 5) + '\\ \\text{C}' },
  ],
  presets: [
    { label: 'Sphere R = 1 m, ρ₀ = 1.5 C/m³ → Q = 2π ≈ 6.283 C', params: { shape: 'sphere', rho0: 1.5, R: 1, a: 1.5, H: 2 } },
    { label: 'Sphere R = 2 m, ρ₀ = 1 C/m³ → Q ≈ 33.51 C', params: { shape: 'sphere', rho0: 1, R: 2, a: 1.5, H: 2 } },
    { label: 'Cube a = 1.5 m, ρ₀ = 1.5 C/m³ → Q = 5.0625 C', params: { shape: 'box', rho0: 1.5, R: 1, a: 1.5, H: 2 } },
    { label: 'Cube a = 2.5 m, ρ₀ = 0.5 C/m³ → Q = 7.8125 C', params: { shape: 'box', rho0: 0.5, R: 1, a: 2.5, H: 2 } },
    { label: 'Cylinder R = 1 m, H = 2 m, ρ₀ = 1.5 C/m³ → Q ≈ 9.425 C', params: { shape: 'cylinder', rho0: 1.5, R: 1, a: 1.5, H: 2 } },
  ],
  steps: [
    { title: 'Constant density: multiply density by volume', params: { shape: 'sphere', rho0: 1.5, R: 1, a: 1.5, H: 2 }, text: 'For a uniform density \(\rho_0=1.5\ \text{C/m}^3\) the volume integral \(Q=\int\rho\,dV\) becomes simply \(\rho_0\) times the volume: \(Q=\rho_0V\). A sphere of radius \(R=1\ \text{m}\) has \(V=\tfrac{4}{3}\pi(1)^3\approx4.189\ \text{m}^3\), so \(Q=1.5\times4.189\approx6.283\ \text{C}\), which is exactly \(2\pi\) coulombs.' },
    { title: 'Sphere: volume (4/3)πR³', params: { shape: 'sphere', rho0: 1, R: 2, a: 1.5, H: 2 }, text: 'Raise the radius to \(R=2\ \text{m}\) and lower the density to \(\rho_0=1\ \text{C/m}^3\). The volume is \(V=\tfrac{4}{3}\pi(2)^3=\tfrac{32}{3}\pi\approx33.51\ \text{m}^3\), so \(Q=1\times33.51\approx33.51\ \text{C}\). The wireframe grows in every direction while the density stays the same, and the numerical integral over the sphere returns the same value.' },
    { title: 'Cube: volume a³', params: { shape: 'box', rho0: 1.5, R: 1, a: 1.5, H: 2 }, text: 'Switch to the cube of side \(a=1.5\ \text{m}\). Its volume is \(V=a^3=1.5^3=3.375\ \text{m}^3\), so with \(\rho_0=1.5\ \text{C/m}^3\) the total charge is \(Q=1.5\times3.375=5.0625\ \text{C}\). Enlarging the side to \(a=2.5\ \text{m}\) at \(\rho_0=0.5\ \text{C/m}^3\) gives \(V=15.625\ \text{m}^3\) and \(Q=7.8125\ \text{C}\): volume grows as the cube of the side.' },
    { title: 'Cylinder: volume πR²H', params: { shape: 'cylinder', rho0: 1.5, R: 1, a: 1.5, H: 2 }, text: 'For the cylinder the base is a disk of area \(\pi R^2=\pi(1)^2\approx3.142\ \text{m}^2\) and the height is \(H=2\ \text{m}\), so \(V=\pi R^2H\approx6.283\ \text{m}^3\). With \(\rho_0=1.5\ \text{C/m}^3\) the charge is \(Q=1.5\times6.283\approx9.425\ \text{C}\). Its volume \(2\pi\approx6.283\ \text{m}^3\) is \(1.5\) times the volume of a \(1\ \text{m}\) sphere, so at the same density it holds \(1.5\times6.283\approx9.425\ \text{C}\).' },
    { title: 'Doubling R multiplies a sphere\'s charge by 8', params: { shape: 'sphere', rho0: 1.5, R: 2, a: 1.5, H: 2 }, text: 'Keep \(\rho_0=1.5\ \text{C/m}^3\) fixed and change \(R\) from \(1\ \text{m}\) to \(2\ \text{m}\). At \(R=1\) the charge is \(1.5\times\tfrac{4}{3}\pi\approx6.283\ \text{C}\). At \(R=2\) it is \(1.5\times\tfrac{4}{3}\pi(8)=16\pi\approx50.27\ \text{C}\). The radius doubles, the volume \(R^3\) grows by a factor \(8\), and so does the total charge, because every linear size is cubed.' },
  ],
});
