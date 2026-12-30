// §4.2 — Right-hand rule: field circles around a long straight current-carrying wire.
import { COL, bg, text, polyline, dot, circle, FONT, TAU, panel, arrow, currentSymbol, clamp, bg as fillBg } from '../core/draw.js';
import { defaultOrbit, projector, axes3, arrow3, line3, label3 } from '../core/orbit.js';
import { compass } from './_common.js';
import { fmt, texNum, autoUnit, rad } from '../core/vec.js';
import { fieldInfiniteWire } from '../core/physics.js';

export default {
  id: 'sim42', title: 'The right-hand rule around a straight wire', kicker: 'Exploration · §4.2',
  sub: 'A steady current produces a magnetic field that circles the wire. Rotate the 3-D view, reverse the current and move the probe to see the field magnitude and direction change.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.95, 0.36, 1),
  hint: 'Drag to rotate · scroll to zoom · double-click to reset',
  params: [
    { key: 'dir', label: 'Current direction', type: 'seg', value: 1, options: [{ value: 1, label: 'Out of top view (↑)' }, { value: -1, label: 'Into top view (↓)' }] },
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 1, max: 20, step: 0.5, value: 10, unit: 'A' },
    { key: 'r', label: 'Probe distance <span class="sym">r</span>', min: 0.02, max: 0.16, step: 0.005, value: 0.08, fmt: (v) => `${(v * 100).toFixed(1)} cm` },
    { key: 'phi', label: 'Probe angle <span class="sym">φ</span>', min: 0, max: 330, step: 15, value: 30, unit: '°' },
  ],
  legend: [
    { color: COL.j, label: 'Current I (green)', kind: 'line' },
    { color: COL.b, label: 'Magnetic field B (blue rings)' },
    { color: COL.e, label: 'Field at probe', kind: 'line' },
    { color: '#e11d48', label: 'Compass north end' },
  ],
  presets: [
    { label: 'Current out — anticlockwise', params: { dir: 1, I: 10, r: 0.08, phi: 30 } },
    { label: 'Current in — clockwise', params: { dir: -1, I: 10, r: 0.08, phi: 30 } },
    { label: 'Twice the current', params: { dir: 1, I: 20, r: 0.08, phi: 30 } },
    { label: 'Twice the distance', params: { dir: 1, I: 10, r: 0.16, phi: 30 } },
  ],
  derive: (p) => ({ B: fieldInfiniteWire(p.I, p.r) }),
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const compact = W < 560;
    const inset = compact ? 112 : 152;
    const cx = W * (compact ? 0.33 : 0.43), cy = H * (compact ? 0.54 : 0.52);
    const scale = Math.min((H * 0.60) / (2 * 0.3 * 0.93), (W * (compact ? 0.30 : 0.34)) / 0.16);
    const pr = projector(s.orbit, cx, cy, scale);
    const phi = rad(p.phi);
    const dir = p.dir;
    const B = d.B;

    // --- 3D wire along z ---
    const zTop = 0.3, zBot = -0.3;
    const top = pr.p([0, 0, zTop]), bot = pr.p([0, 0, zBot]);
    // soft shadow under wire
    for (let pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.strokeStyle = pass === 0 ? 'rgba(22,163,74,.18)' : COL.j;
      ctx.lineWidth = pass === 0 ? 12 : 5; ctx.lineCap = 'round';
      if (pass === 1) { const g = ctx.createLinearGradient(bot[0], bot[1], top[0], top[1]); g.addColorStop(0, '#16a34a'); g.addColorStop(1, '#22c55e'); ctx.strokeStyle = g; }
      ctx.beginPath(); ctx.moveTo(bot[0], bot[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.restore();
    }
    // current arrows along the wire
    for (const zz of [-0.2, 0, 0.2]) {
      const a = pr.p([0, 0, zz - 0.06 * dir]), b = pr.p([0, 0, zz + 0.06 * dir]);
      arrow(ctx, a[0], a[1], b[0], b[1], { color: dir > 0 ? '#ecfdf5' : '#ecfdf5', width: 2.6, head: 9 });
    }
    label3(ctx, pr, [0, 0, 0.36 * dir], 'I', { color: COL.j, size: 19, italic: true, family: FONT.serif, dx: 14, dy: -2 });

    // --- field rings ---
    const ring = (R, z, alpha, width, arrowSize) => {
      const N = 96, pts = [];
      for (let i = 0; i <= N; i++) { const a = (i / N) * TAU; pts.push(pr.p([R * Math.cos(a), R * Math.sin(a), z])); }
      polyline(ctx, pts, { color: COL.b, width, alpha });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU, da = 0.06 * dir;
        const q0 = pr.p([R * Math.cos(a - da), R * Math.sin(a - da), z]);
        const q1 = pr.p([R * Math.cos(a + da), R * Math.sin(a + da), z]);
        const ang = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]);
        ctx.save(); ctx.translate(q1[0], q1[1]); ctx.rotate(ang); ctx.globalAlpha = Math.min(1, alpha + 0.18); ctx.fillStyle = COL.b;
        ctx.beginPath(); ctx.moveTo(arrowSize, 0); ctx.lineTo(-arrowSize * 0.7, arrowSize * 0.62); ctx.lineTo(-arrowSize * 0.2, 0); ctx.lineTo(-arrowSize * 0.7, -arrowSize * 0.62); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    };
    ring(p.r, 0.2, 0.28, 1.5, 5.5);
    ring(p.r, -0.2, 0.28, 1.5, 5.5);
    ring(p.r, 0, 0.92, 2.2, 6.5);

    // radial dashed line from wire axis to probe
    const P3 = [p.r * Math.cos(phi), p.r * Math.sin(phi), 0];
    const P0 = [0, 0, 0];
    line3(ctx, pr, P0, P3, { color: COL.muted, width: 1.4, dash: [5, 4], alpha: .8 });
    const rMid = pr.p([P3[0] * 0.55, P3[1] * 0.55, 0]);
    // right-aligned just before the probe so the label never sits under the B badge
    text(ctx, `r = ${(p.r * 100).toFixed(1)} cm`, clamp(rMid[0] - 6, 74, W - 10), rMid[1] - 12, { size: 11, weight: 600, color: COL.ink2, align: 'right', bg: 'rgba(255,255,255,.85)' });

    // field vector at probe: B_hat = dir * φ̂
    const Bdir = [-dir * Math.sin(phi), dir * Math.cos(phi), 0];
    const P1 = [P3[0] + Bdir[0] * 0.062, P3[1] + Bdir[1] * 0.062, 0];
    arrow3(ctx, pr, P3, P1, { color: COL.e, width: 3, head: 9.5 });
    const PL = pr.p([P3[0] + Bdir[0] * 0.082, P3[1] + Bdir[1] * 0.082, 0]);
    text(ctx, 'B', clamp(PL[0], 10, W - 26), clamp(PL[1] - 2, 14, H - 24), { size: 15.5, weight: 700, italic: true, family: FONT.serif, color: COL.e, bg: 'rgba(255,255,255,.8)', bgStroke: 'rgba(249,115,22,.25)' });
    const PPx = pr.p(P3);
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.5)'; ctx.shadowBlur = 12; dot(ctx, PPx[0], PPx[1], 5.5, COL.e, { ring: '#fff', ringW: 2 }); ctx.restore();

    // --- top view inset ---
    const bx = W - inset - (compact ? 10 : 12), by = compact ? 10 : 12;
    panel(ctx, bx, by, inset, inset, { fill: 'rgba(255,255,255,.94)' });
    text(ctx, 'TOP VIEW', bx + 10, by + 14, { size: 10, weight: 800, color: COL.faint });
    // short right-hand caption so the two header labels never overlap inside the 152-px inset
    if (!compact) text(ctx, 'from above', bx + inset - 10, by + 14, { size: 10, color: COL.faint, align: 'right' });
    const tx = bx + inset / 2, ty = by + inset / 2 + (compact ? 12 : 8);
    const k = (compact ? 38 : 50) / 0.16;
    // rings
    for (const rr of [p.r, p.r * 0.5]) {
      if (rr < 0.005) continue;
      const Rk = rr * k;
      circle(ctx, tx, ty, Rk, { color: COL.b, width: rr === p.r ? 2 : 0, alpha: rr === p.r ? 0.9 : 0 });
      if (rr === p.r) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const px = tx + Rk * Math.cos(a), py = ty - Rk * Math.sin(a);
          const bmx = -dir * Math.sin(a), bmy = dir * Math.cos(a);
          const ang = Math.atan2(-bmy, bmx);
          ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.fillStyle = COL.b;
          ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, 3.4); ctx.lineTo(-1.6, 0); ctx.lineTo(-4, -3.4); ctx.closePath(); ctx.fill(); ctx.restore();
        }
      } else if (rr > 0.008) {
        circle(ctx, tx, ty, rr * k, { color: COL.b, width: 1.2, alpha: 0.25, dash: [3, 3] });
      }
    }
    currentSymbol(ctx, tx, ty, 10.5, dir > 0);
    // probe & tangent field in inset
    const Rk = p.r * k;
    const qx = tx + Rk * Math.cos(phi), qy = ty - Rk * Math.sin(phi);
    const bmx = -dir * Math.sin(phi), bmy = dir * Math.cos(phi);
    const sang = Math.atan2(-bmy, bmx);
    arrow(ctx, qx, qy, qx + Math.cos(sang) * 22, qy + Math.sin(sang) * 22, { color: COL.e, width: 2.4, head: 7 });
    compass(ctx, qx, qy, sang, 12.5);
    text(ctx, 'dot = out', bx + 10, by + inset - 11, { size: 10, color: COL.muted });
    text(ctx, 'cross = in', bx + inset - 10, by + inset - 11, { size: 10, color: COL.muted, align: 'right' });

    // direction note
    const ccw = dir > 0;
    text(ctx, ccw ? 'Fingers curl anticlockwise (seen from above)' : 'Fingers curl clockwise (seen from above)', 14, H - 16, { size: 11.5, weight: 700, color: '#1e3a8a', bg: 'rgba(255,255,255,.86)' });
    void arrow3; void clamp; void fillBg; void autoUnit; void texNum; void fmt; void B;
  },
  readouts(p, d) {
    const u = autoUnit(d.B, 'T');
    const ccw = p.dir > 0;
    return [
      { label: 'Field at the probe', value: fmt(d.B * u.k, 3), unit: u.label, color: COL.b },
      { label: 'Circulation sense (from above)', value: ccw ? 'Anticlockwise' : 'Clockwise', color: COL.e },
      { label: 'Field direction at probe', value: `${(p.dir > 0 ? p.phi + 90 : p.phi - 90 + 360) % 360}°`, unit: 'from +x', color: COL.muted },
      { label: 'μ₀ / 2π', value: '2.000×10⁻⁷', unit: 'T·m/A', color: COL.teal },
    ];
  },
  equations: (p, d) => [
    { tag: 'Infinite straight wire (Biot–Savart → Ampère)', tex: String.raw`B=\frac{\mu_0 I}{2\pi r}=\frac{(4\pi\times10^{-7})(\text{${texNum(p.I, 3)}})}{2\pi\,(\text{${texNum(p.r, 3)}})}=${texNum(d.B, 3)}\ \text{T}` },
    { tag: 'Direction — right-hand rule (thumb along I, fingers curl with B)', tex: String.raw`\vB=\frac{\mu_0 I}{2\pi r}\,\hat{\boldsymbol{\phi}}` },
  ],
  steps: [
    { title: 'Point your thumb along the current', params: { dir: 1, I: 10, r: 0.08, phi: 30 },
      text: 'With the current coming <b>out of the page</b> toward you, grab the wire with your right hand: the thumb points out and the fingers curl <b>anticlockwise</b>. At the probe (30°) the field arrow points up and to the left — tangent to the blue ring, never toward or away from the wire.' },
    { title: 'Reverse the current', params: { dir: -1, I: 10, r: 0.08, phi: 30 },
      text: 'Now the current goes <b>into the page</b> (×). Every field arrow reverses: the rings are traced <b>clockwise</b>. Notice that \\(B\\) is still perpendicular to both \\(I\\) and the radial direction: \\(\\vB \\perp \\hat{\\vr}\\).' },
    { title: 'Go around the ring — magnitude stays the same', params: { dir: 1, I: 10, r: 0.08, phi: 150 },
      text: 'All points on a circle of radius \\(r\\) are equivalent: \\(B=\\mu_0 I/2\\pi r\\) is the same everywhere on the ring, only the <em>direction</em> turns with \\(\\hat{\\boldsymbol{\\phi}}\\). That is the symmetry that lets Ampère’s law (§4.9) compute this field in one line.' },
    { title: 'Move the probe away: B ∝ 1/r', params: { dir: 1, I: 10, r: 0.16, phi: 30 },
      text: 'Doubling the distance from 4 cm to 8 cm to 16 cm halves the field at each step. This \\(1/r\\) fall-off is the magnetic analogue of the electric field of a line charge — and the reason Ampère’s law uses a <em>line</em> integral around the wire.' },
    { title: 'Double the current: B ∝ I', params: { dir: 1, I: 20, r: 0.08, phi: 30 },
      text: 'Doubling \\(I\\) doubles \\(B\\). Check the live equation: with \\(I=20\\) A at \\(r=8\\) cm, \\(B=\\mu_0 I/2\\pi r = 5.0\\times10^{-5}\\) T = 50 µT — about the strength of the Earth’s field.' },
  ],
  quiz: [
    { q: 'A long straight wire carries current straight up out of the page. A compass is placed to the right of the wire. Its north end points',
      options: ['To the right, away from the wire', 'To the left, toward the wire', 'Up the page', 'Down the page'], answer: 2,
      explain: 'With I out of the page the field circulates anticlockwise. At a point to the right of the wire, anticlockwise is upward. \(\\vB\\propto \\hat{\\boldsymbol{\\phi}}\\).' },
    { q: 'If the distance from a long straight wire is tripled while the current is kept fixed, the magnetic field',
      options: ['Is unchanged', 'Is divided by 3', 'Is divided by 9', 'Is tripled'], answer: 1,
      explain: '\(B=\\mu_0 I/(2\\pi r)\\propto 1/r\), so tripling \\(r\\) divides \\(B\\) by three. (An electric <em>point</em> charge would give \(1/r^2\); a long wire is effectively a line of current.)' },
    { q: 'The magnetic field lines of a long straight current-carrying wire are',
      options: ['Radial lines pointing away from the wire', 'Straight lines parallel to the wire', 'Closed circles centred on the wire, perpendicular to it', 'Circles that pass through the wire'], answer: 2,
      explain: 'The right-hand rule gives concentric circles in planes perpendicular to the wire, centred on it — closed loops, consistent with \(\\nabla\\cdot\\vB=0\).' },
  ],
};
