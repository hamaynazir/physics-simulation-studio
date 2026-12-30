// ============================================================================
//  physics-ch1.js — Vector Analysis engine for Chapter 1.
//  Pure functions only: vectors are [x, y, z] arrays, no DOM access.
//  Conventions follow the lecture (Chapter_1_2026): right-handed Cartesian
//  frame; spherical (r, theta, phi) with theta the polar angle from +z and
//  phi the azimuth from +x; cylindrical (rho, phi, z).
// ============================================================================

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------------------
//  Vector algebra
// ---------------------------------------------------------------------------
export const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vscale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const vneg = (a) => [-a[0], -a[1], -a[2]];
export const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vcross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const vmag2 = (a) => a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
export const vmag = (a) => Math.hypot(a[0], a[1], a[2]);
/** Unit vector; null for the zero vector (a direction does not exist there). */
export const vunit = (a) => {
  const m = vmag(a);
  return m > 0 ? vscale(a, 1 / m) : null;
};

/** Angle between two vectors in radians (NaN when either vector is zero). */
export function angleBetween(a, b) {
  const den = vmag(a) * vmag(b);
  if (!(den > 0)) return NaN;
  return Math.acos(clamp(vdot(a, b) / den, -1, 1));
}
export function angleBetweenDeg(a, b) {
  const t = angleBetween(a, b);
  return Number.isNaN(t) ? NaN : (t * 180) / Math.PI;
}

/** Scalar projection of a on b: a . b-hat (NaN when b is zero). */
export function scalarProjection(a, b) {
  const m = vmag(b);
  return m > 0 ? vdot(a, b) / m : NaN;
}
/** Vector projection of a on b (NaN components when b is zero). */
export function vectorProjection(a, b) {
  const m2 = vmag2(b);
  return m2 > 0 ? vscale(b, vdot(a, b) / m2) : [NaN, NaN, NaN];
}
/** Component of a perpendicular to b. */
export function perpComponent(a, b) {
  const p = vectorProjection(a, b);
  return [a[0] - p[0], a[1] - p[1], a[2] - p[2]];
}

/** Direction cosines (cos alpha, cos beta, cos gamma); null for a zero vector. */
export function directionCosines(v) {
  const m = vmag(v);
  return m > 0 ? [v[0] / m, v[1] / m, v[2] / m] : null;
}
/** Direction angles in degrees measured from +x, +y, +z; null for a zero vector. */
export function directionAnglesDeg(v) {
  const c = directionCosines(v);
  return c ? c.map((x) => (Math.acos(clamp(x, -1, 1)) * 180) / Math.PI) : null;
}

/** Scalar triple product a . (b x c): signed volume of the parallelepiped. */
export const tripleScalar = (a, b, c) => vdot(a, vcross(b, c));
/** Vector triple product a x (b x c). */
export const tripleVector = (a, b, c) => vcross(a, vcross(b, c));
/** The "BAC-CAB" right-hand side b (a.c) - c (a.b). */
export const bacCab = (a, b, c) => vsub(vscale(b, vdot(a, c)), vscale(c, vdot(a, b)));

// ---------------------------------------------------------------------------
//  Orthogonal coordinates: Cartesian, cylindrical, spherical
// ---------------------------------------------------------------------------
const normPhi = (phi) => {
  let p = phi % TAU;
  if (p < 0) p += TAU;
  return p;
};

/**
 * Cartesian -> cylindrical.  phi is reported in [0, 2*pi); on the z-axis
 * (rho ~ 0) the azimuth is undefined: phi is reported as 0 and onAxis = true.
 */
export function cartToCyl(p) {
  const x = p[0], y = p[1], z = p[2] ?? 0;
  const rho = Math.hypot(x, y);
  const onAxis = rho < 1e-12;
  return { rho, phi: onAxis ? 0 : normPhi(Math.atan2(y, x)), z, onAxis };
}
export function cylToCart(c) {
  const rho = c.rho, phi = c.phi, z = c.z ?? 0;
  return [rho * Math.cos(phi), rho * Math.sin(phi), z];
}

/**
 * Cartesian -> spherical (r, theta, phi) with theta in [0, pi] measured from
 * +z and phi in [0, 2*pi) measured from +x in the xy-plane.
 * At the origin r = 0 and both angles are undefined (atOrigin = true).
 * On the z-axis (theta = 0 or pi) the azimuth is undefined (onAxis = true).
 */
export function cartToSph(p) {
  const x = p[0], y = p[1], z = p[2] ?? 0;
  const rho = Math.hypot(x, y);
  const r = Math.hypot(rho, z);
  const atOrigin = r < 1e-12;
  const onAxis = !atOrigin && rho < 1e-12 * Math.max(1, r);
  const theta = atOrigin ? 0 : Math.acos(clamp(z / r, -1, 1));
  const phi = (atOrigin || onAxis) ? 0 : normPhi(Math.atan2(y, x));
  return { r, theta, phi, onAxis, atOrigin };
}
export function sphToCart(s) {
  const r = s.r, theta = s.theta, phi = s.phi;
  const st = Math.sin(theta);
  return [r * st * Math.cos(phi), r * st * Math.sin(phi), r * Math.cos(theta)];
}
export function cylToSph(c) { return cartToSph(cylToCart(c)); }
export function sphToCyl(s) { return cartToCyl(sphToCart(s)); }

/** Unit vectors of the cylindrical system expressed in Cartesian components. */
export function cylBasis(phi) {
  const c = Math.cos(phi), s = Math.sin(phi);
  return { eRho: [c, s, 0], ePhi: [-s, c, 0], eZ: [0, 0, 1] };
}
/** Unit vectors of the spherical system expressed in Cartesian components. */
export function sphBasis(theta, phi) {
  const st = Math.sin(theta), ct = Math.cos(theta), sp = Math.sin(phi), cp = Math.cos(phi);
  return {
    eR: [st * cp, st * sp, ct],
    eTheta: [ct * cp, ct * sp, -st],
    ePhi: [-sp, cp, 0],
  };
}
/** Metric scale factors (h_rho, h_phi, h_z). */
export const cylScale = (rho) => [1, Math.abs(rho), 1];
/** Metric scale factors (h_r, h_theta, h_phi). */
export const sphScale = (r, theta) => [1, Math.abs(r), Math.abs(r * Math.sin(theta))];

/** Vector components (A_rho, A_phi, A_z) -> Cartesian components. */
export function cylVecToCart(A, phi) {
  const b = cylBasis(phi);
  return [
    A[0] * b.eRho[0] + A[1] * b.ePhi[0] + A[2] * b.eZ[0],
    A[0] * b.eRho[1] + A[1] * b.ePhi[1] + A[2] * b.eZ[1],
    A[0] * b.eRho[2] + A[1] * b.ePhi[2] + A[2] * b.eZ[2],
  ];
}
/** Cartesian components -> (A_rho, A_phi, A_z). */
export function cartVecToCyl(v, phi) {
  const b = cylBasis(phi);
  return [vdot(v, b.eRho), vdot(v, b.ePhi), vdot(v, b.eZ)];
}
/** Vector components (A_r, A_theta, A_phi) -> Cartesian components. */
export function sphVecToCart(A, theta, phi) {
  const b = sphBasis(theta, phi);
  return [
    A[0] * b.eR[0] + A[1] * b.eTheta[0] + A[2] * b.ePhi[0],
    A[0] * b.eR[1] + A[1] * b.eTheta[1] + A[2] * b.ePhi[1],
    A[0] * b.eR[2] + A[1] * b.eTheta[2] + A[2] * b.ePhi[2],
  ];
}
/** Cartesian components -> (A_r, A_theta, A_phi). */
export function cartVecToSph(v, theta, phi) {
  const b = sphBasis(theta, phi);
  return [vdot(v, b.eR), vdot(v, b.eTheta), vdot(v, b.ePhi)];
}

// ---------------------------------------------------------------------------
//  Scalar and vector fields (analytic values + analytic derivatives)
// ---------------------------------------------------------------------------
export const SCALAR_FIELDS = {
  quad: {
    id: 'quad', label: 'T = x² + y² + z²', tex: 'T=x^2+y^2+z^2',
    T: (x, y, z) => x * x + y * y + z * z,
    grad: (x, y, z) => [2 * x, 2 * y, 2 * z],
    lap: () => 6,
  },
  saddle: {
    id: 'saddle', label: 'T = x² − y²', tex: 'T=x^2-y^2',
    T: (x, y, z) => x * x - y * y,
    grad: (x, y) => [2 * x, -2 * y, 0],
    lap: () => 0,
  },
  bell: {
    id: 'bell', label: 'T = e^−(x²+y²+z²)', tex: 'T=e^{-(x^2+y^2+z^2)}',
    T: (x, y, z) => Math.exp(-(x * x + y * y + z * z)),
    grad: (x, y, z) => {
      const t = Math.exp(-(x * x + y * y + z * z));
      return [-2 * x * t, -2 * y * t, -2 * z * t];
    },
    lap: (x, y, z) => (4 * (x * x + y * y + z * z) - 6) * Math.exp(-(x * x + y * y + z * z)),
  },
  wave: {
    id: 'wave', label: 'T = sin x cos y', tex: 'T=\\sin x\\cos y',
    T: (x, y) => Math.sin(x) * Math.cos(y),
    grad: (x, y) => [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y), 0],
    lap: (x, y) => -2 * Math.sin(x) * Math.cos(y),
  },
  xyz: {
    id: 'xyz', label: 'T = x y z', tex: 'T=xyz',
    T: (x, y, z) => x * y * z,
    grad: (x, y, z) => [y * z, x * z, x * y],
    lap: () => 0,
  },
};

const radialV = (x, y, z) => {
  const r2 = x * x + y * y + z * z;
  if (r2 < 1e-12) return [NaN, NaN, NaN];
  const f = Math.pow(r2, -1.5);
  return [f * x, f * y, f * z];
};
const vortexV = (x, y) => {
  const s = x * x + y * y;
  if (s < 1e-12) return [NaN, NaN, NaN];
  return [-y / s, x / s, 0];
};

export const VECTOR_FIELDS = {
  uniform: {
    id: 'uniform', label: 'V = (1, 0, 0)', tex: '\\mathbf{V}=(1,0,0)',
    V: () => [1, 0, 0], div: () => 0, curl: () => [0, 0, 0],
  },
  source: {
    id: 'source', label: 'V = (x, y, z)', tex: '\\mathbf{V}=(x,y,z)',
    V: (x, y, z) => [x, y, z], div: () => 3, curl: () => [0, 0, 0],
  },
  sink: {
    id: 'sink', label: 'V = (−x, −y, −z)', tex: '\\mathbf{V}=(-x,-y,-z)',
    V: (x, y, z) => [-x, -y, -z], div: () => -3, curl: () => [0, 0, 0],
  },
  rot: {
    id: 'rot', label: 'V = (−y, x, 0)', tex: '\\mathbf{V}=(-y,x,0)',
    V: (x, y) => [-y, x, 0], div: () => 0, curl: () => [0, 0, 2],
  },
  shear: {
    id: 'shear', label: 'V = (y, 0, 0)', tex: '\\mathbf{V}=(y,0,0)',
    V: (x, y) => [y, 0, 0], div: () => 0, curl: () => [0, 0, -1],
  },
  stretch: {
    id: 'stretch', label: 'V = (x, 0, 0)', tex: '\\mathbf{V}=(x,0,0)',
    V: (x) => [x, 0, 0], div: () => 1, curl: () => [0, 0, 0],
  },
  squeeze: {
    id: 'squeeze', label: 'V = (x, −y, 0)', tex: '\\mathbf{V}=(x,-y,0)',
    V: (x, y) => [x, -y, 0], div: () => 0, curl: () => [0, 0, 0],
  },
  radial: {
    id: 'radial', label: 'V = r / r³', tex: '\\mathbf{V}=\\dfrac{\\mathbf{r}}{r^3}',
    V: radialV, div: (x, y, z) => (x * x + y * y + z * z < 1e-12 ? NaN : 0),
    curl: (x, y, z) => (x * x + y * y + z * z < 1e-12 ? [NaN, NaN, NaN] : [0, 0, 0]),
    singular: 'origin',
  },
  vortex: {
    id: 'vortex', label: 'V = (−y, x, 0) / ρ²', tex: '\\mathbf{V}=\\dfrac{(-y,x,0)}{\\rho^2}',
    V: vortexV, div: (x, y) => (x * x + y * y < 1e-12 ? NaN : 0),
    curl: (x, y) => (x * x + y * y < 1e-12 ? [NaN, NaN, NaN] : [0, 0, 0]),
    singular: 'z-axis',
  },
  abc: {
    id: 'abc', label: 'V = (yz, xz, xy)', tex: '\\mathbf{V}=(yz,xz,xy)',
    V: (x, y, z) => [y * z, x * z, x * y], div: () => 0, curl: () => [0, 0, 0],
  },
  mixed: {
    id: 'mixed', label: 'V = (xy, yz, zx)', tex: '\\mathbf{V}=(xy,yz,zx)',
    V: (x, y, z) => [x * y, y * z, z * x],
    div: (x, y, z) => x + y + z, curl: (x, y, z) => [-y, -z, -x],
  },
  circ: {
    id: 'circ', label: 'V = (−yz, xz, 0)', tex: '\\mathbf{V}=(-yz,xz,0)',
    V: (x, y, z) => [-y * z, x * z, 0],
    div: () => 0, curl: (x, y, z) => [-x, -y, 2 * z],
  },
};

// ---------------------------------------------------------------------------
//  Numerical derivatives (central differences) for independent checks
// ---------------------------------------------------------------------------
export function numGrad(T, p, h = 1e-5) {
  const [x, y, z] = p;
  return [
    (T(x + h, y, z) - T(x - h, y, z)) / (2 * h),
    (T(x, y + h, z) - T(x, y - h, z)) / (2 * h),
    (T(x, y, z + h) - T(x, y, z - h)) / (2 * h),
  ];
}
export function numDiv(V, p, h = 1e-5) {
  const [x, y, z] = p;
  const fx = V(x + h, y, z)[0] - V(x - h, y, z)[0];
  const fy = V(x, y + h, z)[1] - V(x, y - h, z)[1];
  const fz = V(x, y, z + h)[2] - V(x, y, z - h)[2];
  return (fx + fy + fz) / (2 * h);
}
export function numCurl(V, p, h = 1e-5) {
  const [x, y, z] = p;
  const d = (a, b) => (a - b) / (2 * h);
  return [
    d(V(x, y + h, z)[2], V(x, y - h, z)[2]) - d(V(x, y, z + h)[1], V(x, y, z - h)[1]),
    d(V(x, y, z + h)[0], V(x, y, z - h)[0]) - d(V(x + h, y, z)[2], V(x - h, y, z)[2]),
    d(V(x + h, y, z)[1], V(x - h, y, z)[1]) - d(V(x, y + h, z)[0], V(x, y - h, z)[0]),
  ];
}
export function numLaplacian(T, p, h = 1e-3) {
  const [x, y, z] = p;
  const h2 = h * h;
  return (
    (T(x + h, y, z) - 2 * T(x, y, z) + T(x - h, y, z)) / h2 +
    (T(x, y + h, z) - 2 * T(x, y, z) + T(x, y - h, z)) / h2 +
    (T(x, y, z + h) - 2 * T(x, y, z) + T(x, y, z - h)) / h2
  );
}
export function numVecLaplacian(V, p, h = 1e-3) {
  const [x, y, z] = p;
  const h2 = h * h;
  const out = [0, 0, 0];
  const addAt = (s, xx, yy, zz, w) => { const v = V(xx, yy, zz); for (let i = 0; i < 3; i++) out[i] += w * v[i]; };
  addAt(1, x + h, y, z, 1 / h2); addAt(1, x - h, y, z, 1 / h2);
  addAt(1, x, y + h, z, 1 / h2); addAt(1, x, y - h, z, 1 / h2);
  addAt(1, x, y, z + h, 1 / h2); addAt(1, x, y, z - h, 1 / h2);
  addAt(1, x, y, z, -6 / h2);
  return out;
}

// ---------------------------------------------------------------------------
//  Quadrature (composite 3-point Gauss-Legendre; trapezoid for periodic loops)
// ---------------------------------------------------------------------------
const GX = [-Math.sqrt(3 / 5), 0, Math.sqrt(3 / 5)];
const GW = [5 / 9, 8 / 9, 5 / 9];
const gauss1Raw = (fn, a, b, n = 4) => {
  let sum = 0;
  const h = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * h, mid = x0 + h / 2, half = h / 2;
    for (let k = 0; k < 3; k++) sum += GW[k] * fn(mid + half * GX[k]) * half;
  }
  return sum;
};
export const gauss1 = gauss1Raw;
export function gauss2(fn, a, b, c, d, nu = 4, nv = 4) {
  return gauss1Raw((s) => gauss1Raw((t) => fn(s, t), c, d, nv), a, b, nu);
}
export function gauss3(fn, a, b, c, d, e, f, n = 3) {
  return gauss1Raw((x) => gauss1Raw((y) => gauss1Raw((z) => fn(x, y, z), e, f, n), c, d, n), a, b, n);
}

// ---------------------------------------------------------------------------
//  Line integrals
// ---------------------------------------------------------------------------
/** Work integral along a polyline (3-point Gauss on every straight segment). */
export function lineIntegral(V, pts) {
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const d = vsub(b, a);
    if (vmag(d) === 0) continue;
    for (let k = 0; k < 3; k++) {
      const t = 0.5 + 0.5 * GX[k];
      const p = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
      const f = V(p[0], p[1], p[2]);
      sum += GW[k] * vdot(f, d) * 0.5;
    }
  }
  return sum;
}

/** Integral of V . dr along the parameterised curve r(t), t in [t0, t1] (composite Simpson). */
export function pathIntegral(V, r, t0, t1, n = 200, dr = null) {
  const e = 1e-5;
  const deriv = (t) => {
    if (dr) return dr(t);
    const a = r(t - e), b = r(t + e);
    return vscale(vsub(b, a), 1 / (2 * e));
  };
  const h = (t1 - t0) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const t = t0 + i * h;
    const w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    const p = r(t);
    const f = V(p[0], p[1], p[2]);
    sum += w * vdot(f, deriv(t));
  }
  return (sum * h) / 3;
}
/** Closed-loop circulation: loop parameterised by r(t), t in [0, 2*pi]. */
export const circulation = (V, r, n = 240, dr = null) => pathIntegral(V, r, 0, TAU, n, dr);

// ---------------------------------------------------------------------------
//  Surface integrals (flux)
// ---------------------------------------------------------------------------
/** Orthonormal e1, e2 in the plane perpendicular to n with e1 x e2 = n. */
export function orthoBasis(n) {
  const nh = vunit(n);
  if (!nh) throw new Error('orthoBasis: zero normal');
  const a = Math.abs(nh[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const e1 = vunit(vcross(nh, a));
  const e2 = vcross(nh, e1);
  return { n: nh, e1, e2 };
}

/** Flux through the parallelogram r(s,t) = origin + s u + t v, s,t in [0,1]; normal u x v. */
export function fluxRect(V, { origin = [0, 0, 0], u, v, nu = 10, nv = 10 }) {
  const n = vcross(u, v);
  return gauss2((s, t) => {
    const x = origin[0] + u[0] * s + v[0] * t;
    const y = origin[1] + u[1] * s + v[1] * t;
    const z = origin[2] + u[2] * s + v[2] * t;
    return vdot(V(x, y, z), n);
  }, 0, 1, 0, 1, nu, nv);
}

/** Flux through a flat disk of given radius, centre and normal (normal is unit; sign matters). */
export function fluxDisk(V, { center = [0, 0, 0], radius = 1, normal = [0, 0, 1], nR = 10, nPhi = 48 }) {
  const { n, e1, e2 } = orthoBasis(normal);
  return gauss1Raw((rho) => {
    let acc = 0;
    for (let k = 0; k < nPhi; k++) {
      const phi = ((k + 0.5) / nPhi) * TAU;
      const c = Math.cos(phi), s = Math.sin(phi);
      const x = center[0] + rho * (c * e1[0] + s * e2[0]);
      const y = center[1] + rho * (c * e1[1] + s * e2[1]);
      const z = center[2] + rho * (c * e1[2] + s * e2[2]);
      acc += vdot(V(x, y, z), n) * rho * (TAU / nPhi);
    }
    return acc;
  }, 0, radius, nR);
}

/**
 * Stokes' theorem on a flat disk: circulation of V around the boundary (traversed
 * by the right-hand rule about `normal`) together with the flux of curl F through
 * the disk with the same orientation.
 *
 * The boundary sense is fixed by the normal, NOT by the sign of the circulation:
 * with normal +z the loop runs counter-clockwise seen from +z even when the
 * circulation (and flux) turn out negative.  `orientation` is +1 when the normal
 * points toward +z and −1 when it points toward −z (the plane's two sides).
 * Returns { circ, flux, diff, orientation } with diff = flux − circ.
 */
export function stokesDisk(V, curlF, { center = [0, 0, 0], radius = 1, normal = [0, 0, 1], samples = 960 } = {}) {
  const { n, e1, e2 } = orthoBasis(normal);
  const r = (t) => {
    const c = Math.cos(t), s = Math.sin(t);
    return [
      center[0] + radius * (c * e1[0] + s * e2[0]),
      center[1] + radius * (c * e1[1] + s * e2[1]),
      center[2] + radius * (c * e1[2] + s * e2[2]),
    ];
  };
  const circ = circulation(V, r, samples);
  const flux = fluxDisk(curlF, { center, radius, normal: n });
  return { circ, flux, diff: flux - circ, orientation: n[2] >= 0 ? 1 : -1 };
}

/** Outward flux through a sphere (closed surface). */
export function fluxSphere(V, { center = [0, 0, 0], radius = 1, nTheta = 24, nPhi = 48 }) {
  return gauss1Raw((theta) => {
    const st = Math.sin(theta), ct = Math.cos(theta);
    let acc = 0;
    for (let k = 0; k < nPhi; k++) {
      const phi = ((k + 0.5) / nPhi) * TAU;
      const n = [st * Math.cos(phi), st * Math.sin(phi), ct];
      const f = V(center[0] + radius * n[0], center[1] + radius * n[1], center[2] + radius * n[2]);
      acc += vdot(f, n) * radius * radius * st * (TAU / nPhi);
    }
    return acc;
  }, 0, Math.PI, nTheta);
}

/** Outward flux through the closed cylinder rho = radius, z in [z0, z1] (side + two caps). */
export function fluxCylinder(V, { radius = 1, z0 = -1, z1 = 1, nPhi = 48, nZ = 6, nR = 8 }) {
  const side = gauss2((phi, z) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    const f = V(radius * c, radius * s, z);
    return (f[0] * c + f[1] * s) * radius;
  }, 0, TAU, z0, z1, nPhi, nZ);
  const cap = (z, sgn) => gauss1Raw((rho) => {
    let acc = 0;
    for (let k = 0; k < nPhi; k++) {
      const phi = ((k + 0.5) / nPhi) * TAU;
      const f = V(rho * Math.cos(phi), rho * Math.sin(phi), z);
      acc += sgn * f[2] * rho * (TAU / nPhi);
    }
    return acc;
  }, 0, radius, nR);
  return side + cap(z1, 1) + cap(z0, -1);
}

/** Outward flux through the box [x0,x1] x [y0,y1] x [z0,z1] (six faces). */
export function fluxBox(V, { x0 = -1, x1 = 1, y0 = -1, y1 = 1, z0 = -1, z1 = 1, n = 5 }) {
  const F = (x, y, z) => V(x, y, z);
  let s = 0;
  s += gauss2((y, z) => F(x1, y, z)[0], y0, y1, z0, z1, n, n);
  s -= gauss2((y, z) => F(x0, y, z)[0], y0, y1, z0, z1, n, n);
  s += gauss2((x, z) => F(x, y1, z)[1], x0, x1, z0, z1, n, n);
  s -= gauss2((x, z) => F(x, y0, z)[1], x0, x1, z0, z1, n, n);
  s += gauss2((x, y) => F(x, y, z1)[2], x0, x1, y0, y1, n, n);
  s -= gauss2((x, y) => F(x, y, z0)[2], x0, x1, y0, y1, n, n);
  return s;
}

/**
 * Flux through a curved cap z = z0 + h (1 - rho^2/R^2) over the disk
 * (x - cx)^2 + (y - cy)^2 <= R^2.  The surface is oriented upward (positive z
 * component of the normal), so its boundary is the circle at z = z0 traversed
 * counter-clockwise seen from +z: e1 = x, e2 = y, e1 x e2 = +z.
 * For h = 0 this is the flat disk with normal +z.
 */
export function fluxCap(V, { cx = 0, cy = 0, z0 = 0, R = 1, h = 0.5, nR = 10, nPhi = 48 }) {
  return gauss1Raw((rho) => {
    let acc = 0;
    const k2 = (2 * h * rho) / (R * R);
    for (let k = 0; k < nPhi; k++) {
      const phi = ((k + 0.5) / nPhi) * TAU;
      const c = Math.cos(phi), s = Math.sin(phi);
      const x = cx + rho * c, y = cy + rho * s;
      const z = z0 + h * (1 - (rho * rho) / (R * R));
      const f = V(x, y, z);
      acc += (f[0] * k2 * c + f[1] * k2 * s + f[2]) * rho * (TAU / nPhi);
    }
    return acc;
  }, 0, R, nR);
}

// ---------------------------------------------------------------------------
//  Volume integrals and the divergence theorem
// ---------------------------------------------------------------------------
export function volumeIntegralBox(T, { x0 = -1, x1 = 1, y0 = -1, y1 = 1, z0 = -1, z1 = 1 }, n = 3) {
  return gauss3((x, y, z) => T(x, y, z), x0, x1, y0, y1, z0, z1, n);
}
export function volumeIntegralCylinder(T, { cx = 0, cy = 0, radius = 1, z0 = -1, z1 = 1, nR = 6, nPhi = 48, nZ = 4 }) {
  return gauss1Raw((rho) => {
    let acc = 0;
    for (let k = 0; k < nPhi; k++) {
      const phi = ((k + 0.5) / nPhi) * TAU;
      const x = cx + rho * Math.cos(phi), y = cy + rho * Math.sin(phi);
      acc += gauss1Raw((z) => T(x, y, z), z0, z1, nZ) * rho * (TAU / nPhi);
    }
    return acc;
  }, 0, radius, nR);
}
export function volumeIntegralSphere(T, { center = [0, 0, 0], radius = 1, nR = 4, nTheta = 12, nPhi = 32 }) {
  return gauss1Raw((r) => {
    const pole = gauss1Raw((theta) => {
      const st = Math.sin(theta), ct = Math.cos(theta);
      let acc = 0;
      for (let k = 0; k < nPhi; k++) {
        const phi = ((k + 0.5) / nPhi) * TAU;
        acc += T(center[0] + r * st * Math.cos(phi), center[1] + r * st * Math.sin(phi), center[2] + r * ct) * (TAU / nPhi);
      }
      return acc * st;
    }, 0, Math.PI, nTheta);
    return pole * r * r;
  }, 0, radius, nR);
}

/**
 * Divergence theorem for a closed region centred on the origin:
 * shape = { kind: 'sphere', R } | { kind: 'cube', a } | { kind: 'cylinder', R, H }.
 * Returns { flux, volume, diff, relErr } where diff = flux - volume.
 */
export function divergenceTheorem(V, divV, shape) {
  let flux, volume, vol;
  if (shape.kind === 'sphere') {
    const R = shape.R;
    flux = fluxSphere(V, { radius: R });
    volume = volumeIntegralSphere(divV, { radius: R });
    vol = (4 / 3) * Math.PI * R * R * R;
  } else if (shape.kind === 'cube') {
    const a = shape.a;
    flux = fluxBox(V, { x0: -a, x1: a, y0: -a, y1: a, z0: -a, z1: a });
    volume = volumeIntegralBox(divV, { x0: -a, x1: a, y0: -a, y1: a, z0: -a, z1: a });
    vol = 8 * a * a * a;
  } else if (shape.kind === 'cylinder') {
    const { R, H } = shape;
    flux = fluxCylinder(V, { radius: R, z0: -H, z1: H });
    volume = volumeIntegralCylinder(divV, { radius: R, z0: -H, z1: H });
    vol = Math.PI * R * R * 2 * H;
  } else {
    throw new Error('divergenceTheorem: unknown shape ' + shape.kind);
  }
  const diff = flux - volume;
  const relErr = Math.abs(volume) > 1e-12 ? Math.abs(diff) / Math.abs(volume) : Math.abs(diff);
  return { flux, volume, vol, diff, relErr };
}

// ---------------------------------------------------------------------------
//  Field classification (local, at one point)
// ---------------------------------------------------------------------------
/**
 * Classify a field at a point from its divergence and curl there.
 * Returns flags: solenoidal (div = 0), irrotational (curl = 0), divNonzero,
 * rotational, and a short label.  By default "conservative" is claimed only when
 * the domain is simply connected AND the field is irrotational.  Callers who know
 * the global field may override that inference: o.conservative (explicit truth
 * value, e.g. r/r³ has V = 1/r on R³ minus the origin) or
 * o.globallyIrrotational = false (curl vanishes at the probe but not everywhere).
 */
export function classifyField(div, curl, o = {}) {
  const tol = o.tol ?? 1e-9;
  const c = vmag(curl);
  const solenoidal = Math.abs(div) <= tol;
  const irrotational = c <= tol;
  const simplyConnected = o.simplyConnected !== false;
  const globallyIrrotational = o.globallyIrrotational !== false;
  const conservative = irrotational && (o.conservative !== undefined ? !!o.conservative : (simplyConnected && globallyIrrotational));
  let label;
  if (solenoidal && irrotational) label = 'solenoidal and irrotational';
  else if (solenoidal) label = 'solenoidal, rotational';
  else if (irrotational) label = 'irrotational, not solenoidal';
  else label = 'neither solenoidal nor irrotational';
  return { solenoidal, irrotational, divNonzero: !solenoidal, rotational: !irrotational, conservative, label };
}
