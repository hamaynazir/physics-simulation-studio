// 2.4 Problem 9 - flux through the faces of a cube with q at one corner.
import { COL, bg, text, arrow, line, circle, polyline, FONT, dot, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, W, clamp, panel } from './_shared.js';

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
const MODES = {
  face: { name: 'One face', mult: 1, share: 1 / 24, label: 'one outer face', desc: 'one far face of one cube' },
  six: { name: 'Six faces of one cube', mult: 3, share: 1 / 8, label: 'the six faces of one cube', desc: 'three far faces carry flux; the three faces touching the charge carry none' },
  all: { name: '24 outer faces of eight cubes', mult: 24, share: 1, label: 'all 24 outer faces of the eight cubes', desc: 'the whole closed surface around the charge' },
};

const derive = (p) => {
  const q = p.q * 1e-9;
  const mode = MODES[p.mode] ? p.mode : 'face';
  const m = MODES[mode];
  const one = C2.prob9Flux(q);
  const flux = one * m.mult;
  const eff = q * m.share;
  return { q, mode, m, one, flux, eff, total: q / C2.EPS0, frac: m.share };
};

export default defineSim({
  id: 'sim24prob9', title: 'Problem 9: flux through a face of a cube with q at the corner',
  kicker: 'Worked problem · §2.4',
  sub: 'Put a charge q at a back corner of a cube. It is shared by eight identical cubes whose 24 outer faces together form one closed surface around q, so by symmetry each outer face carries Φ = q/(24ε₀). The three faces touching the charge carry no flux.',
  hint: 'Drag horizontally to change the charge q',
  params: [
    { key: 'mode', type: 'seg', label: 'Surface to measure', value: 'face', options: [{ value: 'face', label: 'One face' }, { value: 'six', label: 'One cube (6 faces)' }, { value: 'all', label: '8 cubes (24 faces)' }] },
    { key: 'q', label: 'Charge <span class="sym">q</span> at the corner', min: -5, max: 5, step: 0.5, value: 3, unit: 'nC' },
  ],
  drag: { x: 'q' },
  legend: [
    { color: COL.e, label: 'Faces that carry flux' }, { color: COL.a, label: 'Faces touching the charge (zero flux)' }, { color: COL.pos, label: 'Charge q at the corner' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const s = 100, ox = 132, oy = 372;
    const P = (x, y, z) => [ox + x * s + 0.42 * z * s, oy - y * s + 0.26 * z * s];
    const quad = (pts, fill, stroke, width = 1.8, dash) => {
      polyline(ctx, pts.map((q) => P(q[0], q[1], q[2])), { fill, color: stroke, width, close: true, dash });
    };
    const hi = 'rgba(249,115,22,.46)', hiStroke = COL.e;
    const zero = 'rgba(124,58,237,.18)';
    const faces = (c) => {
      const [x0, y0, z0] = c, x1 = x0 + 1, y1 = y0 + 1, z1 = z0 + 1;
      return {
        xm: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]],
        xp: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
        ym: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
        yp: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
        zm: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]],
        zp: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
      };
    };
    // warm contact shadow under the block so it sits on the paper
    ctx.save();
    const sh = ctx.createRadialGradient(ox + 92, oy - 6, 12, ox + 92, oy - 6, 160);
    sh.addColorStop(0, 'rgba(16,35,29,.16)'); sh.addColorStop(1, 'rgba(16,35,29,0)');
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(ox + 96, oy - 4, 156, 30, -0.06, 0, TAU); ctx.fill();
    ctx.restore();
    // face tints: three orientations get three related paper greys
    const gx = ctx.createLinearGradient(ox, oy - 3 * s, ox + 2 * s, oy);
    gx.addColorStop(0, '#eef2f8'); gx.addColorStop(1, '#e2e9f3');
    const gz = ctx.createLinearGradient(ox, oy - 3 * s, ox + 2.6 * s, oy + 0.4 * s);
    gz.addColorStop(0, '#e9eef6'); gz.addColorStop(1, '#dbe3ef');
    const gy = ctx.createLinearGradient(ox, oy - 2 * s, ox + 2 * s, oy - 2 * s + 0.6 * s);
    gy.addColorStop(0, '#f6f8fb'); gy.addColorStop(1, '#e9eef6');
    const gh = ctx.createLinearGradient(ox, oy - 2 * s, ox + 2.6 * s, oy + 0.5 * s);
    gh.addColorStop(0, 'rgba(249,115,22,.52)'); gh.addColorStop(1, 'rgba(249,115,22,.34)');
    const ghBack = ctx.createLinearGradient(ox, oy - 2 * s, ox + 2.6 * s, oy + 0.5 * s);
    ghBack.addColorStop(0, 'rgba(249,115,22,.36)'); ghBack.addColorStop(1, 'rgba(249,115,22,.24)');
    // the 2x2x2 block, back faces first
    const big = faces([0, 0, 0]);
    quad(big.xm, gx, '#cfd8e6'); quad(big.zm, gz, '#cfd8e6'); quad(big.ym, gy, '#cfd8e6');
    if (d.mode === 'all') {
      // every outer face of the 2x2x2 block: the 6 big faces are the 24 small outer faces
      quad(big.xm, gh, hiStroke, 2); quad(big.ym, ghBack, hiStroke, 2); quad(big.zm, ghBack, hiStroke, 2);
      quad(big.xp, gh, hiStroke, 2); quad(big.yp, ghBack, hiStroke, 2); quad(big.zp, gh, hiStroke, 2);
    } else {
      quad(big.xp, gx, '#cfd8e6'); quad(big.yp, gy, '#cfd8e6'); quad(big.zp, gz, '#cfd8e6');
      const small = faces([0, 0, 0]);
      if (d.mode === 'six') {
        // the cube at the charge corner: faces touching the charge are xm, ym, zm (zero flux); far faces xp, yp, zp carry flux
        quad(small.xm, zero, COL.a, 1.6, [4, 3]); quad(small.ym, zero, COL.a, 1.6, [4, 3]); quad(small.zm, zero, COL.a, 1.6, [4, 3]);
        quad(small.xp, gh, hiStroke, 2.4); quad(small.yp, gh, hiStroke, 2.4); quad(small.zp, gh, hiStroke, 2.4);
      } else {
        // one far face of the corner cube: the x = 1 face
        quad(small.xp, gh, hiStroke, 2.6);
      }
    }
    // subdivision lines of the big cube (so the eight cubes are visible)
    const edge = (a, b, o = {}) => line(ctx, ...P(...a), ...P(...b), { color: 'rgba(43,58,87,.40)', width: 1.2, ...o });
    const corners = [];
    for (const x of [0, 2]) for (const y of [0, 2]) for (const z of [0, 2]) corners.push([x, y, z]);
    for (const a of corners) for (const b of corners) {
      const diff = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      if (diff === 2) edge(a, b, { color: 'rgba(43,58,87,.52)' });
    }
    // mid subdivision lines on the three visible outer faces: x=2, y=2, z=2
    edge([1, 0, 2], [1, 2, 2]); edge([0, 1, 2], [2, 1, 2]);
    edge([2, 1, 0], [2, 1, 2]); edge([2, 0, 1], [2, 2, 1]);
    edge([0, 1, 0], [2, 1, 0]); edge([1, 0, 0], [1, 2, 0]);
    // hidden inner edges of the corner cube
    edge([1, 0, 0], [1, 1, 0]); edge([1, 1, 0], [1, 1, 1]); edge([1, 1, 0], [1, 0, 1]);
    edge([0, 1, 1], [1, 1, 1]); edge([1, 0, 1], [1, 1, 1]);
    // the highlighted (or zero-flux) face gets an outward flux arrow through its centre
    if (d.mode === 'face' || d.mode === 'six') {
      const fc = d.mode === 'six' ? P(1, 1, 1) : P(1, 0.5, 0.5);
      const dirv = d.mode === 'six' ? [0.55, -0.35, 0.35] : [0.8, 0.12, 0.32];
      const L = Math.hypot(dirv[0], dirv[1], dirv[2]);
      const ux = dirv[0] / L, uy = dirv[1] / L;
      arrow(ctx, fc[0] + ux * 6, fc[1] + uy * 6, fc[0] + ux * 38, fc[1] + uy * 38, { color: COL.e, width: 2.6, head: 9, alpha: 0.95, glow: 5 });
      text(ctx, 'Φ', fc[0] + ux * 50, fc[1] + uy * 50, { size: 11, weight: 800, color: COL.e, align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    }
    // charge at the back-bottom-left corner (origin) with a soft halo
    const [qx, qy] = P(0, 0, 0);
    ctx.save();
    const qg = ctx.createRadialGradient(qx, qy, 3, qx, qy, 30);
    qg.addColorStop(0, d.q >= 0 ? 'rgba(225,29,72,.34)' : 'rgba(2,132,199,.34)'); qg.addColorStop(1, 'rgba(225,29,72,0)');
    ctx.fillStyle = qg; ctx.beginPath(); ctx.arc(qx, qy, 30, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.shadowColor = '#0d1b36'; ctx.shadowBlur = 8;
    circle(ctx, qx, qy, 11, { color: '#ffffff', width: 2.4, fill: d.q >= 0 ? COL.pos : COL.neg }); ctx.restore();
    text(ctx, d.q >= 0 ? '+' : '−', qx, qy + 1, { size: 15, weight: 900, color: '#fff', align: 'center' });
    text(ctx, `q = ${fnum(p.q, 3)} nC`, qx, qy + 27, { size: 11.5, weight: 800, color: d.q >= 0 ? COL.pos : COL.neg, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // caption close to the cube
    tip(ctx, 'charge at the back-bottom-left corner', 24, 40, { size: 10.8, color: PAL.ink2 });
    // readout ledger
    const lines = [
      ['Flux through the selected faces', `${fnum(d.flux, 4)} V·m`, COL.e],
      ['Share of the total flux q/ε₀', `${fnum(d.frac * 100, 4)} %`, COL.a],
      ['Equivalent enclosed charge', `${fnum(d.eff * 1e9, 4)} nC`, COL.pos],
      ['Total flux of q: q/ε₀', `${fnum(d.total, 4)} V·m`, PAL.muted],
    ];
    ledger(ctx, 452, 22, 294, 'Flux through the cube faces', lines);
    tip(ctx, d.mode === 'face' ? 'one far face of one cube' : d.mode === 'six' ? 'three far faces carry flux, three none' : 'all 24 outer faces of the eight cubes', 452, 180);
    tip(ctx, 'Each of the 24 outer faces gets q/(24ε₀) = ' + fnum(Math.abs(d.one), 3) + ' V·m.', 452, 204);
    tip(ctx, 'The 8 cubes share q equally: one cube gets q/(8ε₀).', 452, 228);
    tip(ctx, 'Orange faces carry flux; dashed violet faces carry none.', 452, 252, { color: PAL.muted });
    footer(ctx, 'Drag to change q. Dashed violet faces pass through the charge corner, so no field lines cross them.', H);
    void FONT; void circle; void clamp;
  },
  readouts(p, d) {
    return [
      ro(`Flux through ${d.m.label}`, fnum(d.flux, 4), 'V·m', COL.e),
      ro('Share of the total flux q/ε₀', fnum(d.frac * 100, 4), '%', COL.a),
      ro('Equivalent enclosed charge', fnum(d.eff * 1e9, 4), 'nC', COL.pos),
      ro('Flux through one outer face: q/(24ε₀)', fnum(d.one, 4), 'V·m', COL.b),
      ro('Total flux of charge q: q/ε₀', fnum(d.total, 4), 'V·m', COL.muted),
      ro('Charge q', fnum(p.q, 3), 'nC', d.q >= 0 ? COL.pos : COL.neg),
    ];
  },
  equations: (p, d) => {
    const q = fnum(d.q * 1e9, 3);
    return [
      { tag: 'One outer face: eight cubes share the charge and 24 outer faces share the flux', tex: String.raw`\Phi_{\text{face}}=\frac{1}{24}\cdot\frac{q}{\varepsilon_0}=\frac{q}{24\varepsilon_0}=\frac{${q}\times10^{-9}}{24\times8.854\times10^{-12}}=${fnum(d.one, 4)}\ \text{V·m}` },
      { tag: 'One cube: only its three far faces carry flux, the three faces through q carry none', tex: String.raw`\Phi_{\text{cube}}=3\cdot\frac{q}{24\varepsilon_0}=\frac{q}{8\varepsilon_0}=${fnum(3 * d.one, 4)}\ \text{V·m}` },
      { tag: 'Eight cubes together: a closed surface around the whole charge', tex: String.raw`\Phi_{\text{block}}=24\cdot\frac{q}{24\varepsilon_0}=\frac{q}{\varepsilon_0}=${fnum(d.total, 4)}\ \text{V·m}` },
      { tag: 'Why the faces touching the charge carry no flux', tex: String.raw`\text{on those faces } \vE\perp d\vA\quad\Rightarrow\quad \vE\cdot d\vA=0` },
      { tag: 'Current selection', tex: String.raw`\Phi=${fnum(d.flux, 4)}\ \text{V·m}=${fnum(d.frac * 100, 4)}\ \%\ \text{of}\ \frac{q}{\varepsilon_0}` },
    ];
  },
  presets: [
    { label: 'One face, q = 3 nC', params: { mode: 'face', q: 3 } },
    { label: 'One cube (6 faces), q = 3 nC', params: { mode: 'six', q: 3 } },
    { label: 'Eight cubes (24 faces), q = 3 nC', params: { mode: 'all', q: 3 } },
    { label: 'One face, large negative charge q = −5 nC', params: { mode: 'face', q: -5 } },
    { label: 'One face, q = 5 nC', params: { mode: 'face', q: 5 } },
  ],
  steps: [
    { title: 'Surround the charge with eight cubes', params: { mode: 'all', q: 3 }, text: 'Place the charge \\(q\\) at a corner. Eight identical cubes meet there, and together their 24 outer faces form a closed surface around \\(q\\). By Gauss’s law the total flux through those 24 faces is \\(q/\\varepsilon_0\\).' },
    { title: 'Symmetry: each outer face gets q/24ε₀', params: { mode: 'all', q: 3 }, text: 'Every one of the 24 outer faces is equivalent as seen from the corner charge: same distance pattern, same orientation relative to \\(\\vE\\). So each carries the same flux, \\(q/(24\\varepsilon_0)\\). For \\(q=3\\) nC that is about 14.1 V·m.' },
    { title: 'One face of one cube', params: { mode: 'face', q: 3 }, text: 'Select one face. Only the three faces of a cube that do not touch the charge carry flux; the three touching it have \\(\\vE\\) parallel to the face (perpendicular to the normal), so \\(\\vE\\cdot d\\vA=0\\). The highlighted face therefore carries \\(q/(24\\varepsilon_0)\\).' },
    { title: 'The whole cube: q/8ε₀', params: { mode: 'six', q: 3 }, text: 'Sum the six faces of one cube: three give zero and three give \\(q/(24\\varepsilon_0)\\) each. The cube’s total is \\(q/(8\\varepsilon_0)\\) — one eighth of the charge’s total flux, because eight cubes share the corner. Check the readout: 12.5 % of \\(q/\\varepsilon_0\\).' },
    { title: 'Change the charge', params: { mode: 'face', q: -5 }, text: 'Make \\(q=-5\\) nC. Every flux changes sign (field lines point into the charge) and scales with \\(|q|\\). The fractions stay the same: \\(1/24\\), \\(1/8\\) or \\(1\\), because they are pure geometry.' },
  ],
});