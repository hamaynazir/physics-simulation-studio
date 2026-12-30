// 2.6 Problem 22 - potential inside and outside a uniformly charged solid sphere.
import { COL, bg, text, arrow, line, circle, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const q = p.q * 1e-9, R = p.R / 100, rho = p.rho, r = rho * R;
  const V = C2.uniformSpherePotential(q, R, r);
  const E = Math.abs(C2.uniformSphereField(q, R, r));
  const Vsurf = C2.KE * q / R;
  const Vc = 1.5 * Vsurf;
  const Esurf = Math.abs(C2.KE * q / (R * R));
  const onSurf = Math.abs(rho - 1) < 1e-9;
  const inside = rho < 1 - 1e-9;
  const region = onSurf ? 'at the surface (r = R)' : inside ? 'inside the sphere (r < R)' : 'outside the sphere (r > R)';
  return { q, R, rho, r, V, E, Vsurf, Vc, Esurf, onSurf, inside, region };
};

export default defineSim({
  id: 'sim26prob22', title: 'Problem 22: potential inside and outside a uniformly charged sphere',
  kicker: 'Worked problem · §2.6',
  sub: 'A solid sphere of radius R carries charge q spread uniformly through its volume. Outside, V = kq/r, exactly like a point charge at the centre. Inside, the field E = kqr/R³ grows linearly from zero, so the potential is a downward parabola: V = (kq/2R)(3 − r²/R²). It is flat at the centre, V(0) = 3kq/2R, and joins smoothly onto kq/R at the surface.',
  hint: 'Drag horizontally to move the probe radius r through the sphere and beyond it',
  params: [
    { key: 'q', label: 'Sphere charge <span class="sym">q</span>', min: -10, max: 10, step: 0.5, value: 4, unit: 'nC' },
    { key: 'R', label: 'Sphere radius <span class="sym">R</span>', min: 1, max: 8, step: 0.5, value: 3, unit: 'cm' },
    { key: 'rho', label: 'Probe radius ratio <span class="sym">r/R</span>', min: 0.2, max: 2.4, step: 0.05, value: 0.6 },
  ],
  drag: { x: 'rho' },
  legend: [
    { color: COL.b, label: 'Uniformly charged solid sphere' }, { color: COL.a, label: 'Probe radius r' }, { color: COL.e, label: 'Field E at the probe' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 176, cy = 230, Rpx = 40 + ((p.R - 1) / 7) * 40, rpx = Rpx * p.rho;
    const pos = p.q >= 0;
    circle(ctx, cx, cy, Rpx, { color: COL.b, width: 2.8, fill: 'rgba(37,99,235,.11)' });
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const dx = i * Rpx * 0.34, dy = j * Rpx * 0.34, rad = Math.hypot(dx, dy) / Rpx;
      if (rad > 0.84) continue;
      text(ctx, pos ? '+' : '−', cx + dx, cy + dy + 3.5, { size: 8.5 + 3.5 * rad, weight: 800, color: COL.b, align: 'center', alpha: 0.3 + 0.45 * rad });
    }
    if (p.q !== 0) for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.2, c = Math.cos(a), s = Math.sin(a);
      const rA = Rpx * 0.36, rB = Rpx * 0.76;
      if (pos) arrow(ctx, cx + c * rA, cy + s * rA, cx + c * rB, cy + s * rB, { color: 'rgba(249,115,22,.5)', width: 1.6, head: 5 });
      else arrow(ctx, cx + c * rB, cy + s * rB, cx + c * rA, cy + s * rA, { color: 'rgba(249,115,22,.5)', width: 1.6, head: 5 });
    }
    // probe radius ring
    circle(ctx, cx, cy, rpx, { color: COL.a, width: 1.8, dash: [6, 5], fill: 'rgba(124,58,237,.05)' });
    text(ctx, d.inside ? 'V = (kq/2R)(3 − r²/R²)' : d.onSurf ? 'V = kq/R at the surface' : 'V = kq/r outside', cx, Math.max(20, cy - Math.max(Rpx, rpx) - 12), { size: 10.5, weight: 800, color: d.inside ? COL.a : d.inside === false && d.onSurf ? COL.j : COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    const px = cx + rpx, py = cy;
    const ratio = d.inside || d.onSurf ? d.rho : 1 / (d.rho * d.rho);
    if (p.q !== 0 && ratio > 1e-9) {
      const len = 12 + 62 * Math.min(1, ratio), s = pos ? 1 : -1;
      // keep the arrow on canvas
      const l2 = Math.min(len, 420 - px);
      if (l2 > 8) {
        arrow(ctx, px, py, px + s * l2, py, { color: COL.e, width: 3.6, head: 11, glow: 6 });
        text(ctx, 'E', px + s * (l2 + 9), py - 11, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
      }
    }
    probe(ctx, px, py, 'P', COL.a, 7);
    dimension(ctx, cx, cy + 42, px, cy + 42, `r = ${fnum(d.r * 100, 3)} cm`, { off: 14, color: COL.a });
    text(ctx, `R = ${fnum(p.R, 3)} cm`, cx, cy + 84, { size: 10.8, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, `V = ${fnum(d.V, 4)} V`, Math.min(px, 372), py - 26, { size: 11.2, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    const lines = [
      ['Potential at the probe V(r)', `${fnum(d.V, 4)} V`, COL.a],
      ['Field at the probe |E|', `${fnum(d.E / 1000, 4)} kV/m`, COL.e],
      ['Region of the probe', d.region, COL.a],
      ['Centre potential V(0) = 3kq/2R', `${fnum(d.Vc, 4)} V`, COL.b],
      ['Surface potential V(R) = kq/R', `${fnum(d.Vsurf, 4)} V`, COL.b],
      ['Probe radius r', `${fnum(d.r * 100, 3)} cm`, COL.a],
    ];
    infoPanel(ctx, 442, 22, 302, 'Potential of a uniform solid sphere', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'r < R: V = (kq/2R)(3 − r²/R²): a parabola.', 442, 186, { size: 10.5, color: COL.ink2 });
    note(ctx, 'r > R: V = kq/r, same as a point charge', 442, 208, { size: 10.5, color: COL.ink2 });
    note(ctx, 'at the centre.', 442, 223, { size: 10.5, color: COL.ink2 });
    note(ctx, 'At r = R both formulas give V = kq/R.', 442, 244, { size: 10.5, color: COL.j });
    note(ctx, 'Inside, E = kqr/R³: zero at the centre, linear in r.', 442, 266, { size: 10.5, color: COL.e });
    note(ctx, 'So V is flat at the centre and V(0) = 1.5 V(R).', 442, 288, { size: 10.5, color: COL.ink2 });
    text(ctx, 'Drag the probe outward: the potential falls smoothly through r = R — no jump in V, no kink in its slope.', 16, H - 14, { size: 10.3, weight: 600, color: COL.muted });
    void line; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Potential at the probe V(r)', fnum(d.V, 4), 'V', COL.a),
      ro('Field at the probe |E|', fnum(d.E / 1000, 4), 'kV/m', COL.e),
      ro('Region of the probe', d.region, '', COL.a),
      ro('Centre potential V(0) = 3kq/2R', fnum(d.Vc, 4), 'V', COL.b),
      ro('Surface potential V(R) = kq/R', fnum(d.Vsurf, 4), 'V', COL.b),
      ro('Probe radius r', fnum(d.r * 100, 3), 'cm', COL.a),
    ];
  },
  equations: (p, d) => [
    { tag: 'Inside the sphere: r ≤ R', tex: String.raw`V(r)=\frac{kq}{2R}\left(3-\frac{r^2}{R^2}\right)\qquad (r\le R)` },
    { tag: 'Outside the sphere: r ≥ R', tex: String.raw`V(r)=\frac{kq}{r}\qquad (r\ge R)` },
    { tag: 'Field is minus the slope of V', tex: String.raw`E_r=\frac{kqr}{R^3}\ (r<R),\qquad E_r=\frac{kq}{r^2}\ (r>R)` },
    { tag: 'At the centre and at the surface', tex: String.raw`V(0)=\frac{3kq}{2R}=${fnum(d.Vc, 4)}\ \text{V},\quad V(R)=\frac{kq}{R}=${fnum(d.Vsurf, 4)}\ \text{V}` },
    { tag: 'Current probe position and potential', tex: String.raw`r=${fnum(d.r * 100, 3)}\ \text{cm}\ \Rightarrow\ V=${fnum(d.V, 4)}\ \text{V},\ \ |E|=${fnum(d.E / 1000, 4)}\ \text{kV/m}` },
  ],
  presets: [
    { label: 'Probe inside (q = 4 nC, R = 3 cm, r = 0.6 R)', params: { q: 4, R: 3, rho: 0.6 } },
    { label: 'Probe outside (r = 2 R)', params: { q: 4, R: 3, rho: 2 } },
    { label: 'Probe on the surface (r = R)', params: { q: 4, R: 3, rho: 1 } },
    { label: 'Negative sphere (q = −4 nC, R = 4 cm, r = 1.5 R)', params: { q: -4, R: 4, rho: 1.5 } },
    { label: 'Bigger, more charged sphere, probe near the centre (q = 8 nC, R = 6 cm, r = 0.3 R)', params: { q: 8, R: 6, rho: 0.3 } },
  ],
  steps: [
    { title: 'Outside: like a point charge', params: { q: 4, R: 3, rho: 2 }, text: 'Outside the sphere the whole charge acts as if it sat at the centre, so \\(V=kq/r\\). With \\(q=4\\) nC and \\(r=2R=6\\) cm this gives \\(V\\approx599\\) V, and the field is \\(E=kq/r^2\\approx10.0\\) kV/m pointing outward.' },
    { title: 'On the surface: the joining value', params: { q: 4, R: 3, rho: 1 }, text: 'At \\(r=R=3\\) cm, \\(V=kq/R\\approx1198\\) V and \\(E=kq/R^2\\approx40.0\\) kV/m. The inside and outside formulas agree here, and their slopes agree too: the field is continuous at the surface of a volume distribution — there is no surface charge to make it jump.' },
    { title: 'Inside: a downward parabola', params: { q: 4, R: 3, rho: 0.6 }, text: 'Inside, Gauss’s law gives \\(E=kqr/R^3\\), so the potential falls as \\(r^2\\): \\(V=(kq/2R)(3-r^2/R^2)\\). At \\(r=0.6R\\) this is \\(V\\approx1582\\) V — higher than the surface value 1198 V, because the outward field keeps doing positive work on a test charge as it moves out from 0.6R to R.' },
    { title: 'Flat at the centre', params: { q: 4, R: 3, rho: 0.2 }, text: 'At the centre \\(E=0\\), so the potential has zero slope there: it is flat at the top of the parabola with \\(V(0)=3kq/2R=1.5\\,kq/R\\approx1798\\) V. Even at \\(r=0.2R\\) the field is only \\(0.2\\) times its surface value (\\(\\approx8.0\\) kV/m) and \\(V\\approx1774\\) V is still close to the centre value.' },
    { title: 'Flip the charge sign', params: { q: -4, R: 4, rho: 1.5 }, text: 'For a negative sphere every potential and field flips sign: \\(V\\approx-599\\) V at \\(r=1.5R=6\\) cm, rising toward zero as \\(r\\to\\infty\\), and the interior parabola becomes an upward bowl with \\(V(0)=-1.5\\,k|q|/R\\). The shape of \\(V(r)\\) is simply mirrored through zero.' },
  ],
});