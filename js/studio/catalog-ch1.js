// ============================================================================
//  catalog-ch1.js - studio metadata for Chapter 1 (Vector Analysis).
//  Twenty-four interactive simulations (1.1-1.9), including the lecture's
//  worked Example (face diagonals of a cube) and Homework (body diagonals).
//  The physics lives in js/core/physics-ch1.js and js/sims/ch1/*.js; this
//  file only supplies library copy and display defaults.
// ============================================================================

export const SECTIONS1 = [
  { n: '1.1', title: 'Vector algebra', group: 'c1-ops' },
  { n: '1.2', title: 'Triple products', group: 'c1-algebra' },
  { n: '1.3', title: 'Unit vectors and direction cosines', group: 'c1-directions' },
  { n: '1.4', title: 'Position, displacement and distance', group: 'c1-position' },
  { n: '1.5', title: 'Scalar and vector fields; gradient, divergence, curl', group: 'c1-del' },
  { n: '1.6', title: 'Laplacian and differential identities', group: 'c1-second' },
  { n: '1.7', title: 'Line, surface and volume integrals; the theorems', group: 'c1-theorems' },
  { n: '1.8', title: 'Curvilinear coordinates', group: 'c1-coords' },
  { n: '1.9', title: 'Vector field classification', group: 'c1-class' },
];

export const GROUPS1 = [
  { id: 'all', label: 'All topics' },
  { id: 'c1-ops', label: 'Vector algebra' },
  { id: 'c1-algebra', label: 'Triple products' },
  { id: 'c1-directions', label: 'Unit vectors & angles' },
  { id: 'c1-position', label: 'Position & displacement' },
  { id: 'c1-del', label: 'Gradient, divergence, curl' },
  { id: 'c1-second', label: 'Laplacian & identities' },
  { id: 'c1-theorems', label: 'Integrals & theorems' },
  { id: 'c1-coords', label: 'Curvilinear coordinates' },
  { id: 'c1-class', label: 'Field classification' },
];

export const CATALOG1 = [
  // ---------------------------- 1.1 ---------------------------------------
  {
    id: 'sim1add', chapter: '1', section: '1.1', type: 'Exploration',
    title: 'Vector addition and subtraction in the plane',
    tagline: 'The sum a + b is the diagonal of the parallelogram built on the two vectors; the difference a − b joins their tips.',
    howto: 'Drag the tip of a, change the components of b, and switch between sum and difference to watch the resultant and the angle it makes.',
    keywords: ['vector addition', 'subtraction', 'parallelogram', 'resultant', 'components', 'triangle rule'],
    simpleParams: ['op', 'ax', 'ay', 'bx', 'by'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1scale', chapter: '1', section: '1.1', type: 'Exploration',
    title: 'Multiplying a vector by a scalar',
    tagline: 'Scaling a vector by k stretches it by |k|; a negative k reverses its direction without changing the line it lies on.',
    howto: 'Slide k through positive, zero and negative values and drag the tip of v to see the scaled vector and its magnitude.',
    keywords: ['scalar multiplication', 'scaling', 'negative scalar', 'magnitude', 'direction', 'parallel vectors'],
    simpleParams: ['k', 'vx', 'vy'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1dot', chapter: '1', section: '1.1', type: 'Exploration',
    title: 'Dot product, angle and projection',
    tagline: 'The dot product a · b is the scalar |a||b| cos θ: positive for acute angles, zero for perpendicular vectors and negative for obtuse ones.',
    howto: 'Drag the tip of a and vary b; the projection of a onto b and the angle between the vectors are highlighted as you move.',
    keywords: ['dot product', 'scalar product', 'projection', 'angle between vectors', 'perpendicular', 'component'],
    simpleParams: ['ax', 'ay', 'bx', 'by'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1cross', chapter: '1', section: '1.1', type: 'Exploration',
    title: 'Cross product and the right-hand rule',
    tagline: 'a × b is perpendicular to both vectors, and its length |a||b| sin θ equals the area of the parallelogram they span.',
    howto: 'Rotate the 3-D view, change the components of a and b, and watch the orange cross-product arrow and the area track each other.',
    keywords: ['cross product', 'vector product', 'right-hand rule', 'parallelogram area', 'perpendicular', 'determinant'],
    simpleParams: ['ax', 'ay', 'az', 'bx', 'by', 'bz'], keyReadouts: [0, 1, 2],
    pilot3d: 'cross',
  },
  // ---------------------------- 1.2 ---------------------------------------
  {
    id: 'sim1vec', chapter: '1', section: '1.2', type: 'Exploration',
    title: 'Scalar triple product: volume of a parallelepiped',
    tagline: 'a · (b × c) is a single number: its size is the volume of the box built on the three vectors and its sign records handedness.',
    howto: 'Rotate the 3-D view and tilt c; the base area, height and volume stay in step, and the sign flips when c drops below the base.',
    keywords: ['scalar triple product', 'parallelepiped', 'volume', 'handedness', 'coplanar', 'determinant'],
    simpleParams: ['ax', 'ay', 'bx', 'by', 'cz'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1triple', chapter: '1', section: '1.2', type: 'Exploration',
    title: 'Vector triple product: the BAC-CAB rule',
    tagline: 'a × (b × c) lies in the plane of b and c and expands to b(a · c) − c(a · b).',
    howto: 'Drag the tip of a and change b and c; the dashed orange product and the wider violet BAC-CAB result coincide exactly.',
    keywords: ['vector triple product', 'BAC-CAB', 'expansion', 'plane of b and c', 'nested cross product'],
    simpleParams: ['ax', 'ay', 'bx', 'by', 'cx', 'cy'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.3 ---------------------------------------
  {
    id: 'sim1unit', chapter: '1', section: '1.3', type: 'Exploration',
    title: 'Unit vectors and direction cosines',
    tagline: 'Dividing a vector by its magnitude gives the unit vector; its components are the cosines of the angles it makes with the axes.',
    howto: 'Rotate the view and change the components of v; watch the unit vector and the three direction angles α, β, γ, and check that cos²α + cos²β + cos²γ = 1.',
    keywords: ['unit vector', 'direction cosines', 'direction angles', 'normalisation', 'magnitude'],
    simpleParams: ['vx', 'vy', 'vz'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1ex1', chapter: '1', section: '1.3', type: 'Worked problem', badge: 'Example',
    title: 'Worked example: angle between face diagonals of a cube',
    tagline: 'Two face diagonals drawn from the same corner of a cube give cos θ = 1/2, so the angle is 60° whatever the side length.',
    howto: 'Rotate the cube and switch between the three pairs of face diagonals; the readouts check the dot product and the angle.',
    keywords: ['example', 'cube', 'face diagonals', 'angle between vectors', 'dot product', '60 degrees'],
    simpleParams: ['pair', 'a'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1hw1', chapter: '1', section: '1.3', type: 'Worked problem', badge: 'Homework',
    title: 'Homework: angle between body diagonals of a cube',
    tagline: 'Two body diagonals of a cube have cos θ = 1/3 (about 70.53°); reversing one arrow gives 109.47°.',
    howto: 'Rotate the cube, compare the two senses of the second diagonal and check the dot product against |u||v| = 3a².',
    keywords: ['homework', 'cube', 'body diagonals', 'angle between vectors', 'cos theta = 1/3', '70.53'],
    simpleParams: ['sense', 'a'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.4 ---------------------------------------
  {
    id: 'sim1disp', chapter: '1', section: '1.4', type: 'Exploration',
    title: 'Position, displacement and distance',
    tagline: 'Position vectors start at the origin; the displacement r_B − r_A points from A to B and its length is the distance between the points.',
    howto: 'Drag A or B on the grid (the nearest point follows); compare the two position vectors, the displacement arrow and the distance.',
    keywords: ['position vector', 'displacement', 'distance', 'distance formula', 'triangle inequality'],
    simpleParams: ['ax', 'ay', 'bx', 'by'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.5 ---------------------------------------
  {
    id: 'sim1fields', chapter: '1', section: '1.5', type: 'Exploration',
    title: 'Scalar and vector field lab',
    tagline: 'A scalar field assigns a number to each point; a vector field assigns an arrow. This lab shows both on a plane with a movable probe.',
    howto: 'Pick a field and drag the probe P to read the local value, the magnitude and direction of a vector field, or the gradient direction of a scalar field.',
    keywords: ['scalar field', 'vector field', 'probe', 'magnitude', 'direction', 'gradient direction'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1grad', chapter: '1', section: '1.5', type: 'Exploration',
    title: 'Gradient of a scalar field',
    tagline: 'The gradient of T points in the direction of steepest increase and is perpendicular to the level curves of T.',
    howto: 'Drag the probe P across the coloured map; the gradient arrow and its components show where T rises fastest.',
    keywords: ['gradient', 'del operator', 'steepest ascent', 'level curves', 'partial derivatives'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1div', chapter: '1', section: '1.5', type: 'Exploration',
    title: 'Divergence of a vector field',
    tagline: 'Divergence measures the net outflow per unit volume from a tiny box; a positive value marks a source and a negative value a sink.',
    howto: 'Choose a field and drag the probe P; compare the analytic divergence with the flux through a small cube drawn around P.',
    keywords: ['divergence', 'flux per volume', 'source', 'sink', 'divergence-free', 'del dot F'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1curl', chapter: '1', section: '1.5', type: 'Exploration',
    title: 'Curl of a vector field',
    tagline: 'Curl measures the circulation per unit area around a tiny loop, and its direction is the axis about which the field swirls fastest.',
    howto: 'Choose a field and drag the probe P; the loop, the circulation sense and the out-of-page symbol track the curl.',
    keywords: ['curl', 'circulation per area', 'rotation', 'irrotational', 'right-hand rule', 'del cross F'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.6 ---------------------------------------
  {
    id: 'sim1lap', chapter: '1', section: '1.6', type: 'Exploration',
    title: 'Laplacian of a scalar field',
    tagline: 'The Laplacian is the divergence of the gradient; it measures how far a point value differs from the average of its neighbours.',
    howto: 'Pick a field and drag the probe P; compare the analytic Laplacian with the numerical value and with the average over a small circle.',
    keywords: ['laplacian', 'second derivatives', 'harmonic', 'mean value', 'div grad', 'del squared'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1ident', chapter: '1', section: '1.6', type: 'Exploration',
    title: 'Checking differential vector identities',
    tagline: 'Product rules combine divergence, curl and gradient; two identities follow from mixed partials: ∇ × (∇f) = 0 and ∇ · (∇ × G) = 0.',
    howto: 'Pick an identity and drag the probe; both sides are evaluated numerically and their difference should be zero.',
    keywords: ['vector identities', 'product rule', 'curl of gradient', 'divergence of curl', 'mixed partials', 'numerical check'],
    simpleParams: ['ident', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.7 ---------------------------------------
  {
    id: 'sim1line', chapter: '1', section: '1.7', type: 'Exploration',
    title: 'Line integral and the fundamental theorem for gradients',
    tagline: 'For a field that is a gradient, the line integral between two points depends only on the endpoint values of the potential.',
    howto: 'Drag B, move A, change k and switch the path; the integral always matches φ(B) − φ(A), and a closed loop gives zero.',
    keywords: ['line integral', 'fundamental theorem for gradients', 'path independence', 'conservative field', 'potential'],
    simpleParams: ['path', 'k', 'bx', 'by'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1flux', chapter: '1', section: '1.7', type: 'Exploration',
    title: 'Surface integral and flux',
    tagline: 'Flux is the field crossing a surface: the component along the normal times the area, E · n̂ A.',
    howto: 'Rotate the 3-D view and tilt the rectangle; the flux follows E A cos θ, vanishes edge-on and changes sign when the normal is reversed.',
    keywords: ['surface integral', 'flux', 'normal vector', 'projection', 'cos theta', 'uniform field'],
    simpleParams: ['side', 'theta', 'E0', 'L'], keyReadouts: [0, 1, 2],
    pilot3d: 'flux',
  },
  {
    id: 'sim1vol', chapter: '1', section: '1.7', type: 'Exploration',
    title: 'Volume integral of a charge density',
    tagline: 'Adding up a density over a region gives the total amount; for constant density the integral is just density times volume.',
    howto: 'Switch between sphere, cube and cylinder and change the dimensions and density; the numerical integral matches density times volume.',
    keywords: ['volume integral', 'charge density', 'total charge', 'sphere', 'cube', 'cylinder'],
    simpleParams: ['shape', 'rho0', 'R'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1gauss', chapter: '1', section: '1.7', type: 'Exploration',
    title: 'Divergence theorem lab',
    tagline: 'The divergence theorem turns the flux out of a closed surface into the volume integral of the divergence inside.',
    howto: 'Pick a field and a closed region; rotate the view and compare the surface flux with the volume integral of the divergence.',
    keywords: ['divergence theorem', 'Gauss theorem', 'closed surface flux', 'volume integral', 'point source', '4 pi'],
    simpleParams: ['field', 'shape', 'R'], keyReadouts: [0, 1, 2],
    pilot3d: 'gauss',
  },
  {
    id: 'sim1stokes', chapter: '1', section: '1.7', type: 'Exploration',
    title: "Stokes' theorem lab",
    tagline: 'The circulation around a closed loop equals the flux of the curl through any surface the loop bounds.',
    howto: 'Choose a field, change the radius and reverse n̂; rotate the 3-D view and compare the loop circulation with the curl flux through the disk.',
    keywords: ["Stokes' theorem", 'circulation', 'curl flux', 'oriented loop', 'oriented surface', 'right-hand rule', '2 pi R squared'],
    simpleParams: ['field', 'R', 'normal'], keyReadouts: [0, 1, 2],
    pilot3d: 'stokes',
  },
  // ---------------------------- 1.8 ---------------------------------------
  {
    id: 'sim1cyl', chapter: '1', section: '1.8', type: 'Exploration',
    title: 'Cartesian and cylindrical coordinates',
    tagline: 'A point is located by its distance ρ from the z-axis, its azimuth φ and its height z; the local unit vectors rotate with φ.',
    howto: 'Rotate the 3-D view and move the point; compare its Cartesian and cylindrical coordinates, the local basis vectors and the scale factors.',
    keywords: ['cylindrical coordinates', 'rho', 'azimuth', 'phi', 'local basis', 'scale factors', 'atan2'],
    simpleParams: ['px', 'py', 'pz'], keyReadouts: [0, 1, 2],
  },
  {
    id: 'sim1sph', chapter: '1', section: '1.8', type: 'Exploration',
    title: 'Spherical coordinates in 3-D',
    tagline: 'A point is located by its distance r from the origin, the polar angle θ from the z-axis and the azimuth φ.',
    howto: 'Rotate the 3-D view and move the point; read r, θ and φ, the three local unit vectors and the scale factors h_θ = r and h_φ = r sin θ.',
    keywords: ['spherical coordinates', 'polar angle', 'theta', 'azimuth', 'phi', 'local basis', 'scale factors'],
    simpleParams: ['px', 'py', 'pz'], keyReadouts: [0, 1, 2],
  },
  // ---------------------------- 1.9 ---------------------------------------
  {
    id: 'sim1class', chapter: '1', section: '1.9', type: 'Exploration',
    title: 'Vector field classification lab',
    tagline: 'Divergence and curl classify fields: the inverse-square field is conservative, but a vortex about an excluded axis is not; zero curl gives a potential only on simply connected regions.',
    howto: 'Pick a field and drag the probe P; compare the analytic and numerical divergence and curl, and read the classification, the global potential test and the caveat.',
    keywords: ['classification', 'divergence-free', 'curl-free', 'solenoidal', 'irrotational', 'conservative', 'simply connected', 'singularity', 'inverse-square'],
    simpleParams: ['field', 'x', 'y'], keyReadouts: [0, 1, 2],
  },
];
