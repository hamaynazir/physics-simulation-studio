// 2.4 Problem 20A - neutral coaxial cable: charged core rho, inner radius a, outer radius b.
import { COL, bg, text, arrow, line, circle, TAU, dot } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, charge, gaussCircle, W, clamp, panel } from './_shared.js';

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
  const rho = p.rhoV * 1e-6, a = p.a / 100, b = p.b / 100, r = p.r / 100;
  const sigmaOuter = C2.coax20aSigmaOuter(rho, a, b);     // C/m^2 (negative)
  const raw = C2.coax20aField(rho, a, b, r);
  const onOuter = Math.abs(p.r - p.b) < 1e-9;
  const Emag = Number.isNaN(raw) ? NaN : raw;
  const inCore = r < a - 1e-12, inGap = r > a + 1e-12 && r < b - 1e-12;
  const atCore = Math.abs(p.r - p.a) < 1e-9;
  const region = onOuter ? 'on the shield (r = b)' : r < a - 1e-12 ? 'in the core (r < a)' : r <= a + 1e-12 ? 'on the core surface (r = a)' : r < b ? 'in the gap (a < r < b)' : 'outside (r > b)';
  const QencPerLen = onOuter ? NaN : r < a - 1e-12 ? rho * Math.PI * r * r : inCore || r <= a + 1e-12 ? rho * Math.PI * a * a : r < b ? rho * Math.PI * a * a : 0;
  const lamCore = rho * Math.PI * a * a;
  const lamOuter = 2 * Math.PI * b * sigmaOuter;
  return { rho, a, b, r, sigmaOuter, Emag, region, onOuter, inCore, atCore, inGap, QencPerLen, lamCore, lamOuter };
};

export default defineSim({
  id: 'sim24prob20a', title: 'Problem 20A: a neutral coaxial cable',
  kicker: 'Worked problem · §2.4',
  sub: 'A long cylindrical core of radius a carries uniform volume density ρ. The coaxial outer conductor has inner radius b and is electrically neutral overall, so the charge −ρπa² per unit length on it must sit on its inner surface as σ_outer = −ρa²/(2b). Gauss’s law in cylinders gives E = ρr/(2ε₀) for r < a, E = ρa²/(2ε₀r) for a < r < b, and E = 0 for r > b — the cable is shielded outside.',
  hint: 'Drag horizontally to move the Gaussian cylinder from the core through the gap and out past the shield',
  params: [
    { key: 'rhoV', label: 'Core volume density <span class="sym">ρ</span>', min: 0.5, max: 10, step: 0.5, value: 2, unit: 'µC/m³' },
    { key: 'a', label: 'Core radius <span class="sym">a</span>', min: 0.5, max: 2, step: 0.1, value: 1, unit: 'cm' },
    { key: 'b', label: 'Outer conductor radius <span class="sym">b</span>', min: 2, max: 5, step: 0.1, value: 3, unit: 'cm' },
    { key: 'r', label: 'Gaussian radius <span class="sym">r</span>', min: 0.1, max: 6, step: 0.05, value: 1.5, unit: 'cm' },
  ],
  drag: { x: 'r' },
  legend: [
    { color: COL.pos, label: 'Charged core (radius a, density ρ)' }, { color: COL.neg, label: 'Outer conductor (radius b, inner surface σ_outer)' },
    { color: COL.a, label: 'Gaussian cylinder (radius r)' }, { color: COL.e, label: 'Field E in the gap' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    paper(ctx, H);
    const cx = 200, cy = 238, sc = 26;
    const apx = p.a * sc, bpx = p.b * sc, rpx = p.r * sc;
    // outer conductor (shield): cool body wash, gradient ring with induced − charges
    circle(ctx, cx, cy, bpx, { color: 'rgba(0,0,0,0)', fill: 'rgba(2,132,199,.07)' });
    ctx.save();
    ctx.shadowColor = 'rgba(2,132,199,.38)'; ctx.shadowBlur = 10;
    circle(ctx, cx, cy, bpx, { color: COL.neg, width: 7 });
    ctx.restore();
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU + 0.12;
      text(ctx, '−', cx + Math.cos(a) * bpx, cy + Math.sin(a) * bpx + 1, { size: 12, weight: 900, color: '#ffffff', align: 'center' });
    }
    // charged core: rose gradient disc with + signs
    ctx.save();
    const cg = ctx.createRadialGradient(cx - apx * 0.3, cy - apx * 0.3, 2, cx, cy, Math.max(apx, 6));
    cg.addColorStop(0, '#fecdd3'); cg.addColorStop(.55, '#fb7185'); cg.addColorStop(1, '#e11d48');
    ctx.shadowColor = 'rgba(225,29,72,.35)'; ctx.shadowBlur = 12;
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, apx, 0, TAU); ctx.fill(); ctx.restore();
    circle(ctx, cx, cy, apx, { color: '#9f1239', width: 1.8 });
    const ps = clamp(apx * 0.3, 7, 11.5);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const dx = i * apx * 0.42, dy = j * apx * 0.42;
      if (Math.hypot(dx, dy) < apx * 0.74) text(ctx, '+', cx + dx, cy + dy + 1, { size: ps, weight: 900, color: '#881337', align: 'center' });
    }
    // radial field in the gap between core and shield (true field for a < r < b)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + 0.16;
      const r1 = apx + 7, r2 = Math.min(apx + 26, bpx - 8);
      if (r2 - r1 > 5) arrow(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, { color: 'rgba(249,115,22,.62)', width: 1.8, head: 6 });
    }
    // Gaussian cylinder (dashed violet circle in cross-section) with its label kept clear of the core
    gaussCircle(ctx, cx, cy, rpx, '', { color: COL.a, fill: 'rgba(124,58,237,.045)' });
    text(ctx, `Gaussian cylinder r = ${fnum(p.r, 3)} cm`, cx, Math.min(cy - rpx - 15, cy - apx - 20), { size: 10.6, weight: 800, color: COL.a, align: 'center', bg: 'rgba(251,249,243,.92)', bgStroke: false });
    // probe on the right of the Gaussian circle and the field it measures
    const px = cx + rpx, py = cy;
    if (!d.onOuter && d.Emag > 0) {
      const len = 16 + 60 * (d.Emag / (d.Emag + 1400));
      arrow(ctx, px, py, px + len, py, { color: COL.e, width: 3.6, head: 12, glow: 6 });
      text(ctx, 'E', Math.min(px + len + 8, 406), py - 15, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(251,249,243,.92)', bgStroke: false });
    } else if (!d.onOuter) {
      text(ctx, 'E = 0', Math.min(px + 6, 388), py + 24, { size: 11.5, weight: 800, color: COL.j, bg: 'rgba(251,249,243,.92)', bgStroke: false });
    }
    probe(ctx, px, py, 'P', !d.onOuter && d.Emag > 0 ? COL.e : COL.j, 7);
    // core radius a on the axis
    dimension(ctx, cx, cy, cx + apx, cy, 'a', { off: -14, color: PAL.copper, labelColor: PAL.ink2 });
    // bottom key: which circle is the core (a) and which is the shield (b)
    circle(ctx, 56, 421, 4.6, { color: COL.pos, width: 2, fill: 'rgba(225,29,72,.22)' });
    text(ctx, `core, radius a = ${fnum(p.a, 3)} cm`, 67, 421, { size: 10.4, weight: 700, color: PAL.ink2 });
    circle(ctx, 250, 421, 4.6, { color: COL.neg, width: 2.4, fill: 'rgba(2,132,199,.16)' });
    text(ctx, `shield, radius b = ${fnum(p.b, 3)} cm`, 261, 421, { size: 10.4, weight: 700, color: PAL.ink2 });
    // readout ledger (placed below the 3-D pilot button)
    const regShort = d.region === 'in the core (r < a)' ? 'core (r < a)'
      : d.region === 'on the core surface (r = a)' ? 'core surface (r = a)'
        : d.region === 'in the gap (a < r < b)' ? 'gap (a < r < b)'
          : d.region === 'on the shield (r = b)' ? 'shield (r = b)' : 'outside (r > b)';
    const lines = [
      ['Field at r: |E|', d.onOuter ? 'jump at r = b' : `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['Gaussian cylinder region', regShort, d.inCore ? COL.pos : d.inGap ? COL.e : d.onOuter ? COL.f : COL.j],
      ['Outer surface density σ_outer', `${fnum(d.sigmaOuter * 1e9, 4)} nC/m²`, COL.neg],
      ['Core charge per unit length', `${fnum(d.lamCore * 1e9, 4)} nC/m`, COL.pos],
      ['Outer charge per unit length', `${fnum(d.lamOuter * 1e9, 4)} nC/m`, COL.neg],
      ['Enclosed charge per unit length', Number.isNaN(d.QencPerLen) ? 'not defined at r = b' : `${fnum(d.QencPerLen * 1e9, 4)} nC/m`, COL.a],
    ];
    const ledH = ledger(ctx, 432, 48, 312, 'Neutral coaxial cable (Problem 20A)', lines);
    // short notes under the ledger
    const notes = [
      ['r < a:  E = ρr/(2ε₀), rising from zero', COL.pos],
      ['a < r < b:  E = ρa²/(2ε₀r), falling as 1/r', COL.e],
      ['r > b:  E = 0, the cable is shielded outside', COL.j],
      ['Neutrality fixes σ_outer so that 2πbσ_outer = −ρπa².', PAL.ink2],
      ['Hence σ_outer = −ρa²/(2b), fixed by neutrality.', PAL.ink2],
    ];
    notes.forEach((nt, i) => tip(ctx, nt[0], 432, 48 + ledH + 24 + i * 21, { color: nt[1] }));
    // inset: |E| against r across the three regions (the gap at r = b is the jump)
    curveInset(ctx, 462, 322, 282, 114, {
      title: '|E| vs r across the cable (V/m)', xMin: 0, xMax: 6,
      fn: (rcm) => C2.coax20aField(d.rho, d.a, d.b, rcm / 100), curX: p.r,
    });
    footer(ctx, 'Drag the violet Gaussian cylinder outward: the field rises in the core, falls in the gap, and vanishes outside.', H);
    void line; void charge; void clamp; void bg; void note; void infoPanel;
  },
  readouts(p, d) {
    return [
      ro('Field at the Gaussian radius |E|', d.onOuter ? 'undefined (jump)' : fnum(d.Emag, 4), d.onOuter ? '' : 'V/m', COL.e),
      ro('Region of the Gaussian cylinder', d.region, '', d.inCore ? COL.pos : d.inGap ? COL.e : d.onOuter ? COL.f : COL.j),
      ro('Outer surface density σ_outer = −ρa²/(2b)', fnum(d.sigmaOuter * 1e9, 4), 'nC/m²', COL.neg),
      ro('Core charge per unit length ρπa²', fnum(d.lamCore * 1e9, 4), 'nC/m', COL.pos),
      ro('Outer charge per unit length 2πbσ_outer', fnum(d.lamOuter * 1e9, 4), 'nC/m', COL.neg),
      ro('Enclosed charge per unit length', Number.isNaN(d.QencPerLen) ? 'ambiguous' : fnum(d.QencPerLen * 1e9, 4), Number.isNaN(d.QencPerLen) ? '' : 'nC/m', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Inside the core (r < a): Gaussian cylinder of radius r encloses ρπr²L', tex: String.raw`E\,(2\pi rL)=\frac{\rho\,\pi r^2L}{\varepsilon_0}\quad\Rightarrow\quad E=\frac{\rho r}{2\varepsilon_0}` },
    { tag: 'In the gap (a < r < b): the whole core charge ρπa²L is enclosed', tex: String.raw`E\,(2\pi rL)=\frac{\rho\,\pi a^2L}{\varepsilon_0}\quad\Rightarrow\quad E=\frac{\rho a^2}{2\varepsilon_0 r}` },
    { tag: 'Outer conductor neutral: its total charge per unit length must cancel the core', tex: String.raw`\sigma_{\text{outer}}\,(2\pi b)=-\rho\,\pi a^2\quad\Rightarrow\quad \sigma_{\text{outer}}=-\frac{\rho a^2}{2b}=${fnum(d.sigmaOuter * 1e9, 4)}\ \text{nC/m}^2` },
    { tag: 'Outside the cable (r > b): enclosed charge per unit length is zero', tex: String.raw`E\,(2\pi rL)=\frac{(\rho\pi a^2-2\pi b|\sigma_{\text{outer}}|)L}{\varepsilon_0}=0\quad\Rightarrow\quad E=0` },
    { tag: 'Field at the current Gaussian radius r', tex: String.raw`r=${fnum(d.r * 100, 3)}\ \text{cm}\quad\Rightarrow\quad E=${Number.isNaN(d.Emag) ? '\\text{jump at }r=b' : fnum(d.Emag, 4) + '\\ \\text{V/m}'}` },
  ],
  presets: [
    { label: 'Default: ρ = 2 µC/m³, a = 1 cm, b = 3 cm, r = 1.5 cm (gap)', params: { rhoV: 2, a: 1, b: 3, r: 1.5 } },
    { label: 'Gaussian cylinder inside the core (r = 0.5 cm)', params: { rhoV: 2, a: 1, b: 3, r: 0.5 } },
    { label: 'At the core surface (r = 1 cm)', params: { rhoV: 2, a: 1, b: 3, r: 1 } },
    { label: 'Outside the shield (r = 4 cm): E = 0', params: { rhoV: 2, a: 1, b: 3, r: 4 } },
    { label: 'Dense core in a wider cable (ρ = 10 µC/m³, a = 1.5 cm, b = 4 cm, r = 2.5 cm)', params: { rhoV: 10, a: 1.5, b: 4, r: 2.5 } },
    { label: 'Thin core, thick shield, far point (ρ = 5 µC/m³, a = 0.5 cm, b = 2 cm, r = 6 cm)', params: { rhoV: 5, a: 0.5, b: 2, r: 6 } },
  ],
  steps: [
    { title: 'A neutral cable: what charge sits where?', params: { rhoV: 2, a: 1, b: 3, r: 1.5 }, text: 'The core \\(r&lt;a\\) carries a uniform positive density \\(\\rho\\), so each metre holds \\(\\rho\\pi a^2\\) of charge. The outer conductor is neutral: it must carry the opposite charge per metre. That charge sits on its inner surface at \\(r=b\\), with \\(\\sigma_{\\text{outer}}=-\\rho a^2/(2b)\\).' },
    { title: 'Inside the core', params: { rhoV: 2, a: 1, b: 3, r: 0.5 }, text: 'For a coaxial Gaussian cylinder of radius \\(r&lt;a\\) and length \\(L\\), the enclosed charge is \\(\\rho\\pi r^2L\\). The flux is \\(E\\,2\\pi rL\\), so \\(E=\\rho r/(2\\varepsilon_0)\\): zero on the axis and growing in direct proportion to \\(r\\). At \\(r=0.5\\) cm the readout shows about 565 V/m.' },
    { title: 'In the gap', params: { rhoV: 2, a: 1, b: 3, r: 1.5 }, text: 'For \\(a&lt;r&lt;b\\) the Gaussian cylinder encloses the whole core charge per metre, \\(\\rho\\pi a^2\\), but none of the outer surface charge yet. Hence \\(E\\,2\\pi rL=\\rho\\pi a^2L/\\varepsilon_0\\), giving \\(E=\\rho a^2/(2\\varepsilon_0r)\\) — about 753 V/m at \\(r=1.5\\) cm. At \\(r=a\\) the two formulas agree.' },
    { title: 'Outside the shield', params: { rhoV: 2, a: 1, b: 3, r: 4 }, text: 'Beyond \\(r=b\\) the Gaussian cylinder encloses the positive core charge and the equally large negative charge on the outer conductor. The net charge per metre is zero, so \\(E=0\\) everywhere outside the cable. That is shielding: a neutral coaxial cable produces no field outside.' },
    { title: 'The price of neutrality', params: { rhoV: 10, a: 1.5, b: 4, r: 2.5 }, text: 'Make the core denser and wider and the required surface charge becomes large and negative: \\(\\sigma_{\\text{outer}}=-\\rho a^2/(2b)\\). The field in the gap is strong near the core and falls as \\(1/r\\). Exactly at \\(r=b\\) the surface charge sheet makes the field jump from \\(\\rho a^2/(2\\varepsilon_0b)\\) down to zero.' },
  ],
});