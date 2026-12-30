// ============================================================================
//  physics.js — pure scientific calculation logic for Chapter 4 (Magnetostatics)
//  No DOM, no rendering. Imported by the browser simulations AND by the Node
//  validation test-suite (tests/physics.test.mjs).
//  Units: SI (m, A, T, C, kg, s, Wb, V) unless a function name says otherwise.
// ============================================================================
import { add, sub, scale, dot, cross, len, norm, rotateAbout, clamp } from './vec.js';

export const MU0 = 4e-7 * Math.PI;          // N/A² (CODATA conventional value used in the lecture)
export const EPS0 = 8.8541878128e-12;        // F/m
export const QE = 1.602176634e-19;           // C  (elementary charge)
export const ME = 9.1093837015e-31;          // kg (electron mass)
export const MP = 1.67262192369e-27;         // kg (proton mass)
export const C0 = 299792458;                 // m/s

// ============================================================================
// 1. BIOT–SAVART LAW  (§4.8)
// ============================================================================

/** Magnitude of the field of one current element: dB = μ0 I dl sinθ / (4π r²).
 *  theta = angle between dl (current direction) and r̂ (source → observation). */
export function dBElement(I, dl, r, theta) {
  return (MU0 * I * dl * Math.sin(theta)) / (4 * Math.PI * r * r);
}

/** Vector field of one current element at displacement R = r_obs − r_source. */
export function dBVector(I, dlVec, R) {
  const r = len(R);
  if (r < 1e-12) return [0, 0, 0];
  return scale(cross(dlVec, R), (MU0 * I) / (4 * Math.PI * r ** 3));
}

/** Field of a single point charge moving with constant velocity (non-relativistic). */
export function fieldMovingCharge(q, v, R) {
  const r = len(R);
  return scale(cross(v, R), (MU0 * q) / (4 * Math.PI * r ** 3));
}

/**
 * Numerical Biot–Savart for a filament: polyline vertices `pts` carrying current I.
 * Each straight piece [a, b] is integrated with the midpoint rule in the ANGULAR
 * variable u = atan((s − s0)/ρ) centred on the foot of the perpendicular from the
 * observation point, so convergence is rapid even when the wire passes close by
 * (this is the exactly solvable part of the integral, evaluated numerically).
 */
export function biotSavartWire(pts, I, obs, perSeg = 48) {
  let B = [0, 0, 0];
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1];
    const Lvec = sub(b, a);
    const Lmag = len(Lvec);
    if (Lmag < 1e-15) continue;
    const Lh = scale(Lvec, 1 / Lmag);
    const R1 = sub(obs, a);
    const s0 = dot(R1, Lh);
    const rhoVec = sub(R1, scale(Lh, s0));       // perpendicular vector from wire to obs
    const rho = len(rhoVec);
    if (rho < 1e-12) continue;                   // observation point on the wire: singular point skipped
    const u0 = Math.atan2(-s0, rho), u1 = Math.atan2(Lmag - s0, rho);
    const du = (u1 - u0) / perSeg;
    let sum = 0;
    for (let i = 0; i < perSeg; i++) sum += Math.cos(u0 + (i + 0.5) * du) * du;
    const fac = (MU0 * I) / (4 * Math.PI) * sum / (rho * rho);
    B = add(B, scale(cross(Lh, rhoVec), fac));
  }
  return B;
}

/** Closed polyline helper (adds the closing vertex). */
export function closed(pts) { return pts.concat([pts[0]]); }

/** Finite straight wire in the lecture's convention (Problem 6):
 *  observation point at perpendicular distance z from the wire's line;
 *  θ1, θ2 = signed angles at the observation point from the perpendicular to each end.
 *  B = μ0 I /(4π z) · (sin θ2 − sin θ1).  Angles in radians. */
export function fieldStraightSegment(I, z, theta1, theta2) {
  return (MU0 * I) / (4 * Math.PI * z) * (Math.sin(theta2) - Math.sin(theta1));
}

/** Infinite straight wire. */
export function fieldInfiniteWire(I, r) {
  return (MU0 * I) / (2 * Math.PI * r);
}

/** Field of an infinite straight wire along ẑ at (xw, yw) evaluated at (x, y). 2-D, returns [Bx, By, 0]. */
export function wireFieldXY(I, xw, yw, x, y) {
  const dx = x - xw, dy = y - yw;
  const r2 = dx * dx + dy * dy;
  if (r2 < 1e-18) return [0, 0, 0];
  const k = (MU0 * I) / (2 * Math.PI * r2);
  return [-k * dy, k * dx, 0]; // (μ0 I /2πρ) φ̂ = k(−dy, dx)
}

/** Field on the axis of a circular loop of radius R at distance z from its centre. */
export function fieldLoopAxis(I, R, z) {
  return (MU0 * I * R * R) / (2 * (R * R + z * z) ** 1.5);
}

/** Field at the centre of a square loop; R = distance from centre to a side (half-side). */
export function fieldSquareCenter(I, R) {
  return (Math.SQRT2 * MU0 * I) / (Math.PI * R);
}

/** Problem 8B: semicircle of radius R closed by two semi-infinite straight wires at the same distance R. */
export function fieldSemicircleWires(I, R) {
  const halfLine = (MU0 * I) / (4 * Math.PI * R); // each semi-infinite wire
  const arc = (MU0 * I) / (4 * R);               // half circle
  return { halfLine, straight: 2 * halfLine, arc, total: 2 * halfLine + arc };
}

/** Field of a finite straight wire segment from (x1,0,0) to (x2,0,0) at (0,0,z) — returns B_y magnitude. */
export function fieldSegmentOnAxisX(I, x1, x2, z) {
  const t1 = Math.atan2(x1, z), t2 = Math.atan2(x2, z);
  return fieldStraightSegment(I, z, t1, t2);
}

// ============================================================================
// 2. LORENTZ FORCE  (§4.3)
// ============================================================================
export function lorentzForce(q, E, v, B) {
  const FE = scale(E, q);
  const FB = scale(cross(v, B), q);
  const F = add(FE, FB);
  return { FE, FB, F };
}
/** Instantaneous power delivered by the magnetic part: P = (q v×B)·v = 0 identically. */
export function magneticPower(q, v, B) {
  return dot(scale(cross(v, B), q), v);
}
/** Force per unit length between two parallel wires (same direction of current → attraction). */
export function parallelWires(I1, I2, d) {
  return (MU0 * I1 * I2) / (2 * Math.PI * d);
}

// ============================================================================
// 3. CYCLOTRON MOTION  (§4.4)
// ============================================================================
/** q signed charge (C), m mass (kg), B signed field along ẑ (T), v speed, alpha angle between v and B. */
export function cyclotron({ q, m, B, v, alpha }) {
  const aq = Math.abs(q), aB = Math.abs(B);
  const s = Math.sin(alpha), c = Math.cos(alpha);
  const vperp = v * Math.abs(s), vpar = v * c;
  const R = (aq * aB) > 0 ? (m * vperp) / (aq * aB) : Infinity;
  const omegaSigned = (q * B) / m;             // signed angular velocity (rotation sense)
  const omega = Math.abs(omegaSigned);
  const T = omega > 0 ? (2 * Math.PI) / omega : Infinity;
  const f = omega > 0 ? omega / (2 * Math.PI) : 0;
  const pitch = vpar * T;
  return {
    vperp, vpar, R, omega, omegaSigned, T, f, pitch,
    p: m * v, K: 0.5 * m * v * v, rhoLarmor: m * v / (aq * aB || 1e-300),
    sinAlpha: s, cosAlpha: c,
  };
}

/**
 * EXACT solution of the Lorentz-force equations for uniform static E and B:
 *   m dv/dt = q (E + v × B),   dr/dt = v.
 * Decomposition: E∥ accelerates along B; E⊥ produces the drift v_d = E×B/B²;
 * the residual velocity w = v⊥ − v_d rotates about B (sense set by the sign of q).
 * Returns { r, v } at time t.
 */
export function solveFieldsExact(q, m, E, B, v0, r0, t) {
  const b = len(B);
  const qm = q / m;
  if (b < 1e-14) {
    // pure electric acceleration
    const a = scale(E, qm);
    return { r: add(add(r0, scale(v0, t)), scale(a, 0.5 * t * t)), v: add(v0, scale(a, t)) };
  }
  const bhat = scale(B, 1 / b);
  const vpar0 = dot(v0, bhat);
  const Epar = dot(E, bhat);
  const vd = scale(cross(E, B), 1 / (b * b));       // E×B drift (independent of q, m)
  const w0 = sub(sub(v0, scale(bhat, vpar0)), vd);  // rotating part, perpendicular to B
  const omegaVec = scale(B, -qm);                   // dw/dt = ω_vec × w
  const omega = Math.abs(qm) * b;
  const nhat = scale(omegaVec, 1 / omega);          // rotation axis for w
  const phi = omega * t;
  const c = Math.cos(phi), s = Math.sin(phi);
  const w = add(add(scale(w0, c), scale(cross(nhat, w0), s)), scale(nhat, dot(nhat, w0) * (1 - c)));
  const intW = scale(add(scale(w0, s), scale(cross(nhat, w0), 1 - c)), 1 / omega);
  const vParNow = vpar0 + qm * Epar * t;
  const rPar = vpar0 * t + 0.5 * qm * Epar * t * t;
  const v = add(add(scale(w, 1), vd), scale(bhat, vParNow));
  const r = add(add(add(r0, scale(vd, t)), intW), scale(bhat, rPar));
  return { r, v };
}

/** Velocity-selector speed (crossed E, B): v = E / B. */
export const velocitySelector = (E, B) => E / B;

/** Problem 1: momentum from deflection geometry (R = (a² + d²)/(2d), p = q B R). */
export function deflectionMomentum({ q, B, a, d }) {
  const R = (a * a + d * d) / (2 * d);
  return { R, p: q * B * R, theta: 2 * Math.atan2(d, a) };
}

/** Problem 2(b): charge-to-mass ratio from Thomson's measurement: q/m = E/(B² R). */
export const thomsonQM = (E, B, R) => E / (B * B * R);

/** Position along the circular path of Problem 1 (exact arc), parameter s ∈ [0, a]. */
export function deflectionArc(x, R) {
  // circle centred at (0, R) in the xy-plane: x² + (y − R)² = R²
  return R - Math.sqrt(Math.max(0, R * R - x * x));
}

// ============================================================================
// 4. CURRENTS & CONTINUITY  (§4.5–4.7)
// ============================================================================
/** Line current from line charge density λ (C/m) and speed v. */
export const lineCurrent = (lambda, v) => lambda * v;
/** Surface current density K = σ v (A/m). */
export const surfaceK = (sigma, v) => sigma * v;
/** Volume current density J = ρ v (A/m²). */
export const volumeJ = (rho, v) => rho * v;

/** Problem 3: J = k ρ → I = 2π k a³ / 3. */
export const currentJproportionalRho = (k, a) => (2 * Math.PI * k * a ** 3) / 3;
/** Problem 5(b): J = α/ρ → I = 2π α a  ⇒  α = I / (2π a). */
export const alphaJoverRho = (I, a) => I / (2 * Math.PI * a);
export const JoverRho = (I, a, rho) => I / (2 * Math.PI * a * rho);
/** Problem 12(b): J = k r, total I ⇒ k = 3I/(2π a³);  I_enc(r) = I r³/a³. */
export const kForJproportionalR = (I, a) => (3 * I) / (2 * Math.PI * a ** 3);
export const JproportionalR = (I, a, r) => (3 * I * r) / (2 * Math.PI * a ** 3);

/** Enclosed current fraction for a cylinder of radius a carrying profile:
 *  'surface'  : I_enc = I for r>a, 0 inside
 *  'uniform'  : J = I/(πa²)            → I_enc = I r²/a²
 *  'linear'   : J = k r                → I_enc = I r³/a³
 *  'inverse'  : J = α/ρ                → I_enc = I r/a     */
export function enclosedFraction(profile, r, a) {
  if (r >= a) return 1;
  if (r <= 0) return 0;
  const x = r / a;
  switch (profile) {
    case 'surface': return 0;
    case 'uniform': return x * x;
    case 'linear': return x * x * x;
    case 'inverse': return x;
    default: return x * x;
  }
}
export const cylinderField = (profile, I, a, r) =>
  r <= 0 ? 0 : (MU0 * I * enclosedFraction(profile, r, a)) / (2 * Math.PI * r);
/** Vector field of an infinite cylinder in the xy cross-section: B = B(r) φ̂. */
export function cylinderFieldXY(profile, I, a, x, y) {
  const r = Math.hypot(x, y);
  if (r < 1e-12) return [0, 0, 0];
  const B = cylinderField(profile, I, a, r);
  return [(-B * y) / r, (B * x) / r, 0];
}
/** Closed-form inside field B = (μ0 I / 2πa) · g(r/a). */
export function cylinderInsideField(profile, I, a, r) {
  const B0 = (MU0 * I) / (2 * Math.PI * a);
  const x = r / a;
  switch (profile) {
    case 'surface': return 0;
    case 'uniform': return B0 * x;
    case 'linear': return B0 * x * x;
    case 'inverse': return B0;
    default: return B0 * x;
  }
}

/** Continuity: dQ/dt = I_in − I_out. Also gives divergence ℓ = dQ/dt for a fixed control volume. */
export function chargeRate(Iin, Iout) { return Iin - Iout; }
/** Advance the charge of a control volume over dt, time-limiting outflow if the reservoir empties. */
export function stepCharge(Q, Iin, Iout, dt) {
  const net = (Iin - Iout) * dt;
  let Qnew = Q + net;
  let actualIout = Iout;
  if (Qnew < 0) { // reservoir empty: outflow is limited to what is available (inflow + stored charge)
    actualIout = Math.max(0, Math.min(Iout, Iin + Q / dt));
    Qnew = Math.max(0, Q + (Iin - actualIout) * dt);
  }
  return { Q: Qnew, actualIout };
}

/** Resistor-like network analogy for steady currents: J = I/A through segments in series. */
export function steadySegments(I, areas) {
  return areas.map((A) => ({ A, I, J: I / A, sameCurrent: true }));
}

// ============================================================================
// 5. AMPÈRE'S LAW APPLICATIONS  (§4.9–4.11)
// ============================================================================
export const fieldSolenoid = (n, I) => MU0 * n * I;
export const fieldToroid = (N, I, r) => (MU0 * N * I) / (2 * Math.PI * r);
export const fieldSheet = (K) => (MU0 * K) / 2;

/** I_enc of an ideal toroid loop of radius r (a = inner, b = outer radius, N turns, current I). */
export function toroidEnclosed(N, I, r, a, b) {
  if (r <= a || r >= b) return 0;
  return N * I;
}

/** Signed winding number of a closed 2-D polygon loop around a point (wire cross-section). */
export function windingNumber(loop, wx, wy) {
  let total = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const a0 = Math.atan2(a[1] - wy, a[0] - wx);
    const a1 = Math.atan2(b[1] - wy, b[0] - wx);
    let d = a1 - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    total += d;
  }
  return total / (2 * Math.PI);
}

/** Numerical line integral ∮ F·dl of a 2-D field over a closed polygon (trapezoid, periodic). */
export function lineIntegral2D(fieldFn, loop, samples = 720) {
  const n = loop.length;
  let sum = 0;
  const totalSeg = n;
  const per = Math.max(2, Math.ceil(samples / totalSeg));
  for (let s = 0; s < n; s++) {
    const a = loop[s], b = loop[(s + 1) % n];
    const P = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const h = 1 / per;
    for (let i = 0; i < per; i++) {
      const u0 = i * h, u1 = (i + 1) * h, um = 0.5 * (u0 + u1);
      const pm = P(um), f = fieldFn(pm[0], pm[1]);
      sum += (f[0] * (b[0] - a[0]) + f[1] * (b[1] - a[1])) * h; // midpoint rule
    }
  }
  return sum;
}

/** Shortest Euclidean distance from (px, py) to a closed 2-D polygon loop (segment endpoints included). */
export function pointToLoopDistance(loop, px, py) {
  let best = Infinity;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
    if (d < best) best = d;
  }
  return best;
}

/**
 * Ampère's law for a closed 2-D loop and a set of infinite straight wires along z:
 *   wires = [{ x, y, I }] with signed I (+z out of the page).
 *
 * circ is ALWAYS the numerical line integral ∮B·dl of the real superposed field
 * (also when the loop encloses no net current — no value is forced to zero).
 * winding = Σ winding numbers of the wires about the loop traversal (+1 for one
 * counter-clockwise turn of a wire inside), Ienc = Σ I_i w_i and muIenc = μ0 Ienc,
 * so reversing the traversal or the current reverses every signed quantity.
 * A wire lying on the loop makes B singular there, so all of these are undefined:
 * the result then has onContour = true and NaN values.
 */
export function ampereLoopCirculation(loop, wires = [], { samples = 1440, onTol = 1e-9 } = {}) {
  let winding = 0, Ienc = 0, onContour = false;
  for (const w of wires) {
    if (pointToLoopDistance(loop, w.x, w.y) <= onTol) { onContour = true; break; }
    const nTurn = Math.round(windingNumber(loop, w.x, w.y));
    winding += nTurn;
    Ienc += (w.I ?? 0) * nTurn;
  }
  if (onContour) return { circ: NaN, Ienc: NaN, muIenc: NaN, winding: NaN, onContour: true, ratio: NaN };

  const fieldAt = (x, y) => {
    let bx = 0, by = 0;
    for (const w of wires) {
      const f = wireFieldXY(w.I ?? 0, w.x, w.y, x, y);
      bx += f[0]; by += f[1];
    }
    return [bx, by];
  };
  const nSeg = loop.length;
  const per = Math.max(2, Math.ceil(samples / Math.max(1, nSeg)));
  // Composite 4-point Gauss–Legendre on each polygon edge (far more accurate than
  // the midpoint rule when the loop passes close to a wire).
  const gp = [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526];
  const gw = [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538];
  let circ = 0;
  for (let s = 0; s < nSeg; s++) {
    const a = loop[s], b = loop[(s + 1) % nSeg];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const h = 1 / per;
    for (let i = 0; i < per; i++) {
      const mid = (i + 0.5) * h, half = 0.5 * h;
      for (let g = 0; g < 4; g++) {
        const u = mid + half * gp[g];
        const f = fieldAt(a[0] + dx * u, a[1] + dy * u);
        circ += gw[g] * half * (f[0] * dx + f[1] * dy);
      }
    }
  }
  const muIenc = MU0 * Ienc;
  return { circ, Ienc, muIenc, winding, onContour: false, ratio: muIenc !== 0 ? circ / muIenc : NaN };
}

/** Numerical flux of a 3-D field through a flat polygon surface (fan triangulation, midpoint rule). */
export function fluxPolygon3D(fieldFn, verts, samples = 12) {
  let sum = 0;
  for (let t = 1; t < verts.length - 1; t++) {
    const A = verts[0], B = verts[t], C = verts[t + 1];
    const nrmArea = scale(cross(sub(B, A), sub(C, A)), 0.5);
    const dA = scale(nrmArea, 1 / (samples * samples));
    for (let i = 0; i < samples; i++) for (let j = 0; j < samples; j++) {
      const u = (i + 0.5) / samples, v = (j + 0.5) / samples;
      const P = add(A, add(scale(sub(B, A), u), scale(sub(sub(C, A), scale(sub(B, A), u)), v)));
      sum += dot(fieldFn(P[0], P[1], P[2]), dA);
    }
  }
  return sum;
}

/** Flux through a disc of radius R perpendicular to ẑ, from the field of an infinite solenoid (inside r<R). */
export function solenoidFlux(n, I, R, r) {
  const B = fieldSolenoid(n, I);
  return B * Math.PI * Math.min(r, R) ** 2;
}

// ============================================================================
// 6. VECTOR POTENTIAL  (§4.13)
// ============================================================================
/** Numerically stable x + √(x² + z²), using z²/(√(x²+z²) − x) for x < 0. */
function segRoot(x, z) {
  const r = Math.hypot(x, z);
  return x >= 0 ? x + r : (z * z) / (r - x);
}
/** A_x of a finite straight segment along x from x1 to x2, observation at (0, 0, z) (Problem 13). */
export function AsegmentX(I, x1, x2, z) {
  const zz = Math.max(Math.abs(z), 1e-12);
  return (MU0 * I) / (4 * Math.PI) * (Math.log(segRoot(x2, zz)) - Math.log(segRoot(x1, zz)));
}
/** A_z of a finite straight segment along z from z1 to z2, observation at radial distance ρ (Problem 14). */
export function AsegmentZ(I, z1, z2, rho) {
  const rr = Math.max(Math.abs(rho), 1e-12);
  return (MU0 * I) / (4 * Math.PI) * (Math.log(segRoot(z2, rr)) - Math.log(segRoot(z1, rr)));
}
/** Numerical line integral A(r) = μ0 I/(4π) ∮ dl/|r − r'| for a closed filament. */
export function vectorPotentialWire(pts, I, obs, perSeg = 32) {
  let A = [0, 0, 0];
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1];
    const dl = scale(sub(b, a), 1 / perSeg);
    for (let i = 0; i < perSeg; i++) {
      const src = add(a, scale(dl, i + 0.5));
      const r = len(sub(obs, src));
      A = add(A, scale(dl, (MU0 * I) / (4 * Math.PI * r)));
    }
  }
  return A;
}
/** Problem 15: A = k φ̂  ⇒  B = (k/ρ) ẑ,  J = k/(μ0 ρ²) φ̂. */
export function AphiToJ(k, rho) {
  const B = [0, 0, k / rho];
  const J = [0, k / (MU0 * rho * rho), 0];
  return { B, J };
}
/** Problem 16: A_z = −ρ²/4  ⇒  B = (ρ/2) φ̂ ; flux through {φ=const, ρ1≤ρ≤ρ2, z1≤z≤z2}. */
export function fluxProblem16(rho1, rho2, z1, z2) {
  return 0.25 * (rho2 * rho2 - rho1 * rho1) * (z2 - z1);
}
/** Problem 17: infinite solenoid (n turns/m, radius R, current I) vector potential magnitude A_φ(r). */
export function solenoidA(n, I, R, r) {
  const k = MU0 * n * I;
  return r <= R ? (k * r) / 2 : (k * R * R) / (2 * r);
}
/** Problem 18: uniform current cylinder (radius a, J0) — A_z(ρ) inside (gauge A_z(0)=0). */
export const cylinderAinside = (J0, rho) => -0.25 * MU0 * J0 * rho * rho;
/** Full vector potential of the uniform cylinder with A_z(a) matched and A→const far away is logarithmic:
 *  outside: A_z(ρ) = −(μ0 J0 a²/2) ln(ρ/a) − μ0 J0 a²/4. (B = μ0 J0 a²/(2ρ) φ̂) */
export function cylinderAoutside(J0, a, rho) {
  return -(MU0 * J0 * a * a / 2) * Math.log(rho / a) - MU0 * J0 * a * a / 4;
}
/** Curl of a 2-D field F=(Fx,Fy) at (x,y) → scalar ∂Fy/∂x − ∂Fx/∂y (central differences). */
export function curlZ2D(fieldFn, x, y, h = 1e-4) {
  const fp = fieldFn(x + h, y), fm = fieldFn(x - h, y);   // F at (x±h, y): used for ∂/∂x
  const gp = fieldFn(x, y + h), gm = fieldFn(x, y - h);   // F at (x, y±h): used for ∂/∂y
  return (fp[1] - fm[1]) / (2 * h) - (gp[0] - gm[0]) / (2 * h);   // ∂Fy/∂x − ∂Fx/∂y
}
/** Divergence of a 2-D field F=(Fx,Fy) at (x,y). */
export function div2D(fieldFn, x, y, h = 1e-4) {
  return (fieldFn(x + h, y)[0] - fieldFn(x - h, y)[0]) / (2 * h) + (fieldFn(x, y + h)[1] - fieldFn(x, y - h)[1]) / (2 * h);
}

// ============================================================================
// 7. MAGNETIC DIPOLE & MULTIPOLE EXPANSION  (§4.14)
// ============================================================================
/** Vector area of a planar loop given its vertices, using the right-hand rule with the current sense. */
export function vectorArea(verts) {
  const o = verts[0];
  let a = [0, 0, 0];
  for (let i = 1; i < verts.length - 1; i++) a = add(a, scale(cross(sub(verts[i], o), sub(verts[i + 1], o)), 0.5));
  return a;
}
/** Problem 19: non-planar loop made of two perpendicular w×w squares (loop 1 in xz-plane, loop 2 in xy-plane). */
export function nonplanarDipole(I, w) {
  const m1 = [0, I * w * w, 0];
  const m2 = [0, 0, I * w * w];
  return { m1, m2, m: add(m1, m2), mag: Math.hypot(I * w * w, I * w * w) };
}

export function dipoleA(m, R) {
  const r = len(R);
  return scale(cross(m, R), (MU0 / (4 * Math.PI)) / r ** 3);
}
export function dipoleB(m, R) {
  const r = len(R), rhat = scale(R, 1 / r);
  return scale(sub(scale(rhat, 3 * dot(m, rhat)), m), (MU0 / (4 * Math.PI)) / r ** 3);
}
/** Dipole field in spherical form: B_r = 2k m cosθ/r³, B_θ = k m sinθ/r³, k = μ0/4π. */
export function dipoleBspherical(m, r, theta) {
  const k = (MU0 / (4 * Math.PI)) * m / r ** 3;
  return { Br: 2 * k * Math.cos(theta), Bt: k * Math.sin(theta) };
}

export function fieldOfLoop(I, a, obs) {
  // field of a circular loop of radius a in the xy-plane, centred at origin
  const n = 360;
  let B = [0, 0, 0];
  const dl = (2 * Math.PI * a) / n;
  for (let i = 0; i < n; i++) {
    const ph = (i + 0.5) * (2 * Math.PI) / n;
    const src = [a * Math.cos(ph), a * Math.sin(ph), 0];
    const t = [-Math.sin(ph) * dl, Math.cos(ph) * dl, 0];
    B = add(B, dBVector(I, t, sub(obs, src)));
  }
  return B;
}

/** Field of Nc coaxial circular loops: [{I, a, z0}], observation [x,y,z]. */
export function fieldOfCoaxialLoops(loops, obs, n = 180) {
  let B = [0, 0, 0];
  for (const L of loops) {
    const dl = (2 * Math.PI * L.a) / n;
    for (let i = 0; i < n; i++) {
      const ph = (i + 0.5) * (2 * Math.PI) / n;
      const src = [L.a * Math.cos(ph), L.a * Math.sin(ph), L.z0];
      const t = [-Math.sin(ph) * dl, Math.cos(ph) * dl, 0];
      B = add(B, dBVector(L.I, t, sub(obs, src)));
    }
  }
  return B;
}
/** Dipole approximation of the same set of coaxial loops. */
export function dipoleOfCoaxialLoops(loops) {
  let m = 0;
  for (const L of loops) m += L.I * Math.PI * L.a * L.a;
  return [0, 0, m];
}
/** Axial dipole field for moment m ẑ at axial distance z. */
export const dipoleBaxial = (m, z) => (MU0 * m) / (2 * Math.PI * Math.abs(z) ** 3);

// ============================================================================
// 8. MISCELLANEOUS
// ============================================================================
/** Ratio of magnetic to electric force between two charges moving with parallel velocities v1, v2: v1 v2 / c². */
export const magToElecRatio = (v1, v2) => (v1 * v2) / (C0 * C0);

/** Golden-spiral seeds for field-line tracing around two poles (used by the 4.1 simulation). */
export function ringSeeds(n, r0, cx, cy, phase = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * 2 * Math.PI;
    out.push([cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)]);
  }
  return out;
}

// ============================================================================
// 9. RK4 INTEGRATOR (used for independent cross-checks and generic fields)
// ============================================================================
export function rk4Step(f, y, dt) {
  const k1 = f(y);
  const k2 = f(add(y, scale(k1, dt / 2)));
  const k3 = f(add(y, scale(k2, dt / 2)));
  const k4 = f(add(y, scale(k3, dt)));
  return add(y, scale(add(add(k1, scale(k2, 2)), add(scale(k3, 2), k4)), dt / 6));
}

/** RK4 integration of the Lorentz equations for cross-validation of solveFieldsExact. */
export function integrateLorentzRK4(q, m, E, B, r0, v0, t, steps = 4000) {
  let r = r0.slice(), v = v0.slice();
  const h = t / steps;
  const f = (y) => {
    const vv = [y[3], y[4], y[5]];
    const a = scale(add(E, cross(vv, B)), q / m);
    return [vv[0], vv[1], vv[2], a[0], a[1], a[2]];
  };
  let y = [...r, ...v];
  for (let i = 0; i < steps; i++) y = rk4Step(f, y, h);
  return { r: y.slice(0, 3), v: y.slice(3, 6) };
}

export { add, sub, scale, dot, cross, len, norm, rotateAbout, clamp };
