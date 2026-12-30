// 2.3 Problem 3 - finite line, field point above one end.
import { COL, bg, text, arrow, line, circle } from '../../core/draw.js';
import * as C2 from '../../core/physics-ch2.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, probe, W, clamp } from './_shared.js';

const derive = (p) => {
  const lambda = p.lambda * 1e-9, l = p.l, z = p.z;
  const E = C2.lineSegmentEndField(lambda, l, z);
  const Emag = C2.vecMag(E);
  const Ex = E[0], Ez = E[2];
  const pointEst = C2.KE * lambda * l / (z * z);
  return { lambda, l, z, E, Emag, Ex, Ez, pointEst, angle: Math.atan2(Ez, Math.abs(Ex)) * 180 / Math.PI };
};

export default defineSim({
  id: 'sim23prob3', title: 'Problem 3: a finite line, point above one end',
  kicker: 'Worked problem · §2.3',
  sub: 'A line of length l carries a uniform density λ along the x-axis from 0 to l. At a height z directly above the left end, the field has two components: Eₓ = −kλ(1/z − 1/√(z²+l²)) and E_z = kλl/(z√(z²+l²)).',
  hint: 'Drag horizontally to raise or lower P above the left end of the line',
  params: [
    { key: 'lambda', label: 'Line density <span class="sym">λ</span>', min: 1, max: 20, step: 0.5, value: 5, unit: 'nC/m' },
    { key: 'l', label: 'Length <span class="sym">l</span>', min: 0.1, max: 2, step: 0.05, value: 0.5, unit: 'm' },
    { key: 'z', label: 'Height <span class="sym">z</span> above the end', min: 0.02, max: 2, step: 0.02, value: 0.2, unit: 'm' },
  ],
  drag: { x: 'z' },
  legend: [
    { color: COL.b, label: 'Horizontal component Eₓ' }, { color: COL.j, label: 'Vertical component E_z' }, { color: COL.e, label: 'Total field E at P' },
  ],
  derive, draw(ctx, S) {
    const { h: H, p, d } = S;
    bg(ctx, W, H, 0);
    const x0 = 196, y0 = 388;
    const lpx = 56 + (p.l / 2) * 230;
    const zpx = 34 + Math.sqrt(p.z / 2) * 300;
    const px = x0, py = y0 - zpx;
    // axes
    line(ctx, 60, y0, W - 44, y0, { color: COL.line, width: 1.4 });
    text(ctx, 'x', W - 36, y0 - 12, { size: 11.5, weight: 800, color: COL.muted });
    line(ctx, x0, y0 + 12, x0, 30, { color: COL.line, width: 1.2, dash: [4, 5] });
    text(ctx, 'z', x0 + 10, 36, { size: 11.5, weight: 800, color: COL.muted });
    // the line of charge (0..l)
    line(ctx, x0, y0, x0 + lpx, y0, { color: COL.bSoft, width: 11 });
    line(ctx, x0, y0, x0 + lpx, y0, { color: COL.b, width: 2 });
    for (let i = 0; i <= 10; i++) { const x = x0 + lpx * i / 10; line(ctx, x, y0 - 6, x, y0 + 6, { color: '#fff', width: 1.8 }); }
    text(ctx, 'λ', x0 + lpx / 2, y0 + 26, { size: 13, weight: 800, color: COL.b, align: 'center' });
    dimension(ctx, x0, y0 + 46, x0 + lpx, y0 + 46, `l = ${fnum(p.l, 3)} m`, { off: 16 });
    dimension(ctx, x0 - 24, y0, x0 - 24, py, `z = ${fnum(p.z, 3)} m`, { off: 44, color: COL.e });
    // element dq and its line to P
    const ex = x0 + lpx * 0.62;
    line(ctx, ex, y0, px, py, { color: 'rgba(219,39,119,.45)', width: 1.2, dash: [4, 4] });
    circle(ctx, ex, y0, 5, { color: COL.m, width: 2.6, fill: '#fff' });
    text(ctx, 'dq = λ dx', ex + 8, y0 - 16, { size: 10.5, weight: 800, color: COL.m });
    // field at P
    const top = Math.max(Math.abs(d.Ex), Math.abs(d.Ez), d.Emag, 1e-12);
    const sc = 128 / top;
    const ax = d.Ex * sc, az = -d.Ez * sc;
    if (Math.abs(ax) > 2) arrow(ctx, px, py, px + ax, py, { color: COL.b, width: 2.6, head: 9 });
    if (Math.abs(az) > 2) arrow(ctx, px, py, px + az * 0, py + az, { color: COL.j, width: 2.6, head: 9 });
    arrow(ctx, px, py, px + ax, py + az, { color: COL.e, width: 3.6, head: 12, glow: 6 });
    // dashed components
    line(ctx, px + ax, py, px + ax, py + az, { color: 'rgba(22,163,74,.5)', width: 1.1, dash: [3, 4] });
    line(ctx, px, py + az, px + ax, py + az, { color: 'rgba(37,99,235,.5)', width: 1.1, dash: [3, 4] });
    probe(ctx, px, py, 'P', COL.e, 7);
    text(ctx, 'Eₓ', px + ax + (ax < 0 ? -10 : 10), py - 12, { size: 12, weight: 800, color: COL.b, align: 'center', bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, 'E_z', px + 20, py + az * 0.5, { size: 12, weight: 800, color: COL.j, bg: 'rgba(255,255,255,.85)', bgStroke: false });
    text(ctx, 'E', px + ax * 0.55 + 10, py + az * 0.55 - 8, { size: 12.5, weight: 800, color: COL.e, bg: 'rgba(255,255,255,.85)', bgStroke: false });
    infoPanel(ctx, 452, 22, 292, 'Field above the left end', [
      ['Eₓ horizontal', `${fnum(d.Ex, 4)} V/m`, COL.b],
      ['E_z vertical', `${fnum(d.Ez, 4)} V/m`, COL.j],
      ['|E| magnitude', `${fnum(d.Emag, 4)} V/m`, COL.e],
    ], { h: 96 });
    note(ctx, `E points up and to the left; it makes ${fnum(d.angle, 3)}°`, 452, 146, { size: 10.5, color: COL.ink2 });
    note(ctx, 'with the −x direction.', 452, 161, { size: 10.5, color: COL.ink2 });
    note(ctx, 'Far away (z ≫ l): |E| → kλl/z², the field', 452, 184, { size: 10.3, color: COL.muted });
    note(ctx, 'of a point charge Q = λl at the origin.', 452, 199, { size: 10.3, color: COL.muted });
    void H; void clamp;
  },
  readouts(p, d) {
    return [
      ro('Field magnitude |E|', fnum(d.Emag, 4), 'V/m', COL.e),
      ro('Horizontal component Eₓ', fnum(d.Ex, 4), 'V/m', COL.b),
      ro('Vertical component E_z', fnum(d.Ez, 4), 'V/m', COL.j),
      ro('Direction: angle from −x toward +z', fnum(d.angle, 3), '°', COL.a),
      ro('Far point-charge estimate kQ/z² (Q = λl)', fnum(d.pointEst, 4), 'V/m', COL.muted),
    ];
  },
  equations: (p, d) => [
    { tag: 'Horizontal component: integrate cos θ dE from x = 0 to l', tex: String.raw`E_x=-k\lambda\left(\frac{1}{z}-\frac{1}{\sqrt{z^2+l^2}}\right)=-k\lambda\,\frac{\sqrt{z^2+l^2}-z}{z\sqrt{z^2+l^2}}` },
    { tag: 'Vertical component: integrate sin θ dE from x = 0 to l', tex: String.raw`E_z=\frac{k\lambda\,l}{z\sqrt{z^2+l^2}}` },
    { tag: 'Current values: λ, l and z', tex: String.raw`E_x=${fnum(d.Ex, 4)}\ \text{V/m},\qquad E_z=${fnum(d.Ez, 4)}\ \text{V/m},\qquad |E|=${fnum(d.Emag, 4)}\ \text{V/m}` },
    { tag: 'Check: Eₓ is negative, so the field tilts away from the line', tex: String.raw`\tan\alpha=\frac{|E_x|}{E_z}=\frac{\sqrt{z^2+l^2}-z}{l},\qquad \alpha=${fnum(90 - d.angle, 3)}^\circ` },
    { tag: 'Far-field limit (z much greater than l): a point charge Q = λl', tex: String.raw`E_x\to-\frac{k\lambda l^2}{2z^3},\qquad E_z\to\frac{k\lambda l}{z^2}\quad\Rightarrow\quad |E|\to\frac{k\lambda l}{z^2}` },
  ],
  presets: [
    { label: 'Default: λ = 5 nC/m, l = 0.5 m, z = 0.2 m', params: { lambda: 5, l: 0.5, z: 0.2 } },
    { label: 'Far above the end (z = 1.6 m)', params: { lambda: 5, l: 0.5, z: 1.6 } },
    { label: 'Long dense line (λ = 15 nC/m, l = 1.5 m, z = 0.06 m)', params: { lambda: 15, l: 1.5, z: 0.06 } },
    { label: 'Short line (l = 0.1 m, z = 0.3 m)', params: { lambda: 10, l: 0.1, z: 0.3 } },
  ],
  steps: [
    { title: 'Set up the integral', params: { lambda: 5, l: 0.5, z: 0.2 }, text: 'Place the line along the x-axis from \\(x=0\\) to \\(x=l\\) and put P at \\((0,0,z)\\). An element \\(dq=\\lambda\\,dx\\) at position \\(x\\) is a distance \\(r=\\sqrt{x^2+z^2}\\) from P. Because the line lies to the right of P, its field pushes P to the left (\\(E_x&lt;0\\)) and upward (\\(E_z&gt;0\\)).' },
    { title: 'Add the x components', params: { lambda: 5, l: 0.5, z: 0.2 }, text: '\\(dE_x=-k\\lambda\\,x\\,dx/(x^2+z^2)^{3/2}\\). Integrating from \\(0\\) to \\(l\\) gives \\(E_x=-k\\lambda(1/z-1/\\sqrt{z^2+l^2})\\). With the current numbers that is the blue arrow, pointing left.' },
    { title: 'Add the z components', params: { lambda: 5, l: 0.5, z: 0.2 }, text: '\\(dE_z=k\\lambda\\,z\\,dx/(x^2+z^2)^{3/2}\\) integrates to \\(E_z=k\\lambda l/(z\\sqrt{z^2+l^2})\\), the green upward arrow. The orange total field is their vector sum.' },
    { title: 'Make the line longer', params: { lambda: 15, l: 1.5, z: 0.06 }, text: 'Close to a long line the point sits almost above an infinite wire. \\(E_z\\) approaches \\(k\\lambda/z\\) from the half-line and \\(E_x\\) becomes small compared with \\(E_z\\). (A full infinite line met from its midpoint would give \\(2k\\lambda/z\\); here only half the line is present.)' },
    { title: 'Move far away', params: { lambda: 5, l: 0.5, z: 1.6 }, text: 'At \\(z=1.6\\) m the point is much farther than the line length, so the whole line looks like a point charge \\(Q=\\lambda l\\) at the origin: \\(|E|\\to k\\lambda l/z^2\\). Compare the readout with the far-field estimate.' },
  ],
});