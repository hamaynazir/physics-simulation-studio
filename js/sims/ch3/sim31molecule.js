// §3.1 — Polar molecules in a uniform field: torque N = pE sinθ, energy U = −pE cosθ.
// Static equilibrium picture at the chosen angle θ: no rocking/damping motion is
// simulated.  The torque is shown both as a magnitude |N| = pE sinθ and as the
// signed generalized torque τθ = −∂U/∂θ = −pE sinθ that turns p toward E (SCI-06).
import { COL, bg, text, arrow, dot, FONT, clamp, panel, arcArrow } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { DEBYE, DEG, D2R, fieldArrows, note } from './_shared.js';

const CX = 380, CY = 238;
const derive = (p) => {
  const pCm = p.pD * DEBYE, E = p.E * 1e6, th = p.theta * D2R;
  const N = C3.dipoleTorque(pCm, E, th);            // magnitude |N| = pE sinθ
  const tau = C3.dipoleTorqueSigned(pCm, E, th);    // signed τθ = −pE sinθ
  const U = C3.dipolePotentialEnergy(pCm, E, th);
  return {
    pCm, E, th, N, tau, U,
    Nf: N * 1e24, tauf: tau * 1e24, Uf: U * 1e24,
    zeroE: p.E === 0,
    atMin: p.theta <= 0.5, atMax: p.theta >= 179.5,
  };
};

export default {
  id: 'sim31molecule', title: 'Polar molecules in a field · torque and alignment', kicker: 'Exploration · §3.1',
  sub: 'A polar molecule has a permanent dipole moment p (1 D = 3.34×10⁻³⁰ C·m). In a uniform field each end feels an opposite force: together they give a torque of magnitude N = pE sinθ and signed component τθ = −pE sinθ that turns p toward E. The potential energy is U = −pE cosθ, lowest at θ = 0. The picture is a static configuration at the chosen angle; drag the molecule to rotate it.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the molecule to rotate it, or use the angle slider',
  params: [
    { key: 'pD', label: 'Dipole moment <span class="sym">p</span>', min: 0.5, max: 4, step: 0.05, value: 1.85, unit: 'D' },
    { key: 'E', label: 'Field <span class="sym">E</span>', min: 0, max: 100, step: 1, value: 30, unit: 'MV/m' },
    { key: 'theta', label: 'Angle <span class="sym">θ</span> from E', min: 0, max: 180, step: 1, value: 55, unit: '°' },
  ],
  legend: [
    { color: COL.pos, label: 'Positive end (+q)' },
    { color: COL.neg, label: 'Negative end (−q)' },
    { color: COL.e, label: 'Field E and forces ±qE (hidden when E = 0)' },
    { color: COL.m, label: 'Dipole moment p' },
    { color: COL.a, label: 'Torque (magnitude and signed τθ)' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    if (Math.hypot(dx, dy) < 4) return;
    // Fold the pointer direction onto θ ∈ [0, 180°] measured anticlockwise from +E.
    const deg = Math.abs(Math.atan2(-dy, dx) * DEG);
    S.p.theta = clamp(Math.round(deg), 0, 180);
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);

    // Uniform field: drawn only when E > 0.  At E = 0 there is no field to show.
    if (!d.zeroE) {
      fieldArrows(ctx, 34, 62, W - 34, H - 86, 78, 0, COL.e, 0.22 + 0.38 * (p.E / 100), 24);
      text(ctx, `uniform field E →  (E = ${fmt(p.E, 3)} MV/m)`, W - 26, 48, { size: 11.5, weight: 700, color: COL.e, align: 'right' });
    } else {
      text(ctx, 'E = 0: no applied field', W - 26, 48, { size: 11.5, weight: 700, color: COL.muted, align: 'right' });
    }

    // Static configuration at the chosen θ (no rocking or damping animation).
    const th = d.th;
    const L = 128;
    const ux = Math.cos(th), uy = -Math.sin(th);
    const px = CX + ux * L / 2, py = CY + uy * L / 2;
    const nx = CX - ux * L / 2, ny = CY - uy * L / 2;

    // reference line along E
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.55)'; ctx.setLineDash([7, 5]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(CX - 178, CY); ctx.lineTo(CX + 178, CY); ctx.stroke(); ctx.restore();
    // angle arc
    if (p.theta > 0.5) {
      ctx.save(); ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(CX, CY, 62, 0, -th, true); ctx.stroke(); ctx.restore();
    }
    text(ctx, `θ = ${fmt(p.theta, 3)}°`, CX + Math.cos(th / 2) * 88, CY - Math.sin(th / 2) * 88 - 6, { size: 12.5, weight: 800, color: COL.ink, align: 'center', bg: 'rgba(255,255,255,.9)' });

    // rod
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(13,27,54,.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(px, py); ctx.stroke();
    ctx.restore();
    const rEnd = 17;
    dot(ctx, px, py, rEnd, COL.pos, { ring: '#ffffff', ringW: 2.5 });
    dot(ctx, nx, ny, rEnd, COL.neg, { ring: '#ffffff', ringW: 2.5 });
    text(ctx, '+', px, py + 0.5, { size: 20, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
    text(ctx, '−', nx, ny - 0.5, { size: 22, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });

    // permanent dipole moment p along the rod, from − to +
    arrow(ctx, CX, CY, CX + ux * 96, CY + uy * 96, { color: COL.m, width: 3.2, head: 10 });
    text(ctx, 'p', CX + ux * 106 + 8, CY + uy * 106 - 8, { size: 15, weight: 800, italic: true, family: FONT.serif, color: COL.m, bg: 'rgba(255,255,255,.88)' });

    // force pair ±qE: neither force nor its label exists when E = 0
    if (!d.zeroE) {
      const FL = clamp(10 + p.E * 0.62, 10, 72);
      arrow(ctx, px + 6, py - 6, px + 6 + FL, py - 6, { color: COL.e, width: 2.6, head: 9 });
      arrow(ctx, nx - 6, ny - 6, nx - 6 - FL, ny - 6, { color: COL.e, width: 2.6, head: 9 });
      text(ctx, 'F = +qE', px + 12 + FL, py - 24, { size: 11, weight: 700, color: COL.e, bg: 'rgba(255,255,255,.85)' });
      text(ctx, 'F = −qE', nx - 12 - FL, ny - 24, { size: 11, weight: 700, color: COL.e, align: 'right', bg: 'rgba(255,255,255,.85)' });
    }

    // Torque: signed τθ = −pE sinθ is negative for 0 < θ < 180°, i.e. clockwise on
    // screen, turning p toward E.  At E = 0 or at either end (θ = 0°, 180°) the
    // torque is exactly zero and no arc is drawn.
    if (!d.zeroE && p.theta > 1 && p.theta < 179) {
      const mag = Math.abs(Math.sin(d.th));
      arcArrow(ctx, CX, CY, 34, -th * 0.75, -th * 0.12, { color: COL.a, width: 2 + 3.2 * mag, head: 6 + 4 * mag, alpha: 0.25 + 0.75 * mag });
      text(ctx, `τθ = ${fmt(d.tauf, 3)} × 10⁻²⁴ N·m   (|N| = ${fmt(d.Nf, 3)})`, CX, CY + 58, { size: 12, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)' });
      note(ctx, 'signed torque τθ = −pE sinθ < 0: it turns p toward E (θ decreases)', CX, CY + 77, { size: 10, align: 'center', color: COL.muted });
    } else if (d.zeroE) {
      text(ctx, 'E = 0: no field, no forces, no torque (N = 0)', CX, CY + 58, { size: 12, weight: 700, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.9)' });
    } else if (d.atMax) {
      text(ctx, 'antiparallel (θ = 180°): N = 0, unstable maximum of U', CX, CY + 58, { size: 12, weight: 700, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)' });
    } else {
      text(ctx, 'aligned (θ = 0°): N = 0, stable minimum of U', CX, CY + 58, { size: 12, weight: 700, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)' });
    }

    // energy strip at bottom
    panel(ctx, 18, H - 92, 330, 72);
    text(ctx, `U = −pE cosθ = ${fmt(d.Uf, 3)} × 10⁻²⁴ J`, 32, H - 71, { size: 12, weight: 800, color: COL.ink2 });
    text(ctx, `p = ${fmt(p.pD, 3)} D = ${fmt(d.pCm, 3)} C·m`, 32, H - 50, { size: 11.5, weight: 600, color: COL.muted });
    note(ctx, 'lowest energy at θ = 0° (p parallel to E); U = +pE at θ = 180°', 32, H - 31, { size: 10, color: COL.muted });
    text(ctx, 'Static configuration at the chosen angle θ.', W - 24, H - 44, { size: 10, weight: 600, color: COL.muted, align: 'right' });
    note(ctx, 'No rocking, damping or dynamics is simulated.', W - 24, H - 28, { size: 10, align: 'right' });
  },
  readouts(p, d) {
    return [
      { label: 'Dipole moment p', value: fmt(p.pD, 3), unit: 'D', color: COL.m },
      { label: 'Torque magnitude |N| = pE sinθ', value: fmt(d.Nf, 3), unit: '10⁻²⁴ N·m', color: COL.a },
      { label: 'Signed torque τθ = −pE sinθ (negative turns p toward E)', value: fmt(d.tauf, 3), unit: '10⁻²⁴ N·m', color: COL.a },
      { label: 'Potential energy U = −pE cosθ', value: fmt(d.Uf, 3), unit: '10⁻²⁴ J', color: COL.e },
      { label: 'Angle θ from the field', value: fmt(p.theta, 3), unit: '°', color: COL.ink2 },
    ];
  },
  equations: (p, d) => [
    { tag: 'Convert the dipole moment from debye to SI', tex: String.raw`p=(${texNum(p.pD, 3)})(3.33564\times10^{-30})=${texNum(d.pCm, 3)}\ \text{C m}` },
    { tag: 'Torque on a dipole in a uniform field: magnitude', tex: String.raw`\vN=\pvec\times\vE\quad\Longrightarrow\quad |N|=pE\sin\theta=${texNum(d.N, 3)}\ \text{N m}` },
    { tag: 'Signed torque about θ (negative turns p toward E)', tex: String.raw`\tau_\theta=-\frac{\partial U}{\partial\theta}=-pE\sin\theta=${texNum(d.tau, 3)}\ \text{N m}` },
    { tag: 'Potential energy of the dipole', tex: String.raw`U=-\pvec\cdot\vE=-pE\cos\theta=${texNum(d.U, 3)}\ \text{J}` },
    { tag: 'Work done by the signed torque', tex: String.raw`W=\int_{\theta_1}^{\theta_2}\tau_\theta\,d\theta=-\Delta U,\qquad U\ \text{is minimum at }\theta=0` },
  ],
  presets: [
    { label: 'Water molecule (p = 1.85 D) at θ = 55°', params: { pD: 1.85, E: 30, theta: 55 } },
    { label: 'Stronger field (E = 90 MV/m)', params: { pD: 1.85, E: 90, theta: 55 } },
    { label: 'Perpendicular to the field (θ = 90°): maximum torque, τθ = −pE', params: { pD: 1.85, E: 30, theta: 90 } },
    { label: 'Antiparallel (θ = 180°): unstable, zero torque', params: { pD: 1.85, E: 30, theta: 180 } },
  ],
  steps: [
    { title: 'Start at an angle: the torque appears', params: { pD: 1.85, E: 30, theta: 55 }, text: 'The positive end feels a force along \(\vE\) and the negative end feels an equal force opposite to \(\vE\). The pair forms a couple. Its magnitude is \(N=pE\sin\theta\), which grows toward \(90^\circ\). The signed torque about the angle \(\theta\) is \(\tau_\theta=-pE\sin\theta\): for \(0<\theta<180^\circ\) it is negative, meaning it turns \(\pvec\) toward \(\vE\) (decreasing \(\theta\)). The picture is static at the chosen angle; no rocking motion is simulated.' },
    { title: 'Maximum torque at θ = 90°', params: { pD: 1.85, E: 30, theta: 90 }, text: 'Here \(\sin\theta=1\), so \(|N|=pE\) is largest and \(\tau_\theta=-pE\) is most negative. The potential energy \(U=-pE\cos\theta\) is zero at this angle, halfway between its minimum and maximum.' },
    { title: 'Aligned with the field: θ = 0°', params: { pD: 1.85, E: 30, theta: 0 }, text: 'With \(\pvec\) parallel to \(\vE\), the forces on the two ends pull in opposite directions along the same line: no torque, \(|N|=0\) and \(\tau_\theta=0\). This is the minimum-energy orientation, \(U=-pE\).' },
    { title: 'Antiparallel is an unstable equilibrium', params: { pD: 1.85, E: 30, theta: 180 }, text: 'At \(\theta=180^\circ\) the torque is again zero, but \(U=+pE\) is a maximum. A small nudge to \(\theta<180^\circ\) makes \(\tau_\theta=-pE\sin\theta\) negative, so the torque turns the dipole back toward \(\theta=0^\circ\).' },
    { title: 'A stronger field makes the torque larger', params: { pD: 1.85, E: 90, theta: 55 }, text: 'Tripling \(E\) triples both the torque magnitude and the depth of the potential well \(pE\). A molecule with a larger dipole moment behaves the same way: both the torque and the alignment energy are proportional to \(pE\).' },
  ],
};
