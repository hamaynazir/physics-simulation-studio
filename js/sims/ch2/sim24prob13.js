// 2.4 Problem 13 - two oppositely charged infinite parallel planes.
import { COL, bg, text, arrow, line, TAU } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const sigma = p.sigma * 1e-9, d = p.d / 100, xd = p.xd, x = xd * d;
  const Evec = C2.parallelPlanesField(sigma, x, d);
  const onPlate = Math.abs(xd) < 1e-9 || Math.abs(xd - 1) < 1e-9;
  const Emag = onPlate ? NaN : C2.vecMag(Evec);
  const Ex = onPlate ? NaN : Evec[0];
  const E0 = sigma / C2.EPS0;
  const inside = xd > 0 && xd < 1;
  const region = onPlate ? 'on a plate: E jumps here' : inside ? 'between the plates' : xd < 0 ? 'left of both plates' : 'right of both plates';
  return { sigma, d, xd, x, Emag, Ex, E0, inside, onPlate, region, xcm: xd * p.d };
};

export default defineSim({
  id: 'sim24prob13', title: 'Problem 13: the field of two oppositely charged parallel planes',
  kicker: 'Worked problem · §2.4',
  sub: 'Two infinite parallel sheets carry +σ (at x = 0) and −σ (at x = d). By superposition each sheet alone gives σ/(2ε₀) pointing away from it. Between the plates the two contributions add to E = σ/ε₀ pointing from + to −. Outside they are equal and opposite, so they cancel: E = 0.',
  hint: 'Drag horizontally to slide the probe across the plates',
  params: [
    { key: 'sigma', label: 'Surface density magnitude <span class="sym">σ</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'nC/m²' },
    { key: 'xd', label: 'Probe position <span class="sym">x/d</span>', min: -0.4, max: 1.4, step: 0.05, value: 0.25 },
    { key: 'd', label: 'Plate separation <span class="sym">d</span>', min: 1, max: 8, step: 0.5, value: 2, unit: 'cm' },
  ],
  drag: { x: 'xd' },
  legend: [
    { color: COL.pos, label: 'Positive plate +σ (x = 0)' }, { color: COL.neg, label: 'Negative plate −σ (x = d)' }, { color: COL.e, label: 'Field E between the plates' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const cx = 244, cy = 240;
    const L = 56 + (p.d / 8) * 180;
    const X = (xd) => cx + (xd - 0.5) * L;
    const x0 = X(0), x1 = X(1), xp = X(p.xd);
    const yT = 66, yB = 380;
    // plates
    line(ctx, x0, yT, x0, yB, { color: COL.pos, width: 4 });
    line(ctx, x1, yT, x1, yB, { color: COL.neg, width: 4 });
    for (let y = yT + 16; y <= yB - 10; y += 26) {
      text(ctx, '+', x0 - 11, y + 4, { size: 12, weight: 900, color: COL.pos, align: 'center' });
      text(ctx, '−', x1 + 11, y + 4, { size: 13, weight: 900, color: COL.neg, align: 'center' });
    }
    text(ctx, '+σ', x0 - 12, yT - 14, { size: 12, weight: 800, color: COL.pos, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    text(ctx, '−σ', x1 + 12, yT - 14, { size: 12, weight: 800, color: COL.neg, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    // uniform field between the plates
    for (let y = 96; y <= 300; y += 34) {
      for (const xa of [x0 + 10, x0 + 10 + Math.max(16, (x1 - x0 - 20) / 2)]) {
        const xb = Math.min(xa + (x1 - x0 - 20) / 2, x1 - 8);
        if (xb - xa > 8) arrow(ctx, xa, y, xb, y, { color: 'rgba(249,115,22,.65)', width: 2.1, head: 8 });
      }
    }
    // zero-field labels outside
    if (p.xd < -0.04) note(ctx, 'E = 0', Math.max(34, X(-0.2)), cy, { size: 11.5, align: 'center', color: COL.muted });
    if (p.xd > 1.04) note(ctx, 'E = 0', Math.min(452, X(1.2)), cy, { size: 11.5, align: 'center', color: COL.muted });
    // probe
    const py = 330;
    probe(ctx, xp, py, 'P', d.onPlate ? COL.muted : COL.e, 7);
    if (!d.onPlate && d.inside) {
      arrow(ctx, xp, py, xp + 54, py, { color: COL.e, width: 3.8, head: 12, glow: 6 });
      text(ctx, 'E', xp + 62, py - 11, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.88)', bgStroke: false });
    } else if (!d.onPlate) {
      text(ctx, 'E = 0', xp, py - 14, { size: 11.5, weight: 800, color: COL.muted, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    } else {
      text(ctx, 'on the plate: E undefined', xp, py - 16, { size: 11, weight: 800, color: COL.f, align: 'center', bg: 'rgba(255,255,255,.88)', bgStroke: false });
    }
    dimension(ctx, x0, yB + 22, x1, yB + 22, `d = ${fnum(p.d, 3)} cm`, { off: 14 });
    text(ctx, `x/d = ${fnum(p.xd, 3)}  (x = ${fnum(d.xcm, 3)} cm)`, xp, yB + 54, { size: 11, weight: 800, color: COL.a, align: 'center', bg: 'rgba(255,255,255,.9)', bgStroke: false });
    // panel
    const lines = [
      ['Field magnitude at P |E|', d.onPlate ? 'discontinuous' : `${fnum(d.Emag, 4)} V/m`, COL.e],
      ['E between the plates σ/ε₀', `${fnum(d.E0, 4)} V/m`, COL.e],
      ['Region of the probe', d.region, d.inside ? COL.e : d.onPlate ? COL.f : COL.muted],
      ['Probe position x', `${fnum(d.xcm, 3)} cm`, COL.a],
    ];
    infoPanel(ctx, 470, 22, 274, 'Two parallel sheets +σ and −σ', lines, { h: 30 + lines.length * 19 + 8 });
    note(ctx, 'Between: +σ/2ε₀ and +σ/2ε₀ add → σ/ε₀, from + to −.', 470, 152, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Outside: the two sheet fields are opposite → they cancel.', 470, 176, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Left of + plate: points right from +, left from −: sum 0.', 470, 200, { size: 10.5, color: COL.muted });
    note(ctx, 'The field is uniform between ideal infinite plates.', 470, 224, { size: 10.5, color: COL.muted });
    note(ctx, 'At either plate E jumps by σ/ε₀ (a surface charge sheet).', 470, 248, { size: 10.5, color: COL.f });
    text(ctx, 'At x/d = 0 or 1 the probe sits on a plate and E jumps by σ/ε₀. Drag to slide it.', 16, H - 10, { size: 10.3, weight: 600, color: COL.muted });
    void TAU; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field magnitude at P |E|', d.onPlate ? 'undefined (jump)' : fnum(d.Emag, 4), d.onPlate ? '' : 'V/m', COL.e),
      ro('Field between the plates σ/ε₀', fnum(d.E0, 4), 'V/m', COL.e),
      ro('Signed x component Eₓ at P', d.onPlate ? 'undefined' : fnum(d.Ex, 4), d.onPlate ? '' : 'V/m', COL.b),
      ro('Region of the probe', d.region, '', d.inside ? COL.e : d.onPlate ? COL.f : COL.muted),
      ro('Probe position x', fnum(d.xcm, 3), 'cm', COL.a),
      ro('Plate separation d', fnum(p.d, 3), 'cm', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Superposition of the two sheets: between them the fields add', tex: String.raw`E_{\text{between}}=\frac{\sigma}{2\varepsilon_0}+\frac{\sigma}{2\varepsilon_0}=\frac{\sigma}{\varepsilon_0}` },
    { tag: 'Outside both plates the two sheet fields are equal and opposite', tex: String.raw`E_{\text{left}}=-\frac{\sigma}{2\varepsilon_0}+\frac{\sigma}{2\varepsilon_0}=0,\qquad E_{\text{right}}=0` },
    { tag: 'Current value of σ', tex: String.raw`E_{\text{between}}=\frac{\sigma}{\varepsilon_0}=\frac{${fnum(d.sigma, 3)}\times10^{-9}}{8.854\times10^{-12}}=${fnum(d.E0, 4)}\ \text{V/m}` },
    { tag: 'Value at the probe position x/d', tex: String.raw`\frac{x}{d}=${fnum(d.xd, 3)}\quad\Rightarrow\quad ${d.onPlate ? 'E\\text{ undefined: on a sheet}' : d.inside ? `E=${fnum(d.E0, 4)}\\ \\text{V/m}\\ (+x)` : 'E=0'}` },
    { tag: 'Potential difference between the plates follows from the uniform field', tex: String.raw`\Delta V=E_{\text{between}}\,d=\frac{\sigma d}{\varepsilon_0}` },
  ],
  presets: [
    { label: 'Default: σ = 4 nC/m², probe between plates (x/d = 0.25), d = 2 cm', params: { sigma: 4, xd: 0.25, d: 2 } },
    { label: 'Probe near the negative plate (x/d = 0.75)', params: { sigma: 4, xd: 0.75, d: 2 } },
    { label: 'Probe left of both plates (x/d = −0.2), wider gap', params: { sigma: 8, xd: -0.2, d: 4 } },
    { label: 'Probe right of both plates (x/d = 1.2)', params: { sigma: 4, xd: 1.2, d: 6 } },
    { label: 'Strong sheets, large separation (σ = 10 nC/m², d = 8 cm)', params: { sigma: 10, xd: 0.5, d: 8 } },
  ],
  steps: [
    { title: 'One sheet at a time', params: { sigma: 4, xd: 0.25, d: 2 }, text: 'The left plate (at \\(x=0\\)) carries \\(+\\sigma\\) and the right plate (at \\(x=d\\)) carries \\(-\\sigma\\). Each infinite sheet alone makes a uniform field of magnitude \\(\\sigma/(2\\varepsilon_0)\\): pointing away from the positive plate and toward the negative one.' },
    { title: 'Between the plates the fields add', params: { sigma: 4, xd: 0.25, d: 2 }, text: 'In the gap both contributions point from \\(+\\) to − (to the right): \\(E=\\sigma/(2\\varepsilon_0)+\\sigma/(2\\varepsilon_0)=\\sigma/\\varepsilon_0\\). With \\(\\sigma=4\\) nC/m², \\(E\\approx452\\) V/m, the same at every point of the gap.' },
    { title: 'Outside the plates the fields cancel', params: { sigma: 8, xd: -0.2, d: 4 }, text: 'To the left of both plates the field of the positive sheet points right while that of the negative sheet points left, with the same size \\(\\sigma/(2\\varepsilon_0)\\). Their sum is zero. Drag the probe to \\(x/d=-0.2\\) or \\(x/d=1.2\\) and the orange arrow disappears.' },
    { title: 'Right between the plates', params: { sigma: 4, xd: 0.75, d: 2 }, text: 'Everywhere in the gap the field is the same uniform \\(\\sigma/\\varepsilon_0\\) to the right. Moving the probe from \\(x/d=0.25\\) to \\(0.75\\) changes nothing: the field lines are parallel, equally spaced, and run from the positive plate to the negative plate.' },
    { title: 'On a plate', params: { sigma: 10, xd: 0.5, d: 8 }, text: 'Exactly on a plate the field jumps by \\(\\sigma/\\varepsilon_0\\): from \\(0\\) outside to \\(\\sigma/\\varepsilon_0\\) inside. That is why the readouts report “undefined” when \\(x/d=0\\) or \\(1\\). With stronger sheets the gap field grows in proportion to \\(\\sigma\\) and does not depend on \\(d\\) at all.' },
  ],
});