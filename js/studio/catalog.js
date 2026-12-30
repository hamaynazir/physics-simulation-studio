// ============================================================================
//  catalog.js — studio metadata for every preserved simulation.
//  The physics configuration itself stays in js/sims/*.js; this file only
//  supplies the library/gallery copy, section grouping and display defaults.
// ============================================================================

export const SECTIONS = [
  { n: '4.1', title: 'Magnetic field', group: 'fields' },
  { n: '4.2', title: 'Field of a current', group: 'fields' },
  { n: '4.3', title: 'Magnetic forces', group: 'fields' },
  { n: '4.4', title: 'Cyclotron motion', group: 'fields' },
  { n: '4.5', title: 'Current densities', group: 'currents' },
  { n: '4.6', title: 'Continuity equation', group: 'currents' },
  { n: '4.7', title: 'Steady current', group: 'currents' },
  { n: '4.8', title: 'Biot–Savart law', group: 'biot' },
  { n: '4.9', title: 'Ampère’s law', group: 'ampere' },
  { n: '4.10', title: 'Divergence and curl of B', group: 'ampere' },
  { n: '4.11', title: 'Applications of Ampère’s law', group: 'ampere' },
  { n: '4.12', title: 'Magnetostatics vs electrostatics', group: 'ampere' },
  { n: '4.13', title: 'Magnetic vector potential', group: 'vector' },
  { n: '4.14', title: 'Multipole expansion', group: 'multipole' },
];

export const GROUPS = [
  { id: 'all', label: 'All simulations' },
  { id: 'fields', label: 'Fields & forces' },
  { id: 'currents', label: 'Currents & continuity' },
  { id: 'biot', label: 'Biot–Savart law' },
  { id: 'ampere', label: 'Ampère & applications' },
  { id: 'vector', label: 'Vector potential' },
  { id: 'multipole', label: 'Multipole expansion' },
];

export const SECTION_BY_N = Object.fromEntries(SECTIONS.map((s) => [s.n, s]));
export const GROUP_BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

/** Ordered catalogue: lecture-section order, then simulation order inside a section. */
export const CATALOG = [
  {
    id: 'sim41', section: '4.1', type: 'Exploration', title: 'Field lines & the bar magnet',
    tagline: 'Outside a bar magnet, compass needles lie tangent to closed field lines that run from N to S; cut in half, each piece is still a dipole, never a single pole.',
    howto: 'Drag the compass through the field; cut the magnet in half or reveal the interior lines that run S to N.',
    keywords: ['compass', 'dipole', 'bar magnet', 'field lines', 'monopole'],
    simpleParams: ['inside', 'split'],
  },
  {
    id: 'sim42', section: '4.2', type: 'Exploration', title: 'Right-hand rule around a straight wire',
    tagline: 'A steady current I makes the magnetic field circle the wire, B = μ₀I/(2πr), with the sense set by the right-hand rule and the magnitude falling as 1/r.',
    howto: 'Rotate the 3-D view, reverse the current and vary the distance r; compare the field direction and |B| with the 1/r law.',
    keywords: ['straight wire', 'right hand rule', 'circulation', 'probe', 'current'],
    simpleParams: ['dir', 'I', 'r'],
    graph: { x: 'r', xScale: 100, xLabel: 'distance r (cm)', y: 'B', yScale: 1e6, yLabel: '|B| (µT)', title: 'Field around a long wire' },
  },
  {
    id: 'sim44lorentz', section: '4.3', type: 'Exploration', title: 'Lorentz force: circles, selectors & drift',
    tagline: 'The magnetic force never changes speed; combined with an electric field it steers a charge into a circle, a straight selector line at v = E/B, or a drifting cycloid.',
    howto: 'Choose a starting preset, then tune the fields and initial speed to steer the particle.',
    keywords: ['lorentz force', 'velocity selector', 'cycloid', 'crossed fields', 'charge'],
    simpleParams: ['part', 'B', 'E'],
  },
  {
    id: 'sim44cyclotron', section: '4.4', type: 'Exploration', title: 'Cyclotron motion: circles & helices',
    tagline: 'A charge in a uniform magnetic field circles with radius r = mv⊥/(|q|B) at the cyclotron frequency, and drifts along B to trace a helix when its velocity is tilted.',
    howto: 'Rotate the 3-D view and tilt the velocity angle α to move between a circle and a helix; change the particle or field B to compare radii.',
    keywords: ['cyclotron', 'helix', 'pitch', 'gyration', 'proton', 'electron', 'alpha'],
    pilot3d: 'cyclotron',
    simpleParams: ['part', 'B', 'alpha'],
  },
  {
    id: 'sim44prob1', section: '4.4', type: 'Worked problem', badge: 'Problem 1', title: 'Deflection in a magnetic field',
    tagline: 'A beam entering a field into the page is deflected upward by d over a horizontal run a; the sign of the charge and its momentum follow from the circular arc.',
    howto: 'Adjust the horizontal run a, deflection d and field B; watch the circular arc fit the measured deflection.',
    keywords: ['problem 1', 'deflection', 'momentum', 'radius', 'positive charge'],
    simpleParams: ['a', 'd', 'B'],
  },
  {
    id: 'sim44prob2', section: '4.4', type: 'Worked problem', badge: 'Problem 2', title: 'Thomson’s measurement of q/m',
    tagline: 'Crossed fields select speed v = E/B; with E switched off, the radius R of the circular arc in B alone gives q/m = v/(BR).',
    howto: 'Tune E and B to straighten the beam, then set E to zero and inspect the circular arc of radius R.',
    keywords: ['problem 2', 'thomson', 'charge to mass', 'q/m', 'electron'],
    simpleParams: ['E', 'B'],
  },
  {
    id: 'sim45currents', section: '4.5', type: 'Exploration', title: 'Three ways to describe the same current',
    tagline: 'The same current can flow along a line, across a surface or through a volume, each with its own density λ, K or J and its own force in a magnetic field.',
    howto: 'Switch between line, surface and volume current; vary the density q and field B and watch the current density J and force F.',
    keywords: ['line current', 'surface current', 'volume current', 'current density', 'force'],
    simpleParams: ['mode', 'q', 'B'],
  },
  {
    id: 'sim45jprofiles', section: '4.5', type: 'Worked problem', badge: 'Problems 3, 5b, 12b', title: 'Current-density profiles',
    tagline: 'For a non-uniform current density J(ρ), integrate over the cross-section out to radius r to find the current enclosed by an Amperian loop.',
    howto: 'Choose a density profile and adjust the probe radius ρ/a; compare the enclosed current with the total current I.',
    keywords: ['problem 3', 'problem 5', 'problem 12', 'current density', 'enclosed current', 'profile'],
    simpleParams: ['mode', 'I', 'x'],
    graph: { x: 'x', xLabel: 'ρ / a', y: 'frac', yLabel: 'I_enc / I', title: 'Enclosed-current fraction' },
  },
  {
    id: 'sim46continuity', section: '4.6', type: 'Exploration', title: 'The continuity equation in action',
    tagline: 'Charge is conserved at every instant: dQ/dt = I_in − I_out, so the charge stored in a box rises or falls whenever inflow and outflow differ.',
    howto: 'Set the inflow I_in and outflow I_out; watch the charge Q(t) stored in the box rise or drain.',
    keywords: ['continuity', 'charge conservation', 'accumulation', 'current balance', 'Q(t)'],
    simpleParams: ['Iin', 'Iout'],
  },
  {
    id: 'sim46prob4', section: '4.6', type: 'Worked problem', badge: 'Problem 4', title: 'Square loop in a sheared magnetic field',
    tagline: 'In B = kz x̂ the two horizontal sides of a square loop in the yz-plane feel equal upward forces while the vertical sides contribute nothing, giving F = Ika² ẑ.',
    howto: 'Rotate the view and change the loop size a, current I or field gradient k; compare the forces on each side.',
    keywords: ['problem 4', 'square loop', 'sheared field', 'net force', 'torque'],
    simpleParams: ['a', 'I'],
    graph: { x: 'a', xScale: 100, xLabel: 'loop side a (cm)', y: (d) => d.Fnet[2], yLabel: 'net force F (N)', title: 'Net force versus loop size' },
  },
  {
    id: 'sim47steady', section: '4.7', type: 'Exploration', title: 'Steady current in a constricted wire',
    tagline: 'In a steady current the same charge passes every cross-section each second, so a narrow neck raises both the current density J and the drift speed.',
    howto: 'Squeeze the constriction and compare the current density and drift speed in both sections.',
    keywords: ['steady current', 'constriction', 'drift speed', 'current density', 'continuity'],
    simpleParams: ['I', 'c'],
    graph: { x: 'c', xLabel: 'neck / wire radius ratio', y: 'ratio', yLabel: 'J₂ / J₁', title: 'Density amplification in the neck' },
  },
  {
    id: 'sim48biot', section: '4.8', type: 'Exploration', title: 'Biot–Savart law: one element at a time',
    tagline: 'The Biot–Savart law builds the field of a finite wire by summing dB = μ₀I dl sin θ/(4πr²) from every current element along the wire.',
    howto: 'Drag the field point P or use the sliders; compare one element’s dB with the total field B of the wire.',
    keywords: ['biot savart', 'field element', 'finite wire', 'integration', 'cross product'],
    simpleParams: ['I', 'z', 'x'],
    graph: { x: 'z', xScale: 100, xLabel: 'distance z (cm)', y: 'B', yScale: 1e6, yLabel: '|B| (µT)', title: 'Field of the finite wire' },
  },
  {
    id: 'sim48prob6', section: '4.8', type: 'Worked problem', badge: 'Problem 6', title: 'Field of a finite straight wire',
    tagline: 'A straight segment of length L seen from a perpendicular distance z subtends signed angles θ₁ and θ₂, giving B = μ₀I(sin θ₂ − sin θ₁)/(4πz).',
    howto: 'Vary the current I, wire length L, distance z and position x; watch the angles θ₁, θ₂ and the field B.',
    keywords: ['problem 6', 'finite wire', 'angles', 'straight wire', 'infinite wire limit'],
    simpleParams: ['I', 'L', 'z'],
    graph: { x: 'z', xScale: 100, xLabel: 'distance z (cm)', y: 'B', yScale: 1e6, yLabel: '|B| (µT)', title: 'Field of a finite segment' },
  },
  {
    id: 'sim48prob7', section: '4.8', type: 'Worked problem', badge: 'Problem 7', title: 'Field on the axis of a circular loop',
    tagline: 'Opposite radial components cancel in pairs around a circular loop, leaving the axial field B(z) = μ₀IR²/(2(R² + z²)√(R² + z²)), largest at the centre.',
    howto: 'Vary the axial distance z/R and compare B(z) with the far-field dipole approximation.',
    keywords: ['problem 7', 'circular loop', 'axis', 'dipole', 'B(z)'],
    simpleParams: ['I', 'zeta'],
    graph: { x: 'zeta', xLabel: 'z / R', y: 'ratio', yLabel: 'B(z) / B₀', title: 'Normalised axial field' },
  },
  {
    id: 'sim48prob8a', section: '4.8', type: 'Worked problem', badge: 'Problem 8A', title: 'Field at the centre of a square loop',
    tagline: 'Each side of a square loop is a finite wire seen from the centre at ±45°, so the four equal contributions add to B = √2 μ₀I/(πR) at the centre.',
    howto: 'Adjust the current I and half-side R; compare one side’s angles and the four equal contributions to B.',
    keywords: ['problem 8', 'problem 8a', 'square loop', 'centre', 'finite wire'],
    simpleParams: ['I', 'R'],
    graph: { x: 'R', xScale: 100, xLabel: 'half-side R (cm)', y: 'B', yScale: 1e6, yLabel: 'B (µT)', title: 'Centre field versus loop size' },
  },
  {
    id: 'sim48prob8b', section: '4.8', type: 'Worked problem', badge: 'Problem 8B', title: 'Semicircle + two semi-infinite wires',
    tagline: 'A semicircle of radius R joined to two semi-infinite wires gives B = μ₀I(1 + 2/π)/(4R) into the page at P, with the arc and straight parts adding separately.',
    howto: 'Adjust the current I and radius R; compare the two straight half-lines and the arc with the total field.',
    keywords: ['problem 8', 'problem 8b', 'semicircle', 'hairpin', 'semi-infinite wire'],
    simpleParams: ['I', 'R'],
    graph: { x: 'R', xScale: 100, xLabel: 'radius R (cm)', y: (d) => d.parts.total, yScale: 1e6, yLabel: 'B (µT)', title: 'Total field versus radius' },
  },
  {
    id: 'sim49ampere', section: '4.9', type: 'Exploration', title: 'Ampère’s law: circulation counts enclosed current',
    tagline: 'The circulation ∮B·dl around a closed loop equals μ₀ times the linked current, signed by winding and traversal sense; it vanishes if no current is linked and is undefined on the wire.',
    howto: 'Drag the Amperian loop across the wire and reverse its traversal sense; keep the loop off the wire, where the circulation is undefined.',
    keywords: ['ampere', 'amperian loop', 'circulation', 'enclosed current', 'winding', 'undefined on contour'],
    simpleParams: ['I', 'R', 'sense'],
  },
  {
    id: 'sim410divcurl', section: '4.10', relatedSections: ['4.12'], type: 'Exploration', title: 'Divergence and curl of B probed numerically',
    tagline: 'Finite differences confirm ∇·B = 0 everywhere and ∇×B = μ₀J inside the wire; outside, the curl vanishes even though B circles the wire.',
    howto: 'Drag the probe inside and outside the wire; compare the numerical curl of B with μ₀J and check that ∇·B stays zero.',
    keywords: ['divergence', 'curl', 'finite differences', 'ampere maxwell', 'electrostatics'],
    simpleParams: ['I', 'a'],
  },
  {
    id: 'sim411wire', section: '4.11', type: 'Worked problem', badge: 'Problem 9', title: 'Ampère’s law for a long straight wire',
    tagline: 'A circular Amperian loop of radius d, always traversed anticlockwise, gives ∮B·dl = ±μ₀I: + when the current is out of the page, − when it is into the page.',
    howto: 'Change the loop radius d, current magnitude and direction; the orange dl arrows stay anticlockwise while B flips, so the signed ∮B·dl equals μ₀I_enc.',
    keywords: ['problem 9', 'ampere', 'straight wire', 'amperian loop', 'circulation', 'current direction'],
    simpleParams: ['I', 'dir', 'd'],
    graph: { x: 'd', xScale: 100, xLabel: 'loop radius d (cm)', y: 'B', yScale: 1e6, yLabel: '|B| (µT)', title: 'Field versus loop radius' },
  },
  {
    id: 'sim411sheet', section: '4.11', type: 'Worked problem', badge: 'Problem 10', title: 'Field of an infinite current sheet',
    tagline: 'A rectangular Amperian loop straddling an infinite sheet of surface current K gives B = μ₀K/2 on each side, uniform and independent of distance.',
    howto: 'Adjust the sheet current K, loop width l and height h; see why B does not depend on the height.',
    keywords: ['problem 10', 'current sheet', 'surface current', 'uniform field', 'ampere'],
    simpleParams: ['K', 'l'],
    graph: { x: 'K', xLabel: 'sheet current K (A/m)', y: 'B', yScale: 1e6, yLabel: 'B (µT)', title: 'Field above the sheet' },
  },
  {
    id: 'sim411solenoid', section: '4.11', type: 'Worked problem', badge: 'Problem 11', title: 'Long solenoid and toroid',
    tagline: 'An Amperian loop threading a long solenoid gives B = μ₀nI inside and zero outside; bent into a toroid, the same law confines B to the ring.',
    howto: 'Switch between solenoid and toroid; vary the loop radius r, the turns n and the current I.',
    keywords: ['problem 11', 'solenoid', 'toroid', 'ampere', 'turns'],
    simpleParams: ['mode', 'n', 'I'],
    pilot3d: 'solenoid',
  },
  {
    id: 'sim412cylinder', section: '4.11', type: 'Worked problem', badge: 'Problem 12', title: 'Cylinder: surface current versus J = kr',
    tagline: 'For a cylinder carrying a surface current K or a volume density J = kr, the field outside is B = μ₀I/(2πr), while inside it depends on the profile.',
    howto: 'Switch the current profile, vary the loop radius r, and compare the enclosed current and B inside and outside.',
    keywords: ['problem 12', 'cylinder', 'surface current', 'volume current', 'ampere'],
    simpleParams: ['mode', 'I', 'x'],
  },
  {
    id: 'sim413vecpot', section: '4.13', type: 'Worked problem', badge: 'Problems 13 & 14', title: 'Vector potential of a straight segment',
    tagline: 'For a straight current segment only one Cartesian component of A survives, and summing dA = μ₀I dl/(4πr) along it gives a logarithm.',
    howto: 'Rotate the 3-D view and adjust the segment ends and field point; compare the vector potential A with the field B.',
    keywords: ['problem 13', 'problem 14', 'vector potential', 'logarithm', 'straight segment'],
    simpleParams: ['mode', 'I', 'dist'],
    graph: { x: 'dist', xLabel: 'distance z (m)', y: 'A', yScale: 1e6, yLabel: 'A (µWb/m)', title: 'Vector potential versus distance' },
  },
  {
    id: 'sim415jfroma', section: '4.13', type: 'Worked problem', badge: 'Problem 15', title: 'From A = k φ̂ to B and J',
    tagline: 'With A = k φ̂ circling the z-axis, one curl gives B = (k/ρ) ẑ out of the page and a second gives J = k/(μ₀ρ²) φ̂.',
    howto: 'Vary the probe radius ρ and k; compare the 1/ρ magnetic field with the 1/ρ² current density.',
    keywords: ['problem 15', 'vector potential', 'curl', 'current density', 'azimuthal'],
    simpleParams: ['k', 'rho'],
    graph: { x: 'rho', xScale: 100, xLabel: 'ρ (cm)', y: 'Bz', yScale: 1e3, yLabel: 'B_z (mT)', title: 'Magnetic field B = k/ρ' },
  },
  {
    id: 'sim416flux', section: '4.13', type: 'Worked problem', badge: 'Problem 16', title: 'Flux from a vector potential',
    tagline: 'With A = −(ρ²/4) ẑ the curl is B = (ρ/2) φ̂, so the flux through an annular half-plane is Φ = ¼(ρ₂² − ρ₁²)Z, matching the line integral of A.',
    howto: 'Rotate the 3-D view and adjust the annulus radii ρ₁, ρ₂ and height Z; compare the flux with the line integral of A.',
    keywords: ['problem 16', 'flux', 'stokes', 'annulus', 'vector potential'],
    simpleParams: ['rho1', 'rho2'],
    graph: { x: 'Z', xLabel: 'surface height Z (m)', y: 'flux', yLabel: 'flux Φ (Wb)', title: 'Flux through the annulus' },
  },
  {
    id: 'sim417solenoidA', section: '4.13', type: 'Worked problem', badge: 'Problem 17', title: 'Vector potential of a solenoid',
    tagline: 'The vector potential circles the axis of an ideal solenoid: A rises linearly with r inside and falls as 1/r outside, where B = 0.',
    howto: 'Move the probe radius r across the winding; watch A, B and the enclosed flux.',
    keywords: ['problem 17', 'solenoid', 'vector potential', 'stokes', 'flux'],
    simpleParams: ['I', 'rcm'],
    graph: { x: 'rcm', xScale: 1, xLabel: 'probe radius r (cm)', y: 'A', yScale: 1e3, yLabel: 'A (mWb/m)', title: 'A(r) for a long solenoid' },
  },
  {
    id: 'sim418cylA', section: '4.13', type: 'Worked problem', badge: 'Problem 18', title: 'Vector potential inside a current cylinder',
    tagline: 'Inside a cylinder carrying uniform current J₀, integrating B = −∂A_z/∂ρ with B = μ₀J₀ρ/2 φ̂ gives A_z = −¼μ₀J₀ρ².',
    howto: 'Move the probe radius ρ across the cylinder and compare A, B and the curl relation.',
    keywords: ['problem 18', 'cylinder', 'vector potential', 'uniform current', 'gauge'],
    simpleParams: ['J0', 'x'],
    graph: { x: 'x', xLabel: 'ρ / a', y: 'A', yScale: 1e6, yLabel: 'A_z (µWb/m)', title: 'Vector potential versus ρ / a' },
  },
  {
    id: 'sim414multipole', section: '4.14', type: 'Exploration', title: 'Multipole expansion: the dipole leads',
    tagline: 'Far from a localised current loop the magnetic dipole term dominates the vector potential; the monopole vanishes and higher multipoles fade faster.',
    howto: 'Drag P around the loop; compare the exact field with the leading dipole approximation.',
    keywords: ['multipole', 'dipole', 'quadrupole', 'octopole', 'expansion'],
    simpleParams: ['m', 'theta'],
  },
  {
    id: 'sim414prob19', section: '4.14', type: 'Worked problem', badge: 'Problem 19', title: 'Dipole moment of a folded square loop',
    tagline: 'A wire folded into two perpendicular w × w square loops acts as two dipoles whose moments add to m = Iw²(ŷ + ẑ), at 45° between the loop normals.',
    howto: 'Rotate the 3-D view; change the loop size and current and toggle the component vectors.',
    keywords: ['problem 19', 'dipole moment', 'folded loop', 'superposition', 'square loop'],
    simpleParams: ['I', 'w'],
    graph: { x: 'w', xScale: 1, xLabel: 'loop side w (cm)', y: 'mag', yScale: 1, yLabel: '|m| (A·m²)', title: 'Dipole moment versus loop size' },
  },
];

export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((s) => [s.id, s]));
export const CATALOG_INDEX = Object.fromEntries(CATALOG.map((s, i) => [s.id, i]));

/** Unique id lists per section; a simulation may be cross-listed as related. */
export function simsInSection(n) {
  return CATALOG.filter((s) => s.section === n || (s.relatedSections || []).includes(n));
}

export function normalizeText(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[–—]/g, '-');
}

/** Ranked catalogue search across titles, concepts, section names and problem numbers. */
export function searchCatalog(query) {
  const q = normalizeText(query).trim();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const hits = [];
  for (const sim of CATALOG) {
    const sec = SECTION_BY_N[sim.section];
    const hay = normalizeText([
      sim.title, sim.tagline, sim.badge || '', sim.type, `section ${sec.n} ${sec.title}`, `problem ${sim.badge || ''}`,
      ...(sim.keywords || []),
    ].join(' '));
    let score = 0;
    let ok = true;
    for (const t of terms) {
      if (!hay.includes(t)) { ok = false; break; }
      if (normalizeText(sim.title).includes(t)) score += 5;
      if (normalizeText(sim.badge || '').includes(t)) score += 4;
      if (normalizeText(sec.title).includes(t) || sec.n.includes(t)) score += 3;
      if (normalizeText(sim.tagline).includes(t)) score += 2;
      score += 1;
    }
    if (ok) hits.push({ sim, score });
  }
  return hits.sort((a, b) => b.score - a.score || CATALOG_INDEX[a.sim.id] - CATALOG_INDEX[b.sim.id]).map((h) => h.sim);
}
