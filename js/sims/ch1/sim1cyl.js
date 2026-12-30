// 1.8 Exploration - Cartesian and cylindrical coordinates (3-D orbit).
import { COL, bg, FONT } from '../../core/draw.js';
import * as C from '../../core/physics-ch1.js';
import {
  defineSim, ro, fnum, fvec, tag, note, infoPanel, projector, arrow3, line3, label3, path3, dot3,
  sceneTitle, defaultOrbit,
} from './_shared.js';

const derive = (p) => {
  const P = [p.px, p.py, p.pz];
  const c = C.cartToCyl(P);
  const roundTrip = C.cylToCart(c);
  const rtErr = C.vmag(C.vsub(roundTrip, P));
  const basis = C.cylBasis(c.phi);
  const scale = C.cylScale(c.rho);
  const mag = C.vmag(P);
  const onAxis = c.onAxis;
  // Display convention: atan2 gives phi in (-180°, 180°]; the engine folds it into [0°, 360°).
  const phiAtanDeg = onAxis ? NaN : (Math.atan2(p.py, p.px) * 180) / Math.PI;
  const phiDeg = onAxis ? NaN : (c.phi * 180) / Math.PI;
  return { P, rho: c.rho, z: c.z, onAxis, phi: c.phi, phiDeg, phiAtanDeg, roundTrip, rtErr, basis, scale, mag };
};

export default defineSim({
  id: 'sim1cyl', title: 'Cartesian and cylindrical coordinates', kicker: 'Exploration · §1.8',
  sub: 'In cylindrical coordinates a point is written (ρ, φ, z): ρ is its distance from the z-axis, φ is the angle from the +x axis toward +y in the xy-plane, and z is the same height as in Cartesian coordinates. The inverse map x = ρ cos φ, y = ρ sin φ, z = z returns the original point, and the local unit vectors ρ̂ and φ̂ rotate with φ.',
  hint: 'Drag to rotate the 3-D view, scroll to zoom, double-click to reset; move P with the controls',
  orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'px', label: 'Point <span class="sym">P</span>: x', min: -3, max: 3, step: 0.5, value: 2, unit: 'm' },
    { key: 'py', label: 'Point <span class="sym">P</span>: y', min: -3, max: 3, step: 0.5, value: 1.5, unit: 'm' },
    { key: 'pz', label: 'Point <span class="sym">P</span>: z (height)', min: -2, max: 2, step: 0.5, value: 1, unit: 'm' },
  ],
  legend: [
    { color: COL.b, label: 'Radial line ρ and the dashed circle of radius ρ in the xy-plane' },
    { color: COL.v, label: 'Vertical line of length z from the foot point (x, y, 0) to P' },
    { color: COL.j, label: 'ρ̂ at P: points away from the z-axis' },
    { color: COL.e, label: 'φ̂ at P: direction of increasing φ' },
    { color: COL.m, label: 'Azimuth arc in the xy-plane from +x to the radial line: φ' },
    { color: COL.a, label: 'Point P' },
  ],
  derive,
  draw(ctx, S) {
    const { w, h, p, d } = S;
    bg(ctx, w, h, 0);
    const fit = 3.5 / Math.max(d.mag, 3.5);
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
    const Q = [p.px, p.py, 0];
    const atOrigin = d.mag < 1e-9;

    // grid circle of radius rho in the xy-plane
    if (d.rho > 1e-9) {
      const circlePts = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        circlePts.push([d.rho * Math.cos(a), d.rho * Math.sin(a), 0]);
      }
      path3(ctx, pr, circlePts, { color: 'rgba(37,99,235,.55)', width: 1.8, dash: [6, 5] });
    }

    // radial line from the origin to the foot point Q = (x, y, 0)
    if (d.rho > 1e-9) {
      line3(ctx, pr, O, Q, { color: 'rgba(37,99,235,.2)', width: 9 });
      arrow3(ctx, pr, O, Q, { color: COL.b, width: 3.2, head: 11 });
      label3(ctx, pr, [p.px * 0.55, p.py * 0.55, 0], 'ρ', { color: COL.bDark, size: 13, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)' });
    }

    // vertical line from Q up or down to P carries the height z
    if (Math.abs(d.z) > 1e-9) {
      arrow3(ctx, pr, Q, d.P, { color: COL.v, width: 3.0, head: 10 });
      label3(ctx, pr, [p.px, p.py, p.pz * 0.5], 'z', { color: COL.vDark, size: 12.5, italic: true, family: FONT.serif, bg: 'rgba(255,255,255,.85)', dx: 13 });
    }
    if (d.rho > 1e-9) dot3(ctx, pr, Q, COL.v, 3.6);
    dot3(ctx, pr, O, COL.ink2, 3.2);

    // azimuth arc in the xy-plane: from +x to the radial line OQ (signed phi)
    let phiArcLabel = null;
    if (d.rho > 1e-9) {
      const ra = Math.min(1.05, 0.42 + 0.25 * d.rho);
      const dir = d.phi >= 0 ? 1 : -1;
      if (Math.abs(d.phi) > 0.02) {
        const arc = [];
        const N = 32;
        for (let i = 0; i <= N; i++) {
          const a = (d.phi * i) / N;
          arc.push([ra * Math.cos(a), ra * Math.sin(a), 0]);
        }
        path3(ctx, pr, arc, { color: 'rgba(219,39,119,.9)', width: 2.2 });
        const a1 = d.phi, a0 = d.phi - dir * Math.min(0.22, Math.abs(d.phi));
        arrow3(ctx, pr, [ra * Math.cos(a0), ra * Math.sin(a0), 0], [ra * Math.cos(a1), ra * Math.sin(a1), 0], { color: COL.m, width: 2.2, head: 8 });
      }
      // keep the label clear of the radial arrow: sit it just outside the arc
      const am = d.phi / 2;
      phiArcLabel = pr.p([(ra + 0.36) * Math.cos(am), (ra + 0.36) * Math.sin(am), 0]);
    }

    // point P and its local basis vectors
    if (!atOrigin && !d.onAxis) {
      const Lb = 0.85;
      const tipRho = C.vadd(d.P, C.vscale(d.basis.eRho, Lb));
      const tipPhi = C.vadd(d.P, C.vscale(d.basis.ePhi, Lb));
      arrow3(ctx, pr, d.P, tipRho, { color: COL.j, width: 3.0, head: 10 });
      arrow3(ctx, pr, d.P, tipPhi, { color: COL.e, width: 3.0, head: 10 });
      dot3(ctx, pr, d.P, COL.a, 4.8);
      const tr = pr.p(tipRho), tp = pr.p(tipPhi);
      tag(ctx, 'ρ̂', tr[0] + 7, tr[1] - 8, COL.jDark, { size: 12.5 });
      tag(ctx, 'φ̂', tp[0] + 7, tp[1] - 8, COL.eDark, { size: 12.5 });
      const pp = pr.p(d.P);
      tag(ctx, 'P', pp[0] + 9, pp[1] + 14, COL.a, { size: 12.5 });
    } else if (!atOrigin) {
      dot3(ctx, pr, d.P, COL.a, 4.8);
      const pp = pr.p(d.P);
      tag(ctx, 'P', pp[0] + 10, pp[1] - 10, COL.a, { size: 12.5 });
    } else {
      tag(ctx, 'P = O', pr.p(O)[0] + 12, pr.p(O)[1] + 16, COL.a, { size: 12 });
    }

    if (phiArcLabel) tag(ctx, 'φ = ' + fnum(d.phiAtanDeg, 3) + '°', phiArcLabel[0], phiArcLabel[1], COL.mDark, { size: 11.5 });

    sceneTitle(ctx, 'Cylindrical coordinates (ρ, φ, z)', COL.ink2);
    if (d.onAxis) {
      tag(ctx, atOrigin ? 'P is the origin: ρ = 0, z = 0, and φ is undefined' : 'On the z-axis: ρ = 0, so φ and the local basis are undefined', 16, h - 18, COL.f, { size: 11.2 });
    } else {
      tag(ctx, 'ρ = ' + fnum(d.rho, 3) + '   φ = ' + fnum(d.phiAtanDeg, 3) + '°   z = ' + fnum(d.z, 3) + '   P = ' + fvec(d.P, 3), 16, h - 18, COL.ink, { size: 11.2 });
    }

    const lines = [
      ['ρ = √(x² + y²)', fnum(d.rho, 4) + ' m', COL.b],
      ['φ from +x (atan2 convention)', d.onAxis ? '— (on the z-axis)' : fnum(d.phiAtanDeg, 4) + '°', COL.a],
      ['φ folded into [0°, 360°)', d.onAxis ? '—' : fnum(d.phiDeg, 4) + '°', COL.muted],
      ['z', fnum(d.z, 3) + ' m', COL.e],
      ['P = (x, y, z)', fvec(d.P, 3) + ' m', COL.ink2],
      ['h_ρ, h_φ, h_z', fnum(d.scale[0], 3) + ', ' + fnum(d.scale[1], 3) + ', ' + fnum(d.scale[2], 3), COL.j],
      ['Round trip cylToCart', fvec(d.roundTrip, 3), COL.muted],
      ['|P|', fnum(d.mag, 4) + ' m', COL.muted],
    ];
    infoPanel(ctx, 446, 22, 300, 'Cylindrical coordinates of P', lines, { h: 30 + lines.length * 19 + 8 });

    let y = 232;
    if (d.onAxis) {
      note(ctx, 'P lies on the z-axis: ρ = 0, so the azimuth φ is undefined', 446, y, { size: 10.5, color: COL.f });
      y += 18;
      note(ctx, 'and the local directions ρ̂ and φ̂ are not defined there.', 446, y, { size: 10.5, color: COL.f });
      y += 25;
    } else {
      note(ctx, 'ρ̂ points radially away from the z-axis; φ̂ points the way', 446, y, { size: 10.5, color: COL.ink2 });
      y += 18;
      note(ctx, 'φ increases (counter-clockwise seen from +z).', 446, y, { size: 10.5, color: COL.ink2 });
      y += 25;
    }
    note(ctx, 'φ is measured from +x toward +y; atan2 gives (−180°, 180°].', 446, y, { size: 10.5, color: COL.muted });
    y += 18;
    note(ctx, 'h_φ = ρ: a small turn dφ sweeps arc length ρ dφ on the circle.', 446, y, { size: 10.5, color: COL.jDark });
    y += 18;
    note(ctx, 'h_ρ = h_z = 1: ρ and z are true lengths.', 446, y, { size: 10.5, color: COL.muted });
    y += 18;
    if (!d.onAxis && d.phiAtanDeg < -1e-9) note(ctx, 'Folded: ' + fnum(d.phiAtanDeg, 3) + '° + 360° = ' + fnum(d.phiDeg, 3) + '° (same direction).', 446, y, { size: 10.5, color: COL.mDark });
    else if (!d.onAxis) note(ctx, 'Magenta arc: signed angle φ from +x to the radial line.', 446, y, { size: 10.5, color: COL.muted });
  },
  readouts(p, d) {
    const axisTxt = d.onAxis ? '— (on the z-axis)' : '';
    return [
      ro('Cylindrical radius ρ', fnum(d.rho, 4), 'm', COL.b),
      ro('Azimuth φ (degrees, atan2 convention)', d.onAxis ? axisTxt : fnum(d.phiAtanDeg, 4), d.onAxis ? '' : '°', COL.a),
      ro('Height z', fnum(d.z, 3), 'm', COL.e),
      ro('Cartesian P = (x, y, z)', fvec(d.P, 3), 'm', COL.ink2),
      ro('Scale factors h_ρ, h_φ, h_z', fnum(d.scale[0], 3) + ', ' + fnum(d.scale[1], 3) + ', ' + fnum(d.scale[2], 3), '', COL.j),
      ro('Round trip cylToCart(cartToCyl(P))', fvec(d.roundTrip, 4), 'm', COL.muted),
      ro('Round-trip error |result − P|', fnum(d.rtErr, 2), 'm', COL.muted),
      ro('Distance from the origin |P|', fnum(d.mag, 4), 'm', COL.muted),
      ro('Local unit vectors ρ̂, φ̂', d.onAxis ? '— (on the z-axis)' : fvec(d.basis.eRho, 3) + ', ' + fvec(d.basis.ePhi, 3), '', COL.j),
    ];
  },
  equations: (p, d) => [
    { tag: 'Cartesian to cylindrical', tex: '\\rho=\\sqrt{x^2+y^2},\\qquad \\phi=\\text{atan2}(y,x),\\qquad z=z' },
    { tag: 'Inverse map back to Cartesian', tex: 'x=\\rho\\cos\\phi,\\qquad y=\\rho\\sin\\phi,\\qquad z=z' },
    { tag: 'Current point', tex: '\\rho=' + fnum(d.rho, 4) + ',\\quad \\phi=' + (d.onAxis ? '\\text{—}' : fnum(d.phiAtanDeg, 4) + '^\\circ') + ',\\quad z=' + fnum(d.z, 3) },
    { tag: 'Local unit vectors rotate with φ', tex: '\\hat{\\mathbf{\\rho}}=(\\cos\\phi,\\sin\\phi,0),\\quad \\hat{\\mathbf{\\phi}}=(-\\sin\\phi,\\cos\\phi,0)' },
    { tag: 'Scale factors and arc length', tex: 'h_\\rho=1,\\quad h_\\phi=\\rho=' + fnum(d.rho, 4) + ',\\quad h_z=1,\\quad ds_\\phi=\\rho\\,d\\phi' },
  ],
  presets: [
    { label: 'Default: P = (2, 1.5, 1) → ρ = 2.5, φ ≈ 36.87°', params: { px: 2, py: 1.5, pz: 1 } },
    { label: 'On the x-axis: P = (2, 0, 1) → ρ = 2, φ = 0°', params: { px: 2, py: 0, pz: 1 } },
    { label: 'On the y-axis: P = (0, 2, 1) → ρ = 2, φ = 90°', params: { px: 0, py: 2, pz: 1 } },
    { label: 'Third quadrant: P = (−2, −2, 0) → ρ ≈ 2.828, φ = −135°', params: { px: -2, py: -2, pz: 0 } },
    { label: 'On the z-axis: P = (0, 0, 1.5) → ρ = 0, φ undefined', params: { px: 0, py: 0, pz: 1.5 } },
  ],
  steps: [
    { title: 'ρ is the distance from the z-axis', params: { px: 2, py: 1.5, pz: 1 }, text: 'For \\(P=(2,1.5,1)\\) the cylindrical radius is \\(\\rho=\\sqrt{x^2+y^2}=\\sqrt{2^2+1.5^2}=\\sqrt{6.25}=2.5\\). It is the length of the blue radial arrow from the origin to the foot point \\((2,1.5,0)\\), and the dashed circle of radius 2.5 in the xy-plane passes through that foot. The height is unchanged: \\(z=1\\).' },
    { title: 'φ from atan2 and the quadrant', params: { px: -2, py: -2, pz: 0 }, text: 'At \\(P=(-2,-2,0)\\) the point lies in the third quadrant. Using atan2, \\(\\phi=\\text{atan2}(-2,-2)=-135^\\circ\\) (that is \\(-3\\pi/4\\)); folded into the interval \\([0^\\circ,360^\\circ)\\) the same angle is \\(225^\\circ\\). A one-argument \\(\\tan^{-1}(y/x)\\) would return \\(45^\\circ\\) and lose the quadrant, so the two-argument atan2 is used. Both readouts describe the same direction, and the green and orange unit arrows at P turn with it.' },
    { title: 'The inverse map returns the Cartesian point', params: { px: 0, py: 2, pz: 1 }, text: 'Here \\(\\rho=2\\) and \\(\\phi=90^\\circ\\). The inverse map gives \\(x=\\rho\\cos\\phi=2\\cos90^\\circ=0\\) and \\(y=\\rho\\sin\\phi=2\\sin90^\\circ=2\\), with \\(z=1\\), so the original point \\((0,2,1)\\) is recovered. The round-trip readout shows \\((0, 2, 1)\\) and the round-trip error is 0, apart from a tiny rounding of order \\(10^{-16}\\) from the cosine of 90°.' },
    { title: 'Local basis vectors rotate with φ', params: { px: 1, py: 1, pz: 1 }, text: 'At \\(P=(1,1,1)\\) we have \\(\\rho=\\sqrt2\\approx1.414\\) and \\(\\phi=45^\\circ\\). The local unit vectors are \\(\\hat{\\mathbf{\\rho}}=(\\cos45^\\circ,\\sin45^\\circ,0)\\approx(0.707,0.707,0)\\), pointing radially outward through P, and \\(\\hat{\\mathbf{\\phi}}=(-\\sin45^\\circ,\\cos45^\\circ,0)\\approx(-0.707,0.707,0)\\), perpendicular to it in the direction of increasing φ. Both stay tangent to the dashed circle; for comparison, on the x-axis \\(\\hat{\\mathbf{\\rho}}=(1,0,0)\\) and \\(\\hat{\\mathbf{\\phi}}=(0,1,0)\\).' },
    { title: 'Scale factors: h_φ = ρ and the arc length ρ dφ', params: { px: 3, py: 0, pz: 0 }, text: 'On the x-axis at \\(P=(3,0,0)\\) the scale factors are \\(h_\\rho=1\\), \\(h_\\phi=\\rho=3\\) and \\(h_z=1\\). A small turn of \\(d\\phi=0.1\\) rad moves a point along the dashed circle of radius 3 by the arc length \\(ds=\\rho\\,d\\phi=3\\times0.1=0.3\\) m. That is why an angular step is not a true length: the farther a circle lies from the z-axis, the longer the arc swept by the same angle.' },
  ],
});