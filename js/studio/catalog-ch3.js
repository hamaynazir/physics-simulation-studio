// ============================================================================
//  catalog-ch3.js — studio metadata for Chapter 3 (Electric Field in Matter).
//  Twenty interactive simulations (§§3.1–3.4), including Problems 1, 3A, 3B,
//  4, 5, 6, 7, 8 and 9.  The physics lives in js/core/physics-ch3.js and
//  js/sims/ch3/*.js; this file only supplies library copy and display defaults.
// ============================================================================

export const SECTIONS3 = [
  { n: '3.1', title: 'Electric field in matter', group: 'matter' },
  { n: '3.2', title: 'Field of a polarized object', group: 'polarized' },
  { n: '3.3', title: 'Electric displacement', group: 'displacement' },
  { n: '3.4', title: 'Linear dielectrics', group: 'dielectrics' },
];

export const GROUPS3 = [
  { id: 'all', label: 'All topics' },
  { id: 'matter', label: 'Atoms & polarization' },
  { id: 'polarized', label: 'Polarized objects' },
  { id: 'displacement', label: 'Displacement & Gauss' },
  { id: 'dielectrics', label: 'Linear dielectrics' },
];

export const CATALOG3 = [
  // ---------------------------- 3.1 ---------------------------------------
  {
    id: 'sim31atom', chapter: '3', section: '3.1', type: 'Exploration',
    title: 'Atomic polarization: an electron cloud pulled off-centre',
    tagline: 'A neutral atom in a uniform field separates its charge centres until the cloud’s own field balances the applied field, leaving an induced dipole p = αE.',
    howto: 'Raise the applied field (negative values reverse it) to separate the nucleus and electron cloud; the readouts track the induced dipole and the restoring field.',
    keywords: ['atom', 'polarization', 'polarizability', 'induced dipole', 'electron cloud', 'p = alpha E', 'reversed field'],
    pilot3d: 'atom',
    simpleParams: ['E'], keyReadouts: [0, 1, 2],
    graph: { x: 'E', xScale: 1, xLabel: 'E (MV/m)', y: 'pE', yScale: 1, yLabel: 'p (10⁻³³ C·m)', title: 'Induced dipole moment versus applied field' },
  },
  {
    id: 'sim31prob1', chapter: '3', section: '3.1', type: 'Worked problem', badge: 'Problem 1',
    title: 'Problem 1: a point charge and a neutral atom',
    tagline: 'A point charge polarizes a neutral atom, inducing a dipole p = αE that is pulled toward the charge with a force falling as 1/r⁵.',
    howto: 'Drag the atom around the charge or change q, r and α; the arrow shows the attractive force on the atom.',
    keywords: ['problem 1', 'point charge', 'neutral atom', 'polarizability', 'induced dipole', 'attractive force'],
    simpleParams: ['q', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'q', xScale: 1, xLabel: 'q (e)', y: 'Ff', yScale: 1, yLabel: 'F (10⁻¹⁵ N)', title: 'Attractive force versus charge' },
  },
  {
    id: 'sim31molecule', chapter: '3', section: '3.1', type: 'Exploration',
    title: 'Polar molecules in a field: torque and alignment',
    tagline: 'A permanent dipole feels a torque of magnitude pE sinθ and signed component τθ = −pE sinθ that turns it toward the field; its potential energy is −pE cosθ.',
    howto: 'Drag the molecule to rotate it or change p, E and θ; the arc shows the signed torque and the readouts track |N| and τθ (the picture is static, not a motion).',
    keywords: ['polar molecule', 'dipole', 'torque', 'signed torque', 'potential energy', 'alignment', 'pE sin theta'],
    simpleParams: ['pD', 'E', 'theta'], keyReadouts: [0, 1, 2],
    graph: { x: 'theta', xScale: 1, xLabel: 'θ (deg)', y: 'Nf', yScale: 1, yLabel: '|N| (10⁻²⁴ N·m)', title: 'Torque magnitude |N| = pE sinθ versus angle' },
  },
  {
    id: 'sim31polarization', chapter: '3', section: '3.1', type: 'Exploration',
    title: 'From microscopic dipoles to the polarization P',
    tagline: 'Aligned molecular dipoles add to a macroscopic dipole moment per unit volume, P = nfp, where n is the number density and f the aligned fraction.',
    howto: 'Change the field, the aligned fraction and the dipole density; P grows as more dipoles point along E.',
    keywords: ['polarization', 'dipole moment per volume', 'P = np', 'macroscopic', 'aligned dipoles'],
    simpleParams: ['E', 'f'], keyReadouts: [0, 1, 2],
    graph: { x: 'f', xScale: 1, xLabel: 'aligned fraction f', y: 'Pm', yScale: 1, yLabel: 'P (mC/m²)', title: 'Polarization versus aligned fraction' },
  },

  // ---------------------------- 3.2 ---------------------------------------
  {
    id: 'sim32dipole', chapter: '3', section: '3.2', type: 'Exploration',
    title: 'The ideal dipole: field and potential around p',
    tagline: 'An ideal dipole p gives the potential V = p cosθ/(4πε₀r²) and field components E_r = 2kp cosθ/r³ and E_θ = kp sinθ/r³, which change sign between axis and equator.',
    howto: 'Drag the field point P around the dipole; change p, r and θ to compare the potential V and the field components E_r, E_θ.',
    keywords: ['dipole field', 'dipole potential', 'ideal dipole', '1/r cubed', 'field point'],
    simpleParams: ['p', 'r', 'theta'], keyReadouts: [0, 1, 2],
    graph: { x: 'r', xScale: 1, xLabel: 'r (cm)', y: 'V', yScale: 1, yLabel: 'V (V)', title: 'Potential versus distance at the current θ' },
  },
  {
    id: 'sim32bound', chapter: '3', section: '3.2', type: 'Exploration',
    title: 'Bound charges: where polarization meets a surface',
    tagline: 'Uniform polarization produces no volume charge; charge appears only on the surface, σ_b = P·n̂.',
    howto: 'Switch between a slab and a sphere and drag the marked surface point; compare σ_b at that point with the interior field.',
    keywords: ['bound charge', 'surface charge', 'sigma_b', 'P dot n', 'depolarization field'],
    simpleParams: ['Pmag', 'theta'], keyReadouts: [0, 1, 2],
    graph: { x: 'theta', xScale: 1, xLabel: 'θ from the normal (deg)', y: 'sigma', yScale: 1, yLabel: 'σ_b (µC/m²)', title: 'Bound surface charge versus angle' },
  },
  {
    id: 'sim32equiv', chapter: '3', section: '3.2', type: 'Exploration',
    title: 'Equivalent objects: polarized sphere, cylinder and slab',
    tagline: 'A uniformly polarized sphere acts like a dipole, a cylinder like opposite line charges, and a slab like two charged sheets.',
    howto: 'Switch shape and change P; compare the external field pattern and the interior depolarizing field.',
    keywords: ['equivalent', 'polarized sphere', 'polarized cylinder', 'polarized slab', 'depolarization factor', 'dipole'],
    simpleParams: ['mode', 'Pmag'], keyReadouts: [0, 1, 2],
    graph: { x: 'Pmag', xScale: 1, xLabel: 'P (µC/m²)', y: 'Ein', yScale: 1, yLabel: '|E_in| (MV/m)', title: 'Interior field versus polarization' },
  },
  {
    id: 'sim32prob3a', chapter: '3', section: '3.2', type: 'Worked problem', badge: 'Problem 3A',
    title: 'Problem 3A: a radially polarized sphere',
    tagline: 'For P = k r⃗ the bound charges σ_b = kR and ρ_b = −3k cancel exactly, leaving E = −k r⃗/ε₀ inside and zero outside.',
    howto: 'Change k and drag the probe radius r/R; verify the inward field inside and the zero field outside.',
    keywords: ['problem 3', 'radially polarized sphere', 'P = k r', 'bound charge', 'zero field outside', 'divergence'],
    simpleParams: ['k', 'rho'], keyReadouts: [0, 2, 3],
    graph: { x: 'rho', xScale: 1, xLabel: 'r / R', y: 'Er', yScale: 1, yLabel: 'E_r (MV/m)', title: 'Radial field versus probe radius' },
  },
  {
    id: 'sim32prob3b', chapter: '3', section: '3.2', type: 'Worked problem', badge: 'Problem 3B',
    title: 'Problem 3B: total bound charge is zero',
    tagline: 'The divergence theorem shows that the surface and volume bound charges of any polarized object add to zero.',
    howto: 'Slide the Gaussian sphere radius r; compare the surface flux of P with the enclosed ∇·P.',
    keywords: ['problem 3', 'divergence theorem', 'bound charge neutrality', 'total bound charge', 'gaussian sphere', 'flux of P'],
    simpleParams: ['k', 'rho'], keyReadouts: [0, 1, 2],
    graph: { x: 'rho', xScale: 1, xLabel: 'r / R', y: 'fluxN', yScale: 1, yLabel: '∮P·da (nC)', title: 'Flux of P through a Gaussian sphere' },
  },

  // ---------------------------- 3.3 ---------------------------------------
  {
    id: 'sim33epd', chapter: '3', section: '3.3', type: 'Exploration',
    title: 'E, P and D in a linear dielectric',
    tagline: 'Inside a linear dielectric the field induces a polarization P = ε₀χ_e E, so D = ε₀E + P = ε₀ε_r E.',
    howto: 'Choose a material and change E; the bars compare ε₀E, P and D and the readouts track χ_e and ε_r.',
    keywords: ['electric displacement', 'E P D', 'linear dielectric', 'susceptibility', 'permittivity', 'D = eps0 E + P'],
    simpleParams: ['mat', 'E'], keyReadouts: [0, 1, 2],
    graph: { x: 'E', xScale: 1, xLabel: 'E (kV/m)', y: 'Pmicro', yScale: 1, yLabel: 'P (µC/m²)', title: 'Polarization versus field in the chosen material' },
  },
  {
    id: 'sim33gaussD', chapter: '3', section: '3.3', type: 'Exploration',
    title: 'Gauss’s law for D: free charge is the only source',
    tagline: '∮D·da = Q_f,encl: D is fixed by free charge alone, while E is reduced inside a dielectric by ε_r.',
    howto: 'Pick a point charge, a charged sphere or a charged shell; drag the Gaussian surface radius r and compare D, E and the enclosed free charge.',
    keywords: ['gauss law for D', 'free charge', 'displacement field', 'gaussian surface', 'dielectric', 'flux of D'],
    simpleParams: ['mode', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'r', xScale: 1, xLabel: 'r (cm)', y: 'D', yScale: 1e6, yLabel: 'D (µC/m²)', title: 'Displacement magnitude versus radius' },
  },
  {
    id: 'sim33prob4', chapter: '3', section: '3.3', type: 'Worked problem', badge: 'Problem 4',
    title: 'Problem 4: an insulated wire in a dielectric sheath',
    tagline: 'A line charge λ inside rubber of radius a gives D = λ/(2πr) everywhere and E = D/(ε₀ε_r) only inside the rubber.',
    howto: 'Drag the probe radius r along the wire cross-section; compare D and E inside and outside the rubber and inspect the bound charges.',
    keywords: ['problem 4', 'wire', 'line charge', 'rubber', 'dielectric sheath', 'bound surface charge', 'D = lambda / 2 pi r'],
    simpleParams: ['lambda', 'epsR', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'r', xScale: 1, xLabel: 'r (mm)', y: 'E', yScale: 1e-3, yLabel: 'E (kV/m)', title: 'Electric field versus radius', breaks: (P) => [P.a] },
  },

  // ---------------------------- 3.4 ---------------------------------------
  {
    id: 'sim34chi', chapter: '3', section: '3.4', type: 'Exploration',
    title: 'Susceptibility, permittivity and the dielectric constant',
    tagline: 'For a linear dielectric P = ε₀χ_e E, ε = ε₀(1 + χ_e) and the dielectric constant is ε_r = 1 + χ_e.',
    howto: 'Move the dielectric-constant slider; the readouts and the materials scale show how χ_e, ε and ε_r are linked.',
    keywords: ['susceptibility', 'permittivity', 'dielectric constant', 'epsilon_r', 'chi_e', 'linear dielectric'],
    simpleParams: ['epsR'], keyReadouts: [0, 1, 2],
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'chi', yScale: 1, yLabel: 'χ_e', title: 'Susceptibility versus dielectric constant' },
  },
  {
    id: 'sim34boundfree', chapter: '3', section: '3.4', type: 'Exploration',
    title: 'Free and bound charge in a homogeneous dielectric',
    tagline: 'Inside a homogeneous linear dielectric the bound charge is a fixed fraction of the free charge: ρ_b = −χ_eρ_f/(1 + χ_e).',
    howto: 'Change the free-charge density and ε_r; the bar shows how the free charge splits into its bound and effective parts.',
    keywords: ['bound charge density', 'free charge', 'homogeneous dielectric', 'rho_b', 'rho_f', 'chi/(1+chi)'],
    simpleParams: ['rhoF', 'epsR'], keyReadouts: [0, 1, 2],
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'rhoB', yScale: 1, yLabel: 'ρ_b (µC/m³)', title: 'Bound charge density versus dielectric constant' },
  },
  {
    id: 'sim34prob5', chapter: '3', section: '3.4', type: 'Worked problem', badge: 'Problem 5',
    title: 'Problem 5: a metal sphere inside a dielectric shell',
    tagline: 'A charged metal sphere of radius a surrounded by dielectric to radius b: E is reduced by ε_r inside the dielectric and V(0) is the sum of both regions.',
    howto: 'Drag the probe radius r from the centre outward; compare E and V inside the metal, in the dielectric and outside, and inspect the bound surface charges.',
    keywords: ['problem 5', 'metal sphere', 'dielectric shell', 'bound surface charge', 'potential at centre', 'concentric'],
    simpleParams: ['q', 'epsR', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'V0', yScale: 1, yLabel: 'V(0) (V)', title: 'Potential at the centre versus dielectric constant' },
  },
  {
    id: 'sim34prob6', chapter: '3', section: '3.4', type: 'Worked problem', badge: 'Problem 6',
    title: 'Problem 6: a parallel-plate capacitor with a dielectric',
    tagline: 'Filling a capacitor with a dielectric multiplies C by ε_r; isolated fixed Q cuts E, V and U by ε_r, while a battery holding V fixed multiplies Q, D and U by ε_r.',
    howto: 'Switch between isolated (fixed Q) and battery-connected (fixed V) operation; change ε_r, A, d and Q or V and compare with the vacuum capacitor.',
    keywords: ['problem 6', 'parallel-plate capacitor', 'dielectric', 'fixed charge', 'fixed voltage', 'battery', 'capacitance'],
    simpleParams: ['mode', 'epsR', 'd'], keyReadouts: [0, 1, 2],
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'C', yScale: 1e12, yLabel: 'C (pF)', title: 'Capacitance versus dielectric constant' },
  },
  {
    id: 'sim34prob7', chapter: '3', section: '3.4', type: 'Worked problem', badge: 'Problem 7',
    title: 'Problem 7: a uniformly charged dielectric sphere',
    tagline: 'A sphere of radius R with uniform free density ρ and dielectric constant ε_r: D = ρr/3 inside and V(0) = ρR²(1 + 1/(2ε_r))/(3ε₀), above the vacuum value ρR²/(2ε₀).',
    howto: 'Drag the probe radius r and change ε_r; watch V(r) rise above V(R) inside and compare V(0) with the vacuum value ρR²/(2ε₀).',
    keywords: ['problem 7', 'uniformly charged sphere', 'dielectric sphere', 'central potential', 'corrected sign', 'rho R squared'],
    simpleParams: ['rho', 'epsR', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'V0', yScale: 1, yLabel: 'V(0) (kV)', title: 'Central potential versus dielectric constant' },
  },
  {
    id: 'sim34prob8', chapter: '3', section: '3.4', type: 'Worked problem', badge: 'Problem 8',
    title: 'Problem 8: a partially filled coaxial cable',
    tagline: 'An inner conductor of radius a and outer conductor of radius c, with dielectric from b to c: E is reduced by ε_r only in b < r < c, giving C/l = 2πε₀ / [ln(b/a) + (1/ε_r)ln(c/b)].',
    howto: 'Drag the probe radius r across the three layers; compare D and E in the vacuum gap and in the dielectric, and read C per unit length.',
    keywords: ['problem 8', 'coaxial cable', 'partially filled', 'capacitance per length', 'dielectric', 'coax'],
    simpleParams: ['epsR', 'r'], keyReadouts: [0, 1, 2],
    pilot3d: 'layers',
    graph: { x: 'epsR', xScale: 1, xLabel: 'ε_r', y: 'Cl', yScale: 1e12, yLabel: 'C/l (pF/m)', title: 'Capacitance per unit length versus dielectric constant' },
  },
  {
    id: 'sim34energy', chapter: '3', section: '3.4', type: 'Exploration',
    title: 'Energy stored in a dielectric-filled capacitor',
    tagline: 'A dielectric-filled capacitor stores energy U = ½CV², which is ½εE² or ½D·E per unit volume; at fixed E the dielectric stores ε_r times as much as vacuum.',
    howto: 'Change ε_r and E; compare the energy density with the vacuum value and check that ½εE² and ½D·E agree.',
    keywords: ['energy', 'energy density', 'capacitor', 'dielectric', 'one half epsilon E squared', 'one half D dot E'],
    simpleParams: ['epsR', 'E'], keyReadouts: [0, 1, 2],
    graph: { x: 'E', xScale: 1, xLabel: 'E (MV/m)', y: 'u', yScale: 1, yLabel: 'u (J/m³)', title: 'Energy density versus field' },
  },
  {
    id: 'sim34prob9', chapter: '3', section: '3.4', type: 'Worked problem', badge: 'Problem 9',
    title: 'Problem 9: energy of a dielectric-coated spherical conductor',
    tagline: 'A conducting sphere of radius a carrying charge Q, coated with dielectric to radius b, stores W = Q²(1/a + χ_e/b)/(8πε₀(1 + χ_e)), below the vacuum value Q²/(8πε₀a).',
    howto: 'Drag the probe radius r and change χ_e and b; compare the energy stored inside the coating with the energy outside.',
    keywords: ['problem 9', 'coated spherical conductor', 'energy', 'corrected sign', 'susceptibility', 'dielectric coating'],
    simpleParams: ['chi', 'b', 'r'], keyReadouts: [0, 1, 2],
    graph: { x: 'chi', xScale: 1, xLabel: 'χ_e', y: 'W', yScale: 1e6, yLabel: 'W (µJ)', title: 'Total energy versus susceptibility' },
  },
];

export const CATALOG3_BY_ID = Object.fromEntries(CATALOG3.map((s) => [s.id, s]));
export const CATALOG3_INDEX = Object.fromEntries(CATALOG3.map((s, i) => [s.id, i]));
