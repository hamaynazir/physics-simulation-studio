// 2.8 Exploration - an uncharged conducting sphere in a uniform field: induced surface charge.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, probe, charge, W, clamp, panel } from './_shared.js';

// --- Stage 3 "Scientific Atelier" canvas kit (layout only; no physics here) ---
const PAL = { paper0: '#fdfbf6', paper1: '#f3ecdf', panel: 'rgba(251,249,243,.96)', panelLine: '#d6ccb9', rule: '#e3dac9', ink: '#10231d', ink2: '#2c3d36', muted: '#58655e', brass: '#c39a5f', copper: '#a84528', teal: '#1c615a' };

function paper(ctx, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.paper0); g.addColorStop(1, PAL.paper1);
  ctx.save();
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W * 0.33, H * 0.58, 24, W * 0.33, H * 0.58, W * 0.74);
  r.addColorStop(0, 'rgba(255,255,255,.66)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(195,154,95,.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(14, 25); ctx.lineTo(14, 14); ctx.lineTo(25, 14); ctx.stroke();
  ctx.restore();
}

/** Warm-paper card with a soft shadow. */
function card(ctx, x, y, w, h, r = 8) {
  ctx.save();
  ctx.shadowColor = 'rgba(16,35,29,.20)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 9;
  panel(ctx, x, y, w, h, { fill: PAL.panel, stroke: 'transparent', r });
  ctx.restore();
  panel(ctx, x, y, w, h, { fill: 'transparent', stroke: PAL.panelLine, r });
}

/** Readout panel: brass marker, ink title, ruled rows of label + value. */
function ledger(ctx, x, y, w, title, lines, o = {}) {
  const lh = o.lh ?? 19, h = o.h ?? 36 + lines.length * lh;
  card(ctx, x, y, w, h);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(x + 13, y + 11, 3, 12); ctx.restore();
  text(ctx, title, x + 22, y + 18, { size: 11.4, weight: 800, color: PAL.ink });
  line(ctx, x + 12, y + 29.5, x + w - 12, y + 29.5, { color: PAL.rule, width: 1 });
  lines.forEach((ln, i) => {
    const yy = y + 42 + i * lh;
    if (Array.isArray(ln)) {
      text(ctx, ln[0], x + 13, yy, { size: 11.2, weight: 600, color: PAL.muted });
      text(ctx, ln[1], x + w - 13, yy, { size: 11.5, weight: 800, color: ln[2] ?? PAL.ink, align: 'right', bg: 'rgba(251,249,243,.96)', bgStroke: false });
    } else {
      text(ctx, ln, x + 13, yy, { size: 11.2, weight: 700, color: o.color ?? PAL.ink2 });
    }
  });
  return h;
}

/** One-line annotation on the paper with a warm backing. */
function tip(ctx, str, x, y, o = {}) {
  text(ctx, str, x, y, {
    size: o.size ?? 10.6, weight: o.weight ?? 600, color: o.color ?? PAL.ink2, align: o.align ?? 'left',
    bg: o.bg === null ? undefined : (o.bg ?? 'rgba(251,249,243,.93)'), bgStroke: false,
  });
}

/** Footer interaction hint with a brass tick. */
function footer(ctx, str, H) {
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(16, H - 20, 12, 2); ctx.restore();
  text(ctx, str, 34, H - 19, { size: 10.3, weight: 600, color: PAL.muted });
}

/** Small curve inset with an operating point (and optional marks). */
function curveInset(ctx, bx, by, bw, bh, spec) {
  const px = bx + 46, py = by + 33, pw = bw - 58, ph = bh - 33 - 23;
  card(ctx, bx, by, bw, bh);
  ctx.save(); ctx.fillStyle = PAL.brass; ctx.fillRect(bx + 12, by + 9, 3, 11); ctx.restore();
  text(ctx, spec.title, bx + 21, by + 15, { size: 10.4, weight: 800, color: PAL.ink });
  const N = 110, xs = [], ys = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= N; i++) {
    const xv = spec.xMin + (spec.xMax - spec.xMin) * i / N;
    const yv = spec.fn(xv); xs.push(xv); ys.push(yv);
    if (Number.isFinite(yv)) { lo = Math.min(lo, yv); hi = Math.max(hi, yv); }
  }
  if (!Number.isFinite(lo)) { lo = 0; hi = 1; }
  let y0 = spec.yMin ?? Math.min(0, lo), y1 = spec.yMax ?? Math.max(0, hi);
  if (spec.yMin == null) y0 = y0 < 0 ? y0 * 1.15 : 0;
  if (spec.yMax == null) y1 = y1 > 0 ? y1 * 1.15 : 0;
  if (y1 - y0 < 1e-30) y1 = y0 + 1;
  const X = (v) => px + ((v - spec.xMin) / (spec.xMax - spec.xMin || 1)) * pw;
  const Y = (v) => py + ph - ((v - y0) / (y1 - y0)) * ph;
  ctx.save(); ctx.fillStyle = '#fffdf8'; ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = PAL.rule; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) { const yy = Math.round(py + ph * i / 3) + .5; ctx.beginPath(); ctx.moveTo(px, yy); ctx.lineTo(px + pw, yy); ctx.stroke(); }
  ctx.strokeStyle = '#d3c8b4'; ctx.strokeRect(px + .5, py + .5, pw, ph);
  if (y0 < 0 && y1 > 0) { ctx.strokeStyle = '#b9ad98'; ctx.setLineDash([3, 3]); const yz = Math.round(Y(0)) + .5; ctx.beginPath(); ctx.moveTo(px, yz); ctx.lineTo(px + pw, yz); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
  ctx.strokeStyle = PAL.copper; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let started = false; ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i])) { started = false; continue; }
    const qx = X(xs[i]), qy = Y(clamp(ys[i], y0, y1));
    if (!started) { ctx.moveTo(qx, qy); started = true; } else ctx.lineTo(qx, qy);
  }
  ctx.stroke();
  ctx.restore();
  const marks = spec.marks ?? (Number.isFinite(spec.curX) ? [{ x: spec.curX }] : []);
  for (const m of marks) {
    if (!(m.x >= spec.xMin && m.x <= spec.xMax)) continue;
    const mx = X(m.x), mv = spec.fn(m.x), col = m.color ?? PAL.teal;
    line(ctx, mx, py, mx, py + ph, { color: col, width: 1.2, dash: [4, 3], alpha: 0.75 });
    if (Number.isFinite(mv)) dot(ctx, mx, Y(clamp(mv, y0, y1)), 4.4, col, { ring: '#fffdf8', ringW: 2 });
    if (m.label) text(ctx, m.label, clamp(mx, px + 10, px + pw - 10), py - 8, { size: 10, weight: 800, color: col, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
  }
  text(ctx, fnum(y1, 3), px - 5, py + 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(y0, 3), px - 5, py + ph - 1, { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  if (y0 < 0 && y1 > 0) text(ctx, '0', px - 5, Y(0), { size: 10, weight: 600, color: PAL.muted, align: 'right' });
  text(ctx, fnum(spec.xMin, 3), px, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
  text(ctx, fnum(spec.xMax, 3), px + pw, py + ph + 10, { size: 10, weight: 600, color: PAL.muted, align: 'center' });
}
// --- end canvas kit ---
const derive = (p) => {
  const E0 = p.E0 * 1000;                 // V/m
  const th = p.theta * Math.PI / 180;
  const raw = Math.cos(th);
  const cos = Math.abs(raw) < 1e-12 ? 0 : raw;
  const sigma = 3 * C2.EPS0 * E0 * cos;   // C/m^2
  const En = sigma / C2.EPS0;             // V/m, normal field just outside
  const sigmaMax = 3 * C2.EPS0 * E0;
  return { E0, th, cos, sigma, sigmaN: sigma * 1e9, En, sigmaMax, sigmaMaxN: sigmaMax * 1e9, EnK: En / 1000 };
};

/** y(px) of the field line that is at height y0 far from the sphere (streamline of a conducting sphere in a uniform field). */
function streamline(x, y0, R) {
  if (y0 <= 0) return 0;
  const g = (y) => { const r = Math.hypot(x, y); return y * y * (1 - (R * R * R) / (r * r * r)) - y0 * y0; };
  let lo = Math.sqrt(Math.max(0, R * R - x * x)) + 1e-4, hi = y0 + 3 * R + 2;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (g(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

export default defineSim({
  id: 'sim28conductor', title: 'A conductor in a uniform field: induced surface charge',
  kicker: 'Exploration · §2.8',
  sub: 'Put an uncharged conducting sphere in a uniform field E₀. Free electrons shift until the field inside is exactly zero and the whole sphere is at one potential. The induced surface charge is σ = 3ε₀E₀ cosθ, where θ is measured from the direction of E₀: positive on the side the field points toward, negative on the far side, zero around the equator θ = 90°. Just outside, the field is normal to the surface with E⊥ = σ/ε₀.',
  hint: 'Drag around the sphere: horizontal position sets the angle θ, vertical position sets the applied field E₀',
  params: [
    { key: 'E0', label: 'Applied field <span class="sym">E₀</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'kV/m' },
    { key: 'theta', label: 'Angle <span class="sym">θ</span> from the field direction', min: 0, max: 180, step: 2, value: 30, unit: '°' },
  ],
  drag: { x: 'theta', y: 'E0' },
  legend: [
    { color: COL.b, label: 'Field lines of E₀ + induced field' }, { color: COL.pos, label: 'Positive induced charge' }, { color: COL.neg, label: 'Negative induced charge' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 196, cy = 234, R = 90;
    // field lines (streamlines around the sphere): faint halo pass, then the crisp pass
    const y0s = [0.24, 0.52, 0.86, 1.3, 1.85];
    for (const pass of [{ w: 4.6, a: 0.10 }, { w: 1.7, a: 0.72 }]) {
      ctx.save(); ctx.strokeStyle = `rgba(37,99,235,${pass.a})`; ctx.lineWidth = pass.w;
      for (const y0f of y0s) for (const sign of [1, -1]) {
        ctx.beginPath(); let started = false;
        for (let qx = 6; qx <= 426; qx += 5) {
          const x = (qx - cx) / R;
          const y = sign * streamline(x, y0f, 1);
          const qy = cy + y * R;
          if (qy < 8 || qy > 452) { started = false; continue; }
          if (!started) { ctx.moveTo(qx, qy); started = true; } else ctx.lineTo(qx, qy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    // arrowheads: the applied field runs left to right, bending around the sphere
    for (const y0f of [0.52, 1.3]) for (const sign of [1, -1]) {
      const xR = 1.62, yA = sign * streamline(xR, y0f, 1), yB = sign * streamline(xR + 0.07, y0f, 1);
      arrow(ctx, cx + xR * R, cy + yA * R, cx + xR * R + 11, cy + yB * R, { color: COL.b, width: 1.9, head: 8 });
      const xL = -1.62, yC = sign * streamline(xL, y0f, 1), yD = sign * streamline(xL + 0.07, y0f, 1);
      arrow(ctx, cx + xL * R, cy + yC * R, cx + xL * R + 11, cy + yD * R, { color: COL.b, width: 1.9, head: 8 });
    }
    // the conducting sphere: cool gradient body
    ctx.save();
    const sg = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.38, 6, cx, cy, R);
    sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(.45, 'rgba(147,197,253,.42)'); sg.addColorStop(1, 'rgba(37,99,235,.24)');
    ctx.shadowColor = 'rgba(16,35,29,.20)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    ctx.restore();
    // induced surface charge: warm arc on the + side, cool arc on the − side
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(225,29,72,.42)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI * 0.36, Math.PI * 0.36); ctx.stroke();
    ctx.strokeStyle = 'rgba(2,132,199,.42)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 0.64, Math.PI * 1.36); ctx.stroke();
    ctx.restore();
    circle(ctx, cx, cy, R, { color: COL.b, width: 2.4, fill: 'rgba(0,0,0,0)' });
    // induced charges on the surface
    for (let k = 0; k < 24; k++) {
      const th = (k / 24) * TAU;
      const c = Math.cos(th);
      if (Math.abs(c) < 0.06) continue;
      const qx = cx + Math.cos(th) * (R - 12), qy = cy - Math.sin(th) * (R - 12);
      text(ctx, c > 0 ? '+' : '−', qx, qy + 4, { size: 9 + 5 * Math.abs(c), weight: 900, color: c > 0 ? COL.pos : COL.neg, align: 'center', alpha: 0.3 + 0.7 * Math.abs(c) });
    }
    // inside: E = 0 (the whole sphere is one potential)
    text(ctx, 'E = 0 inside', cx, cy + 14, { size: 11.6, weight: 800, color: COL.j, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    // applied field E₀ arrow above the scene
    arrow(ctx, 30, 38, 116, 38, { color: COL.b, width: 3, head: 10 });
    text(ctx, `E₀ = ${fnum(p.E0, 3)} kV/m (applied)`, 126, 42, { size: 11, weight: 800, color: COL.b, bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // probe at angle theta on the surface (theta measured from +x, counter-clockwise)
    const px = cx + Math.cos(d.th) * R, py = cy - Math.sin(d.th) * R;
    ctx.save(); ctx.strokeStyle = COL.a; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.setLineDash([]); ctx.beginPath(); ctx.arc(cx, cy, 36, 0, -d.th, d.th > 0); ctx.stroke(); ctx.restore();
    const radial = d.th >= 0.35;
    const tl = radial ? cx + Math.cos(d.th / 2) * 55 : cx + 55;
    const tly = radial ? cy - Math.sin(d.th / 2) * 55 + 4 : cy + 42;
    text(ctx, `θ = ${fnum(p.theta, 3)}°`, tl, tly, { size: 10.8, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.94)', bgStroke: false });
    // normal field arrow just outside the surface at the probe
    const nx = Math.cos(d.th), ny = -Math.sin(d.th);
    const sgn = d.En >= 0 ? 1 : -1;
    const fl = 10 + 46 * Math.min(1, Math.abs(d.En) / (3 * 20000));
    if (Math.abs(d.En) > 1e-9) {
      const tx = px + nx * (8 + fl * sgn), ty = py + ny * (8 + fl * sgn);
      arrow(ctx, px + nx * 8, py + ny * 8, tx, ty, { color: COL.e, width: 3.4, head: 11, glow: 5 });
      text(ctx, 'E⊥', tx + nx * 12, ty + ny * 12 - 4, { size: 11, weight: 800, color: COL.e, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    }
    probe(ctx, px, py, '', COL.a, 6);
    // near-zero floating-point residue at θ = 90° is shown as a clean 0
    const sigD = Math.abs(d.sigmaN) < 1e-6 ? 0 : d.sigmaN;
    const enD = Math.abs(d.EnK) < 1e-6 ? 0 : d.EnK;
    // local readout card under the sphere (left)
    card(ctx, 22, 366, 224, 60);
    text(ctx, `σ = ${fnum(sigD, 4)} nC/m²`, 36, 390, { size: 11.5, weight: 800, color: sigD > 0 ? COL.pos : sigD < 0 ? COL.neg : PAL.muted });
    text(ctx, `E⊥ just outside = ${fnum(enD, 4)} kV/m`, 36, 412, { size: 10.6, weight: 700, color: enD > 0 ? COL.e : PAL.muted });
    void H;
    // readout ledger
    const lines = [
      ['Induced surface charge σ(θ)', `${fnum(sigD, 4)} nC/m²`, sigD > 0 ? COL.pos : sigD < 0 ? COL.neg : PAL.muted],
      ['Field just outside E⊥ = σ/ε₀', `${fnum(enD, 4)} kV/m`, enD > 0 ? COL.e : PAL.muted],
      ['Field inside the conductor', '0', COL.j],
      ['Angle θ from the field direction', `${fnum(p.theta, 3)}°`, COL.a],
      ['Applied field E₀', `${fnum(p.E0, 3)} kV/m`, COL.b],
      ['Peak density at θ = 0°: 3ε₀E₀', `${fnum(d.sigmaMaxN, 4)} nC/m²`, COL.pos],
    ];
    const ledH = ledger(ctx, 438, 22, 306, 'Conducting sphere in a uniform field', lines);
    // short notes under the ledger
    const notes = [
      ['Inside: E = 0, so the sphere is an equipotential.', PAL.ink2],
      ['Outside, E meets the surface at a right angle: E⊥ = σ/ε₀.', PAL.ink2],
      ['σ = 3ε₀E₀cosθ: + on the side E₀ points toward.', PAL.ink2],
      ['At the equator θ = 90°: σ = 0 and E⊥ = 0.', COL.j],
      ['At θ = 0° the field is squeezed to 3E₀.', COL.e],
    ];
    notes.forEach((nt, i) => tip(ctx, nt[0], 438, 22 + ledH + 24 + i * 22, { color: nt[1] }));
    // inset: the cosine law of the induced density around the sphere
    curveInset(ctx, 464, 296, 280, 132, {
      title: 'σ(θ) = 3ε₀E₀ cosθ (nC/m²)', xMin: 0, xMax: 180,
      fn: (deg) => 3 * C2.EPS0 * (p.E0 * 1000) * Math.cos(deg * Math.PI / 180) * 1e9, curX: p.theta,
    });
    footer(ctx, 'Drag around the sphere: the probe slides to a new θ and the sign of σ shows which way the induced field points.', H);
    void charge; void line; void clamp; void bg; void note; void infoPanel;
  },
  readouts(p, d) {
    return [
      ro('Induced surface charge σ(θ)', fnum(d.sigmaN, 4), 'nC/m²', d.sigma >= 0 ? COL.pos : COL.neg),
      ro('Normal field just outside E⊥ = σ/ε₀', fnum(d.EnK, 4), 'kV/m', COL.e),
      ro('Field inside the conductor', '0', 'V/m', COL.j),
      ro('Angle θ from the field direction', fnum(p.theta, 3), '°', COL.a),
      ro('Applied field E₀', fnum(p.E0, 3), 'kV/m', COL.b),
      ro('Largest density, at θ = 0°: 3ε₀E₀', fnum(d.sigmaMaxN, 4), 'nC/m²', COL.pos),
    ];
  },
  equations: (p, d) => [
    { tag: 'Inside a conductor in electrostatic equilibrium', tex: String.raw`\vE_{\text{in}}=\mathbf{0}\qquad\Rightarrow\qquad V=\text{const}` },
    { tag: 'Boundary condition at the surface', tex: String.raw`E_{\perp}=\frac{\sigma}{\varepsilon_0},\qquad E_{\parallel}=0` },
    { tag: 'Induced density on a sphere in a uniform field', tex: String.raw`\sigma(\theta)=3\varepsilon_0E_0\cos\theta` },
    { tag: 'Largest density where the field is compressed', tex: String.raw`\sigma_{max}=3\varepsilon_0E_0=${fnum(d.sigmaMaxN, 4)}\ \text{nC/m}^2` },
    { tag: 'At the current angle', tex: String.raw`\sigma=${fnum(d.sigmaN, 4)}\ \text{nC/m}^2,\qquad E_{\perp}=${fnum(d.EnK, 4)}\ \text{kV/m}` },
  ],
  presets: [
    { label: 'Default: E₀ = 5 kV/m, θ = 30°', params: { E0: 5, theta: 30 } },
    { label: 'Facing the field: θ = 0°', params: { E0: 5, theta: 0 } },
    { label: 'Equator: θ = 90°', params: { E0: 5, theta: 90 } },
    { label: 'Far side: θ = 150°', params: { E0: 5, theta: 150 } },
    { label: 'Stronger applied field (E₀ = 20 kV/m, θ = 60°)', params: { E0: 20, theta: 60 } },
  ],
  steps: [
    { title: 'A conductor in equilibrium', params: { E0: 5, theta: 30 }, text: 'Switch on a uniform field \\(E_0=5\\) kV/m around an uncharged conducting sphere. Free charges inside move within about \\(10^{-16}\\) s and settle where their own field cancels \\(E_0\\) inside the metal: \\(E=0\\) in the interior. The sphere becomes an equipotential and the outside field lines bend so they meet the surface at right angles.' },
    { title: 'Induced charge follows cos θ', params: { E0: 5, theta: 30 }, text: 'The resulting surface density is \\(\\sigma=3\\varepsilon_0E_0\\cos\\theta\\), with \\(\\theta\\) measured from the direction of \\(E_0\\). At \\(\\theta=30^\\circ\\): \\(\\sigma=3(8.854\\times10^{-12})(5000)(0.866)\\approx115.0\\) nC/m². Positive charge sits on the side the applied field points toward (the right); negative charge is drawn to the opposite side.' },
    { title: 'The facing point feels 3E₀', params: { E0: 5, theta: 0 }, text: 'At \\(\\theta=0^\\circ\\) (the right-hand pole), \\(\\cos\\theta=1\\), so \\(\\sigma=3\\varepsilon_0E_0\\approx132.8\\) nC/m² and the field just outside is \\(E_{\\perp}=\\sigma/\\varepsilon_0=3E_0=15.0\\) kV/m. The conducting sphere concentrates the field to three times its applied value at the poles.' },
    { title: 'The equator carries no charge', params: { E0: 5, theta: 90 }, text: 'At \\(\\theta=90^\\circ\\) we have \\(\\cos\\theta=0\\), so \\(\\sigma=0\\) and the normal field just outside vanishes too. The equator is where positive and negative induced charges meet; the field lines that were heading straight for the equator are squeezed around the sphere to the poles instead. No field line crosses the surface there.' },
    { title: 'The far side is negative', params: { E0: 5, theta: 150 }, text: 'At \\(\\theta=150^\\circ\\), \\(\\cos\\theta=-0.866\\), so \\(\\sigma\\approx-115.0\\) nC/m² and \\(E_{\\perp}\\approx-13.0\\) kV/m: the field just outside points inward, into the surface. That is exactly what a negative surface charge does — field lines end on it. Increase \\(E_0\\) to 20 kV/m and every charge and field scales up in proportion.' },
  ],
});