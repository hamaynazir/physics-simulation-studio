// §4.4 — Cyclotron motion: R, T, f, pitch; circle vs helix; mass/charge dependence.
import { COL, bg, text, polyline, dot, FONT, TAU, panel, clamp } from '../core/draw.js';
import { defaultOrbit, projector, axes3, arrow3, line3, label3, circle3, path3 } from '../core/orbit.js';
import { fmt, texNum, rad } from '../core/vec.js';
import { solveFieldsExact, cyclotron, QE as qe, ME, MP as mp } from '../core/physics.js';

const PARTS = {
  p: { label: 'Proton', q: qe, m: mp, mark: '+', color: COL.pos },
  e: { label: 'Electron', q: -qe, m: ME, mark: '−', color: COL.neg },
  a: { label: 'Alpha (He²⁺)', q: 2 * qe, m: 6.6446573357e-27, mark: '2+', color: '#b45309' },
};
function lenUnit(x) {
  const a = Math.abs(x);
  if (a === 0) return { v: 0, u: 'm' };
  if (a < 1e-4) return { v: x * 1e6, u: 'µm' };
  if (a < 1e-2) return { v: x * 1e3, u: 'mm' };
  if (a < 1) return { v: x * 100, u: 'cm' };
  return { v: x, u: 'm' };
}
function timeUnit(x) {
  const a = Math.abs(x);
  if (!isFinite(a)) return { v: x, u: '' };
  if (a < 1e-6) return { v: x * 1e9, u: 'ns' };
  if (a < 1e-3) return { v: x * 1e6, u: 'µs' };
  if (a < 1) return { v: x * 1e3, u: 'ms' };
  return { v: x, u: 's' };
}
function freqUnit(f) {
  const a = Math.abs(f);
  if (a >= 1e9) return { v: f / 1e9, u: 'GHz' };
  if (a >= 1e6) return { v: f / 1e6, u: 'MHz' };
  if (a >= 1e3) return { v: f / 1e3, u: 'kHz' };
  return { v: f, u: 'Hz' };
}
function energyUnit(J) {
  const eV = J / qe;
  if (eV >= 1e9) return { v: eV / 1e9, u: 'GeV' };
  if (eV >= 1e6) return { v: eV / 1e6, u: 'MeV' };
  if (eV >= 1e3) return { v: eV / 1e3, u: 'keV' };
  return { v: eV, u: 'eV' };
}

export default {
  id: 'sim44cyclotron', title: 'Cyclotron motion: circles, helices and the cyclotron formula', kicker: 'Exploration · §4.4',
  sub: 'A charged particle in a uniform magnetic field moves in a circle perpendicular to B and drifts along B at constant speed. Tilt its velocity to make a helix — and drag the view to see it in 3-D.',
  aspect: 1.62, animate: true, orbit: defaultOrbit(-0.95, 0.36, 1),
  hint: 'Drag to rotate · scroll to zoom · double-click to reset',
  params: [
    { key: 'part', label: 'Particle', type: 'seg', value: 'p', options: [{ value: 'p', label: 'Proton' }, { value: 'e', label: 'Electron' }, { value: 'a', label: 'Alpha' }] },
    { key: 'B', label: 'Magnetic field <span class="sym">B</span> (along +z)', min: 0.2, max: 2, step: 0.05, value: 0.8, fmt: (v) => `${v.toFixed(2)} T` },
    { key: 'v', label: 'Speed <span class="sym">v</span>', min: 0.5, max: 8, step: 0.1, value: 3, fmt: (v) => `${v.toFixed(1)}×10⁶ m/s` },
    { key: 'alpha', label: 'Angle <span class="sym">α</span> between v and B', min: 0, max: 180, step: 5, value: 60, unit: '°' },
  ],
  legend: [
    { color: COL.b, label: 'Magnetic field B (upward lines)' },
    { color: COL.v, label: 'Helix / circular path' },
    { color: COL.v, label: 'Velocity v', kind: 'line' },
    { color: COL.f, label: 'Magnetic force F_B', kind: 'line' },
    { color: COL.pos, label: 'Particle' },
  ],
  presets: [
    { label: 'Perpendicular — circle (α = 90°)', params: { part: 'p', B: 0.8, v: 5, alpha: 90 } },
    { label: 'Tilted — helix (α = 60°)', params: { part: 'p', B: 0.8, v: 5, alpha: 60 } },
    { label: 'Faster particle (v = 8×10⁶)', params: { part: 'p', B: 0.8, v: 8, alpha: 60 } },
    { label: 'Alpha particle', params: { part: 'a', B: 0.8, v: 5, alpha: 60 } },
    { label: 'Electron — tiny, opposite sense', params: { part: 'e', B: 0.8, v: 5, alpha: 60 } },
    { label: 'Parallel to B — straight line (α = 0°)', params: { part: 'p', B: 0.8, v: 5, alpha: 0 } },
  ],
  derive: (p) => {
    const pt = PARTS[p.part], q = pt.q, m = pt.m;
    const v = p.v * 1e6, a = rad(p.alpha), Bv = [0, 0, p.B], v0 = [v * Math.sin(a), 0, v * Math.cos(a)];
    const c = cyclotron({ q, m, B: p.B, v, alpha: a });
    if (Math.abs(Math.sin(a)) < 1e-12) { c.vperp = 0; c.R = 0; }
    if (Math.abs(Math.cos(a)) < 1e-12) { c.vpar = 0; c.pitch = 0; }
    const T = c.T, tWin = 2 * T, N = 420, pts = [];
    for (let i = 0; i <= N; i++) pts.push(solveFieldsExact(q, m, [0, 0, 0], Bv, v0, [0, 0, 0], (i / N) * tWin).r);
    let maxR = 0, zmin = Infinity, zmax = -Infinity;
    for (const r of pts) { maxR = Math.max(maxR, Math.hypot(r[0], r[1])); zmin = Math.min(zmin, r[2]); zmax = Math.max(zmax, r[2]); }
    return { pt, q, m, v, a, Bv, v0, c, T, tWin, N, pts, maxR, zmin, zmax, zc: (zmin + zmax) / 2, K: 0.5 * m * v * v };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm paper with a soft radial studio light behind the 3-D path.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f2efe6');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    const cx = W * 0.50, cy = H * 0.55;
    const lift = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy, 300);
    lift.addColorStop(0, 'rgba(255,255,255,.82)'); lift.addColorStop(.7, 'rgba(251,249,243,.2)'); lift.addColorStop(1, 'rgba(251,249,243,0)');
    ctx.fillStyle = lift; ctx.fillRect(0, 0, W, H);
    const maxZ = Math.max((d.zmax - d.zmin) / 2, 1e-9);
    const scR = d.maxR > 1e-9 ? (W * 0.36) / d.maxR : Infinity;
    const scZ = (H * 0.43) / maxZ;
    const scale = Math.min(scR, scZ);
    const pr = projector(s.orbit, cx, cy, scale);
    const zc = d.zc;
    const ws = (r) => [r[0], r[1], r[2] - zc];
    const dirSign = d.q * p.B > 0 ? 1 : -1;

    // Subtle floor grid in the xy-plane at the bottom of the path (depth cue).
    ctx.save(); ctx.beginPath(); ctx.rect(1, 1, W - 2, H - 2); ctx.clip();
    const Rgrid = Math.max(d.maxR * 2.1, 0.04);
    for (let g = -3; g <= 3; g++) {
      const q = g / 3 * Rgrid;
      line3(ctx, pr, [q, -Rgrid, -maxZ], [q, Rgrid, -maxZ], { color: 'rgba(16,35,29,.055)', width: 1 });
      line3(ctx, pr, [-Rgrid, q, -maxZ], [Rgrid, q, -maxZ], { color: 'rgba(16,35,29,.055)', width: 1 });
    }
    ctx.restore();

    // Field lines along z on two rings around the orbit.
    const Rfield = Math.max(d.maxR * 1.62, 0.025);
    for (const [ring, n, off] of [[1.0, 8, 0.2], [1.55, 10, 0.45]]) {
      for (let q = 0; q < n; q++) {
        const a = (q / n) * TAU + off;
        const x = Math.cos(a) * Rfield * ring, y = Math.sin(a) * Rfield * ring;
        line3(ctx, pr, [x, y, -maxZ * 1.08], [x, y, maxZ * 1.08], { color: ring === 1 ? 'rgba(37,99,235,.25)' : 'rgba(37,99,235,.14)', width: 1.25 });
        for (const zz of [-maxZ * 0.55, maxZ * 0.5]) {
          arrow3(ctx, pr, [x, y, zz - maxZ * 0.075], [x, y, zz + maxZ * 0.075], { color: ring === 1 ? 'rgba(37,99,235,.58)' : 'rgba(37,99,235,.36)', width: 1.5, head: 5.5 });
        }
      }
    }
    // field axis
    line3(ctx, pr, [0, 0, -maxZ * 1.05], [0, 0, maxZ * 1.05], { color: 'rgba(37,99,235,.58)', width: 1.5, dash: [6, 5] });
    const pBtop = pr.p([0, 0, maxZ * 1.12]);
    text(ctx, 'B', clamp(pBtop[0] + 9, 8, W - 24), clamp(pBtop[1] - 3, 12, H - 20), { size: 17, weight: 700, italic: true, family: FONT.serif, color: COL.b, bg: 'rgba(251,249,243,.86)', bgStroke: false });

    // Base gyro-circle and top guide ring.
    if (d.c.R > 0) {
      circle3(ctx, pr, [0, 0, d.zmin - zc], d.c.R, 'xy', { color: 'rgba(28,97,90,.36)', width: 1.3, dash: [4, 4], n: 80 });
      if (d.c.pitch > 0) circle3(ctx, pr, [0, 0, d.zmax - zc], d.c.R, 'xy', { color: 'rgba(37,99,235,.16)', width: 1.1, dash: [3, 5], n: 80 });
    }

    // Path: faint full trajectory, then the brightly travelled segment.
    const pxAll = d.pts.map((r) => pr.p(ws(r)));
    polyline(ctx, pxAll, { color: 'rgba(28,97,90,.3)', width: 1.5, dash: [4, 6] });
    const tp = ((s.t % d.tWin) + d.tWin) % d.tWin, f = tp / d.tWin;
    const iNow = Math.floor(f * d.N), i0 = Math.max(0, iNow - Math.floor(0.35 * d.N));
    const leadPx = pxAll.slice(i0, iNow + 1);
    const now = solveFieldsExact(d.q, d.m, [0, 0, 0], d.Bv, d.v0, [0, 0, 0], tp);
    const pn = pr.p(ws(now.r)); leadPx.push(pn);
    if (leadPx.length > 1) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(28,97,90,.15)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(leadPx[0][0], leadPx[0][1]); for (const q of leadPx) ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.shadowColor = 'rgba(28,97,90,.52)'; ctx.shadowBlur = 8; polyline(ctx, leadPx, { color: '#1c615a', width: 3 });
      // direction bead halfway along the bright segment
      if (leadPx.length > 4) { const q = leadPx[Math.floor(leadPx.length / 2)]; dot(ctx, q[0], q[1], 3.2, '#fbf9f3', { ring: '#1c615a', ringW: 1.8 }); }
      ctx.restore();
    }

    // Pitch dimension (one turn) beside the helix.
    if (d.c.pitch > 0 && d.c.R > 0) {
      const xDim = -(d.maxR + Rfield * 0.34);
      const yDim = Rfield * 0.15;
      const z0 = d.zmin - zc, z1 = d.zmin + d.c.pitch - zc;
      line3(ctx, pr, [xDim, yDim, z0], [xDim, yDim, z1], { color: 'rgba(168,69,40,.62)', width: 1.4 });
      line3(ctx, pr, [xDim - d.maxR * 0.16, yDim, z0], [xDim + d.maxR * 0.16, yDim, z0], { color: 'rgba(168,69,40,.45)', width: 1.2 });
      line3(ctx, pr, [xDim - d.maxR * 0.16, yDim, z1], [xDim + d.maxR * 0.16, yDim, z1], { color: 'rgba(168,69,40,.45)', width: 1.2 });
      const pm = pr.p([xDim, yDim, (z0 + z1) / 2]);
      text(ctx, 'pitch p', clamp(pm[0] - 10, 50, W - 50), clamp(pm[1], 70, H - 20), { size: 10.5, weight: 700, color: '#a84528', align: 'right', bg: 'rgba(251,249,243,.86)', bgStroke: false });
    }

    // Start marker and vertical projection from the particle to the base plane.
    const pstart = pr.p(ws([0, 0, 0]));
    dot(ctx, pstart[0], pstart[1], 3.2, '#7a6a4f');
    const proj = pr.p(ws([now.r[0], now.r[1], d.zmin]));
    ctx.save(); ctx.strokeStyle = 'rgba(28,97,90,.32)'; ctx.lineWidth = 1.1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(pn[0], pn[1]); ctx.lineTo(proj[0], proj[1]); ctx.stroke(); ctx.restore();
    dot(ctx, proj[0], proj[1], 2.8, 'rgba(28,97,90,.6)');

    // Particle + velocity decomposition + force.
    const cur = ws(now.r);
    const vdir = now.v, vmag = Math.hypot(vdir[0], vdir[1], vdir[2]) || 1;
    const Fv = [d.q * (now.v[1] * d.Bv[2] - now.v[2] * d.Bv[1]), d.q * (now.v[2] * d.Bv[0] - now.v[0] * d.Bv[2]), 0];
    const Fmag = Math.hypot(Fv[0], Fv[1]);
    const kv = 48 / scale / vmag;
    const vpar = Math.cos(d.a), vperp = Math.sin(d.a);
    if (Math.abs(vpar) > 0.035 && Math.abs(vperp) > 0.035) {
      // dashed components: v_parallel (brass) and v_perp (teal)
      arrow3(ctx, pr, cur, [cur[0], cur[1], cur[2] + vdir[2] * kv], { color: '#b08a4f', width: 1.8, head: 6.5, dash: [4, 3] });
      arrow3(ctx, pr, cur, [cur[0] + vdir[0] * kv, cur[1] + vdir[1] * kv, cur[2]], { color: 'rgba(28,97,90,.72)', width: 1.8, head: 6.5, dash: [4, 3] });
      const pPar = pr.p([cur[0], cur[1], cur[2] + vdir[2] * kv * 0.78]);
      const pPerp = pr.p([cur[0] + vdir[0] * kv * 0.78, cur[1] + vdir[1] * kv * 0.78, cur[2]]);
      text(ctx, 'v∥', pPar[0] - 7, pPar[1] + 3, { size: 10.5, weight: 700, italic: true, family: FONT.serif, color: '#8a6a38', align: 'right', bg: 'rgba(251,249,243,.82)', bgStroke: false });
      text(ctx, 'v⊥', pPerp[0] + 7, pPerp[1] + 7, { size: 10.5, weight: 700, italic: true, family: FONT.serif, color: '#1c615a', bg: 'rgba(251,249,243,.82)', bgStroke: false });
    }
    if (vmag > 0) arrow3(ctx, pr, cur, [cur[0] + vdir[0] * kv, cur[1] + vdir[1] * kv, cur[2] + vdir[2] * kv], { color: '#0e7490', width: 2.7, head: 8.5 });
    if (Fmag > 1e-24) {
      const k = 36 / scale / Fmag;
      arrow3(ctx, pr, cur, [cur[0] + Fv[0] * k, cur[1] + Fv[1] * k, cur[2]], { color: '#dc2626', width: 2.6, head: 8.5 });
      const pF = pr.p([cur[0] + Fv[0] * k * 1.46, cur[1] + Fv[1] * k * 1.46, cur[2]]);
      text(ctx, 'F_B', clamp(pF[0] + 4, 34, W - 38), clamp(pF[1] + 7, 76, H - 64), { size: 11.5, weight: 700, italic: true, family: FONT.serif, color: '#dc2626', bg: 'rgba(251,249,243,.86)' });
    }
    const pvT = pr.p([cur[0] + vdir[0] * kv * 1.34, cur[1] + vdir[1] * kv * 1.34, cur[2] + vdir[2] * kv * 1.34]);
    text(ctx, 'v', clamp(pvT[0] + 8, 12, W - 20), clamp(pvT[1] - 3, 76, H - 66), { size: 14, weight: 700, italic: true, family: FONT.serif, color: '#0e7490', bg: 'rgba(251,249,243,.9)' });
    ctx.save(); ctx.shadowColor = d.pt.color; ctx.shadowBlur = 15; dot(ctx, pn[0], pn[1], 9.5, d.pt.color, { ring: '#fff', ringW: 2.2 }); ctx.restore();
    text(ctx, d.pt.mark, pn[0], pn[1] + .5, { size: d.pt.mark.length > 1 ? 9 : 12.5, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });

    // Info panel (top-left) with a brass rule and clearer hierarchy.
    const px = 12, py = 12, pw = 226, ph = 70;
    panel(ctx, px, py, pw, ph, { fill: 'rgba(255,253,248,.94)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 9, py + 12); ctx.lineTo(px + 9, py + 28); ctx.stroke(); ctx.restore();
    text(ctx, `${d.pt.label} · B = ${p.B.toFixed(2)} T`, px + 19, py + 17, { size: 12.5, weight: 800, color: '#10231d' });
    text(ctx, `gyration: ${dirSign > 0 ? 'clockwise' : 'anticlockwise'} viewed from +z`, px + 19, py + 35, { size: 10.5, color: '#51625c' });
    const caseLine = d.a < 1e-6 || Math.abs(Math.PI - d.a) < 1e-6 ? 'v ∥ B → F = 0 (straight line)' : Math.abs(d.a - Math.PI / 2) < 1e-6 ? 'v ⊥ B → circle, pitch = 0' : `helix: pitch / turn = ${fmt(lenUnit(d.c.pitch).v, 2)} ${lenUnit(d.c.pitch).u}`;
    text(ctx, caseLine, px + 19, py + 53, { size: 10.5, color: '#51625c', weight: 600 });
    // axis triad bottom-right
    const prA = projector(s.orbit, W - 54, H - 50, 30);
    axes3(ctx, prA, { len: 1, alpha: 0.9 });
    void path3; void clamp; void TAU;
  },
  readouts(p, d) {
    const R = lenUnit(d.c.R), P = lenUnit(d.c.pitch), T = timeUnit(d.T), F = freqUnit(d.c.f), K = energyUnit(d.K);
    return [
      { label: 'Orbit radius R = mv⊥/|q|B', value: fmt(R.v, 3), unit: R.u, color: COL.v },
      { label: 'Period T = 2πm/|q|B', value: fmt(T.v, 3), unit: T.u, color: COL.b },
      { label: 'Cyclotron frequency f', value: fmt(F.v, 3), unit: F.u, color: COL.b },
      { label: 'Pitch per turn v∥T', value: d.c.vpar === 0 ? '0' : fmt(P.v, 3), unit: d.c.vpar === 0 ? '' : P.u, color: COL.e },
      { label: 'Kinetic energy K = ½mv²', value: fmt(K.v, 3), unit: K.u, color: COL.m },
      { label: 'Sense seen from +z', value: d.q * p.B > 0 ? 'Clockwise' : 'Anticlockwise', color: COL.f },
    ];
  },
  equations: (p, d) => [
    { tag: 'Cyclotron formula: qv⊥B = mv⊥²/R', tex: String.raw`R=\frac{m v_\perp}{|q|B}=\frac{(${texNum(d.m, 3)})\,(${texNum(d.c.vperp, 3)})}{(${texNum(Math.abs(d.q), 3)})\,(\text{${p.B.toFixed(2)} T})}=${texNum(d.c.R, 3)}\ \text{m}` },
    { tag: 'Period and frequency — independent of speed', tex: String.raw`T=\frac{2\pi m}{|q|B}=${texNum(d.T, 3)}\ \text{s},\qquad f=\frac{|q|B}{2\pi m}=${texNum(d.c.f, 3)}\ \text{Hz}` },
    { tag: 'Helix: pitch per turn', tex: String.raw`v_\parallel=v\cos\alpha=${texNum(d.c.vpar, 3)}\ \text{m/s},\qquad p=v_\parallel T=${texNum(d.c.pitch, 3)}\ \text{m}` },
  ],
  steps: [
    { title: 'Perpendicular entry: a pure circle', params: { part: 'p', B: 0.8, v: 5, alpha: 90 },
      text: 'When \\(\\vv\\perp\\vB\\) the force \\(qvB\\) supplies exactly the centripetal force \\(mv^2/R\\), giving the <b>cyclotron formula</b> \\(p=qBR\\) (equivalently \\(R=mv/qB\\)). The proton turns clockwise when viewed from +z because \\(q>0\\) and \\(\\vB\\) points toward you.' },
    { title: 'Faster particle: bigger circle, same period', params: { part: 'p', B: 0.8, v: 8, alpha: 90 },
      text: 'Increasing the speed from 5 to 8 (×10⁶ m/s) enlarges the radius in proportion (R: 6.5 cm → 10.4 cm), yet the period \\(T=2\\pi m/qB\\) is <b>unchanged</b>. That is the operating principle of the cyclotron: an alternating voltage at the fixed cyclotron frequency \\(f=qB/2\\pi m\\) can kick the particle twice per turn as it spirals outward.' },
    { title: 'Tilt the velocity: a helix', params: { part: 'p', B: 0.8, v: 5, alpha: 60 },
      text: 'Split \\(\\vv\\) into \\(v_\\perp=v\\sin\\alpha\\) (which circles) and \\(v_\\parallel=v\\cos\\alpha\\) (which feels no force, since \\(\\vv_\\parallel\\times\\vB=0\\)). The two motions superpose into a <b>helix</b> wound around a field line; each turn advances by the pitch \\(v_\\parallel T\\).' },
    { title: 'Change the particle: mass-to-charge ratio', params: { part: 'a', B: 0.8, v: 5, alpha: 60 },
      text: 'The alpha particle has twice the charge of a proton but about four times the mass, so \\(m/q\\) is twice as large: its radius and period are both doubled. An electron is 1836 times lighter, so it gyrates in the <b>opposite sense</b> with a radius thousands of times smaller and a period of picoseconds.' },
    { title: 'Parallel to the field: no force at all', params: { part: 'p', B: 0.8, v: 5, alpha: 0 },
      text: 'At \\(\\alpha=0\\) the velocity is along \\(\\vB\\), so \\(\\vv\\times\\vB=0\\): the particle moves in a straight line at constant speed. This is why a magnetic field alone cannot speed up a charge along the field — the electric field (or an RF cavity) has to do that.' },
  ],
  quiz: [
    { q: 'A proton and an alpha particle (charge 2e, mass ≈ 4m_p) enter the same magnetic field with the same speed perpendicular to B. The ratio of their orbit radii R_α / R_p is',
      options: ['1', '2', '4', '1/2'], answer: 1,
      explain: '\(R=mv/(|q|B)\). With the same v and B, R ∝ m/q. For the alpha, m/q = 4m_p/2e = 2(m_p/e), so R_α = 2R_p.' },
    { q: 'If the speed of the particle in a cyclotron is doubled (still non-relativistic), then',
      options: ['Both R and T double', 'R doubles and T stays the same', 'R stays the same and T halves', 'R and T are both unchanged'], answer: 1,
      explain: '\(R = mv_\perp/(|q|B)\) is proportional to v, while \(T = 2\pi m/(|q|B)\) does not involve v at all. The period depends only on m, q and B.' },
    { q: 'A particle enters a uniform B at 30° to the field. Its path is',
      options: ['A circle of radius mv/qB', 'A straight line', 'A helix with radius mv sin30°/qB and pitch v cos30°·T', 'An ellipse'], answer: 2,
      explain: 'The perpendicular component \(v_\perp = v\sin 30°\) sets the radius; the parallel component \(v_\parallel = v\cos 30°\) is unforced and moves the guiding centre along B by \(v_\parallel T\) per turn.' },
    { q: 'For a positive charge moving in a magnetic field pointing toward you out of the page, the sense of circular motion seen by you is',
      options: ['Clockwise', 'Anticlockwise', 'It does not rotate', 'Depends on the speed'], answer: 0,
      explain: '\(\vF=q\vv\times\vB\): for q > 0, v right, B out of page, F is downward, so the particle turns clockwise.' },
  ],
};
