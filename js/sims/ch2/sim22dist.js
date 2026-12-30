// 2.2 Exploration - line, surface and volume charge densities.
import { COL, bg, text, line, dot, rr } from '../../core/draw.js';
import { fmt } from '../../core/vec.js';
import { defineSim, ro, fnum, note, infoPanel, dimension, W, clamp } from './_shared.js';

const MODES = {
  line: { name: 'Line', sym: 'λ', formula: 'λ = Q/L', unit: 'nC/m', scale: 1e9, long: 'C/m' },
  surface: { name: 'Surface', sym: 'σ', formula: 'σ = Q/L²', unit: 'nC/m²', scale: 1e9, long: 'C/m²' },
  volume: { name: 'Volume', sym: 'ρ', formula: 'ρ = Q/L³', unit: 'µC/m³', scale: 1e6, long: 'C/m³' },
};

const derive = (p) => {
  const Q = p.Q * 1e-9, L = p.Lcm / 100;
  const m = MODES[p.mode] || MODES.line;
  const lambda = Q / L, sigma = Q / (L * L), rho = Q / (L * L * L);
  const raw = p.mode === 'line' ? lambda : p.mode === 'surface' ? sigma : rho;
  return { Q, L, m, lambda, sigma, rho, raw, densDisp: raw * m.scale, unit: m.unit };
};

function plus(ctx, x, y, r, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.restore();
}

function drawLineCard(ctx, cx, cy, active) {
  const a = active ? 1 : 0.35;
  ctx.save(); ctx.globalAlpha = a;
  // rod
  line(ctx, cx - 86, cy, cx + 86, cy, { color: COL.bSoft, width: 11 });
  line(ctx, cx - 86, cy, cx + 86, cy, { color: COL.b, width: 2 });
  for (let i = 0; i <= 12; i++) plus(ctx, cx - 78 + i * 13, cy, 4.2, COL.bDeep ?? COL.bDark, 0.8);
  // highlighted element dl
  const ex = cx + 13, ew = 26;
  line(ctx, ex, cy, ex + ew, cy, { color: COL.e, width: 13 });
  ctx.strokeStyle = COL.e; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(ex, cy - 14); ctx.lineTo(ex, cy + 14); ctx.moveTo(ex + ew, cy - 14); ctx.lineTo(ex + ew, cy + 14); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'dq = λ dl', ex + ew / 2, cy + 34, { size: 11.5, weight: 800, color: COL.e, align: 'center' });
  dimension(ctx, cx - 86, cy - 28, cx + 86, cy - 28, 'L', { off: -13, color: COL.muted });
  ctx.restore();
}

function drawSurfaceCard(ctx, cx, cy, active) {
  const a = active ? 1 : 0.35;
  ctx.save(); ctx.globalAlpha = a;
  const s = 144, x0 = cx - s / 2, y0 = cy - s / 2;
  rr(ctx, x0, y0, s, s, 6); ctx.fillStyle = 'rgba(37,99,235,.10)'; ctx.fill();
  ctx.strokeStyle = COL.b; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) plus(ctx, x0 + 16 + i * 28, y0 + 16 + j * 28, 4.4, COL.b, 0.75);
  // element dA
  const es = 28, ex = x0 + s - es - 10, ey = y0 + s - es - 10;
  ctx.fillStyle = 'rgba(249,115,22,.9)'; ctx.fillRect(ex, ey, es, es);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(ex, ey, es, es);
  line(ctx, ex + es * 0.7, ey + es, cx + 44, cy + 78, { color: COL.e, width: 1.2, dash: [3, 3] });
  text(ctx, 'dq = σ dA', cx + 56, cy + 88, { size: 11.5, weight: 800, color: COL.e, align: 'center' });
  dimension(ctx, x0, y0 - 20, x0 + s, y0 - 20, 'L', { off: -13 });
  dimension(ctx, x0 - 18, y0, x0 - 18, y0 + s, 'L', { off: -13, labelColor: COL.muted });
  ctx.restore();
}

function drawVolumeCard(ctx, cx, cy, active) {
  const a = active ? 1 : 0.35;
  ctx.save(); ctx.globalAlpha = a;
  const s = 108, x0 = cx - s / 2 - 12, y0 = cy - s / 2 + 4, off = 26;
  // top face
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + off, y0 - off); ctx.lineTo(x0 + s + off, y0 - off); ctx.lineTo(x0 + s, y0); ctx.closePath();
  ctx.fillStyle = 'rgba(37,99,235,.05)'; ctx.fill(); ctx.strokeStyle = COL.b; ctx.lineWidth = 1.8; ctx.stroke();
  // right face
  ctx.beginPath(); ctx.moveTo(x0 + s, y0); ctx.lineTo(x0 + s + off, y0 - off); ctx.lineTo(x0 + s + off, y0 + s - off); ctx.lineTo(x0 + s, y0 + s); ctx.closePath();
  ctx.fillStyle = 'rgba(37,99,235,.15)'; ctx.fill(); ctx.stroke();
  // front face
  ctx.fillStyle = 'rgba(37,99,235,.08)'; ctx.fillRect(x0, y0, s, s);
  ctx.strokeRect(x0, y0, s, s);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) plus(ctx, x0 + 16 + i * 25, y0 + 16 + j * 25, 4.2, COL.b, 0.75);
  // element dV (small cube in the front lower right)
  const es = 25, ex = x0 + s - es - 8, ey = y0 + s - es - 8, eo = 9;
  ctx.fillStyle = 'rgba(249,115,22,.5)'; ctx.fillRect(ex, ey - eo, es, es);
  ctx.fillStyle = 'rgba(249,115,22,.95)'; ctx.fillRect(ex, ey, es, es);
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + eo, ey - eo); ctx.lineTo(ex + es + eo, ey - eo); ctx.lineTo(ex + es, ey); ctx.closePath(); ctx.fillStyle = 'rgba(249,115,22,.7)'; ctx.fill();
  line(ctx, ex + es, ey + es * 0.3, cx + 66, cy + 74, { color: COL.e, width: 1.2, dash: [3, 3] });
  text(ctx, 'dq = ρ dV', cx + 76, cy + 84, { size: 11.5, weight: 800, color: COL.e, align: 'center' });
  dimension(ctx, x0, y0 + s + 20, x0 + s, y0 + s + 20, 'L', { off: 13 });
  ctx.restore();
}

const cardDefs = [
  { key: 'line', title: 'Line charge', sym: 'λ = Q/L', unit: 'C/m', draw: drawLineCard },
  { key: 'surface', title: 'Surface charge', sym: 'σ = Q/L²', unit: 'C/m²', draw: drawSurfaceCard },
  { key: 'volume', title: 'Volume charge', sym: 'ρ = Q/L³', unit: 'C/m³', draw: drawVolumeCard },
];

export default defineSim({
  id: 'sim22dist', title: 'Charge distributions: line, surface and volume densities',
  kicker: 'Exploration · §2.2',
  sub: 'The same charge Q spread over a line, a surface or a volume has a different density with different units: λ = Q/L, σ = Q/L², ρ = Q/L³. The infinitesimal charge element is dq = λ dl, σ dA or ρ dV.',
  hint: 'Drag horizontally to change the size L; switch between line, surface and volume',
  params: [
    { key: 'mode', type: 'seg', label: 'Distribution', value: 'line', options: [{ value: 'line', label: 'Line' }, { value: 'surface', label: 'Surface' }, { value: 'volume', label: 'Volume' }] },
    { key: 'Q', label: 'Total charge <span class="sym">Q</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'nC' },
    { key: 'Lcm', label: 'Size <span class="sym">L</span>', min: 1, max: 12, step: 0.1, value: 5, unit: 'cm' },
  ],
  drag: { x: 'Lcm' },
  legend: [
    { color: COL.b, label: 'Spread-out charge (+) marks' }, { color: COL.e, label: 'Charge element dq' },
  ],
  derive, draw(ctx, S) {
    const { h: H, d } = S;
    bg(ctx, W, H, 0);
    const cw = 234, cy0 = 82, ch = 282;
    cardDefs.forEach((c, i) => {
      const x = 18 + i * 245, cx = x + cw / 2, cy = cy0 + 132;
      const active = S.p.mode === c.key;
      // panel
      ctx.save();
      rr(ctx, x, cy0, cw, ch, 14);
      ctx.fillStyle = active ? '#ffffff' : 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.strokeStyle = active ? COL.b : COL.line; ctx.lineWidth = active ? 2.2 : 1.2; ctx.stroke();
      ctx.restore();
      text(ctx, c.title, x + 14, cy0 + 22, { size: 12.5, weight: 800, color: active ? COL.ink : COL.muted });
      c.draw(ctx, cx, cy, active);
      text(ctx, c.sym, cx, cy0 + ch - 42, { size: 13.5, weight: 800, color: active ? COL.b : COL.muted, align: 'center' });
      text(ctx, `units: ${c.unit}`, cx, cy0 + ch - 20, { size: 10.8, weight: 600, color: COL.muted, align: 'center' });
    });
    // readout strip over the active card
    const m = d.m;
    text(ctx, `${m.sym} = ${fnum(d.raw, 3)} ${m.long} = ${fnum(d.densDisp, 4)} ${m.unit}`, 18, 396, { size: 13, weight: 800, color: COL.b, bg: 'rgba(255,255,255,.92)', bgStroke: false });
    note(ctx, 'dq = λ dl  ·  dq = σ dA  ·  dq = ρ dV', W - 18, 396, { size: 11, align: 'right', color: COL.e });
    const formulaLine = S.p.mode === 'line'
      ? `λ = Q/L = ${fnum(d.Q * 1e9, 3)} nC / ${fnum(d.L, 3)} m = ${fnum(d.densDisp, 4)} nC/m`
      : S.p.mode === 'surface'
        ? `σ = Q/L² = ${fnum(d.Q * 1e9, 3)} nC / (${fnum(d.L, 3)} m)² = ${fnum(d.densDisp, 4)} nC/m²`
        : `ρ = Q/L³ = ${fnum(d.Q * 1e9, 3)} nC / (${fnum(d.L, 3)} m)³ = ${fnum(d.densDisp, 4)} µC/m³`;
    infoPanel(ctx, 18, 414, 724, 'Active distribution', [[m.name + ' charge', formulaLine, COL.b]], { h: 62 });
    void dot; void clamp; void fmt;
  },
  readouts(p, d) {
    return [
      ro(`${d.m.name} density ${d.m.sym}`, fnum(d.densDisp, 4), d.unit, COL.b),
      ro('Charge element for this distribution', d.m.sym === 'λ' ? 'dq = λ dl' : d.m.sym === 'σ' ? 'dq = σ dA' : 'dq = ρ dV', '', COL.e),
      ro('Size L', fnum(d.L, 3), 'm', COL.a),
      ro('Total charge Q', fnum(d.Q * 1e9, 3), 'nC', COL.pos),
      ro('Density in SI base units', `${fnum(d.raw, 3)} ${d.m.long}`, '', COL.muted),
    ];
  },
  equations: (p, d) => {
    const Q = fnum(d.Q * 1e9, 3), L = fnum(d.L, 3);
    const first = p.mode === 'line'
      ? String.raw`\lambda=\frac{Q}{L}=\frac{${Q}\times10^{-9}\ \text{C}}{${L}\ \text{m}}=${fnum(d.lambda, 3)}\ \text{C/m}=${fnum(d.densDisp, 3)}\ \text{nC/m}`
      : p.mode === 'surface'
        ? String.raw`\sigma=\frac{Q}{L^2}=\frac{${Q}\times10^{-9}\ \text{C}}{(${L}\ \text{m})^2}=${fnum(d.sigma, 3)}\ \text{C/m}^2=${fnum(d.densDisp, 3)}\ \text{nC/m}^2`
        : String.raw`\rho=\frac{Q}{L^3}=\frac{${Q}\times10^{-9}\ \text{C}}{(${L}\ \text{m})^3}=${fnum(d.rho, 3)}\ \text{C/m}^3=${fnum(d.densDisp, 3)}\ \mu\text{C/m}^3`;
    return [
      { tag: `${d.m.name} charge density for Q = ${Q} nC and L = ${L} m`, tex: first },
      { tag: 'The same Q spread over a line, a surface or a volume', tex: String.raw`\lambda=\frac{Q}{L},\qquad \sigma=\frac{Q}{L^2},\qquad \rho=\frac{Q}{L^3}` },
      { tag: 'Charge element and total charge (uniform density)', tex: String.raw`dq=\lambda\,dl,\quad dq=\sigma\,dA,\quad dq=\rho\,dV;\qquad Q=\lambda L=\sigma L^2=\rho L^3` },
      { tag: 'SI units of the three densities', tex: String.raw`[\lambda]=\text{C/m},\qquad [\sigma]=\text{C/m}^2,\qquad [\rho]=\text{C/m}^3` },
    ];
  },
  presets: [
    { label: 'Line charge (Q = 4 nC, L = 5 cm)', params: { mode: 'line', Q: 4, Lcm: 5 } },
    { label: 'Surface charge (same Q and L)', params: { mode: 'surface', Q: 4, Lcm: 5 } },
    { label: 'Volume charge (same Q and L)', params: { mode: 'volume', Q: 4, Lcm: 5 } },
    { label: 'Line charge, longer rod (L = 10 cm)', params: { mode: 'line', Q: 4, Lcm: 10 } },
    { label: 'Volume charge, small cube (L = 2 cm, Q = 8 nC)', params: { mode: 'volume', Q: 8, Lcm: 2 } },
  ],
  steps: [
    { title: 'One charge, three ways to spread it', params: { mode: 'line', Q: 4, Lcm: 5 }, text: 'All three cards carry the same total charge \\(Q=4\\) nC. Only the way it is spread changes: along a line of length \\(L\\), over a square of side \\(L\\), or through a cube of side \\(L\\). Watch which card is highlighted.' },
    { title: 'Line density λ = Q/L', params: { mode: 'line', Q: 6, Lcm: 3 }, text: 'For a line, \\(\\lambda=Q/L\\). With \\(Q=6\\) nC over \\(L=3\\) cm \\(=0.03\\) m, \\(\\lambda=2\\times10^{-7}\\) C/m \\(=200\\) nC/m. The element of charge on a short piece \\(dl\\) is \\(dq=\\lambda\\,dl\\).' },
    { title: 'Surface density σ = Q/L²', params: { mode: 'surface', Q: 6, Lcm: 3 }, text: 'Spread over a square, the same charge gives \\(\\sigma=Q/L^2=6\\times10^{-9}/(0.03)^2\\approx 6.67\\times10^{-6}\\) C/m², about 6.67 µC/m². The charge on a small patch \\(dA\\) is \\(dq=\\sigma\\,dA\\).' },
    { title: 'Volume density ρ = Q/L³', params: { mode: 'volume', Q: 6, Lcm: 3 }, text: 'Inside a cube the charge is spread through a volume: \\(\\rho=Q/L^3=6\\times10^{-9}/(0.03)^3\\approx 2.22\\times10^{-4}\\) C/m³, i.e. 222 µC/m³. A small cell \\(dV\\) holds \\(dq=\\rho\\,dV\\).' },
    { title: 'Doubling the size at fixed Q', params: { mode: 'volume', Q: 6, Lcm: 6 }, text: 'Double \\(L\\) and the line density drops by 2, the surface density by 4 and the volume density by 8 — because \\(L\\), \\(L^2\\) and \\(L^3\\) grow at different rates. Switch between the three cards at \\(L=6\\) cm to compare.' },
  ],
});