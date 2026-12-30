// 1.7 Exploration - line integral and the fundamental theorem for gradients.
import { COL, bg, text, dot, arrow } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import { defineSim, ro, fnum, fvec, tag, mapper, axes2, v2, pt2, infoPanel, note } from './_shared.js';

const tiny = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0];
const leg = (a, b, n) => {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(lerp(a, b, i / n));
  return out;
};

/** Sampled polyline for the selected path: [A, ..., B] (loop: A ... B ... A). */
const buildPath = (A, B, Cc, mode) => {
  if (mode === 'loop') return leg(A, B, 20).concat(leg(B, A, 20).slice(1));
  if (mode === 'detour') return leg(A, Cc, 14).concat(leg(Cc, B, 14).slice(1));
  return leg(A, B, 20);
};

const derive = (p) => {
  const k = p.k;
  const A = [p.ax, p.ay, 0], B = [p.bx, p.by, 0], Cc = [p.bx, p.ay, 0];
  const F = (x, y) => [k * x, k * y, 0];
  const phi = (v) => 0.5 * k * (v[0] * v[0] + v[1] * v[1]);
  const phiA = phi(A), phiB = phi(B), dphi = phiB - phiA;
  const path = p.path === 'loop' || p.path === 'straight' ? p.path : 'detour';
  const pts = buildPath(A, B, Cc, path);
  const integral = tiny(C.lineIntegral(F, pts));
  const closed = path === 'loop';
  const expected = closed ? 0 : dphi;
  const diff = tiny(integral - expected);
  const ab = dist(A, B), ac = dist(A, Cc), cb = dist(Cc, B);
  const pathLen = path === 'detour' ? ac + cb : path === 'loop' ? 2 * ab : ab;
  const fA = F(A[0], A[1]);
  const magFA = Math.hypot(fA[0], fA[1]);
  return {
    k, A, B, C: Cc, F, phiA, phiB, dphi, path, pts, integral, closed, expected, diff, pathLen,
    fA, magFA, ab, ac, cb, same: ab < 1e-9, cAtA: ac < 1e-9, cAtB: cb < 1e-9,
  };
};

const strokePts = (ctx, px, color, width, dash, alpha) => {
  if (!px || px.length < 2) return;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px[0][0], px[0][1]);
  for (let i = 1; i < px.length; i++) ctx.lineTo(px[i][0], px[i][1]);
  ctx.stroke();
  ctx.restore();
};

const headAt = (ctx, x, y, ang, size, color) => {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.62, size * 0.64);
  ctx.lineTo(-size * 0.28, 0);
  ctx.lineTo(-size * 0.62, -size * 0.64);
  ctx.closePath(); ctx.fill();
  ctx.restore();
};

/** Arrowheads on a pixel polyline at the given fractions of its length. */
const headsOn = (ctx, px, fracs, size, color) => {
  if (!px || px.length < 2) return;
  const cum = [0];
  for (let i = 1; i < px.length; i++) cum.push(cum[i - 1] + Math.hypot(px[i][0] - px[i - 1][0], px[i][1] - px[i - 1][1]));
  const total = cum[cum.length - 1];
  if (!(total > 8)) return;
  for (let f = 0; f < fracs.length; f++) {
    const target = total * fracs[f];
    let i = 1;
    while (i < px.length - 1 && cum[i] < target) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = (target - cum[i - 1]) / seg;
    const x = px[i - 1][0] + (px[i][0] - px[i - 1][0]) * t;
    const y = px[i - 1][1] + (px[i][1] - px[i - 1][1]) * t;
    headAt(ctx, x, y, Math.atan2(px[i][1] - px[i - 1][1], px[i][0] - px[i - 1][0]), size, color);
  }
};

export default defineSim({
  id: 'sim1line', title: 'Line integral and the fundamental theorem for gradients', kicker: 'Exploration · §1.7',
  sub: 'The line integral of a field along a path adds up F · dl step by step. When the field is a gradient, F = ∇φ, the sum telescopes to φ(B) − φ(A): it is the same for every path between the endpoints, and it is zero around a closed loop.',
  hint: 'Drag B to reshape the path; change A, the strength k and the path type with the controls',
  drag: { x: 'bx', y: 'by' },
  params: [
    { key: 'path', type: 'seg', label: 'Path of integration', value: 'detour', options: [
      { value: 'detour', label: 'A to corner C to B (two legs)' },
      { value: 'straight', label: 'Straight line A to B' },
      { value: 'loop', label: 'Out and back A to B to A (closed loop)' },
    ] },
    { key: 'k', label: 'Field strength <span class="sym">k</span> (F = k(x, y, 0))', min: -2, max: 2, step: 0.25, value: 1, unit: '' },
    { key: 'ax', label: 'Start A: x', min: -3, max: 3, step: 0.5, value: -2, unit: 'm' },
    { key: 'ay', label: 'Start A: y', min: -3, max: 3, step: 0.5, value: -1, unit: 'm' },
    { key: 'bx', label: 'End B: x (drag)', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
    { key: 'by', label: 'End B: y (drag)', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
  ],
  legend: [
    { color: COL.e, label: 'Path of integration, with the direction of travel' },
    { color: COL.b, label: 'Start point A' },
    { color: COL.j, label: 'End point B (dragged)' },
    { color: COL.bSoft, label: 'Faint arrows: field F = k(x, y, 0)' },
    { color: COL.f, label: 'Dashed leg: return B → A of the closed loop' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, d } = S;
    bg(ctx, w, h, 0);
    const m = mapper(220, 240, 60);
    axes2(ctx, m, [-3.4, 3.4], [-3.4, 3.4], { step: 1 });

    // Faint field arrows on a 9 x 9 grid over [-3, 3] x [-3, 3].
    const kAbs = Math.abs(d.k);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 440, h); ctx.clip();
    if (kAbs > 1e-9) {
      const ref = kAbs * Math.hypot(3, 3);
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
          const gx = -3 + i * 0.75, gy = -3 + j * 0.75;
          const f = d.F(gx, gy), fm = Math.hypot(f[0], f[1]);
          if (fm < 1e-9) continue;
          const t = Math.min(1, fm / ref);
          const half = (7 + 15 * t) / (2 * m.sc);
          const ux = f[0] / fm, uy = f[1] / fm;
          v2(ctx, m, gx - ux * half, gy - uy * half, gx + ux * half, gy + uy * half, COL.bSoft, { width: 1.2, head: 4.5, alpha: 0.55 + 0.3 * t });
        }
      }
    }
    ctx.restore();

    // The path of integration.
    if (d.path === 'loop') {
      if (d.ab > 1e-9) {
        const a = [m.X(d.A[0]), m.Y(d.A[1])], b = [m.X(d.B[0]), m.Y(d.B[1])];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        const nx = (-dy / L) * 8, ny = (dx / L) * 8;
        const outPx = [a, b];
        const backPx = [[b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
        strokePts(ctx, outPx, 'rgba(249,115,22,.22)', 11);
        strokePts(ctx, outPx, COL.e, 3.4);
        headsOn(ctx, outPx, [0.32, 0.68], 9, COL.eDark);
        strokePts(ctx, backPx, COL.f, 2.6, [7, 5]);
        headsOn(ctx, backPx, [0.3, 0.7], 8.5, COL.f);
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        tag(ctx, 'out', mx - (nx / 8) * 14, my - (ny / 8) * 14, COL.eDark, { size: 10, align: 'center' });
        tag(ctx, 'back', mx + (nx / 8) * 16, my + (ny / 8) * 16, COL.f, { size: 10, align: 'center' });
      }
    } else {
      const legs = d.path === 'detour'
        ? [[d.A, d.C], [d.C, d.B]].filter((q) => dist(q[0], q[1]) > 1e-9)
        : [[d.A, d.B]].filter((q) => dist(q[0], q[1]) > 1e-9);
      for (let i = 0; i < legs.length; i++) {
        const px = [[m.X(legs[i][0][0]), m.Y(legs[i][0][1])], [m.X(legs[i][1][0]), m.Y(legs[i][1][1])]];
        strokePts(ctx, px, 'rgba(249,115,22,.22)', 11);
        strokePts(ctx, px, COL.e, 3.4);
        headsOn(ctx, px, legs.length > 1 ? [0.56] : [0.32, 0.68], 9, COL.eDark);
      }
    }

    // Corner C of the detour (only when it is distinct from A and B).
    if (d.path === 'detour' && !d.cAtA && !d.cAtB) {
      const cx = m.X(d.C[0]), cy = m.Y(d.C[1]);
      dot(ctx, cx, cy, 4, COL.a, { ring: '#ffffff', ringW: 1.8 });
      tag(ctx, 'C', cx + (d.C[0] > 2.3 ? -17 : 9), cy + (d.C[1] < -2.3 ? -13 : 14), COL.aDark, { size: 11.5 });
    }

    // Endpoints A and B.
    const off = (x, y) => [x > 2.2 ? -18 : 10, y > 2.2 ? -12 : y < -2.2 ? 15 : -11];
    const oa = off(d.A[0], d.A[1]), ob = off(d.B[0], d.B[1]);
    pt2(ctx, m, d.A[0], d.A[1], 'A', COL.b, { dx: oa[0], dy: oa[1], size: 12.5 });
    pt2(ctx, m, d.B[0], d.B[1], 'B', COL.j, { dx: ob[0], dy: ob[1], size: 12.5, ring: 9 });
    void text;

    // Headlines.
    tag(ctx, 'φ = ½ · (' + fnum(d.k, 3) + ') · (x² + y²),   F = ∇φ = (' + fnum(d.k, 3) + ') (x, y, 0)', 14, 18, COL.ink2, { size: 11.5 });
    if (d.same) {
      tag(ctx, 'A and B coincide: the path has zero length, so the integral is 0', 14, h - 14, COL.f, { size: 11.5 });
    } else if (d.closed) {
      tag(ctx, '∮ F · dl = ' + fnum(d.integral, 4) + '   (closed loop: out + back cancel)', 14, h - 14, COL.ink, { size: 11.5 });
    } else {
      tag(ctx, '∫ F · dl = ' + fnum(d.integral, 4) + '   =   φ(B) − φ(A) = ' + fnum(d.dphi, 4), 14, h - 14, COL.ink, { size: 11.5 });
    }

    const lines = [
      ['Path', d.closed ? 'Closed loop A → B → A' : d.path === 'detour' ? 'Detour A → C → B' : 'Straight A → B', COL.eDark],
      ['Endpoints A and B', fvec(d.A, 2) + ' → ' + fvec(d.B, 2), COL.ink2],
      ['Potential φ(A)', fnum(d.phiA, 4), COL.b],
      ['Potential φ(B)', fnum(d.phiB, 4), COL.j],
      ['φ(B) − φ(A)', fnum(d.dphi, 4), COL.a],
      ['Path length', fnum(d.pathLen, 4), COL.muted],
      ['F at A = k (aₓ, a_y, 0)', fvec(d.fA, 3), COL.f],
      ['|F| at A', fnum(d.magFA, 4), COL.f],
      ['Line integral ∫ F · dl', fnum(d.integral, 4), COL.eDark],
      [d.closed ? 'Expected value of the loop' : 'Expected φ(B) − φ(A)', fnum(d.expected, 4), COL.eDark],
      ['Integral − expected', fnum(d.diff, 4), Math.abs(d.diff) < 1e-9 ? COL.jDark : COL.f],
    ];
    infoPanel(ctx, 446, 22, 300, 'Line integral at a glance', lines, { h: 30 + lines.length * 19 + 8 });
    let y = 22 + 30 + lines.length * 19 + 8 + 22;
    if (d.same) {
      note(ctx, 'A and B are the same point: no path to integrate.', 446, y, { size: 10.5, color: COL.f });
      y += 20;
    } else if (d.path === 'detour') {
      note(ctx, 'Orange path: leg 1 along y = a_y, leg 2 along x = b_x.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 20;
      note(ctx, 'Corner C = (' + fnum(d.C[0], 3) + ', ' + fnum(d.C[1], 3) + ') joins the two legs.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 20;
    } else if (d.path === 'straight') {
      note(ctx, 'Orange line: straight path from A to B.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 20;
    } else {
      note(ctx, 'Orange: trip out A → B. Dashed red: return B → A.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 20;
    }
    note(ctx, 'Faint blue arrows: the field F = k(x, y, 0) on a grid.', 446, y, { size: 10.5, color: COL.muted });
    y += 22;
    note(ctx, 'F is a gradient, so the integral is path-independent:', 446, y, { size: 10.5, color: COL.ink2 });
    y += 18;
    note(ctx, 'it equals φ(B) − φ(A) = ' + fnum(d.dphi, 4) + ' on every path from A to B.', 446, y, { size: 10.5, color: COL.ink2 });
    y += 22;
    note(ctx, 'Negative k reverses F and flips the integral\'s sign.', 446, y, { size: 10.5, color: COL.muted });
    void arrow;
  },
  readouts(p, d) {
    const okDiff = Math.abs(d.diff) < 1e-9;
    return [
      ro('Line integral along the path', fnum(d.integral, 4), '', COL.eDark),
      ro('φ(B) − φ(A)', fnum(d.dphi, 4), '', COL.a),
      ro('Difference from expected value', fnum(d.diff, 4) + (okDiff ? '  ✓' : ''), '', okDiff ? COL.jDark : COL.f),
      ro('Potential at A, φ(A)', fnum(d.phiA, 4), '', COL.b),
      ro('Potential at B, φ(B)', fnum(d.phiB, 4), '', COL.j),
      ro('|F| at A', fnum(d.magFA, 4), '', COL.f),
      ro('Path length', fnum(d.pathLen, 4), '', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Potential and its gradient field', tex: '\\phi=\\tfrac{1}{2}k(x^2+y^2),\\quad \\mathbf{F}=\\nabla\\phi=k(x,y,0)' },
    { tag: 'Line integral along a path', tex: '\\int \\mathbf{F}\\cdot d\\mathbf{l}=\\int (F_x\\,dx+F_y\\,dy)' },
    { tag: 'Fundamental theorem for gradients', tex: '\\int_A^B (\\nabla\\phi)\\cdot d\\mathbf{l}=\\phi(B)-\\phi(A)' },
    { tag: 'Around a closed loop', tex: '\\oint (\\nabla\\phi)\\cdot d\\mathbf{l}=0' },
    { tag: 'Current numbers', tex: '\\phi(B)-\\phi(A)=' + fnum(d.phiB, 3) + '-(' + fnum(d.phiA, 3) + ')=' + fnum(d.dphi, 4) + ',\\ \\int=' + fnum(d.integral, 4) },
  ],
  presets: [
    { label: 'Detour A → C → B: k = 1, A = (−2, −1), B = (2, 2)', params: { path: 'detour', k: 1, ax: -2, ay: -1, bx: 2, by: 2 } },
    { label: 'Straight line A → B with the same endpoints', params: { path: 'straight', k: 1, ax: -2, ay: -1, bx: 2, by: 2 } },
    { label: 'Closed loop A → B → A: integral 0', params: { path: 'loop', k: 1, ax: -2, ay: -1, bx: 2, by: 2 } },
    { label: 'Reversed field k = −1 on the straight path: integral −1.5', params: { path: 'straight', k: -1, ax: -2, ay: -1, bx: 2, by: 2 } },
    { label: 'k = 2, A = (1, 0), B = (0, 2): integral 3', params: { path: 'straight', k: 2, ax: 1, ay: 0, bx: 0, by: 2 } },
  ],
  steps: [
    { title: 'The integral depends only on the endpoints', params: { path: 'detour', k: 1, ax: -2, ay: -1, bx: 2, by: 2 }, text: 'For \(\mathbf{F}=\nabla\phi\) with \(\phi=\tfrac{1}{2}k(x^2+y^2)\), the line integral from A to B depends only on the endpoints: \(\int_A^B\mathbf{F}\cdot d\mathbf{l}=\phi(B)-\phi(A)\). Here \(\phi(A)=\tfrac{1}{2}((-2)^2+(-1)^2)=2.5\) and \(\phi(B)=\tfrac{1}{2}(2^2+2^2)=4\), so the integral is \(4-2.5=1.5\). Drag B and the path reshapes, yet the integral always equals the change in \(\phi\).' },
    { title: 'The detour, one leg at a time', params: { path: 'detour', k: 1, ax: -2, ay: -1, bx: 2, by: 2 }, text: 'Follow the corner C = (2, -1). On the horizontal leg y = -1 from x = -2 to 2, \(\mathbf{F}\cdot d\mathbf{l}=kx\,dx\), so the integral is \(\tfrac{1}{2}k(2^2-(-2)^2)=0\). On the vertical leg x = 2 from y = -1 to 2, \(\mathbf{F}\cdot d\mathbf{l}=ky\,dy\), giving \(\tfrac{1}{2}k(2^2-(-1)^2)=1.5\). The legs add to 1.5, exactly \(\phi(B)-\phi(A)\).' },
    { title: 'The straight path gives the same value', params: { path: 'straight', k: 1, ax: -2, ay: -1, bx: 2, by: 2 }, text: 'Switch to the straight line from A to B. Along any path \(\mathbf{F}\cdot d\mathbf{l}=k(x\,dx+y\,dy)\) is the exact differential of \(\tfrac{1}{2}k(x^2+y^2)\). Summing gives \(\tfrac{1}{2}(2^2+2^2)-\tfrac{1}{2}((-2)^2+(-1)^2)=4-2.5=1.5\). The straight line is shorter than the detour, but the integral sees only the two endpoint values of \(\phi\).' },
    { title: 'A closed loop gives zero', params: { path: 'loop', k: 1, ax: -2, ay: -1, bx: 2, by: 2 }, text: 'Now walk A → B → A along the same line. The trip out contributes 1.5 and the return trip, traversed backwards, contributes -1.5. The sum cancels: \(\oint\mathbf{F}\cdot d\mathbf{l}=\phi(A)-\phi(A)=0\). A field that is a gradient is conservative, so no net work is done around any closed loop; the dashed return leg is what makes the total vanish.' },
    { title: 'k scales the field and reverses the sign', params: { path: 'straight', k: -1, ax: -2, ay: -1, bx: 2, by: 2 }, text: 'Set k = -1: the field becomes \(\mathbf{F}=-(x,y,0)\) and the potential changes sign. Now \(\phi(A)=-2.5\) and \(\phi(B)=-4\), so \(\phi(B)-\phi(A)=-4-(-2.5)=-1.5\) and the integral is -1.5. In general the result is proportional to k: for the default endpoints \(k=2\) doubles 1.5 to 3.0, and negative k reverses the direction of F as well as the sign of the integral.' },
  ],
});
