// 1.8 Exploration - spherical coordinates in 3-D (orbit).
import { COL, bg, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, label3, path3, dot3,
  sceneTitle, defaultOrbit,
} from './_shared.js';

const derive = (p) => {
  const P = [p.px, p.py, p.pz];
  const s = C.cartToSph(P);
  const roundTrip = C.sphToCart(s);
  const rtErr = C.vmag(C.vsub(roundTrip, P));
  const basis = C.sphBasis(s.theta, s.phi);
  const scale = C.sphScale(s.r, s.theta);
  const rho = Math.hypot(p.px, p.py);
  const mag = C.vmag(P);
  const r2 = s.r * s.r;
  const rhs = P[0] * P[0] + P[1] * P[1] + P[2] * P[2];
  // atOrigin: r = 0, angles undefined. onAxis: theta = 0 or 180, azimuth undefined.
  const anglesOk = !s.atOrigin;
  const azimuthOk = !s.atOrigin && !s.onAxis;
  const thetaDeg = anglesOk ? (s.theta * 180) / Math.PI : NaN;
  // Display convention: atan2 gives phi in (-180°, 180°]; the engine folds it into [0°, 360°).
  const phiAtanDeg = azimuthOk ? (Math.atan2(p.py, p.px) * 180) / Math.PI : NaN;
  const phiDeg = azimuthOk ? (s.phi * 180) / Math.PI : NaN;
  return { P, r: s.r, theta: s.theta, phi: s.phi, atOrigin: s.atOrigin, onAxis: s.onAxis, thetaDeg, phiAtanDeg, phiDeg, roundTrip, rtErr, basis, scale, rho, mag, r2, rhs };
};

export default defineSim({
  id: 'sim1sph', title: 'Spherical coordinates in 3-D', kicker: 'Exploration · §1.8',
  sub: 'A point in spherical coordinates is written (r, θ, φ): r is its distance from the origin, θ is the polar angle from the +z axis, and φ is the azimuth from the +x axis in the xy-plane. The inverse map x = r sin θ cos φ, y = r sin θ sin φ, z = r cos θ returns the point, and the three unit vectors r̂, θ̂, φ̂ are mutually perpendicular there.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; move P with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'px', label: 'Point <span class="sym">P</span>: x', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
    { key: 'py', label: 'Point <span class="sym">P</span>: y', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
    { key: 'pz', label: 'Point <span class="sym">P</span>: z', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
  ],
  legend: [
    { color: COL.b, label: 'Radial line r from the origin O to P' },
    { color: COL.v, label: 'Projection of P in the xy-plane and the line from O to it' },
    { color: COL.eDark, label: 'Polar angle θ from +z to the radial line; θ̂ at P in orange' },
    { color: COL.a, label: 'Azimuth φ from +x to the projection' },
    { color: COL.j, label: 'r̂ at P (radially outward)' },
    { color: COL.teal, label: 'φ̂ at P (direction of increasing φ)' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const fit = 3.6 / Math.max(d.mag, 3.6);
    const pr = projector({ yaw: S.orbit.yaw, pitch: S.orbit.pitch, zoom: (S.orbit.zoom ?? 1) * fit }, 202, 262, 56);

    // pale coordinate axes
    const L = 3.2;
    const pale = { color: 'rgba(147,161,184,.55)', width: 1.2 };
    line3(ctx, pr, [-L, 0, 0], [L, 0, 0], pale);
    line3(ctx, pr, [0, -L, 0], [0, L, 0], pale);
    line3(ctx, pr, [0, 0, -L], [0, 0, L], pale);
    const axisText = { color: COL.muted, size: 12.5, italic: true, family: FONT.serif };
    label3(ctx, pr, [L + 0.3, 0, 0], 'x', axisText);
    label3(ctx, pr, [0, L + 0.3, 0], 'y', axisText);
    label3(ctx, pr, [0, 0, L + 0.3], 'z', axisText);

    const O = [0, 0, 0];
    const P = d.P;
    const Q = [p.px, p.py, 0];

    // dashed line from P straight down (or up) to its projection in the xy-plane
    if (!d.atOrigin && !(d.rho < 1e-9 && Math.abs(p.pz) < 1e-9)) {
      line3(ctx, pr, P, Q, { color: 'rgba(95,111,141,.75)', width: 1.5, dash: [5, 4] });
    }

    // line from the origin to the projection
    if (d.rho > 1e-9) {
      line3(ctx, pr, O, Q, { color: 'rgba(8,145,178,.2)', width: 8 });
      arrow3(ctx, pr, O, Q, { color: COL.v, width: 2.6, head: 9 });
      label3(ctx, pr, [p.px * 0.55, p.py * 0.55, 0], 'ρ', { color: COL.vDark, size: 12.5, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
      dot3(ctx, pr, Q, COL.v, 3.4);
    }

    // radial line from O to P
    if (!d.atOrigin) {
      line3(ctx, pr, O, P, { color: 'rgba(37,99,235,.2)', width: 9 });
      arrow3(ctx, pr, O, P, { color: COL.b, width: 3.2, head: 11 });
      label3(ctx, pr, [p.px * 0.5, p.py * 0.5, p.pz * 0.5], 'r', { color: COL.bDark, size: 13, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)', dx: 12 });
    }

    // polar angle arc: from the +z direction toward the radial line, in the meridian plane
    if (!d.atOrigin && d.theta > 0.02) {
      const phiM = d.rho > 1e-9 ? Math.atan2(p.py, p.px) : 0;
      const arcR = Math.max(0.35, Math.min(1.05, 0.42 * d.r));
      const arcPts = [];
      for (let i = 0; i <= 36; i++) {
        const u = (i / 36) * d.theta;
        arcPts.push([arcR * Math.sin(u) * Math.cos(phiM), arcR * Math.sin(u) * Math.sin(phiM), arcR * Math.cos(u)]);
      }
      path3(ctx, pr, arcPts, { color: COL.eDark, width: 2.2 });
      const um = d.theta / 2;
      label3(ctx, pr, [(arcR + 0.24) * Math.sin(um) * Math.cos(phiM), (arcR + 0.24) * Math.sin(um) * Math.sin(phiM), (arcR + 0.24) * Math.cos(um)], 'θ', { color: COL.eDark, size: 13, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
    }

    // azimuth arc in the xy-plane: from +x toward the projection
    if (d.rho > 1e-9) {
      const a1 = Math.atan2(p.py, p.px);
      if (Math.abs(a1) > 0.02) {
        const arcR2 = Math.min(0.95, Math.max(0.3, 0.38 * d.rho));
        const arc2 = [];
        for (let i = 0; i <= 36; i++) {
          const u = (i / 36) * a1;
          arc2.push([arcR2 * Math.cos(u), arcR2 * Math.sin(u), 0]);
        }
        path3(ctx, pr, arc2, { color: COL.a, width: 2.2 });
        const um2 = a1 / 2;
        label3(ctx, pr, [(arcR2 + 0.25) * Math.cos(um2), (arcR2 + 0.25) * Math.sin(um2), 0], 'φ', { color: COL.aDark, size: 13, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
      }
    }

    dot3(ctx, pr, O, COL.ink2, 3.2);

    // point P and its local basis vectors
    if (!d.atOrigin && !d.onAxis) {
      const Lb = 0.8;
      const tips = [C.vadd(P, C.vscale(d.basis.eR, Lb)), C.vadd(P, C.vscale(d.basis.eTheta, Lb)), C.vadd(P, C.vscale(d.basis.ePhi, Lb))];
      const cols = [COL.j, COL.e, COL.teal];
      const lcols = [COL.jDark, COL.eDark, COL.teal];
      const names = ['r̂', 'θ̂', 'φ̂'];
      for (let i = 0; i < 3; i++) arrow3(ctx, pr, P, tips[i], { color: cols[i], width: 3.0, head: 10 });
      dot3(ctx, pr, P, COL.a, 4.8);
      for (let i = 0; i < 3; i++) {
        const tp = pr.p(tips[i]);
        tag(ctx, names[i], tp[0] + 6, tp[1] - 9, lcols[i], { size: 12.5 });
      }
      const pp = pr.p(P);
      tag(ctx, 'P', pp[0] + 9, pp[1] + 15, COL.a, { size: 12.5 });
    } else if (!d.atOrigin) {
      // on the z-axis only r-hat is uniquely defined
      const tipR = C.vadd(P, C.vscale(d.basis.eR, 0.8));
      arrow3(ctx, pr, P, tipR, { color: COL.j, width: 3.0, head: 10 });
      dot3(ctx, pr, P, COL.a, 4.8);
      const tr = pr.p(tipR);
      tag(ctx, 'r̂', tr[0] + 7, tr[1] - 9, COL.jDark, { size: 12.5 });
      const pp = pr.p(P);
      tag(ctx, 'P', pp[0] + 10, pp[1] - 10, COL.a, { size: 12.5 });
    } else {
      tag(ctx, 'P = O', pr.p(O)[0] + 12, pr.p(O)[1] + 16, COL.a, { size: 12 });
    }

    sceneTitle(ctx, 'Spherical coordinates (r, θ, φ)', COL.ink2);
    if (d.atOrigin) {
      tag(ctx, 'At the origin r = 0: θ, φ and the basis vectors are undefined', 16, h - 18, COL.f, { size: 11.2 });
    } else if (d.onAxis) {
      tag(ctx, 'On the z-axis: θ = ' + fnum(d.thetaDeg, 3) + '°, φ undefined (any meridian fits)   r = ' + fnum(d.r, 3), 16, h - 18, COL.f, { size: 11.2 });
    } else {
      tag(ctx, 'r = ' + fnum(d.r, 3) + '   θ = ' + fnum(d.thetaDeg, 3) + '°   φ = ' + fnum(d.phiAtanDeg, 3) + '°   P = ' + fvec(d.P, 3), 16, h - 18, COL.ink, { size: 11.2 });
    }

    const lines = [
      ['r = √(x² + y² + z²)', fnum(d.r, 4) + ' m', COL.b],
      ['Polar angle θ from +z', d.atOrigin ? '— (at the origin)' : fnum(d.thetaDeg, 4) + '°', COL.e],
      ['Azimuth φ from +x (atan2)', d.atOrigin ? '— (at the origin)' : d.onAxis ? '— (on the z-axis)' : fnum(d.phiAtanDeg, 4) + '°', COL.a],
      ['φ folded into [0°, 360°)', d.atOrigin || d.onAxis ? '—' : fnum(d.phiDeg, 4) + '°', COL.muted],
      ['P = (x, y, z)', fvec(d.P, 3) + ' m', COL.ink2],
      ['h_r, h_θ, h_φ', fnum(d.scale[0], 3) + ', ' + fnum(d.scale[1], 3) + ', ' + fnum(d.scale[2], 3), COL.j],
      ['r² and x² + y² + z²', fnum(d.r2, 5) + ' = ' + fnum(d.rhs, 5), COL.eDark],
      ['Round trip sphToCart', fvec(d.roundTrip, 3), COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Spherical coordinates of P', lines, { h: 30 + lines.length * 19 + 8 });

    let y = 232;
    if (d.atOrigin) {
      note(ctx, 'At the origin r = 0: the radial direction and both angles', 446, y, { size: 10.5, color: COL.f });
      y += 18;
      note(ctx, 'are undefined, so no basis arrows are drawn.', 446, y, { size: 10.5, color: COL.f });
      y += 25;
      note(ctx, 'The scale factors collapse: h_r = 1, h_θ = 0, h_φ = 0.', 446, y, { size: 10.5, color: COL.muted });
    } else if (d.onAxis) {
      note(ctx, 'On the z-axis the azimuth φ is arbitrary: all meridians', 446, y, { size: 10.5, color: COL.f });
      y += 18;
      note(ctx, 'meet there, so φ and the directions of θ̂ and φ̂ are not', 446, y, { size: 10.5, color: COL.f });
      y += 18;
      note(ctx, 'defined. Only r̂ is fixed along the axis.', 446, y, { size: 10.5, color: COL.f });
      y += 25;
      note(ctx, 'h_θ = r and h_φ = r sin θ = 0 on the axis.', 446, y, { size: 10.5, color: COL.muted });
    } else {
      note(ctx, 'r̂ points radially outward from O through P; θ̂ points the', 446, y, { size: 10.5, color: COL.ink2 });
      y += 18;
      note(ctx, 'way θ increases (away from +z); φ̂ points the way φ increases', 446, y, { size: 10.5, color: COL.ink2 });
      y += 18;
      note(ctx, '(around the z-axis). The three are mutually perpendicular.', 446, y, { size: 10.5, color: COL.ink2 });
      y += 25;
      note(ctx, 'h_θ = r and h_φ = r sin θ: arc lengths are r dθ and r sin θ dφ.', 446, y, { size: 10.5, color: COL.jDark });
    }
  },
  readouts(p, d) {
    const noAngle = d.atOrigin ? '— (at the origin)' : '';
    const basisTxt = d.atOrigin
      ? '— (at the origin)'
      : d.onAxis
      ? 'r̂ = ' + fvec(d.basis.eR, 3) + '; θ̂, φ̂ — (on the z-axis)'
      : fvec(d.basis.eR, 3) + ' | ' + fvec(d.basis.eTheta, 3) + ' | ' + fvec(d.basis.ePhi, 3);
    return [
      ro('Spherical radius r', fnum(d.r, 4), 'm', COL.b),
      ro('Polar angle θ from +z', d.atOrigin ? noAngle : fnum(d.thetaDeg, 4), d.atOrigin ? '' : '°', COL.e),
      ro('Azimuth φ from +x (degrees, atan2)', d.atOrigin ? noAngle : d.onAxis ? '— (on the z-axis)' : fnum(d.phiAtanDeg, 4), d.atOrigin || d.onAxis ? '' : '°', COL.a),
      ro('Cartesian P = (x, y, z)', fvec(d.P, 3), 'm', COL.ink2),
      ro('Scale factors h_r, h_θ, h_φ', fnum(d.scale[0], 3) + ', ' + fnum(d.scale[1], 3) + ', ' + fnum(d.scale[2], 3), '', COL.j),
      ro('Unit vectors r̂, θ̂, φ̂', basisTxt, '', COL.j),
      ro('Round trip sphToCart(cartToSph(P))', fvec(d.roundTrip, 4), 'm', COL.muted),
      ro('Round-trip error |result − P|', fnum(d.rtErr, 2), 'm', COL.muted),
      ro('r² and x² + y² + z²', fnum(d.r2, 5) + ' = ' + fnum(d.rhs, 5), '', COL.eDark),
    ];
  },
  equations: (p, d) => {
    const cur = d.atOrigin
      ? 'r=0:\\quad \\theta,\\ \\phi\\ \\text{—}'
      : 'r=' + fnum(d.r, 4) + ',\\quad \\theta=' + fnum(d.thetaDeg, 3) + '^\\circ' + (d.onAxis ? ',\\quad \\phi\\ \\text{—}' : ',\\quad \\phi=' + fnum(d.phiAtanDeg, 3) + '^\\circ');
    return [
      { tag: 'Spherical coordinates of a point', tex: 'r=\\sqrt{x^2+y^2+z^2},\\quad \\theta=\\cos^{-1}(z/r),\\quad \\phi=\\text{atan2}(y,x)' },
      { tag: 'Inverse map back to Cartesian', tex: 'x=r\\sin\\theta\\cos\\phi,\\quad y=r\\sin\\theta\\sin\\phi,\\quad z=r\\cos\\theta' },
      { tag: 'Current point', tex: cur },
      { tag: 'Radial unit vector at P', tex: '\\hat{\\mathbf{r}}=(\\sin\\theta\\cos\\phi,\\ \\sin\\theta\\sin\\phi,\\ \\cos\\theta)' },
      { tag: 'Scale factors at the current point', tex: 'h_r=1,\\quad h_\\theta=r=' + fnum(d.r, 3) + ',\\quad h_\\phi=r\\sin\\theta=' + fnum(d.scale[2], 3) },
    ];
  },
  presets: [
    { label: 'Default: P = (2, 2, 2) → r ≈ 3.464, θ ≈ 54.74°, φ = 45°', params: { px: 2, py: 2, pz: 2 } },
    { label: 'On the +z axis: P = (0, 0, 3) → r = 3, θ = 0°, φ undefined', params: { px: 0, py: 0, pz: 3 } },
    { label: 'On the +x axis: P = (2, 0, 0) → r = 2, θ = 90°, φ = 0°', params: { px: 2, py: 0, pz: 0 } },
    { label: 'On the −y axis: P = (0, −2, 0) → r = 2, θ = 90°, φ = −90°', params: { px: 0, py: -2, pz: 0 } },
    { label: 'Below the xy-plane: P = (1, 1, −1) → r ≈ 1.732, θ ≈ 125.26°, φ = 45°', params: { px: 1, py: 1, pz: -1 } },
  ],
  steps: [
    { title: 'r is the distance from the origin', params: { px: 2, py: 2, pz: 2 }, text: 'For \\(P=(2,2,2)\\) the spherical radius is \\(r=\\sqrt{x^2+y^2+z^2}=\\sqrt{4+4+4}=\\sqrt{12}\\approx3.464\\). This is the length of the blue radial arrow from O straight to P, and \\(r^2=12\\) matches \\(x^2+y^2+z^2=12\\) exactly. Unlike ρ in cylindrical coordinates, which is measured from the z-axis, r is measured from the origin.' },
    { title: 'θ is measured from the +z axis', params: { px: 2, py: 2, pz: 2 }, text: 'The polar angle follows from the height and the radius: \\(\\theta=\\cos^{-1}(z/r)=\\cos^{-1}(2/3.464)=\\cos^{-1}(0.5774)\\approx54.74^\\circ\\). The dark-orange arc runs from the +z direction to the radial line. Equivalently \\(\\theta=\\text{atan2}(\\rho,z)\\) with \\(\\rho=\\sqrt{2^2+2^2}=2.828\\), which gives the same angle without the sign ambiguity of the inverse cosine.' },
    { title: 'φ = atan2(y, x) and negative azimuth', params: { px: 0, py: -2, pz: 0 }, text: 'At \\(P=(0,-2,0)\\) the projection lies on the −y axis, so \\(\\theta=90^\\circ\\) and \\(\\phi=\\text{atan2}(-2,0)=-90^\\circ\\); folded into \\([0^\\circ,360^\\circ)\\) this is \\(270^\\circ\\). The violet arc in the xy-plane starts at +x and turns clockwise to the −y direction because φ is negative in the atan2 convention. A one-argument arctan could not tell this point apart from \\((0,2,0)\\).' },
    { title: 'On the z-axis φ is undefined', params: { px: 0, py: 0, pz: 3 }, text: 'P = (0, 0, 3) lies on the +z axis. Here \\(r=3\\) and \\(\\theta=\\cos^{-1}(3/3)=0^\\circ\\), but the azimuth φ is undefined: every meridian meets the axis there, so no φ arc is drawn and φ reads a dash. Only \\(\\hat{\\mathbf{r}}=(0,0,1)\\) is fixed; \\(\\hat{\\mathbf{\\theta}}\\) and \\(\\hat{\\mathbf{\\phi}}\\) depend on which meridian you choose. Also \\(h_\\phi=r\\sin\\theta=0\\), so a change of φ moves nowhere on the axis.' },
    { title: 'Scale factors h_θ = r and h_φ = r sin θ', params: { px: 1, py: 1, pz: -1 }, text: 'For \\(P=(1,1,-1)\\) the radius is \\(r=\\sqrt3\\approx1.732\\) and \\(\\theta\\approx125.26^\\circ\\), so the point lies below the xy-plane. The scale factors are \\(h_r=1\\), \\(h_\\theta=r\\approx1.732\\) and \\(h_\\phi=r\\sin\\theta\\approx1.414\\). A small change \\(d\\theta=0.1\\) rad therefore sweeps an arc \\(r\\,d\\theta\\approx0.173\\) m toward larger θ, while \\(d\\phi=0.1\\) rad sweeps only \\(r\\sin\\theta\\,d\\phi\\approx0.141\\) m around the z-axis, because the circle of latitude there is smaller.' },
  ],
});