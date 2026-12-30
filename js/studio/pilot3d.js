// P2 selective 3-D pilots. Only catalogue entries that declare a supported
// `pilot3d` kind opt in. The 2-D Canvas baseline of every other simulation is
// untouched: Three.js is vendored locally, imported lazily on the first toggle,
// and rendering is event-driven (pointer orbit, keys, parameter change), with
// no continuous animation loop. If WebGL, the lazy import or the model asset
// fails, studio-ui.js keeps the 2-D simulation and hides the toggle.
import { qualityProfile, noteRenderCost } from '../core/ui.js';

const PAPER = 0xfcfbf8;
const COL3 = {
  pale: 0x93a1b8, boundary: 0xf97316, boundaryDark: 0xb45309, blue: 0x2563eb,
  curl: 0x16a34a, normal: 0x7c3aed, pos: 0xe11d48, neg: 0x0284c7, field: 0xf97316,
  ink2: 0x2b3a57, muted: 0x5f6f8d, copper: 0xb45309, emerald: 0x16a34a,
  rose: 0xe11d48, sky: 0x0284c7, violet: 0x7c3aed,
};

/** True when this browser can create a WebGL context at all (cheap probe). */
export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

const trim = (x, n) => {
  if (!Number.isFinite(x)) return '—';
  const s = Number(x).toFixed(n);
  const t = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  return t === '-0' ? '0' : t.replace('-', '−');
};
const vecTxt = (v, n = 2) => '(' + v.map((x) => trim(x, n)).join(', ') + ')';
const lenFmt = (x) => {
  const a = Math.abs(x);
  if (!Number.isFinite(a)) return '—';
  if (a === 0) return '0 m';
  if (a < 1e-6) return trim(x * 1e9, 3) + ' nm';
  if (a < 1e-3) return trim(x * 1e6, 3) + ' µm';
  if (a < 1) return trim(x * 1e3, 3) + ' mm';
  return trim(x, 3) + ' m';
};
const timeFmt = (x) => {
  if (!Number.isFinite(x)) return '—';
  if (x < 1e-9) return trim(x * 1e12, 3) + ' ps';
  if (x < 1e-6) return trim(x * 1e9, 3) + ' ns';
  if (x < 1e-3) return trim(x * 1e6, 3) + ' µs';
  if (x < 1) return trim(x * 1e3, 3) + ' ms';
  return trim(x, 3) + ' s';
};

function disposeDeep(obj) {
  obj.traverse((o) => {
    if (o.geometry && typeof o.geometry.dispose === 'function') o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) { if (m && typeof m.dispose === 'function') { try { m.dispose(); } catch { /* ignore */ } } }
    }
  });
}

function line(THREE, pts, color, opacity = 1) {
  const g = new THREE.BufferGeometry().setFromPoints(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
  const m = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
  return new THREE.Line(g, m);
}

function dashedLine(THREE, pts, color, opacity = 1, dash = 0.14, gap = 0.1) {
  const g = new THREE.BufferGeometry().setFromPoints(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
  const m = new THREE.LineDashedMaterial({ color, transparent: opacity < 1, opacity, dashSize: dash, gapSize: gap });
  const l = new THREE.Line(g, m);
  l.computeLineDistances();
  return l;
}

function arrow(THREE, origin, dir, length, color, headLength, headWidth = headLength * 0.62) {
  const o = new THREE.Vector3(origin[0], origin[1], origin[2]);
  const dv = new THREE.Vector3(dir[0], dir[1], dir[2]);
  if (dv.lengthSq() < 1e-18) return null;
  dv.normalize();
  return new THREE.ArrowHelper(dv, o, length, color, Math.min(headLength, length * 0.7), headWidth);
}

function solidMat(THREE, color, opacity = 1, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: extra.roughness ?? 0.55, metalness: extra.metalness ?? 0.08,
    transparent: opacity < 1, opacity, side: extra.side ?? THREE.FrontSide,
    depthWrite: extra.depthWrite ?? opacity >= 1,
  });
}

function ringMesh(THREE, radius, z, tube, color, opacity = 1, segs = 72) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, segs),
    solidMat(THREE, color, opacity, { roughness: 0.45, metalness: 0.12 }),
  );
  m.position.z = z;
  return m;
}

function wireLines(THREE, geometry, color, opacity = 0.32) {
  return new THREE.LineSegments(
    new THREE.WireframeGeometry(geometry),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

function addLights(THREE, scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4.5, -5.5, 7.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xfff1dd, 0.85);
  fill.position.set(-6, 4, 2);
  scene.add(fill);
}

function fibDirs(n) {
  const out = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const a = i * ga;
    out.push([Math.cos(a) * r, Math.sin(a) * r, z]);
  }
  return out;
}

// ---------- stokes: oriented disk, boundary in the right-hand sense, curl ----------
function buildStokes(THREE, scene) {
  const Z0 = 1, L = 2.6;
  const statics = new THREE.Group();
  statics.add(line(THREE, [[-L, 0, 0], [L, 0, 0]], COL3.pale, 0.55));
  statics.add(line(THREE, [[0, -L, 0], [0, L, 0]], COL3.pale, 0.55));
  statics.add(line(THREE, [[0, 0, -1.5], [0, 0, L + 0.3]], COL3.pale, 0.55));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const R = Number.isFinite(d.R) ? d.R : 1;
    const g = new THREE.Group();

    // flat disk S at z = Z0, translucent blue, with a thin rim
    const disk = new THREE.Mesh(
      new THREE.CircleGeometry(R, 72),
      solidMat(THREE, COL3.blue, 0.16, { side: THREE.DoubleSide, roughness: 0.8, depthWrite: false }),
    );
    disk.position.z = Z0;
    g.add(disk);
    const rimPts = [];
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; rimPts.push([R * Math.cos(a), R * Math.sin(a), Z0]); }
    rimPts.push(rimPts[0]);
    g.add(line(THREE, rimPts, COL3.blue, 0.55));

    // boundary loop C as a thicker orange ring (lit)
    g.add(ringMesh(THREE, R, Z0, 0.034, COL3.boundary, 1, 120));

    // Boundary arrows follow the right-hand sense about n̂ (orientation), never
    // the sign of the circulation.
    const orient = d.orientation === -1 ? -1 : 1;
    for (let k = 0; k < 4; k++) {
      const a0 = k * (Math.PI / 2) + 0.35;
      const origin = [R * Math.cos(a0), R * Math.sin(a0), Z0];
      const dir = [orient * -Math.sin(a0), orient * Math.cos(a0), 0];
      const ar = arrow(THREE, origin, dir, 0.48, COL3.boundaryDark, 0.24, 0.2);
      if (ar) g.add(ar);
    }

    // small curl arrows sampled on the disk (green)
    const samples = Array.isArray(d.curlSamples) ? d.curlSamples : [];
    for (const s of samples) {
      const v = s && s.v;
      const mag = v ? Math.hypot(v[0], v[1], v[2]) : 0;
      if (!(mag > 1e-9)) continue;
      const len = Math.min(0.9, Math.max(0.2, 0.24 * mag));
      const ar = arrow(THREE, s.p, [v[0] / mag, v[1] / mag, v[2] / mag], len, COL3.curl, Math.min(0.22, len * 0.45), 0.15);
      if (ar) g.add(ar);
    }

    // oriented normal n̂ at the disk centre
    const nSign = d.normalSign === -1 ? -1 : 1;
    const nrm = arrow(THREE, [0, 0, Z0], [0, 0, nSign], 1.08, COL3.normal, 0.34, 0.22);
    if (nrm) g.add(nrm);

    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    const M = d.M || {};
    const sense = d.orientation === -1 ? 'clockwise' : 'counter-clockwise';
    return '3-D pilot · ' + (M.label || 'F') + ' · R = ' + trim(d.R, 3) + ' m · n̂ = ' + (d.normalSign === -1 ? '−ẑ' : '+ẑ')
      + ' · boundary ' + sense + ' seen from +z · ∮ F·dl = ' + trim(d.circ, 4) + ' · ∬ (∇×F)·n̂ dA = ' + trim(d.flux, 4);
  }

  return { update, note };
}

// ---------- coax: neutral coaxial cable, Gaussian cylinder, field arrow ----------
function buildCoax(THREE, scene) {
  const K = 0.5;          // world units per cm
  const L = 2.6;          // drawn cable length (world units)
  const statics = new THREE.Group();
  statics.add(line(THREE, [[0, 0, -L * 0.7], [0, 0, L * 0.7]], COL3.pale, 0.55));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    // p.a, p.b, p.r are in cm.
    const a = (Number.isFinite(p.a) ? p.a : 1) * K;
    const b = (Number.isFinite(p.b) ? p.b : 3) * K;
    const r = (Number.isFinite(p.r) ? p.r : 1.5) * K;

    // charged core (radius a), lit translucent solid with end rims
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(a, a, L, 48, 1, false).rotateX(Math.PI / 2),
      solidMat(THREE, COL3.pos, 0.48, { roughness: 0.35, metalness: 0.12, depthWrite: false }),
    );
    g.add(core);
    g.add(ringMesh(THREE, a, -L / 2, 0.03, COL3.pos));
    g.add(ringMesh(THREE, a, L / 2, 0.03, COL3.pos));

    // outer neutral conductor: open shell at radius b with end rings
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(b, b, L, 72, 1, true).rotateX(Math.PI / 2),
      solidMat(THREE, COL3.neg, 0.2, { side: THREE.DoubleSide, roughness: 0.3, metalness: 0.25, depthWrite: false }),
    );
    g.add(shell);
    g.add(ringMesh(THREE, b, -L / 2, 0.038, COL3.neg));
    g.add(ringMesh(THREE, b, L / 2, 0.038, COL3.neg));
    // longitudinal seam lines on the shield make the cylinder read as 3-D
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const x = b * Math.cos(ang), y = b * Math.sin(ang);
      g.add(line(THREE, [[x, y, -L / 2], [x, y, L / 2]], COL3.neg, 0.22));
    }

    // Gaussian cylinder at radius r (violet wireframe: two rings + rulings)
    g.add(ringMesh(THREE, r, -L / 2, 0.022, COL3.normal, 0.95, 64));
    g.add(ringMesh(THREE, r, L / 2, 0.022, COL3.normal, 0.95, 64));
    const rulings = [];
    const N = 24;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2;
      const x = r * Math.cos(ang), y = r * Math.sin(ang);
      rulings.push(x, y, -L / 2, x, y, L / 2);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(rulings, 3));
    g.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: COL3.normal, transparent: true, opacity: 0.62 })));

    // radial E arrow at the Gaussian radius (hidden outside the shield and on it)
    if (!d.onOuter && d.Emag > 0) {
      const len = 0.36 + 1.15 * (d.Emag / (d.Emag + 1400));
      const ar = arrow(THREE, [r, 0, 0], [1, 0, 0], len, COL3.field, 0.32, 0.22);
      if (ar) g.add(ar);
    }
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    const field = d.onOuter ? '|E| undefined on the shield (jump)' : '|E| = ' + trim(d.Emag, 2) + ' V/m';
    return '3-D pilot · a = ' + trim(p.a, 3) + ' cm · b = ' + trim(p.b, 3) + ' cm · Gaussian r = ' + trim(p.r, 3) + ' cm · '
      + (d.region || '') + ' · ' + field;
  }

  return { update, note };
}

// ---------- flux: uniform field through a tilted oriented rectangle ----------
function buildFlux(THREE, scene) {
  const K = 1.02;
  const statics = new THREE.Group();
  statics.add(line(THREE, [[-2.9, 0, 0], [2.9, 0, 0]], COL3.pale, 0.35));
  statics.add(line(THREE, [[0, -2.4, 0], [0, 2.4, 0]], COL3.pale, 0.25));
  statics.add(line(THREE, [[0, 0, -2.4], [0, 0, 2.4]], COL3.pale, 0.25));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    // Parallel field arrows along +x on a 3x3 grid in the yz-plane.
    const pos = [-1.25, 0, 1.25];
    for (const yy of pos) {
      for (const zz of pos) {
        const through = Math.abs(yy) < 1e-9 && Math.abs(zz) < 1e-9;
        const ar = arrow(THREE, [-2.1, yy, zz], [1, 0, 0], 4.2, COL3.blue, 0.32, 0.18);
        if (ar) {
          if (!through) {
            ar.line.material.transparent = true; ar.line.material.opacity = 0.42;
            ar.cone.material.transparent = true; ar.cone.material.opacity = 0.55;
          }
          g.add(ar);
        }
      }
    }
    const corners = (Array.isArray(d.corners) ? d.corners : []).map((v) => [v[0] * K, v[1] * K, v[2] * K]);
    if (corners.length === 4) {
      const posArr = new Float32Array([
        ...corners[0], ...corners[1], ...corners[2],
        ...corners[0], ...corners[2], ...corners[3],
      ]);
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      fg.computeVertexNormals();
      const face = new THREE.Mesh(fg, solidMat(THREE, COL3.boundary, 0.3, {
        side: THREE.DoubleSide, roughness: 0.7, depthWrite: false,
      }));
      g.add(face);
      for (let i = 0; i < 4; i++) {
        g.add(line(THREE, [corners[i], corners[(i + 1) % 4]], COL3.boundaryDark, 0.95));
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), solidMat(THREE, COL3.boundaryDark, 1));
        knob.position.set(corners[i][0], corners[i][1], corners[i][2]);
        g.add(knob);
      }
    }
    // orientation normal and +x reference for the angle
    const n = Array.isArray(d.n) ? d.n : [1, 0, 0];
    g.add(line(THREE, [[0, 0, 0], [1.75, 0, 0]], COL3.boundary, 0.65));
    const nrm = arrow(THREE, [0, 0, 0], n, 1.5, COL3.rose, 0.34, 0.22);
    if (nrm) g.add(nrm);
    // tilt arc from +x to the front normal in the xz-plane
    const th = Number.isFinite(d.th) ? d.th : 0;
    if (th > 1e-6) {
      const arc = [];
      for (let i = 0; i <= 16; i++) {
        const a = th * (i / 16);
        arc.push([0.62 * Math.cos(a), 0, -0.62 * Math.sin(a)]);
      }
      g.add(line(THREE, arc, COL3.rose, 0.7));
    }
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    return '3-D pilot · E = ' + trim(d.E0, 2) + ' N/C along +x · θ = ' + trim(d.theta, 1) + '° · n̂ = '
      + vecTxt(d.n || [1, 0, 0], 3) + ' · E·n̂ = ' + trim(d.En, 3) + ' N/C · Φ = ' + trim(d.flux, 3)
      + ' N·m²/C (' + d.sign + ')';
  }

  return { update, note };
}

// ---------- gauss: closed surface, sampled flux arrows, volume sample ----------
function gaussSamples(THREE, d) {
  const out = [];
  const F = d.V;
  if (typeof F !== 'function') return out;
  if (d.shape === 'sphere') {
    const dirs = fibDirs(18);
    for (const n of dirs) {
      const p = [n[0] * d.R, n[1] * d.R, n[2] * d.R];
      out.push({ p, n, F: F(p[0], p[1], p[2]) });
    }
  } else {
    const h = d.a / 2;
    const faces = [
      { n: [1, 0, 0], t1: [0, 1, 0], t2: [0, 0, 1] }, { n: [-1, 0, 0], t1: [0, 1, 0], t2: [0, 0, 1] },
      { n: [0, 1, 0], t1: [1, 0, 0], t2: [0, 0, 1] }, { n: [0, -1, 0], t1: [1, 0, 0], t2: [0, 0, 1] },
      { n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0] }, { n: [0, 0, -1], t1: [1, 0, 0], t2: [0, 1, 0] },
    ];
    const offs = [[0, 0], [0.42, 0.24], [-0.36, -0.42]];
    for (const f of faces) {
      for (const o of offs) {
        const p = [
          h * (f.n[0] + o[0] * f.t1[0] + o[1] * f.t2[0]),
          h * (f.n[1] + o[0] * f.t1[1] + o[1] * f.t2[1]),
          h * (f.n[2] + o[0] * f.t1[2] + o[1] * f.t2[2]),
        ];
        out.push({ p, n: f.n, F: F(p[0], p[1], p[2]) });
      }
    }
  }
  return out;
}

function buildGauss(THREE, scene) {
  const statics = new THREE.Group();
  const AX = 2.75;
  statics.add(line(THREE, [[-AX, 0, 0], [AX, 0, 0]], COL3.pale, 0.34));
  statics.add(line(THREE, [[0, -AX, 0], [0, AX, 0]], COL3.pale, 0.34));
  statics.add(line(THREE, [[0, 0, -AX], [0, 0, AX]], COL3.pale, 0.34));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    if (d.shape === 'sphere') {
      const sg = new THREE.SphereGeometry(d.R, 44, 28);
      g.add(new THREE.Mesh(sg, solidMat(THREE, COL3.blue, 0.13, {
        side: THREE.DoubleSide, roughness: 0.8, depthWrite: false,
      })));
      g.add(wireLines(THREE, new THREE.SphereGeometry(d.R, 12, 8), COL3.blue, 0.34));
    } else {
      const bg = new THREE.BoxGeometry(d.a, d.a, d.a);
      g.add(new THREE.Mesh(bg, solidMat(THREE, COL3.blue, 0.12, {
        side: THREE.DoubleSide, roughness: 0.8, depthWrite: false,
      })));
      const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(d.a, d.a, d.a));
      g.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: COL3.blue, transparent: true, opacity: 0.55 })));
    }
    const samples = gaussSamples(THREE, d);
    for (const s of samples) {
      const f = s.F;
      const mag = Math.hypot(f[0], f[1], f[2]);
      if (!(mag > 1e-9)) continue;
      const dot = f[0] * s.n[0] + f[1] * s.n[1] + f[2] * s.n[2];
      const col = dot > 0.04 ? COL3.rose : dot < -0.04 ? COL3.sky : COL3.muted;
      const len = 0.3 + Math.min(0.62, 0.34 * Math.log1p(mag));
      const ar = arrow(THREE, s.p, f, len, col, Math.min(0.22, len * 0.4), 0.14);
      if (ar) g.add(ar);
    }
    // divergence sample marker inside the region
    const sm = Array.isArray(d.sample) ? d.sample : [0, 0, 0];
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), solidMat(THREE, COL3.violet, 1, { roughness: 0.3 }));
    marker.position.set(sm[0], sm[1], sm[2]);
    g.add(marker);
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    const f = d.F || {};
    return '3-D pilot · ' + (f.short || 'field') + ' · ' + d.shapeLabel + ' ' + d.dims
      + ' · ∮ F·dA = ' + trim(d.flux, 4) + ' · ∭ ∇·F dV = ' + trim(d.volInt, 4)
      + ' · difference = ' + trim(d.diff, 6);
  }

  return { update, note };
}

// ---------- shells: spherical capacitor cutaway, radial field in the gap ----------
function buildShells(THREE, scene) {
  const K = 0.22; // world units per cm
  const statics = new THREE.Group();
  statics.add(line(THREE, [[0, 0, -2.3], [0, 0, 2.3]], COL3.pale, 0.4));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    const Ra = (Number.isFinite(p.a) ? p.a : 1) * K;
    const Rb = (Number.isFinite(p.b) ? p.b : 5) * K;

    // inner conducting sphere, +q (rose)
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(Ra, 40, 26),
      solidMat(THREE, COL3.pos, 0.62, { roughness: 0.34, metalness: 0.16, depthWrite: false }),
    );
    g.add(inner);
    g.add(wireLines(THREE, new THREE.SphereGeometry(Ra, 16, 10), COL3.pos, 0.36));

    // outer conducting shell, −q (blue), cut away by 90° so the gap is visible
    const cut = new THREE.SphereGeometry(Rb, 48, 28, 0, Math.PI * 1.5);
    const outer = new THREE.Mesh(cut, solidMat(THREE, COL3.neg, 0.16, {
      side: THREE.DoubleSide, roughness: 0.36, metalness: 0.2, depthWrite: false,
    }));
    outer.rotation.z = -0.75;
    g.add(outer);
    const cutWire = wireLines(THREE, new THREE.SphereGeometry(Rb, 14, 9, 0, Math.PI * 1.5), COL3.neg, 0.3);
    cutWire.rotation.z = -0.75;
    g.add(cutWire);

    // radial field arrows in the gap (orange)
    const gap = Math.max(0.05, Rb - Ra);
    const len = Math.max(0.22, Math.min(0.72, gap * 0.66));
    for (const dir of fibDirs(16)) {
      const r0 = Ra * 1.04 + gap * 0.14;
      const origin = [dir[0] * r0, dir[1] * r0, dir[2] * r0];
      const ar = arrow(THREE, origin, dir, len, COL3.field, Math.min(0.22, len * 0.42), 0.15);
      if (ar) g.add(ar);
    }
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    return '3-D pilot · spherical capacitor · a = ' + trim(p.a, 2) + ' cm (+q) · b = ' + trim(p.b, 2)
      + ' cm (−q) · C = ' + trim(d.Cp, 3) + ' pF · ΔV = ' + trim(d.dV, 3) + ' V · E(a) = ' + trim(d.Ea, 1) + ' V/m';
  }

  return { update, note };
}

// ---------- solenoid / toroid: windings, internal field, Amperian loop ----------
function tubeFromPoints(THREE, pts, radius, color, segments) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
  const geo = new THREE.TubeGeometry(curve, segments, radius, 6, false);
  return new THREE.Mesh(geo, solidMat(THREE, color, 1, { roughness: 0.38, metalness: 0.35 }));
}

function buildSolenoid(THREE, scene) {
  const Rc = 0.78, Lc = 3.1;
  const Rmid = 1.42, rt = 0.62;
  const statics = new THREE.Group();
  statics.add(line(THREE, [[0, 0, -Lc * 0.72], [0, 0, Lc * 0.72]], COL3.pale, 0.45));
  scene.add(statics);
  let dyn = null;

  function solenoidCoil(p) {
    const g = new THREE.Group();
    const turnsVis = Math.max(6, Math.min(26, Math.round(p.n / 40)));
    const pts = [];
    const steps = turnsVis * 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, ang = 2 * Math.PI * turnsVis * t;
      pts.push([Rc * Math.cos(ang), Rc * Math.sin(ang), -Lc / 2 + t * Lc]);
    }
    g.add(tubeFromPoints(THREE, pts, 0.044, COL3.copper, steps));
    // translucent interior + end rings
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(Rc * 0.9, Rc * 0.9, Lc * 0.94, 48, 1, true).rotateX(Math.PI / 2),
      solidMat(THREE, COL3.blue, 0.09, { side: THREE.DoubleSide, roughness: 0.8, depthWrite: false }),
    );
    g.add(core);
    g.add(ringMesh(THREE, Rc, -Lc / 2, 0.03, COL3.copper));
    g.add(ringMesh(THREE, Rc, Lc / 2, 0.03, COL3.copper));
    return g;
  }

  function toroidCoil(p) {
    const g = new THREE.Group();
    const turnsVis = Math.max(8, Math.min(28, Math.round(p.n / 36)));
    const pts = [];
    const steps = turnsVis * 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, phi = 2 * Math.PI * t, pol = 2 * Math.PI * turnsVis * t;
      const rr = Rmid + rt * Math.cos(pol);
      pts.push([rr * Math.cos(phi), rr * Math.sin(phi), rt * Math.sin(pol) * 0.9]);
    }
    g.add(tubeFromPoints(THREE, pts, 0.042, COL3.copper, steps));
    const torus = new THREE.TorusGeometry(Rmid, rt, 16, 64);
    g.add(new THREE.Mesh(torus, solidMat(THREE, COL3.blue, 0.07, { roughness: 0.8, depthWrite: false })));
    g.add(wireLines(THREE, new THREE.TorusGeometry(Rmid, rt, 8, 32), COL3.blue, 0.2));
    return g;
  }

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    if (d.mode === 'toroid') {
      g.add(toroidCoil(p));
      // Map the physical loop radius consistently onto the drawn torus
      // (hole 4-10 cm, core 10-20 cm, outside 20-24 cm).
      const Lr = d.inside
        ? Rmid + ((p.r - 15) / 5) * rt
        : d.rBelow
          ? 0.28 + ((Math.max(4, Math.min(10, p.r)) - 4) / 6) * (Rmid - rt - 0.28)
          : Rmid + rt + ((Math.max(20, Math.min(24, p.r)) - 20) / 4) * 0.3;
      // Amperian loop at the requested radius (orange ring)
      const loop = new THREE.Mesh(new THREE.TorusGeometry(Lr, 0.028, 8, 96), solidMat(THREE, COL3.boundary, 1));
      g.add(loop);
      if (d.inside) {
        // internal B follows +φ around the ring (blue arrows and a thin field ring)
        const fld = new THREE.Mesh(new THREE.TorusGeometry(Lr, 0.022, 8, 96), solidMat(THREE, COL3.blue, 0.9));
        g.add(fld);
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + 0.3;
          const ar = arrow(THREE, [Lr * Math.cos(a), Lr * Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], 0.46, COL3.blue, 0.22, 0.16);
          if (ar) g.add(ar);
        }
      }
    } else {
      g.add(solenoidCoil(p));
      // uniform internal field along +z
      for (const z of [-1.02, -0.34, 0.34, 1.02]) {
        const ar = arrow(THREE, [0, 0, z - 0.36], [0, 0, 1], 0.72, COL3.blue, 0.24, 0.17);
        if (ar) g.add(ar);
      }
      // rectangular Amperian loop in the xz-plane
      const x1 = -Rc * 0.55, x2 = Rc * 1.42;
      const half = Lc * 0.5 * Math.max(0.24, Math.min(0.78, p.r / 24));
      const loopPts = [[x1, 0, -half], [x2, 0, -half], [x2, 0, half], [x1, 0, half], [x1, 0, -half]];
      g.add(tubeFromPoints(THREE, loopPts, 0.026, COL3.boundary, 64));
      for (const z of [-half, half]) {
        const ar = arrow(THREE, [x2, 0, z - 0.18], [0, 0, 1], 0.36, COL3.boundaryDark, 0.17, 0.12);
        if (ar) g.add(ar);
      }
    }
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    if (d.mode === 'toroid') {
      return '3-D pilot · toroid · N = ' + trim(d.N, 0) + ' turns · I = ' + trim(p.I, 2) + ' A · loop r = ' + trim(p.r, 2)
        + ' cm · ' + (d.inside ? 'inside the core' : d.rBelow ? 'in the hole' : 'outside the core')
        + ' · B = ' + trim(d.B * 1000, 4) + ' mT';
    }
    return '3-D pilot · long solenoid · n = ' + trim(d.n, 0) + ' /m · I = ' + trim(p.I, 2) + ' A · B = ' + trim(d.B * 1000, 3)
      + ' mT · loop ℓ = ' + trim(p.r, 2) + ' cm encloses N = ' + trim(d.turns, 1) + ' turns';
  }

  return { update, note };
}

// ---------- minimal binary glTF loader for the Blender-authored cutaways ----------
// Stage 4: also reads TEXCOORD_0, pbrMetallicRoughness.baseColorTexture (PNG/JPEG
// embedded in the GLB buffer), emissive factors, and node TRS/matrix transforms
// (baked into each geometry, because toZUp() rotates geometry rather than nodes).
async function loadGlb(url, THREE) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('GLB load failed: ' + res.status);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
  let off = 12, json = null, bin = null;
  const dec = new TextDecoder();
  while (off + 8 <= dv.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    const chunk = buf.slice(off + 8, off + 8 + len);
    off += 8 + len;
    if (type === 0x4e4f534a) json = JSON.parse(dec.decode(chunk));
    else if (type === 0x004e4942) bin = chunk;
  }
  if (!json || !bin) throw new Error('GLB chunks missing');
  // Embedded textures: one Texture per glTF image source, decoded from its PNG
  // bufferView via an object URL (works offline; the URL is revoked on load).
  const texPromises = new Map();
  const textureFor = (info) => {
    if (!info || info.index === undefined) return Promise.resolve(null);
    const ti = (json.textures || [])[info.index];
    if (!ti || ti.source === undefined) return Promise.resolve(null);
    if (texPromises.has(ti.source)) return texPromises.get(ti.source);
    const promise = new Promise((resolve) => {
      const imgDef = (json.images || [])[ti.source];
      const bv = imgDef && imgDef.bufferView !== undefined ? json.bufferViews[imgDef.bufferView] : null;
      if (!bv) { resolve(null); return; }
      const bytes = new Uint8Array(bin, bv.byteOffset || 0, bv.byteLength);
      const blob = new Blob([bytes], { type: imgDef.mimeType || 'image/png' });
      const objUrl = URL.createObjectURL(blob);
      let settled = false;
      const finish = (tex) => {
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(objUrl); } catch { /* ignore */ }
        if (tex) {
          tex.flipY = false; // glTF UV origin is top-left
          if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
          const sampler = ti.sampler !== undefined ? (json.samplers || [])[ti.sampler] : null;
          if (sampler) {
            const wrap = (w) => (w === 33071 ? THREE.ClampToEdgeWrapping : w === 33648 ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping);
            tex.wrapS = wrap(sampler.wrapS ?? 10497);
            tex.wrapT = wrap(sampler.wrapT ?? 10497);
          }
          tex.needsUpdate = true;
          resolve(tex);
        } else resolve(null);
      };
      try {
        new THREE.TextureLoader().load(objUrl, finish, undefined, () => finish(null));
      } catch {
        try { URL.revokeObjectURL(objUrl); } catch { /* ignore */ }
        resolve(null);
      }
    });
    texPromises.set(ti.source, promise);
    return promise;
  };
  const resolvedTex = await Promise.all((json.materials || []).map((md) =>
    md.pbrMetallicRoughness && md.pbrMetallicRoughness.baseColorTexture
      ? textureFor(md.pbrMetallicRoughness.baseColorTexture) : Promise.resolve(null)));
  const nodeMatrix = (node) => {
    if (node.matrix && node.matrix.length === 16) return new THREE.Matrix4().fromArray(node.matrix);
    if (!node.translation && !node.rotation && !node.scale) return null;
    return new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(node.translation || [0, 0, 0]),
      new THREE.Quaternion().fromArray(node.rotation || [0, 0, 0, 1]),
      new THREE.Vector3().fromArray(node.scale || [1, 1, 1]));
  };
  const readVec = (idx, comps) => {
    const acc = json.accessors[idx], bv = json.bufferViews[acc.bufferView];
    const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || 0;
    const out = new Float32Array(acc.count * comps);
    const fdv = new DataView(bin);
    for (let i = 0; i < acc.count; i++) {
      for (let c = 0; c < comps; c++) out[i * comps + c] = fdv.getFloat32(base + i * (stride || comps * 4) + c * 4, true);
    }
    return out;
  };
  const readIndex = (idx) => {
    const acc = json.accessors[idx], bv = json.bufferViews[acc.bufferView];
    const base = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const stride = bv.byteStride || 0;
    const size = acc.componentType === 5125 ? 4 : acc.componentType === 5123 ? 2 : 1;
    const out = new Uint32Array(acc.count);
    const fdv = new DataView(bin);
    for (let i = 0; i < acc.count; i++) {
      const p = base + i * (stride || size);
      out[i] = size === 4 ? fdv.getUint32(p, true) : size === 2 ? fdv.getUint16(p, true) : fdv.getUint8(p);
    }
    return out;
  };
  const root = new THREE.Group();
  root.name = json.asset && json.asset.generator ? 'blender-cutaway' : 'cutaway';
  for (const node of json.nodes || []) {
    const meshDef = node.mesh !== undefined ? json.meshes[node.mesh] : null;
    if (!meshDef) continue;
    const xf = nodeMatrix(node);
    for (const prim of meshDef.primitives || []) {
      if (prim.attributes.POSITION === undefined) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(readVec(prim.attributes.POSITION, 3), 3));
      if (prim.attributes.NORMAL !== undefined) geo.setAttribute('normal', new THREE.BufferAttribute(readVec(prim.attributes.NORMAL, 3), 3));
      else geo.computeVertexNormals();
      if (prim.attributes.TEXCOORD_0 !== undefined) geo.setAttribute('uv', new THREE.BufferAttribute(readVec(prim.attributes.TEXCOORD_0, 2), 2));
      if (prim.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(readIndex(prim.indices), 1));
      if (xf) geo.applyMatrix4(xf);
      const md = prim.material !== undefined ? (json.materials[prim.material] || {}) : {};
      const pbr = md.pbrMetallicRoughness || {};
      const cf = pbr.baseColorFactor || [0.8, 0.8, 0.8, 1];
      const opacity = cf.length > 3 ? cf[3] : 1;
      const tex = prim.material !== undefined ? resolvedTex[prim.material] : null;
      const em = md.emissiveFactor || [0, 0, 0];
      const emStrength = md.extensions && md.extensions.KHR_materials_emissive_strength
        ? Number(md.extensions.KHR_materials_emissive_strength.emissiveStrength) || 1 : 1;
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(cf[0], cf[1], cf[2]),
        roughness: pbr.roughnessFactor ?? 0.55, metalness: pbr.metallicFactor ?? 0.05,
        map: tex || null,
        emissive: new THREE.Color(em[0] || 0, em[1] || 0, em[2] || 0), emissiveIntensity: emStrength,
        transparent: opacity < 0.999 || md.alphaMode === 'BLEND', opacity,
        side: nd(md) ? THREE.DoubleSide : THREE.FrontSide,
        depthWrite: opacity > 0.55,
      });
      if (tex) mat.color.setRGB(1, 1, 1); // textured materials carry their colour in the map
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = node.name || meshDef.name || '';
      root.add(mesh);
    }
  }
  return root;
  function nd(md) { return md.doubleSided === true || md.alphaMode === 'BLEND'; }
}

// Blender authors in Z-up; glTF stores Y-up and this loader ignores node
// transforms, so rotate each geometry back to Z-up once and let the pilot move
// the named parts independently.
function toZUp(gltf) {
  gltf.rotation.set(0, 0, 0);
  gltf.traverse((o) => {
    if (o.isMesh && o.geometry) {
      o.geometry.rotateX(Math.PI / 2);
      o.geometry.computeBoundingSphere();
    }
  });
  return gltf;
}
function findPart(gltf, name) {
  let hit = null;
  gltf.traverse((o) => { if (!hit && o.isMesh && o.name === name) hit = o; });
  return hit;
}

// ---------- capacitor: Blender plates + live field arrows, charge beads ----------
function buildCapacitor(THREE, scene, gltf) {
  toZUp(gltf);
  scene.add(gltf);
  const posPlate = findPart(gltf, 'PlatePos');
  const negPlate = findPart(gltf, 'PlateNeg');

  // static reference grid on the mid-plane
  const plane = new THREE.Group();
  const gx = 1.55;
  for (let i = -3; i <= 3; i++) {
    const t = (i / 3) * gx;
    plane.add(line(THREE, [[-gx, t, 0], [gx, t, 0]], COL3.pale, 0.18));
    plane.add(line(THREE, [[t, -gx, 0], [t, gx, 0]], COL3.pale, 0.18));
  }
  scene.add(plane);

  const beadGeo = new THREE.SphereGeometry(1, 12, 8);
  const beadPos = solidMat(THREE, COL3.pos, 1, { roughness: 0.35, metalness: 0.1 });
  const beadNeg = solidMat(THREE, COL3.sky, 1, { roughness: 0.35, metalness: 0.1 });
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    const tD = clamp01((p.d - 0.2) / 4.8);
    const half = 0.20 + 0.34 * Math.pow(tD, 0.62);
    const side = 0.66 + 0.62 * Math.sqrt(clamp01((p.A - 10) / 190));
    if (posPlate) { posPlate.position.set(0, 0, half); posPlate.scale.set(side, side, 1); }
    if (negPlate) { negPlate.position.set(0, 0, -half); negPlate.scale.set(side, side, 1); }
    const inner = half - 0.055;
    const eRel = clamp01(Math.abs(d.E) / 100000);
    const alpha = 0.30 + 0.55 * Math.pow(eRel, 0.45);
    const nA = 4, span = side * 1.32;
    for (let i = 0; i < nA; i++) for (let j = 0; j < nA; j++) {
      const x = -span / 2 + span * i / (nA - 1), y = -span / 2 + span * j / (nA - 1);
      const ar = arrow(THREE, [x, y, inner], [0, 0, -1], inner * 2, COL3.field, 0.2, 0.15);
      if (ar) { ar.line.material.transparent = true; ar.line.material.opacity = alpha; ar.cone.material.transparent = true; ar.cone.material.opacity = alpha; g.add(ar); }
    }
    const qScale = 0.036 + 0.05 * Math.pow(clamp01(Math.abs(d.Qn) / 17.71), 0.36);
    const nQ = 4, qSpan = side * 1.44;
    for (let i = 0; i < nQ; i++) for (let j = 0; j < nQ; j++) {
      const x = -qSpan / 2 + qSpan * i / (nQ - 1), y = -qSpan / 2 + qSpan * j / (nQ - 1);
      const bp = new THREE.Mesh(beadGeo, beadPos); bp.position.set(x, y, half + 0.075); bp.scale.setScalar(qScale); g.add(bp);
      const bn = new THREE.Mesh(beadGeo, beadNeg); bn.position.set(x, y, -half - 0.075); bn.scale.setScalar(qScale); g.add(bn);
    }
    scene.add(g);
    dyn = g;
  }
  function note(p, d) {
    return '3-D pilot · parallel plates, +Q at the top and −Q below · d = ' + trim(p.d, 3) + ' mm · A = ' + trim(p.A, 4)
      + ' cm² · E = V/d = ' + trim(d.E / 1000, 4) + ' kV/m · Q = CV = ' + trim(d.Qn, 4) + ' nC · U = ' + trim(d.Un, 4) + ' nJ';
  }
  return { update, note };
}

// ---------- cyclotron: Blender dees + live helix (circle when α = 90°) ----------
function buildCyclotron(THREE, scene, gltf) {
  toZUp(gltf);
  scene.add(gltf);
  const statics = new THREE.Group();
  statics.add(dashedLine(THREE, [[0, 0, -2.6], [0, 0, 2.6]], COL3.blue, 0.5, 0.14, 0.1));
  scene.add(statics);
  const sphereGeo = new THREE.SphereGeometry(1, 20, 14);
  let dyn = null, fieldDyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    if (fieldDyn) { scene.remove(fieldDyn); disposeDeep(fieldDyn); fieldDyn = null; }
    const g = new THREE.Group();
    const fg = new THREE.Group();
    const c = d.c, R = Number.isFinite(c.R) ? c.R : 0;
    const a = d.a;
    const straight = Math.abs(Math.sin(a)) < 1e-9 || !(R > 0);
    const circle = Math.abs(Math.cos(a)) < 1e-9 || !(c.pitch > 0);
    const sense = (d.q * p.B) > 0 ? 1 : -1;
    // Schematic path: radius and axial extent are each fitted to the stage, so
    // the circle, helix and straight-line limits all read at a glance.
    const turns = 2.35;
    const r = 1.35, LIFT = 0.26; // ride just above the dee plates so a circle is never hidden
    const pz = (!circle && R > 0) ? Math.min(2.35, turns * (c.pitch / R) * r) : 0;
    const N = 240;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      if (straight) { pts.push(new THREE.Vector3(0, 0, LIFT - 1.35 + 2.7 * t)); continue; }
      const phi = -sense * turns * Math.PI * 2 * t;
      pts.push(new THREE.Vector3(r * Math.cos(phi), r * Math.sin(phi), LIFT + (t - 0.5) * pz));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.042, 8, false), solidMat(THREE, 0x0e7490, 1, { roughness: 0.35, metalness: 0.25 }));
    g.add(tube);
    if (!straight && r > 0.05) {
      const zBase = LIFT + (circle ? 0 : -0.5 * pz);
      const gyro = ringMesh(THREE, r, zBase, 0.018, COL3.sky, 0.55, 96);
      g.add(gyro);
    }
    const start = straight ? new THREE.Vector3(0, 0, LIFT - 1.35) : new THREE.Vector3(r, 0, LIFT + (circle ? 0 : -0.5 * pz));
    const ball = new THREE.Mesh(sphereGeo, solidMat(THREE, COL3.rose, 1, { roughness: 0.3, metalness: 0.15 }));
    ball.position.copy(start); ball.scale.setScalar(0.13); g.add(ball);
    const vdir = straight ? [0, 0, Math.sign(Math.cos(a)) || 1] : [0, sense, circle ? 0 : Math.cos(a)];
    const va = arrow(THREE, start.toArray(), vdir, 0.85, COL3.emerald, 0.26, 0.17); if (va) g.add(va);
    const fdir = straight ? [0, 0, 0] : [-1, 0, 0];
    if (!straight) { const fa = arrow(THREE, start.toArray(), fdir, 0.62, COL3.field, 0.22, 0.15); if (fa) g.add(fa); }
    // B field arrows on a ring of posts around the dees
    const bAlpha = 0.25 + 0.45 * clamp01(p.B / 2);
    for (let k = 0; k < 6; k++) {
      const ang = k * Math.PI / 3 + 0.3;
      const bx = Math.cos(ang) * 2.55, by = Math.sin(ang) * 2.55;
      const bl = line(THREE, [[bx, by, -1.45], [bx, by, 1.45]], COL3.blue, bAlpha);
      fg.add(bl);
      const ba = arrow(THREE, [bx, by, 0.62], [0, 0, 1], 0.55, COL3.blue, 0.2, 0.14);
      if (ba) fg.add(ba);
    }
    const top = arrow(THREE, [0, 0, 1.55], [0, 0, 1], 0.75, COL3.blue, 0.24, 0.17); if (top) fg.add(top);
    scene.add(fg); fieldDyn = fg;
    scene.add(g); dyn = g;
  }
  function note(p, d) {
    const c = d.c, pt = d.pt || { label: 'particle' };
    const T = Number.isFinite(c.T) ? c.T : 0;
    return '3-D pilot · ' + pt.label + ' · B = ' + trim(p.B, 3) + ' T along +z · q = ' + trim(d.q / 1.602176634e-19, 2)
      + 'e · v = ' + trim(p.v, 3) + '×10⁶ m/s at α = ' + trim(p.alpha, 3) + '° · R = ' + lenFmt(c.R)
      + ' · T = ' + timeFmt(T) + ' · pitch = ' + lenFmt(c.pitch) + ' (path schematic)';
  }
  return { update, note };
}
function clamp01(x) { return Math.max(0, Math.min(1, x)); }

// ---------- atom: Blender nucleus + electron cloud, live displacement and dipole ----------
function buildAtom(THREE, scene, gltf) {
  toZUp(gltf);
  scene.add(gltf);
  const nucleus = findPart(gltf, 'Nucleus');
  const cloud = findPart(gltf, 'ElectronCloud');
  const cloudInner = findPart(gltf, 'ElectronCloudInner');
  const rings = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x0e7490, transparent: true, opacity: 0.34 });
  const ringGeo = new THREE.TorusGeometry(1, 0.008, 6, 72);
  const r1 = new THREE.Mesh(ringGeo, ringMat); rings.add(r1);
  const r2 = new THREE.Mesh(ringGeo, ringMat); r2.rotation.x = Math.PI / 2; rings.add(r2);
  const r3 = new THREE.Mesh(ringGeo, ringMat); r3.rotation.y = Math.PI / 2; rings.add(r3);
  scene.add(rings);
  const statics = new THREE.Group();
  const flo = line(THREE, [[-2.9, 0, -1.25], [2.9, 0, -1.25]], COL3.pale, 0.35);
  statics.add(flo);
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    const R = 0.62 + 0.58 * clamp01((p.Rpm - 30) / 60);
    const sep = clamp01(Math.abs(d.ratio) * 6000 / 0.55) * 0.55 * 2.1;
    const sgn = d.sgn || 0;
    const nx = sgn * sep * 0.55, cx = -sgn * sep * 0.45;
    if (nucleus) { nucleus.position.set(nx, 0, 0); nucleus.scale.setScalar(1 + 0.10 * clamp01((p.Rpm - 30) / 60)); }
    if (cloud) { cloud.position.set(cx, 0, 0); cloud.scale.setScalar(R / 1.15); }
    if (cloudInner) { cloudInner.position.set(cx, 0, 0); cloudInner.scale.setScalar(R / 1.15); }
    rings.position.set(cx, 0, 0);
    rings.scale.setScalar(R);
    // applied field: rows of arrows along ±x below the cloud
    if (!d.zeroE) {
      const eRel = clamp01(Math.abs(p.E) / 100);
      const len = 3.6, x0 = sgn > 0 ? -1.8 : 1.8;
      for (let k = 0; k < 5; k++) {
        const y = -1.65 + k * 0.825;
        const ar = arrow(THREE, [x0, y, -1.25], [sgn, 0, 0], len, COL3.field, 0.24, 0.16);
        if (ar) { ar.line.material.transparent = true; ar.line.material.opacity = 0.3 + 0.55 * eRel; ar.cone.material.transparent = true; ar.cone.material.opacity = 0.3 + 0.55 * eRel; g.add(ar); }
      }
    }
    // induced dipole p: from the negative cloud centre to the positive nucleus
    if (!d.zeroE && sep > 0.045) {
      const pa = arrow(THREE, [cx, 0, 0.02], [sgn, 0, 0], sep, COL3.normal, 0.2, 0.14);
      if (pa) { pa.line.material.transparent = true; pa.line.material.opacity = 0.85; pa.cone.material.transparent = true; pa.cone.material.opacity = 0.85; g.add(pa); }
    }
    scene.add(g); dyn = g;
  }
  function note(p, d) {
    return '3-D pilot · nucleus (+q) and electron cloud (−q) · E = ' + trim(p.E, 3) + ' MV/m · R = ' + trim(p.Rpm, 3)
      + ' pm · displacement d = ' + trim(d.dpm, 4) + ' pm (drawn magnified) · α = 4πε₀R³ = ' + trim(d.alpha * 1e41, 4)
      + '×10⁻⁴¹ C·m²/V · p = αE = ' + trim(d.pE, 4) + '×10⁻³³ C·m';
  }
  return { update, note };
}

// ---------- layers: Blender-authored coaxial cutaway, live radii + D/E arrows ----------
function buildLayers(THREE, scene, gltf) {
  const K = 0.2; // world units per mm
  const HALF = 1.55;
  const BASE = { core: [0, 0.32], vacuum: [0.32, 0.64], dielectric: [0.64, 0.92], shield: [0.92, 1.0] };
  gltf.rotation.x = Math.PI / 2; // glTF Y-up -> scene Z-up
  gltf.position.y = 0;
  scene.add(gltf);
  const meshes = [];
  gltf.traverse((o) => {
    if (!o.isMesh) return;
    const part = String(o.name || '').toLowerCase();
    if (!BASE[part]) return;
    o.userData.part = part;
    o.userData.basePos = Float32Array.from(o.geometry.attributes.position.array);
    meshes.push(o);
  });
  let dyn = null, lastRadiusKey = '';

  function remap(p) {
    const target = {
      core: [0, p.a * K], vacuum: [p.a * K, p.b * K],
      dielectric: [p.b * K, p.c * K], shield: [p.c * K, p.c * K + 0.05],
    };
    for (const m of meshes) {
      const part = m.userData.part, spec = target[part], base = BASE[part];
      const src = m.userData.basePos, pos = m.geometry.attributes.position;
      for (let i = 0; i < src.length; i += 3) {
        const x = src[i], y = src[i + 1], z = src[i + 2];
        const r = Math.hypot(x, z);
        const t = Math.max(0, Math.min(1, (r - base[0]) / (base[1] - base[0])));
        const rn = spec[0] + t * (spec[1] - spec[0]);
        const f = r > 1e-7 ? rn / r : 0;
        pos.setXYZ(i / 3, x * f, y, z * f);
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
    }
  }

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const rk = JSON.stringify([p.a, p.b, p.c]);
    if (rk !== lastRadiusKey || meshes.some((m) => !m.userData.remapped)) {
      remap(p);
      lastRadiusKey = rk;
      for (const m of meshes) m.userData.remapped = true;
    }
    const g = new THREE.Group();
    const rW = p.r * K;
    // probe cylinder: rings at both ends plus longitudinal rulings (violet)
    for (const z of [-HALF, HALF]) g.add(ringMesh(THREE, rW, z, 0.02, COL3.violet, 0.95, 64));
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const x = rW * Math.cos(ang), y = rW * Math.sin(ang);
      g.add(line(THREE, [[x, y, -HALF], [x, y, HALF]], COL3.violet, 0.45));
    }
    // D and E arrows on the +x radial line (E is shorter inside the dielectric)
    const inConductor = d.region === 'copper' || d.region === 'outside';
    if (!inConductor) {
      const dLen = 0.34 + Math.min(0.55, 0.5 * Math.min(1, Math.abs(d.Dmu) / 0.2));
      const eLen = 0.34 + Math.min(0.55, 0.5 * Math.min(1, Math.abs(d.Ekv) / 3));
      const arD = arrow(THREE, [rW, 0.06, 0], [1, 0, 0], dLen, COL3.blue, 0.24, 0.17);
      if (arD) g.add(arD);
      const arE = arrow(THREE, [rW, -0.06, 0], [1, 0, 0], eLen, COL3.field, 0.24, 0.17);
      if (arE) g.add(arE);
    }
    // boundary rims at the +z face
    const rims = [[p.a * K, COL3.rose], [p.b * K, COL3.pale], [p.c * K, COL3.neg]];
    for (const rm of rims) g.add(ringMesh(THREE, rm[0], HALF + 0.012, 0.018, rm[1], 1, 64));
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    return '3-D pilot · layered coax · a = ' + trim(p.a, 2) + ' mm · b = ' + trim(p.b, 2) + ' mm · c = ' + trim(p.c, 2)
      + ' mm · εr = ' + trim(p.epsR, 2) + ' · probe r = ' + trim(p.r, 2) + ' mm (' + d.region + ') · D = '
      + trim(d.Dmu, 4) + ' µC/m² · E = ' + trim(d.Ekv, 3) + ' kV/m · C/ℓ = ' + trim(d.Clp, 3) + ' pF/m';
  }

  return { update, note };
}

// ---------- cross: right-hand rule and parallelogram ----------
function buildCross(THREE, scene) {
  const K = 0.62, AX = 3.8 * K;
  const statics = new THREE.Group();
  statics.add(line(THREE, [[-AX, 0, 0], [AX, 0, 0]], COL3.pale, 0.48));
  statics.add(line(THREE, [[0, -AX, 0], [0, AX, 0]], COL3.pale, 0.48));
  statics.add(line(THREE, [[0, 0, -AX], [0, 0, AX]], COL3.pale, 0.48));
  scene.add(statics);
  let dyn = null;

  function update(p, d) {
    if (dyn) { scene.remove(dyn); disposeDeep(dyn); dyn = null; }
    const g = new THREE.Group();
    const a = d.a.map((x) => x * K), b = d.b.map((x) => x * K), c = d.c.map((x) => x * K);
    if (!d.aZero && !d.bZero) {
      const A = a, B = b, AB = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      const posArr = new Float32Array([0, 0, 0, ...A, ...AB, 0, 0, 0, ...AB, ...B]);
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      pg.computeVertexNormals();
      g.add(new THREE.Mesh(pg, solidMat(THREE, COL3.boundary, 0.24, {
        side: THREE.DoubleSide, roughness: 0.75, depthWrite: false,
      })));
      g.add(line(THREE, [[0, 0, 0, ], A, AB, B, [0, 0, 0]], COL3.boundary, 0.55));
    }
    if (!d.aZero) { const ar = arrow(THREE, [0, 0, 0], a, d.A * K, COL3.blue, 0.3, 0.2); if (ar) g.add(ar); }
    if (!d.bZero) { const ar = arrow(THREE, [0, 0, 0], b, d.B * K, COL3.emerald, 0.3, 0.2); if (ar) g.add(ar); }
    if (!d.cZero) { const ar = arrow(THREE, [0, 0, 0], c, d.CM * K, COL3.rose, 0.36, 0.23); if (ar) g.add(ar); }
    scene.add(g);
    dyn = g;
  }

  function note(p, d) {
    const angle = d.angleNA ? 'not defined (zero vector)' : trim(d.deg, 2) + '°';
    return '3-D pilot · a = ' + vecTxt(d.a, 2) + ' · b = ' + vecTxt(d.b, 2) + ' · a × b = ' + vecTxt(d.c, 2)
      + ' · |a × b| = ' + trim(d.CM, 3) + ' · angle(a, b) = ' + angle + ' · (a × b)·a = ' + trim(d.dotA, 3);
  }

  return { update, note };
}

const BUILDERS = {
  stokes: buildStokes, coax: buildCoax, flux: buildFlux, gauss: buildGauss,
  shells: buildShells, solenoid: buildSolenoid, layers: buildLayers, cross: buildCross,
  capacitor: buildCapacitor, cyclotron: buildCyclotron, atom: buildAtom,
};

// Blender-authored apparatus used by the three Stage 3 pilots (assets/models/).
const GLB_FOR = {
  layers: 'coax-layers.glb',
  capacitor: 'capacitor-plates.glb',
  cyclotron: 'cyclotron-dees.glb',
  atom: 'atom-dipole.glb',
};

const PRESETS = {
  stokes: { theta: -0.95, phi: 1.03, radius: 6.2, minR: 3.4, maxR: 14, target: [0, 0, 0.95] },
  coax: { theta: 0.72, phi: 1.02, radius: 7.4, minR: 4, maxR: 18, target: [0, 0, 0] },
  flux: { theta: -0.86, phi: 1.0, radius: 7.6, minR: 4.2, maxR: 18, target: [0, 0, 0] },
  gauss: { theta: -0.82, phi: 1.04, radius: 8.6, minR: 4.5, maxR: 20, target: [0, 0, 0] },
  shells: { theta: 0.82, phi: 1.03, radius: 6.6, minR: 3.6, maxR: 16, target: [0, 0, 0] },
  solenoid: { theta: 1.06, phi: 1.06, radius: 7.4, minR: 3.8, maxR: 18, target: [0, 0, 0] },
  layers: { theta: 0.72, phi: 1.04, radius: 6.8, minR: 3.6, maxR: 16, target: [0, 0, 0] },
  cross: { theta: -0.92, phi: 1.04, radius: 8.8, minR: 4.5, maxR: 20, target: [0, 0, 0] },
  capacitor: { theta: -0.78, phi: 1.08, radius: 7.0, minR: 4, maxR: 16, target: [0, 0, 0] },
  cyclotron: { theta: -0.86, phi: 0.92, radius: 8.0, minR: 4.5, maxR: 18, target: [0, 0, 0] },
  atom: { theta: -0.95, phi: 1.10, radius: 6.8, minR: 4, maxR: 16, target: [0, 0, 0.2] },
};

const KEYS = {
  stokes: (p) => [p.field, p.R, p.normal],
  coax: (p) => [p.rhoV, p.a, p.b, p.r],
  flux: (p) => [p.E0, p.L, p.theta, p.side],
  gauss: (p) => [p.field, p.shape, p.R, p.a, p.k],
  shells: (p) => [p.a, p.b, p.q],
  solenoid: (p) => [p.mode, p.n, p.I, p.r],
  layers: (p) => [p.a, p.b, p.c, p.r, p.epsR],
  cross: (p) => [p.ax, p.ay, p.az, p.bx, p.by, p.bz],
  capacitor: (p, d) => [p.A, p.d, p.V, d && d.Qn, d && d.E],
  cyclotron: (p, d) => [p.part, p.B, p.v, p.alpha, d && d.c && d.c.R, d && d.c && d.c.pitch],
  atom: (p, d) => [p.E, p.Rpm, d && d.ratio, d && d.dpm, d && d.pE],
};

/**
 * Mount (lazily) a 3-D pilot onto the overlay canvas.
 * @param {string} kind one of BUILDERS
 * @param {HTMLCanvasElement} canvas overlay canvas
 * @param {HTMLElement} noteEl live caption element
 * @param {() => {p: object, d: object}} getState reads current parameters + derived values
 * @param {() => number|object} getProfile current quality profile or DPR cap
 * @param {() => void} onFail runtime context-loss fallback
 */
export async function createPilot3d(kind, canvas, noteEl, getState, getProfile, onFail) {
  if (!BUILDERS[kind]) throw new Error('unknown pilot kind: ' + kind);
  const THREE = await import('../../vendor/three/three.module.min.js');
  // Accept either the full qualityProfile() or a bare DPR cap (older callers).
  const profile = () => {
    const v = getProfile ? getProfile() : null;
    if (v && typeof v === 'object') return v;
    const c = typeof v === 'number' ? v : 2;
    return { mode: 'auto', dprCap: c, pilotCap: c, antialias: c > 1.01, power: 'low-power', label: 'Auto' };
  };
  const cap = () => Math.max(0.5, Math.min(window.devicePixelRatio || 1, profile().pilotCap));
  const p0 = profile();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: p0.antialias !== false, alpha: false, powerPreference: p0.power || 'low-power' });
  renderer.setPixelRatio(cap());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAPER);
  addLights(THREE, scene);
  const camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 200);
  camera.up.set(0, 0, 1);

  let gltf = null;
  if (GLB_FOR[kind]) {
    const url = new URL('../../assets/models/' + GLB_FOR[kind], import.meta.url).href;
    gltf = await loadGlb(url, THREE);
  }
  const preset = PRESETS[kind];
  const orb = { ...preset };

  function place() {
    const r = orb.radius, ph = orb.phi, th = orb.theta;
    camera.position.set(
      orb.target[0] + r * Math.sin(ph) * Math.cos(th),
      orb.target[1] + r * Math.sin(ph) * Math.sin(th),
      orb.target[2] + r * Math.cos(ph),
    );
    camera.up.set(0, 0, 1);
    camera.lookAt(orb.target[0], orb.target[1], orb.target[2]);
  }

  const model = gltf ? BUILDERS[kind](THREE, scene, gltf) : BUILDERS[kind](THREE, scene);

  let disposed = false, failed = false, rafId = 0, lastKey = '', lastDpr = 0;

  function render(force) {
    if (disposed || failed) return;
    const st = getState() || {};
    const p = st.p || {}, d = st.d || {};
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w > 0 && h > 0) {
      const dpr = cap();
      const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh || lastDpr !== dpr) {
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); lastDpr = dpr;
      }
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    place();
    // Rebuild the dynamic group only when the physics state actually changed;
    // orbit drags and quality changes just re-render from the new camera/DPR.
    let key = '';
    try { key = JSON.stringify(KEYS[kind](p, d)); } catch { key = ''; }
    if (force || key !== lastKey) { model.update(p, d); lastKey = key; }
    if (noteEl) {
      const hint = 'Drag or use arrow keys to orbit · wheel or +/− to zoom · Home or double-click resets the view';
      noteEl.innerHTML = '<span class="sim-3d-hint">' + hint + '</span><span class="sim-3d-live">' + model.note(p, d) + '</span>';
    }
    const tRender = performance.now();
    try { renderer.render(scene, camera); } catch { /* transient render error: 2-D remains underneath */ }
    noteRenderCost(performance.now() - tRender);
  }
  function schedule() {
    if (disposed || failed || rafId) return;
    rafId = requestAnimationFrame(() => { rafId = 0; render(false); });
  }

  // ---------- orbit interaction (isolated from the 2-D wrap behind it) ----------
  const CLAMP = 0.2;
  const resetView = () => { Object.assign(orb, preset); render(false); };
  let dragId = null, px = 0, py = 0;
  const onDown = (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    dragId = ev.pointerId; px = ev.clientX; py = ev.clientY;
    try { canvas.setPointerCapture(dragId); } catch { /* ignore */ }
    canvas.classList.add('grabbing');
    try { canvas.focus({ preventScroll: true }); } catch { /* ignore */ }
    ev.preventDefault(); ev.stopPropagation();
  };
  const onMove = (ev) => {
    ev.stopPropagation();
    if (dragId === null || ev.pointerId !== dragId) return;
    const dx = ev.clientX - px, dy = ev.clientY - py;
    px = ev.clientX; py = ev.clientY;
    orb.theta -= dx * 0.009;
    orb.phi = Math.max(CLAMP, Math.min(Math.PI - CLAMP, orb.phi - dy * 0.009));
    schedule();
  };
  const onUp = (ev) => {
    if (dragId === null || ev.pointerId !== dragId) return;
    dragId = null; canvas.classList.remove('grabbing');
    try { canvas.releasePointerCapture(ev.pointerId); } catch { /* ignore */ }
    ev.stopPropagation();
  };
  const onWheel = (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    const f = Math.exp((ev.deltaY || 0) * 0.0012);
    orb.radius = Math.max(preset.minR, Math.min(preset.maxR, orb.radius * f));
    schedule();
  };
  const onDbl = (ev) => { ev.preventDefault(); ev.stopPropagation(); resetView(); };
  const onKey = (ev) => {
    let used = true;
    const stepA = 0.12, stepR = 1.12;
    if (ev.key === 'ArrowLeft') orb.theta -= stepA;
    else if (ev.key === 'ArrowRight') orb.theta += stepA;
    else if (ev.key === 'ArrowUp') orb.phi = Math.max(CLAMP, orb.phi - stepA);
    else if (ev.key === 'ArrowDown') orb.phi = Math.min(Math.PI - CLAMP, orb.phi + stepA);
    else if (ev.key === '+' || ev.key === '=') orb.radius = Math.max(preset.minR, orb.radius / stepR);
    else if (ev.key === '-' || ev.key === '_') orb.radius = Math.min(preset.maxR, orb.radius * stepR);
    else if (ev.key === 'Home' || ev.key === '0') { resetView(); ev.preventDefault(); ev.stopPropagation(); return; }
    else used = false;
    if (used) { ev.preventDefault(); schedule(); }
    ev.stopPropagation();
  };
  const onCtx = (ev) => ev.preventDefault();
  const onLost = (ev) => {
    ev.preventDefault();
    if (disposed || failed) return;
    failed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (typeof onFail === 'function') { try { onFail(); } catch { /* ignore */ } }
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('dblclick', onDbl);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('contextmenu', onCtx);
  canvas.addEventListener('webglcontextlost', onLost, false);

  render(true);

  return {
    resize() { render(false); },
    render(force) { render(!!force); },
    dispose() {
      if (disposed) return;
      disposed = true; failed = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDbl);
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('contextmenu', onCtx);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.classList.remove('grabbing');
      try { disposeDeep(scene); } catch { /* ignore */ }
      // Do not call forceContextLoss(): it permanently loses the context of this
      // canvas, so reopening the pilot on the same element would fail. dispose()
      // releases Three.js programs/buffers and the next WebGLRenderer reuses the
      // existing context.
      try { renderer.dispose(); } catch { /* ignore */ }
    },
  };
}
