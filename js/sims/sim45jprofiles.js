// Problems 3, 5(b), 12(b) — radial current-density profiles J(ρ) in a cylindrical wire:
// linear (kρ), inverse (α/ρ) and uniform. Integrates I_enc numerically and compares to the closed forms.
import { COL, bg, text, panel, circle, dot, polyline, FONT, TAU, drawGraph, clamp, arrow } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { MU0, alphaJoverRho, kForJproportionalR } from '../core/physics.js';

const A_WIRE = 0.006; // wire radius a = 6 mm

function profileFns(mode, I, a) {
  if (mode === 'linear') {
    const k = kForJproportionalR(I, a);
    return { k, alpha: 0, J: (rho) => (3 * I * rho) / (2 * Math.PI * a ** 3), Ienc: (rho) => I * (rho / a) ** 3, J0: k * a, label: 'J = k ρ', kLabel: 'k' };
  }
  if (mode === 'inverse') {
    const alpha = alphaJoverRho(I, a);
    return { k: 0, alpha, J: (rho) => alpha / Math.max(rho, 1e-9), Ienc: (rho) => I * (rho / a), J0: alpha / a, label: 'J = α / ρ', kLabel: 'α' };
  }
  return { k: 0, alpha: 0, J: () => I / (Math.PI * a * a), Ienc: (rho) => I * (rho / a) ** 2, J0: I / (Math.PI * a * a), label: 'J = uniform', kLabel: 'J' };
}

// Numerical check: I_enc = ∫0^r J(ρ) 2πρ dρ (midpoint rule, 4000 panels).
function numericIenc(J, r, n = 4000) {
  let sum = 0; const h = r / n;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * h; sum += J(x) * 2 * Math.PI * x * h; }
  return sum;
}

export default {
  id: 'sim45jprofiles', title: 'Current-density profiles: Problems 3, 5(b) and 12(b)', kicker: 'Worked problems · §4.5',
  sub: 'A cylindrical wire of radius a carries a total current I with a non-uniform density J(ρ). Pick a profile, move the probe radius and see how much current is enclosed — the integral that Ampère’s law needs.',
  aspect: 1.62, animate: false, hint: 'Adjust ρ / a with the slider',
  params: [
    { key: 'mode', label: 'Profile J(ρ)', type: 'seg', value: 'linear', options: [{ value: 'linear', label: 'J = kρ (Prob. 3, 12b)' }, { value: 'inverse', label: 'J = α/ρ (Prob. 5b)' }, { value: 'uniform', label: 'Uniform' }] },
    { key: 'I', label: 'Total current <span class="sym">I</span>', min: 1, max: 20, step: 0.5, value: 6, unit: 'A' },
    { key: 'a', label: 'Wire radius <span class="sym">a</span>', min: 3, max: 10, step: 0.5, value: 6, fmt: (v) => `${v.toFixed(1)} mm` },
    { key: 'x', label: 'Probe radius <span class="sym">ρ / a</span>', min: 0.05, max: 1, step: 0.01, value: 0.6, fmt: (v) => v.toFixed(2) },
  ],
  legend: [
    { color: COL.j, label: 'Volume current density J(ρ)' },
    { color: COL.e, label: 'Enclosed current I_enc(ρ)' },
    { color: COL.b, label: 'B(ρ) inside the wire (∝ I_enc/ρ)', kind: 'line' },
  ],
  presets: [
    { label: 'Problem 3: J = kρ', params: { mode: 'linear', I: 6, a: 6, x: 0.6 } },
    { label: 'Problem 5(b): J = α/ρ', params: { mode: 'inverse', I: 6, a: 6, x: 0.6 } },
    { label: 'Problem 12(b): I_enc = I r³/a³', params: { mode: 'linear', I: 12, a: 8, x: 0.8 } },
    { label: 'Uniform for comparison', params: { mode: 'uniform', I: 6, a: 6, x: 0.6 } },
  ],
  derive: (p) => {
    const a = p.a / 1000, rho = p.x * a, I = p.I;
    const fn = profileFns(p.mode, I, a);
    return { a, rho, I, fn, Jat: fn.J(rho), Ienc: fn.Ienc(rho), IencNum: numericIenc(fn.J, rho), frac: fn.Ienc(rho) / I };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    // ---------- left: cross-section ----------
    const cx = W * 0.25, cy = H * 0.52, R = Math.min(W * 0.17, H * 0.33);
    panel(ctx, 12, 12, W * 0.5 - 18, H - 24, { fill: 'rgba(255,255,255,.6)' });
    text(ctx, 'CROSS-SECTION (looking down the wire)', 24, 28, { size: 10, weight: 800, color: COL.faint });
    // density shading rings
    const NR = 26;
    for (let i = NR; i >= 1; i--) {
      const r = (i / NR) * R, r1 = ((i - 0.5) / NR) * R;
      const j = d.fn.J((r1 / R) * d.a) / d.fn.J(a_eq(d));
      const alpha = clamp(j, 0, 1.2) * 0.72;
      circle(ctx, cx, cy, r, { fill: `rgba(22,163,74,${alpha.toFixed(3)})`, stroke: false });
    }
    circle(ctx, cx, cy, R, { color: COL.jDark, width: 2 });
    // probe ring
    const Rp = p.x * R;
    const RpClamped = clamp(Rp, 3, R);
    circle(ctx, cx, cy, RpClamped, { color: COL.e, width: 2.2, dash: [6, 4] });
    circle(ctx, cx, cy, Math.min(R, R * 0.5), { color: 'rgba(255,255,255,.35)', width: 1, dash: [3, 4] });
    // probe handle
    const hx = cx + RpClamped, hy = cy;
    dot(ctx, hx, hy, 6, COL.e, { ring: '#fff', ringW: 2 });
    text(ctx, `ρ = ${fmt(p.x * p.a, 3)} mm`, clamp(hx, cx + 46, W * 0.5 - 60), cy - R - 12, { size: 11.5, weight: 700, color: COL.e, align: 'center', bg: 'rgba(255,255,255,.88)' });
    // radius arrow
    arrow(ctx, cx, cy, cx + R * 0.999, cy, { color: COL.ink2, width: 1.3, head: 6, alpha: 0.55 });
    text(ctx, 'a', cx + R * 0.5, cy + 12, { size: 13, weight: 700, italic: true, family: FONT.serif, color: COL.ink2, align: 'center', bg: 'rgba(255,255,255,.7)' });
    text(ctx, `${p.mode === 'linear' ? 'J ∝ ρ  (brighter = more current)' : p.mode === 'inverse' ? 'J ∝ 1/ρ (singular on the axis)' : 'J uniform'}`, cx, cy + R + 22, { size: 10.5, color: COL.muted, align: 'center' });
    text(ctx, d.fn.label, W * 0.5 - 26, H - 20, { size: 14, weight: 700, italic: true, family: FONT.serif, color: COL.jDark, align: 'right' });

    // ---------- right: inset graph J(ρ) and B(ρ) ----------
    const gx = W * 0.53, gw = W - gx - 14;
    const gh = (H - 46) / 2;
    // J vs rho (normalised to J(a) or max)
    // J = α/ρ diverges on the axis; cap the plotted curve at the value reached at ρ = 0.02a (50·α/a)
    // so the autoscaled graph stays readable. The probe (x ≥ 0.05) always lies inside the cap.
    const Jcap = p.mode === 'inverse' ? d.fn.alpha / (d.a * 0.02) : Infinity;
    const Jcurve = (x) => Math.min(d.fn.J(x / 1000), Jcap) * 1e-3;
    drawGraph(ctx, {
      x: gx, y: 12, w: gw, h: gh, title: 'J(ρ)', xmin: 0, xmax: p.a, xlabel: 'ρ (mm)', ylabel: 'J', padL: 46, padB: 24, padT: 22,
      xfmt: (v) => v.toFixed(1), yfmt: (v) => v === 0 ? '0' : (Math.abs(v) >= 1e5 ? (v / 1e5).toFixed(1) + 'e5' : v.toPrecision(2)),
      curves: [{ fn: Jcurve, color: COL.j, width: 2.4 }], // kA/m²
      vlines: [{ x: p.x * p.a, color: COL.e, label: '' }],
      points: [{ x: p.x * p.a, y: Math.min(d.Jat, Jcap) * 1e-3, color: COL.e }],
    });
    // B(rho) inside: mu0 Ienc(rho)/(2 pi rho)
    const B_of = (rhoMm) => { const r = rhoMm / 1000; if (r < 1e-9) return p.mode === 'inverse' ? MU0 * p.I / (2 * Math.PI * d.a) : 0; return MU0 * d.fn.Ienc(r) / (2 * Math.PI * r); };
    const Bmax = MU0 * p.I / (2 * Math.PI * d.a) * (p.mode === 'inverse' ? 1.05 : 1.0) * 1e6;
    drawGraph(ctx, {
      x: gx, y: 12 + gh + 12, w: gw, h: gh, title: 'B(ρ) inside (µT)', xmin: 0, xmax: p.a, xlabel: 'ρ (mm)', ylabel: 'B (µT)', padL: 46, padB: 24, padT: 22,
      xfmt: (v) => v.toFixed(1), yfmt: (v) => v.toPrecision(2), ymin: 0, ymax: Bmax,
      curves: [{ fn: (x) => B_of(x) * 1e6, color: COL.b, width: 2.4 }],
      vlines: [{ x: p.x * p.a, color: COL.e }],
      points: [{ x: p.x * p.a, y: B_of(p.x * p.a) * 1e6, color: COL.e }],
    });
    void polyline; void TAU;
  },
  readouts(p, d, s) {
    const pct = `${fmt(d.frac * 100, 3)} %`;
    const list = [
      { label: 'Inside probe radius ρ', value: fmt(d.rho * 1000, 3), unit: 'mm', color: COL.e },
      { label: 'J at the probe', value: fmt(d.Jat, 3), unit: 'A/m²', color: COL.j },
      { label: 'Enclosed current I_enc', value: fmt(d.Ienc, 4), unit: 'A', color: COL.e },
      { label: 'Fraction enclosed', value: pct, color: COL.b },
    ];
    if (p.mode === 'linear') list.push({ label: 'Constant k = 3I/(2πa³)', value: fmt(d.fn.k, 4), unit: 'A/m³', color: COL.ink2 }, { label: 'I_enc = I ρ³/a³ (analytic)', value: fmt(d.IencNum, 4), unit: 'A ✓ numeric', color: COL.muted });
    else if (p.mode === 'inverse') list.push({ label: 'Constant α = I/(2πa)', value: fmt(d.fn.alpha, 4), unit: 'A/m', color: COL.ink2 }, { label: 'I_enc = I ρ/a (analytic)', value: fmt(d.IencNum, 4), unit: 'A ✓ numeric', color: COL.muted });
    else list.push({ label: 'Uniform J = I/(πa²)', value: fmt(d.fn.J0, 3), unit: 'A/m²', color: COL.ink2 }, { label: 'I_enc = I ρ²/a²', value: fmt(d.IencNum, 4), unit: 'A ✓ numeric', color: COL.muted });
    void s;
    return list;
  },
  equations: (p, d) => {
    if (p.mode === 'linear') return [
      { tag: 'Profile J = kρ', tex: String.raw`J(\rho)=k\rho,\qquad I=\int_0^a k\rho\,(2\pi\rho\,d\rho)=2\pi k\int_0^a\rho^2d\rho=\frac{2}{3}\pi k a^3` },
      { tag: 'Problem 3 — solve for k with the chosen I and a', tex: String.raw`k=\frac{3I}{2\pi a^3}=\frac{3(${texNum(d.I, 3)})}{2\pi(${texNum(d.a, 3)})^3}=${texNum(d.fn.k, 3)}\\ \\text{A/m}^3` },
      { tag: 'Problem 12(b) - current enclosed by radius r', tex: String.raw`I_{\rm enc}(r)=\int_0^r k\rho\,2\pi\rho\,d\rho=\frac{2}{3}\pi k r^3=I\frac{r^3}{a^3}` },
      { tag: 'Ampere\'s law gives the field inside (r < a)', tex: String.raw`B(2\pi r)=\mu_0 I_{\rm enc}\quad\Rightarrow\quad \vB=\frac{\mu_0 I r^2}{2\pi a^3}\,\hat{\boldsymbol{\phi}}` },
    ];
    if (p.mode === 'inverse') return [
      { tag: 'Problem 5(b) — profile J = α/ρ', tex: String.raw`J=\frac{\alpha}{\rho},\qquad I=\int_0^a \frac{\alpha}{\rho}\,2\pi\rho\,d\rho=2\pi\alpha\int_0^a d\rho=2\pi\alpha a` },
      { tag: 'Constant α', tex: String.raw`\alpha=\frac{I}{2\pi a}=\frac{${texNum(d.I, 3)}}{2\pi(${texNum(d.a, 3)})}=${texNum(d.fn.alpha, 3)}\\ \\text{A/m}\quad\Longrightarrow\quad J(\rho)=\frac{I}{2\pi a\rho}` },
      { tag: 'Enclosed current', tex: String.raw`I_{\rm enc}(\rho)=\frac{I}{a}\,\rho\ \ (0<\rho<a)` },
    ];
    return [
      { tag: 'Uniform current density (reference)', tex: String.raw`J=\frac{I}{\pi a^2}=${texNum(d.fn.J0, 3)}\\ \\text{A/m}^2,\qquad I_{\rm enc}(\rho)=I\frac{\rho^2}{a^2}` },
    ];
  },
  steps: [
    { title: 'Problem 3: J = kρ — integrate over rings', params: { mode: 'linear', I: 6, a: 6, x: 0.6 },
      text: 'Divide the cross-section into thin rings of radius \\(\\rho\\) and width \\(d\\rho\\); each has area \\(2\\pi\\rho\\,d\\rho\\). Then \\(I=\\int k\\rho\\,2\\pi\\rho\\,d\\rho=2\\pi k a^3/3\\), so \\(k=3I/2\\pi a^3\\). For \\(I=6\\) A and \\(a=6\\) mm, \\(k=1.326\\times10^{7}\\) A/m³.' },
    { title: 'Enclosed current grows as ρ³', params: { mode: 'linear', I: 6, a: 6, x: 0.5 },
      text: 'At half the radius only \\((1/2)^3=1/8=12.5\\%\\) of the current is enclosed, because the outer rings carry most of it. That is why the field inside such a wire, \\(B=\\mu_0 I\\rho^2/2\\pi a^3\\), rises like \\(\\rho^2\\), not linearly.' },
    { title: 'Problem 5(b): J = α/ρ', params: { mode: 'inverse', I: 6, a: 6, x: 0.6 },
      text: 'Now the rings at small \\(\\rho\\) carry more current per unit area, but the area \\(2\\pi\\rho\\,d\\rho\\) also shrinks: the two \\(\\rho\\) factors cancel and the current enclosed is simply proportional to \\(\\rho\\). \\(I=2\\pi\\alpha a\\), so \\(\\alpha=I/2\\pi a\\) and \\(I_{\\rm enc}=I\\rho/a\\).' },
    { title: 'Field for J = α/ρ stays constant inside', params: { mode: 'inverse', I: 6, a: 6, x: 0.3 },
      text: 'Ampère: \\(B\\,2\\pi\\rho=\\mu_0 I_{\\rm enc}=\\mu_0 I\\rho/a\\), so \\(B=\\mu_0 I/2\\pi a\\) — independent of \\(\\rho\\) throughout the wire. (The graph of B(ρ) is flat inside; the density itself diverges at the axis, which is why the lecture’s diagram of the wire is to be read as a limit.)' },
    { title: 'Uniform vs non-uniform', params: { mode: 'uniform', I: 6, a: 6, x: 0.6 },
      text: 'With uniform \\(J\\), \\(I_{\\rm enc}=I\\rho^2/a^2\\). Compare the three curves at \\(\\rho=0.6a\\): linear profile 21.6 %, inverse profile 60 %, uniform 36 %. The <em>total</em> current is 6 A in every case — profiles change only how it is shared across the cross-section.' },
  ],
  quiz: [
    { q: 'The current density in a wire of radius a is J = kρ. The total current is',
      options: ['2πka²', '(2/3)πka³', '(1/2)πka³', 'πka²'], answer: 1,
      explain: '\\(I=\\int_0^a k\\rho\\,2\\pi\\rho\\,d\\rho=2\\pi k[a^3/3]=\\frac{2}{3}\\pi k a^3\\) — Problem 3.' },
    { q: 'If J = α/ρ in a wire of radius a and total current I, then α equals',
      options: ['I/(2πa)', 'I/(πa²)', '2πIa', 'I/(πa)'], answer: 0,
      explain: '\\(I=\\int_0^a (\\alpha/\\rho)2\\pi\\rho\\,d\\rho=2\\pi\\alpha a\\), hence \\(\\alpha=I/(2\\pi a)\\) — Problem 5(b).' },
    { q: 'For the J = kρ wire, the fraction of the total current enclosed within radius r < a is',
      options: ['r/a', '(r/a)²', '(r/a)³', 'It is constant'], answer: 2,
      explain: '\\(I_{\\rm enc}=2\\pi k r^3/3\\) and \\(I=2\\pi k a^3/3\\), so the ratio is \\((r/a)^3\\). This produces \\(B\\propto r^2\\) inside the wire — Problem 12(b).' },
  ],
};

function a_eq(d) { return d.a; }
