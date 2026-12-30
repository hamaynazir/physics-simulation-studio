// ============================================================================
//  physics-ch3.js — Chapter 3 (Electric Field in Matter) physics engine.
//  Pure functions, SI units, shared by the Chapter 3 simulations and tests.
//  Independent of the DOM so it can be verified with `node --test`.
//
//  Lecture conventions (Griffiths / Taha Yasin Ahmed, Chapter 3, 2026–2027):
//    p = αE,  P = ε₀χ_e E,  D = ε₀E + P = εE,  ε_r = 1 + χ_e,  ε = ε₀ε_r.
//  Sign corrections relative to the printed slides are marked [CORRECTED].
// ============================================================================
import { EPS0 } from './physics.js';

export const FOUR_PI = 4 * Math.PI;
export const K_E = 1 / (FOUR_PI * EPS0); // 1/(4πε₀)  N·m²/C²

const D2R = Math.PI / 180;

// ---------------------------------------------------------------------------
//  3.1  Atoms, molecules and polarization
// ---------------------------------------------------------------------------

/** Induced atomic dipole moment p = αE (C·m). α in C·m²/V = F·m². */
export const atomicDipole = (alpha, E) => alpha * E;

/**
 * Model the electron cloud as a uniform sphere of charge −q and radius R.
 * Field produced by the cloud at displacement d < R from its centre:
 *   E_cloud = −q d / (4πε₀ R³)  (opposes the external field).
 */
export const cloudFieldInside = (q, R, d) => (q * d) / (FOUR_PI * EPS0 * R ** 3);

/** Polarizability of the uniform-cloud atom: α = 4πε₀ R³. */
export const sphereAtomPolarizability = (R) => FOUR_PI * EPS0 * R ** 3;

/** Equilibrium displacement d = p/q = αE/q. */
export const atomicDisplacement = (alpha, E, q = 1.602176634e-19) => (alpha * E) / q;

/** Magnitude of the torque on a dipole in a uniform field: |N| = pE sinθ (N·m). */
export const dipoleTorque = (p, E, theta) => p * E * Math.sin(theta);

/**
 * Signed torque component about the axis perpendicular to p and E:
 *   N_z = −∂U/∂θ = −pE sinθ  (N·m).
 * For 0 < θ < π it is negative, i.e. it turns p back toward alignment with E.
 */
export const dipoleTorqueSigned = (p, E, theta) => -p * E * Math.sin(theta);

/** Potential energy of a dipole in a uniform field: U = −pE cosθ (J). */
export const dipolePotentialEnergy = (p, E, theta) => -p * E * Math.cos(theta);

/** Macroscopic polarization: dipole moment per unit volume, P = n p (C/m²). */
export const polarization = (numberDensity, p) => numberDensity * p;

// ---------------------------------------------------------------------------
//  Problem 1 — point charge q and a neutral atom of polarizability α
// ---------------------------------------------------------------------------

/** Field magnitude of the point charge at distance r: E = q/(4πε₀r²). */
export const pointChargeField = (q, r) => K_E * q / (r * r);

/** Induced dipole moment of the atom: p = αE = αq/(4πε₀r²) (C·m). */
export const prob1InducedDipole = (q, r, alpha) => alpha * K_E * q / (r * r);

/**
 * Attractive force between the point charge and the induced dipole:
 *   F = 2αq² / ((4πε₀)² r⁵) = 2αq² / (16π²ε₀² r⁵).  [magnitude, attractive]
 */
export const prob1Force = (q, r, alpha) => 2 * alpha * q * q / ((FOUR_PI * EPS0) ** 2 * r ** 5);

// ---------------------------------------------------------------------------
//  3.2  Dipole field and potential; bound charges
// ---------------------------------------------------------------------------

/** Potential of an ideal dipole: V = p cosθ / (4πε₀ r²). */
export const dipolePotential = (p, r, theta) => (p * Math.cos(theta)) / (FOUR_PI * EPS0 * r * r);

/** Spherical components of an ideal dipole's field. θ measured from p. */
export function dipoleFieldSpherical(p, r, theta) {
  const c = Math.cos(theta), s = Math.sin(theta);
  const k = p / (FOUR_PI * EPS0 * r ** 3);
  const Er = 2 * k * c;
  const Eth = k * s;
  return { Er, Eth, mag: Math.hypot(Er, Eth) };
}

/** Cartesian components of a dipole p ẑ at (x, y): uses E = (1/4πε₀)(3(p·r̂)r̂−p)/r³. */
export function dipoleFieldXY(p, x, y) {
  const r2 = x * x + y * y;
  const r = Math.sqrt(r2);
  if (r < 1e-15) return { Ex: 0, Ey: 0, mag: 0 };
  const k = K_E * p / (r2 * r);
  const Ex = k * 3 * x * y / r2;
  const Ey = k * (3 * y * y / r2 - 1);
  return { Ex, Ey, mag: Math.hypot(Ex, Ey) };
}

/** Bound surface charge σ_b = P·n̂ (C/m²). */
export const boundSurfaceCharge = (PdotN) => PdotN;

/** Bound volume charge ρ_b = −∇·P. Uniform P gives zero. */
export const boundVolumeChargeUniform = () => 0;

/**
 * Radially polarized sphere: P(r) = k r⃗, radius R.
 *   σ_b = kR,  ρ_b = −3k,  Q_tot = 0,
 *   E_out = 0,  E_in = −k r⃗/ε₀  (zero free charge → D = 0 inside, so E = −P/ε₀).
 *   Check: the bound volume charge −3k gives E = ρ_b r⃗/(3ε₀) = −k r⃗/ε₀.
 */
export function polarizedSphereRadial(k, R) {
  return {
    sigmaB: k * R,
    rhoB: -3 * k,
    Qsurf: k * R * FOUR_PI * R * R,
    Qvol: -3 * k * (4 / 3) * Math.PI * R ** 3,
    Qtot: 0,
  };
}

/** Field of the radially polarized sphere at radius r (radial component). */
export function polarizedSphereField(k, R, r) {
  if (r >= R) return 0;
  return -k * r / EPS0; // negative = points inward; D = ε₀E + P = 0
}

/** Divergence-theorem check for P = k r⃗ over a sphere of radius r. */
export function divergenceCheckSphere(k, r) {
  const flux = k * r * FOUR_PI * r * r; // ∮P·da
  const vol = 3 * k * (4 / 3) * Math.PI * r ** 3; // ∫∇·P dτ
  return { flux, vol, diff: flux - vol };
}

/**
 * Uniformly polarized sphere, P along +z, radius R:
 *   p = (4/3)πR³P; E_in = −P/(3ε₀) ẑ; E_out = dipole field of p.
 */
export const polarizedSphereDipoleMoment = (P, R) => (4 / 3) * Math.PI * R ** 3 * P;
export const polarizedSphereInsideField = (P) => -P / (3 * EPS0);

// ---------------------------------------------------------------------------
//  3.3  Electric displacement D
// ---------------------------------------------------------------------------

export const susceptibilityToEpsR = (chi) => 1 + chi;
export const permittivity = (chi) => EPS0 * (1 + chi);
export const epsFromEpsR = (epsR) => EPS0 * epsR;

/** D = ε₀E + P. */
export const DfromEP = (E, P) => EPS0 * E + P;
/** Linear dielectric: P = ε₀χ_e E. */
export const linearP = (chi, E) => EPS0 * chi * E;
/** Linear dielectric: D = ε₀(1+χ_e)E = εE. */
export const linearD = (chi, E) => EPS0 * (1 + chi) * E;

/**
 * Problem 4 — long straight wire with uniform line charge λ, insulated by a
 * linear dielectric (rubber) out to radius a.
 *   D = λ/(2πr) r̂ everywhere (r > 0);
 *   E = D/(ε₀ε_r) inside the rubber,  E = D/ε₀ outside.
 */
export const prob4D = (lambda, r) => lambda / (2 * Math.PI * r);
export function prob4E(lambda, r, a, epsR) {
  const D = prob4D(lambda, r);
  return r < a ? D / (EPS0 * epsR) : D / EPS0;
}
/** Bound surface charge of the rubber at r = a: σ_b = P(a)·r̂ = χ_e λ/(2π ε_r a). */
export const prob4BoundSurface = (lambda, a, epsR) => ((epsR - 1) * lambda) / (2 * Math.PI * epsR * a);
/** Effective bound line charge on the axis: λ_b = −χ_e λ/ε_r. */
export const prob4BoundLine = (lambda, epsR) => -((epsR - 1) * lambda) / epsR;

// ---------------------------------------------------------------------------
//  3.4  Linear dielectrics
// ---------------------------------------------------------------------------

/** Bound charge density in a homogeneous linear dielectric: ρ_b = −χ_e/(1+χ_e) ρ_f. */
export const boundFreeRatio = (chi) => (chi === 0 ? 0 : -chi / (1 + chi));
export const boundChargeDensity = (rhoFree, chi) => boundFreeRatio(chi) * rhoFree;

/**
 * Problem 5 — metal sphere radius a carrying charge q, surrounded by a linear
 * dielectric of permittivity ε = ε₀ε_r out to radius b.
 */
export function prob5Field(q, a, b, epsR, r) {
  if (r < a) return 0;
  if (r < b) return K_E * q / (epsR * r * r);
  return K_E * q / (r * r);
}

/** Potential at radius r (relative to infinity); valid for r ≤ b, and r ≥ b. */
export function prob5Potential(q, a, b, epsR, r) {
  if (r >= b) return K_E * q / r;
  const Vb = K_E * q / b;
  if (r >= a) return K_E * (q / epsR) * (1 / r - 1 / b) + Vb;
  return K_E * (q / epsR) * (1 / a - 1 / b) + Vb;
}

/** Potential at the centre, r = 0. Equivalent form of the lecture result. */
export const prob5PotentialCenter = (q, a, b, epsR) => prob5Potential(q, a, b, epsR, 0);

/** Bound surface charge densities at r = b (outer, +) and r = a (inner, −). */
export function prob5BoundSurface(q, a, b, epsR) {
  const chi = epsR - 1;
  const f = (chi * q) / (FOUR_PI * epsR);
  return { outer: f / (b * b), inner: -f / (a * a) };
}
/** Total bound surface charge on each face (C). */
export function prob5BoundTotal(q, a, b, epsR) {
  const s = prob5BoundSurface(q, a, b, epsR);
  return { outer: s.outer * FOUR_PI * b * b, inner: s.inner * FOUR_PI * a * a };
}

// --- Problem 6: parallel-plate capacitor filled with a linear dielectric ----
export const capC0 = (A, d) => EPS0 * A / d;
export const capC = (A, d, epsR) => epsR * EPS0 * A / d;

/**
 * mode 'Q': isolated capacitor, free charge Q fixed.
 * mode 'V': battery connected, potential difference V fixed.
 */
export function prob6Capacitor({ A, d, epsR, Q = 1e-9, V = 100, mode = 'Q' }) {
  const C0 = capC0(A, d);
  const C = capC(A, d, epsR);
  const eps = EPS0 * epsR;
  let q, v, E, D;
  if (mode === 'V') {
    v = V;
    q = C * v;
    E = v / d;
    D = eps * E;
  } else {
    q = Q;
    v = q / C;
    E = q / (eps * A);
    D = q / A;
  }
  return {
    C0, C, Q: q, V: v, E, D,
    sigmaFree: q / A,
    U: 0.5 * C * v * v,
    U0: 0.5 * C0 * (mode === 'V' ? v : q / C0) ** 2,
  };
}

// --- Problem 7: uniformly charged dielectric sphere (free density ρ) --------
/** Field at radius r: D = ρr/3 inside; E = D/(ε₀ε_r) inside, D/ε₀ outside. */
export function prob7Field(rho, R, epsR, r) {
  if (r < R) {
    const D = rho * r / 3;
    return { D, E: D / (EPS0 * epsR) };
  }
  const D = rho * R ** 3 / (3 * r * r);
  return { D, E: D / EPS0 };
}

/**
 * Potential at the centre (relative to infinity):
 *   V(0) = ρR²/(3ε₀) · (1 + 1/(2ε_r)).
 * [CORRECTED] The lecture slide 28 prints (1 − 1/(2ε_r)); the dielectric term
 * must add because E inside is reduced, not reversed.
 */
export const prob7PotentialCenter = (rho, R, epsR) => (rho * R * R) / (3 * EPS0) * (1 + 1 / (2 * epsR));

/** Potential at radius r (relative to infinity). */
export function prob7Potential(rho, R, epsR, r) {
  const V0 = prob7PotentialCenter(rho, R, epsR);
  if (r >= R) return (rho * R ** 3) / (3 * EPS0 * r);
  return V0 - (rho * r * r) / (6 * EPS0 * epsR);
}

// --- Problem 8: partially filled coaxial cable ------------------------------
export const coaxCapPerLength = (a, b, c, epsR) =>
  (2 * Math.PI * EPS0) / (Math.log(b / a) + Math.log(c / b) / epsR);

export const coaxCapPerLengthVacuum = (a, c) => (2 * Math.PI * EPS0) / Math.log(c / a);

/** Voltage between inner and outer conductor for charge per length λ. */
export const coaxVoltage = (lambda, a, b, c, epsR) =>
  (lambda / (2 * Math.PI * EPS0)) * (Math.log(b / a) + Math.log(c / b) / epsR);

/** Fields at radius r: zero inside the copper conductors. */
export function coaxField(lambda, a, b, c, epsR, r) {
  if (r <= a || r >= c) return { D: 0, E: 0 };
  const D = lambda / (2 * Math.PI * r);
  const E = D / (EPS0 * (r < b ? 1 : epsR));
  return { D, E };
}

// --- Energy in dielectric systems -------------------------------------------
export const capacitorEnergy = (C, V) => 0.5 * C * V * V;
export const energyDensity = (eps, E) => 0.5 * eps * E * E;
export const energyDensityDE = (D, E) => 0.5 * D * E;

/**
 * Problem 9 — spherical conductor radius a, charge Q, linear dielectric of
 * susceptibility χ_e out to radius b.
 *   E = Q/(4πε r²) for a<r<b (ε = ε₀(1+χ_e)),  E = Q/(4πε₀ r²) for r>b.
 * Energy:
 *   W = Q²/(8πε)[1/a − 1/b] + Q²/(8πε₀ b)
 *     = Q²/(8πε₀(1+χ_e)) · (1/a + χ_e/b).
 * [CORRECTED] The lecture slide 32 prints (1/a − χ_e/b); the sign of the
 * susceptibility term must be + (checked against W = ½QV, χ_e → 0 and χ_e > 0).
 */
export function prob9Fields(Q, a, b, chi, r) {
  if (r < a) return { E: 0, D: 0 };
  const D = Q / (FOUR_PI * r * r);
  const eps = r < b ? EPS0 * (1 + chi) : EPS0;
  return { E: D / eps, D };
}

export function prob9EnergyParts(Q, a, b, chi) {
  const eps = EPS0 * (1 + chi);
  const Wdielectric = (Q * Q) / (8 * Math.PI * eps) * (1 / a - 1 / b);
  const Woutside = (Q * Q) / (8 * Math.PI * EPS0) * (1 / b);
  return { Wdielectric, Woutside, W: Wdielectric + Woutside };
}

export const prob9Energy = (Q, a, b, chi) => prob9EnergyParts(Q, a, b, chi).W;

/** Closed form with the corrected plus sign. */
export const prob9EnergyClosed = (Q, a, b, chi) =>
  (Q * Q) / (8 * Math.PI * EPS0 * (1 + chi)) * (1 / a + chi / b);

/** Capacitance of the coated sphere: C = Q/V(a) = 4πε₀(1+χ_e) / (1/a + χ_e/b). */
export const prob9Capacitance = (a, b, chi) =>
  (FOUR_PI * EPS0 * (1 + chi)) / (1 / a + chi / b);

export { D2R };
