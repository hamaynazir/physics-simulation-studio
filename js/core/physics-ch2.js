// ============================================================================
//  physics-ch2.js — Chapter 2: Electrostatics (pure SI, no DOM).
//  Full-precision CODATA constants.  All vector quantities are [x, y, z] in SI.
//  Singular points return NaN instead of an invented finite value.
// ============================================================================

export const PI = Math.PI;
export const EPS0 = 8.8541878128e-12;          // F/m
export const KE = 1 / (4 * PI * EPS0);         // N m^2 / C^2
export const E_CHARGE = 1.602176634e-19;       // C
export const VACUUM_PERMITTIVITY = EPS0;

const finitePos = (r) => Number.isFinite(r) && r > 0;
const nanVec = () => [NaN, NaN, NaN];

// ---------------------------------------------------------------------------
//  Point charges, Coulomb's law, superposition
// ---------------------------------------------------------------------------
/** Signed Coulomb force magnitude: positive = repulsion, negative = attraction. */
export function coulombMagnitude(q1, q2, r) {
  return KE * q1 * q2 / (r * r);
}

/** Force on the charge at pos2 due to the charge at pos1 (N). */
export function coulombForceVector(q1, pos1, q2, pos2) {
  const dx = pos2[0] - pos1[0], dy = pos2[1] - pos1[1], dz = pos2[2] - pos1[2];
  const r = Math.hypot(dx, dy, dz);
  if (!finitePos(r)) return nanVec();
  const f = KE * q1 * q2 / (r * r * r);
  return [f * dx, f * dy, f * dz];
}

/** Electric field of one point charge q at field point p (V/m). */
export function pointField(q, p) {
  const r = Math.hypot(p[0], p[1], p[2]);
  if (!finitePos(r)) return nanVec();
  const f = KE * q / (r * r * r);
  return [f * p[0], f * p[1], f * p[2]];
}

/** Potential of one point charge q at field point p (V), V(infinity)=0. */
export function pointPotential(q, p) {
  const r = Math.hypot(p[0], p[1], p[2]);
  if (!finitePos(r)) return q === 0 ? NaN : (q > 0 ? Infinity : -Infinity);
  return KE * q / r;
}

/** Superposition: charges = [{ q, pos:[x,y,z] }]. */
export function fieldSuperposition(charges, point) {
  const out = [0, 0, 0];
  for (const c of charges) {
    const rel = [point[0] - c.pos[0], point[1] - c.pos[1], point[2] - c.pos[2]];
    const f = pointField(c.q, rel);
    if (!Number.isFinite(f[0])) return nanVec();
    out[0] += f[0]; out[1] += f[1]; out[2] += f[2];
  }
  return out;
}

export function potentialSuperposition(charges, point) {
  let v = 0;
  for (const c of charges) {
    const rel = [point[0] - c.pos[0], point[1] - c.pos[1], point[2] - c.pos[2]];
    v += pointPotential(c.q, rel);
  }
  return v;
}

export function vecMag(v) { return Math.hypot(v[0], v[1], v[2]); }

// ---------------------------------------------------------------------------
//  Problems 1–2 — two charges and a two-charge geometry
// ---------------------------------------------------------------------------
/** Problem 1(a): two equal +q charges at x = ±d/2; field at (0,0,z). */
export function prob1EqualField(q, z, d) {
  if (d === 0 && z === 0) return nanVec();
  const r = z * z + (d / 2) * (d / 2);
  return [0, 0, 2 * KE * q * z / Math.pow(r, 1.5)];
}

/** Problem 1(b): +q at x = -d/2 and -q at x = +d/2; field at (0,0,z).
 *  Correct result is k q d / (z^2 + (d/2)^2)^(3/2); the printed lecture has an
 *  extra factor 2 in its final vector formula. */
export function prob1OppositeField(q, z, d) {
  if (d === 0 && z === 0) return nanVec();
  const r = z * z + (d / 2) * (d / 2);
  return [KE * q * d / Math.pow(r, 1.5), 0, 0];
}

export const PROB2 = Object.freeze({
  q1: 4e-6,                     // C at (1,1,0) cm
  p1: [0.01, 0.01, 0],          // m
  p2: [0, 0, 0.04],             // m  (q2 position)
  pField: [0, 0.02, 0],         // m  (field point P)
});

/** Problem 2: required q2 (C) so that Ey(P) = 0 for the given q1 (C). */
export function prob2RequiredQ2(q1 = PROB2.q1) {
  const r1 = [PROB2.pField[0] - PROB2.p1[0], PROB2.pField[1] - PROB2.p1[1], PROB2.pField[2] - PROB2.p1[2]];
  const r2 = [PROB2.pField[0] - PROB2.p2[0], PROB2.pField[1] - PROB2.p2[1], PROB2.pField[2] - PROB2.p2[2]];
  const d1 = vecMag(r1), d2 = vecMag(r2);
  const ey1 = KE * q1 * r1[1] / (d1 * d1 * d1);
  const perQ2 = KE * r2[1] / (d2 * d2 * d2);
  return -ey1 / perQ2;
}

/** Problem 2: field at P from q1 at (1,1,0) cm and q2 at (0,0,4) cm. */
export function prob2FieldAtP(q1 = PROB2.q1, q2 = prob2RequiredQ2(q1)) {
  return fieldSuperposition([
    { q: q1, pos: PROB2.p1 }, { q: q2, pos: PROB2.p2 },
  ], PROB2.pField);
}

// ---------------------------------------------------------------------------
//  Continuous distributions: line, loop, disk (on-axis fields & potentials)
// ---------------------------------------------------------------------------
/** Problem 3: line of length l along x (0..l), uniform lambda; (x=0, z>0). */
export function lineSegmentEndField(lambda, l, z) {
  if (!finitePos(z)) return nanVec();
  if (l < 0) return nanVec();
  const s = Math.sqrt(l * l + z * z);
  const ex = -KE * lambda * (1 / z - 1 / s);
  const ez = KE * lambda * l / (z * s);
  return [ex, 0, ez];
}

/** Problem 4: line of length 2l centred at x=0, uniform lambda; at (0,0,z). */
export function lineSegmentMidField(lambda, l, z) {
  if (!finitePos(z)) return nanVec();
  if (l === 0) return [0, 0, 0];
  const ez = KE * 2 * lambda * l / (z * Math.sqrt(l * l + z * z));
  return [0, 0, ez];
}

/** Problem 5: square loop side a, uniform lambda; at (0,0,z). */
export function squareLoopField(lambda, a, z) {
  if (z < 0) return [0, 0, -squareLoopField(lambda, a, -z)[2]];
  if (a === 0 && z === 0) return nanVec();
  if (a === 0 || z === 0) return [0, 0, 0];
  const q = z * z + a * a / 4;
  const ez = 4 * KE * lambda * z * a / (q * Math.sqrt(z * z + a * a / 2));
  return [0, 0, ez];
}

/** Problem 6: circular loop radius R, uniform lambda; at (0,0,z). */
export function circularLoopField(lambda, R, z) {
  if (R === 0 && z === 0) return nanVec();
  const ez = KE * (lambda * 2 * PI * R) * z / Math.pow(R * R + z * z, 1.5);
  return [0, 0, ez];
}

/** Problem 7: flat disk radius R, uniform sigma; axis coordinate z (signed). */
export function diskField(sigma, R, z) {
  if (R === 0 && z === 0) return nanVec();
  const s = Math.sqrt(z * z + R * R);
  const oneSide = sigma / (2 * EPS0) * (1 - Math.abs(z) / s);
  return [0, 0, Math.sign(z || 1) * oneSide];
}

/** Potential of a uniform ring radius R at axis coordinate z. */
export function ringPotential(lambda, R, z) {
  return KE * (lambda * 2 * PI * R) / Math.sqrt(R * R + z * z);
}

/** Problem 24: line length 2l, uniform lambda; potential at (0,0,z), z>0. */
export function lineSegmentPotential(lambda, l, z) {
  if (!finitePos(z)) return NaN;
  if (l === 0) return KE * 0; // zero length carries zero charge
  const s = Math.sqrt(z * z + l * l);
  return KE * lambda * Math.log((l + s) / (-l + s));
}

/** Problem 25: disk radius R, uniform sigma; potential at (0,0,z). */
export function diskPotential(sigma, R, z) {
  return sigma / (2 * EPS0) * (Math.sqrt(z * z + R * R) - Math.abs(z));
}

/** Field of a finite line from x0 to x1 (uniform lambda) at a general point (x, z)
 *  in the plane containing the line; direct midpoint integration (for field maps). */
export function lineFieldAt(lambda, x0, x1, x, z, n = 160) {
  let ex = 0, ez = 0;
  const dx = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const xs = x0 + (i + 0.5) * dx;
    const rx = x - xs, rz = z;
    const r2 = rx * rx + rz * rz;
    if (r2 < 1e-18) return nanVec();
    const f = KE * lambda * dx / Math.pow(r2, 1.5);
    ex += f * rx; ez += f * rz;
  }
  return [ex, 0, ez];
}

// ---------------------------------------------------------------------------
//  Gauss's law: symmetric charge distributions
// ---------------------------------------------------------------------------
/** Spherical shell of radius R, total charge q: radial field magnitude.
 *  At r = R the field is discontinuous, so no single value is invented. */
export function sphericalShellField(q, R, r) {
  if (r < 0 || R <= 0) return NaN;
  if (r === R) return NaN;
  return r < R ? 0 : KE * q / (r * r);
}

/** Problem 8 / 14 / 16: field inside a uniformly charged solid sphere (total q). */
export function uniformSphereField(q, R, r) {
  if (r < 0 || R <= 0) return NaN;
  return r <= R ? KE * q * r / (R * R * R) : KE * q / (r * r);
}

/** Problem 9: flux through one outer face of a cube with q at its back corner. */
export function prob9Flux(q) { return q / (24 * EPS0); }

/** Problem 10: infinite line, uniform lambda, radial magnitude at r>0. */
export function infiniteLineField(lambda, r) {
  if (!finitePos(r)) return NaN;
  return lambda / (2 * PI * EPS0 * r);
}

/** Problem 12: infinite sheet, uniform sigma, field magnitude. */
export function infiniteSheetField(sigma) { return Math.abs(sigma) / (2 * EPS0); }

/** Problem 13: two parallel sheets +sigma (x=0) and -sigma (x=d). */
export function parallelPlanesField(sigma, x, d) {
  if (x === 0 || x === d) return nanVec();
  return [x > 0 && x < d ? sigma / EPS0 : 0, 0, 0];
}

/** Problem 11: field of a spherical shell carrying total q (radius R). */
export function prob11ShellField(q, R, r) { return sphericalShellField(q, R, r); }

/** Problem 14: solid sphere, uniform rho, radius R. */
export function prob14SphereField(rho, R, r) {
  if (r < 0 || R <= 0) return NaN;
  if (r <= R) return rho * r / (3 * EPS0);
  const q = rho * 4 * PI * R * R * R / 3;
  return KE * q / (r * r);
}

/** Problem 15(a): rho from E = k r^3 rhat. */
export function prob15Rho(k, r) { return 5 * EPS0 * k * r * r; }
/** Problem 15(b): total charge inside radius R for E = k r^3 rhat. */
export function prob15Q(k, R) { return 4 * PI * EPS0 * k * Math.pow(R, 5); }

/** Problem 16: rho = k r inside a sphere; E(r) inside. */
export function prob16Field(k, r) { return k * r * r / (4 * EPS0); }

/** Problem 17: rho = k r inside a long cylinder; E(r) inside. */
export function prob17Field(k, r) { return k * r * r / (3 * EPS0); }

/** Problem 18: hollow shell a<=r<=b with rho = k/r^2; field magnitude. */
export function prob18Field(k, a, b, r) {
  if (r < 0 || a < 0 || b <= a) return NaN;
  if (r < a) return 0;
  if (r === a) return 0;                 // rho finite at a, field continuous from 0
  if (r < b) return k * (r - a) / (EPS0 * r * r);
  if (r === b) return k * (b - a) / (EPS0 * b * b);
  return k * (b - a) / (EPS0 * r * r);
}

/** Problem 20A: neutral coaxial cable, inner volume density rho, radii a<b. */
export function coax20aSigmaOuter(rho, a, b) { return -rho * a * a / (2 * b); }
export function coax20aField(rho, a, b, r) {
  if (r < 0 || a <= 0 || b <= a) return NaN;
  if (r < a) return rho * r / (2 * EPS0);
  if (r < b) return rho * a * a / (2 * EPS0 * r);
  if (r === a) {
    // The volume density ends at a and the outer shell is at b: radial field is
    // continuous at r=a (both formulas equal rho a / 2 eps0).
    return rho * a / (2 * EPS0);
  }
  if (r === b) return NaN;               // surface charge sheet: discontinuous
  return 0;
}

// ---------------------------------------------------------------------------
//  Curl, divergence, Problem 20B
// ---------------------------------------------------------------------------
export function fieldE1(x, y, z, k = 1) { return [k * x * y, k * 2 * y * z, k * 3 * x * z]; }
export function curlE1(x, y, z, k = 1) { return [k * (-2 * y), k * (-3 * z), k * (-x)]; }
export function divE1(x, y, z, k = 1) { return k * (3 * x + y + 2 * z); }

export function fieldE2(x, y, z, k = 1) { return [k * y * y, k * (2 * x * y + z * z), k * 2 * y * z]; }
export function curlE2(x, y, z, k = 1) { return [0, 0, 0]; }
export function divE2(x, y, z, k = 1) { return k * (2 * x + 2 * y); }
/** Potential of E2 (setting the constant to zero). */
export function potentialE2(x, y, z, k = 1) { return -k * (x * y * y + y * z * z); }

/** Central-difference curl of any field function f(x,y,z) -> [Ex,Ey,Ez]. */
export function numericalCurl(f, p, h = 1e-5) {
  const d = (axis, comp) => {
    const a = p.slice(), b = p.slice();
    a[axis] += h; b[axis] -= h;
    return (f(...a)[comp] - f(...b)[comp]) / (2 * h);
  };
  return [
    d(1, 2) - d(2, 1),
    d(2, 0) - d(0, 2),
    d(0, 1) - d(1, 0),
  ];
}

/** Central-difference divergence of any field function f(x,y,z) -> [Ex,Ey,Ez]. */
export function numericalDivergence(f, p, h = 1e-5) {
  const d = (axis, comp) => {
    const a = p.slice(), b = p.slice();
    a[axis] += h; b[axis] -= h;
    return (f(...a)[comp] - f(...b)[comp]) / (2 * h);
  };
  return d(0, 0) + d(1, 1) + d(2, 2);
}

// ---------------------------------------------------------------------------
//  Electric potential
// ---------------------------------------------------------------------------
/** Problem 21: potential of a spherical shell (total q, radius R), V(inf)=0. */
export function shellPotential(q, R, r) {
  if (r < 0 || R <= 0) return NaN;
  return r >= R ? KE * q / r : KE * q / R;
}

/** Problem 22: potential of a uniformly charged solid sphere, V(inf)=0. */
export function uniformSpherePotential(q, R, r) {
  if (r < 0 || R <= 0) return NaN;
  return r >= R ? KE * q / r : KE * q / (2 * R) * (3 - (r * r) / (R * R));
}

/** Problem 23: potential of an infinite line, zero reference at r = a. */
export function wirePotential(lambda, r, a) {
  if (!finitePos(r) || !finitePos(a)) return NaN;
  return -2 * KE * lambda * Math.log(r / a);
}

/** Potential from the field along a straight segment: V(b)-V(a) = -∫E·dl.
 *  Adaptive Simpson keeps the endpoint near the charge accurate. */
export function potentialFromField(fieldFn, a, b, tol = 1e-9, maxDepth = 22) {
  const dl = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const g = (t) => {
    const p = [a[0] + dl[0] * t, a[1] + dl[1] * t, a[2] + dl[2] * t];
    const e = fieldFn(p[0], p[1], p[2]);
    return e[0] * dl[0] + e[1] * dl[1] + e[2] * dl[2];
  };
  const simp = (lo, hi, flo, fmid, fhi) => (hi - lo) * (flo + 4 * fmid + fhi) / 6;
  const rec = (lo, hi, flo, fmid, fhi, whole, eps, depth) => {
    const mid = (lo + hi) / 2, lm = (lo + mid) / 2, rm = (mid + hi) / 2;
    const flm = g(lm), frm = g(rm);
    const left = simp(lo, mid, flo, flm, fmid), right = simp(mid, hi, fmid, frm, fhi);
    if (depth <= 0 || Math.abs(left + right - whole) <= 15 * eps) return left + right + (left + right - whole) / 15;
    return rec(lo, mid, flo, flm, fmid, left, eps / 2, depth - 1) + rec(mid, hi, fmid, frm, fhi, right, eps / 2, depth - 1);
  };
  const f0 = g(0), fm = g(0.5), f1 = g(1);
  const whole = simp(0, 1, f0, fm, f1);
  return -rec(0, 1, f0, fm, f1, whole, tol, maxDepth);
}

/** Line integral of E·dl along a polyline of points [[x,y,z], ...]. */
export function lineIntegral(fieldFn, pts, nPerSeg = 600) {
  let sum = 0;
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1];
    const dl = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (let i = 0; i < nPerSeg; i++) {
      const t = (i + 0.5) / nPerSeg;
      const p = [a[0] + dl[0] * t, a[1] + dl[1] * t, a[2] + dl[2] * t];
      const e = fieldFn(p[0], p[1], p[2]);
      sum += (e[0] * dl[0] + e[1] * dl[1] + e[2] * dl[2]) / nPerSeg;
    }
  }
  return sum;
}

// ---------------------------------------------------------------------------
//  Work, energy, capacitance
// ---------------------------------------------------------------------------
/** External work to move q from a to b: W = q [V(b) - V(a)]. */
export function externalWork(q, Va, Vb) { return q * (Vb - Va); }
/** Work done by the electric field moving q from a to b. */
export function fieldWork(q, Va, Vb) { return -q * (Vb - Va); }
/** Work to bring q from infinity (V=0) to a point at potential V. */
export function assembleWork(q, V) { return q * V; }

/** Energy of a pair of point charges separated by r. */
export function pairEnergy(q1, q2, r) { return KE * q1 * q2 / r; }

/** Energy of a collection [{q, pos:[x,y,z]}] (sum over distinct pairs). */
export function assemblyEnergy(charges) {
  let w = 0;
  for (let i = 0; i < charges.length; i++) for (let j = i + 1; j < charges.length; j++) {
    const a = charges[i], b = charges[j];
    const r = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]);
    w += pairEnergy(a.q, b.q, r);
  }
  return w;
}

/** Problem 26: energy of a uniformly charged solid sphere. */
export function energyUniformSphere(q, R) { return 3 * q * q / (20 * PI * EPS0 * R); }

/** Problem 27: energy between concentric shells +q at a and -q at b. */
export function energyConcentricShells(q, a, b) {
  if (!(b > a) || a <= 0) return NaN;
  return q * q / (8 * PI * EPS0) * (1 / a - 1 / b);
}

/** Field energy density u = eps0 E^2 / 2 (J/m^3). */
export function energyDensity(E) { return 0.5 * EPS0 * E * E; }

/** Parallel-plate capacitance (vacuum), C = eps0 A / d. */
export function capParallelPlate(A, d) { return EPS0 * A / d; }

/** Spherical capacitor: inner radius a, outer radius b (b > a). */
export function capSpherical(a, b) {
  if (!(a > 0) || !(b > a)) return NaN;
  return 4 * PI * EPS0 * a * b / (b - a);
}

/** Capacitance energy from C and V, or q and C. */
export function capEnergyFromV(C, V) { return 0.5 * C * V * V; }
export function capEnergyFromQ(q, C) { return q * q / (2 * C); }

/** Field between plates of a vacuum parallel-plate capacitor. */
export function capField(q, A) { return q / (A * EPS0); }
/** Potential difference between plates. */
export function capVoltage(q, A, d) { return q * d / (A * EPS0); }