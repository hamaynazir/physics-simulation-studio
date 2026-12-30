// §4.5 — Line, surface and volume currents: I = λv, K = σv, J = ρv and the force I dl×B.
import { COL, bg, text, arrow, polyline, dot, circle, FONT, TAU, currentSymbol, clamp, rr, panel } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';

const A_WIRE = 0.002; // 2 mm wire radius used for the surface/volume modes

export default {
  id: 'sim45currents', title: 'Three ways to describe the same current', kicker: 'Exploration · §4.5',
  sub: 'Choose how the charge is distributed — along a line, over a surface, or through a volume — and watch the current, the current density and the force in an external magnetic field.',
  aspect: 1.62, animate: true, hint: 'B points out of the page ⊙',
  params: [
    { key: 'mode', label: 'Current type', type: 'seg', value: 'line', options: [{ value: 'line', label: 'Line I' }, { value: 'surface', label: 'Surface K' }, { value: 'volume', label: 'Volume J' }] },
    { key: 'q', label: 'Density <span class="sym">λ, σ, ρ</span>', min: 1, max: 100, step: 0.5, value: 20 },
    { key: 'v', label: 'Drift speed <span class="sym">v</span>', min: 0.2, max: 5, step: 0.1, value: 1.5, fmt: (x) => `${x.toFixed(1)}×10⁶ m/s` },
    { key: 'B', label: 'External field <span class="sym">B</span> (out of page)', min: 0, max: 0.5, step: 0.02, value: 0.2, unit: 'T' },
  ],
  legend: [
    { color: COL.j, label: 'Conventional current (positive charge flow)' },
    { color: COL.b, label: 'External B out of page ⊙' },
    { color: COL.f, label: 'Force F = I L×B on 1 m of wire', kind: 'line' },
  ],
  presets: [
    { label: 'Line current — 20 nC/m', params: { mode: 'line', q: 20, v: 1.5, B: 0.2 } },
    { label: 'Surface current — Problem 5(a)', params: { mode: 'surface', q: 20, v: 1.5, B: 0.2 } },
    { label: 'Volume current', params: { mode: 'volume', q: 20, v: 1.5, B: 0.2 } },
  ],
  derive: (p) => {
    const v = p.v * 1e6;
    if (p.mode === 'line') {
      const lam = p.q * 1e-9; // C/m
      const I = lam * v;
      return { v, lam, sigma: 0, rho: 0, I, K: 0, J: 0, F: I * 1 * p.B, densLabel: 'λ = ' + fmt(p.q, 3) + ' nC/m', densUnit: 'nC/m' };
    }
    if (p.mode === 'surface') {
      const sigma = p.q * 1e-6; // C/m²
      const K = sigma * v;
      const I = K * 2 * Math.PI * A_WIRE;
      return { v, lam: 0, sigma, rho: 0, I, K, J: 0, F: I * 1 * p.B, densLabel: 'σ = ' + fmt(p.q, 3) + ' µC/m²', densUnit: 'µC/m²' };
    }
    const rho = p.q * 1e-3; // C/m³
    const J = rho * v;
    const I = J * Math.PI * A_WIRE * A_WIRE;
    return { v, lam: 0, sigma: 0, rho, I, K: 0, J, F: I * 1 * p.B, densLabel: 'ρ = ' + fmt(p.q, 3) + ' mC/m³', densUnit: 'mC/m³' };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    // Warm drafting-paper stage.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f2efe6');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    // external B out of page, strength-coded and quieter than the current
    if (p.B > 1e-9) {
      const a = 0.14 + 0.36 * (p.B / 0.5);
      for (let gx = 26; gx < W - 8; gx += 50) for (let gy = 96; gy < H - 24; gy += 50) currentSymbol(ctx, gx, gy, 4.6, true, { color: `rgba(37,99,235,${a})`, width: 1.4 });
    }
    const yc = Math.round(H * 0.53), x0 = 54, x1 = W - 54, Rpx = 27;
    // header card
    panel(ctx, 14, 12, 214, 58, { fill: 'rgba(255,253,248,.94)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#1c615a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 22); ctx.lineTo(23, 38); ctx.stroke(); ctx.restore();
    text(ctx, p.mode === 'line' ? 'Line current' : p.mode === 'surface' ? 'Surface current' : 'Volume current', 33, 27, { size: 12.5, weight: 800, color: '#10231d' });
    text(ctx, p.mode === 'line' ? 'I = λv' : p.mode === 'surface' ? 'K = σv  →  I = ∮ K dℓ⊥' : 'J = ρv  →  I = ∫ J da', 33, 48, { size: 11.5, weight: 700, color: '#1c615a' });
    // external field chip (top-right)
    const bTxt = p.B > 1e-9 ? `B = ${p.B.toFixed(2)} T ⊙ out of page` : 'B = 0';
    ctx.save(); ctx.font = '700 11px ' + FONT.sans; const btw = ctx.measureText(bTxt).width; ctx.restore();
    panel(ctx, W - btw - 34, 14, btw + 22, 28, { fill: 'rgba(255,253,248,.94)', r: 8, stroke: 'rgba(37,99,235,.22)' });
    text(ctx, bTxt, W - btw - 23, 29, { size: 11, weight: 700, color: '#1e40af' });

    // wire / channel with soft depth
    if (p.mode === 'line') {
      ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.13)'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#86efac'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.38)'; ctx.shadowBlur = 6; ctx.strokeStyle = '#15803d'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, yc); ctx.lineTo(x1, yc); ctx.stroke(); ctx.restore();
    } else {
      ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.2)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; rr(ctx, x0, yc - Rpx, x1 - x0, 2 * Rpx, 11);
      const cg = ctx.createLinearGradient(0, yc - Rpx, 0, yc + Rpx);
      cg.addColorStop(0, p.mode === 'surface' ? 'rgba(22,163,74,.13)' : 'rgba(22,163,74,.22)'); cg.addColorStop(.5, 'rgba(22,163,74,.055)'); cg.addColorStop(1, p.mode === 'surface' ? 'rgba(22,163,74,.13)' : 'rgba(22,163,74,.2)');
      ctx.fillStyle = cg; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, x0, yc - Rpx, x1 - x0, 2 * Rpx, 11);
      ctx.strokeStyle = 'rgba(22,163,74,.82)'; ctx.lineWidth = p.mode === 'surface' ? 3 : 1.7; ctx.stroke(); ctx.restore();
      if (p.mode === 'volume') {
        // inner flow lines to suggest charge moving through the whole cross-section
        ctx.save(); ctx.strokeStyle = 'rgba(22,163,74,.13)'; ctx.lineWidth = 1; ctx.setLineDash([10, 8]);
        for (const yy of [-Rpx * 0.52, -Rpx * 0.2, Rpx * 0.2, Rpx * 0.52]) { ctx.beginPath(); ctx.moveTo(x0 + 14, yc + yy); ctx.lineTo(x1 - 14, yc + yy); ctx.stroke(); }
        ctx.restore();
      }
    }
    // moving charges (same time/phase relationship as the original)
    const speedPx = 34 * p.v;
    const lanes = p.mode === 'line' ? [0] : p.mode === 'surface' ? [-Rpx + 1.5, Rpx - 1.5] : [-Rpx * 0.66, -Rpx * 0.33, 0, Rpx * 0.33, Rpx * 0.66];
    const spacing = p.mode === 'line' ? 74 : p.mode === 'surface' ? 28 : 20;
    for (let li = 0; li < lanes.length; li++) {
      const off = (li * 0.37) % 1;
      const ph = (((s.t * speedPx) / spacing + off) % 1 + 1) % 1;
      for (let x = x0 + 8 + ph * spacing; x < x1 - 4; x += spacing) {
        const rr0 = p.mode === 'line' ? 4.4 : 3.2;
        ctx.save(); ctx.shadowColor = 'rgba(22,163,74,.45)'; ctx.shadowBlur = 5; dot(ctx, x, yc + lanes[li], rr0, '#16a34a'); ctx.restore();
        text(ctx, '+', x, yc + lanes[li] - 0.5, { size: p.mode === 'line' ? 7.5 : 6, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });
      }
    }
    // conventional current arrow (always right, along +x)
    const arrY = yc - (p.mode === 'line' ? 28 : Rpx + 26);
    arrow(ctx, x1 - 104, arrY, x1 - 22, arrY, { color: '#15803d', width: 3.2, head: 10 });
    text(ctx, `I = ${fmt(d.I, 3)} A`, x1 - 63, arrY - 17, { size: 13, weight: 800, color: '#15803d', align: 'center', bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(22,163,74,.2)' });
    // 1 m test length bracket under the wire, tied to the force caption
    const bx0 = x0 + 2, bx1 = Math.min(x1 - 2, bx0 + 314);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.45)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(bx0, yc + 52); ctx.lineTo(bx1, yc + 52); ctx.stroke();
    ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(bx0, yc + 46); ctx.lineTo(bx0, yc + 58); ctx.moveTo(bx1, yc + 46); ctx.lineTo(bx1, yc + 58); ctx.stroke(); ctx.restore();
    text(ctx, 'test length L = 1.00 m', bx1, yc + 68, { size: 10.5, weight: 700, color: '#51625c', align: 'right', bg: 'rgba(251,249,243,.88)', bgStroke: false });
    // density badge on the left end of the conductor
    text(ctx, d.densLabel, p.mode === 'line' ? x0 + 2 : 258, yc - (p.mode === 'line' ? 15 : Rpx + 18), { size: 12.5, weight: 800, color: '#10231d', bg: 'rgba(255,253,248,.95)', bgStroke: 'rgba(16,35,29,.14)' });

    // force arrow on the 1 m test segment
    const fRef = p.mode === 'line' ? 0.25 : 3.2;
    const fLen = 34 + 96 * Math.sqrt(clamp(d.F / fRef, 0, 1));
    const fx = bx0 + 98, fy = yc;
    if (d.F > 1e-9) {
      ctx.save(); ctx.strokeStyle = 'rgba(220,38,38,.15)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx, fy + 10); ctx.lineTo(fx, fy + fLen); ctx.stroke(); ctx.restore();
      arrow(ctx, fx, fy, fx, fy + fLen, { color: '#dc2626', width: 3.2, head: 10 });
      dot(ctx, fx, fy, 4.2, '#fbf9f3', { ring: '#dc2626', ringW: 2 });
      text(ctx, `F = I L B = ${fmt(d.F, 3)} N`, fx, fy + fLen + 18, { size: 12, weight: 800, color: '#b91c1c', align: 'center', bg: 'rgba(255,253,248,.95)', bgStroke: 'rgba(220,38,38,.24)' });
    } else {
      text(ctx, 'B = 0 → F = 0', fx, fy + 38, { size: 11.5, weight: 700, color: '#51625c', align: 'center', bg: 'rgba(255,253,248,.92)' });
    }
    text(ctx, 'F = I L × B   (L along +x, B out of page ⇒ F down)', 16, H - 17, { size: 11, weight: 700, color: '#51625c', bg: 'rgba(251,249,243,.88)', bgStroke: false });

    // ---------- magnified cross-section inset (surface / volume modes) ----------
    if (p.mode !== 'line') {
      const ix = 136, iy = 138, ir = 38;
      panel(ctx, 28, 74, 216, 146, { fill: 'rgba(255,253,248,.985)', r: 10, stroke: 'rgba(16,35,29,.12)' });
      text(ctx, p.mode === 'surface' ? 'CROSS-SECTION · rim carries K' : 'CROSS-SECTION · J through area', ix, iy - 50, { size: 10, weight: 800, color: '#51625c', align: 'center' });
      ctx.save(); ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU);
      if (p.mode === 'surface') { ctx.fillStyle = 'rgba(22,163,74,.045)'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(22,163,74,.32)'; ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(22,163,74,.1)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(22,163,74,.72)'; ctx.stroke(); }
      ctx.restore();
      if (p.mode === 'surface') {
        // tangential K triangles around the rim: counter-clockwise, i.e. out of the page at the top? K flows along +x globally;
        // in this cross-section (looking along the flow) show K circulating around the rim.
        for (let q = 0; q < 8; q++) {
          const a = (q / 8) * TAU, px = ix + Math.cos(a) * ir, py = iy + Math.sin(a) * ir;
          const ta = a + Math.PI / 2;
          arrow(ctx, px - Math.cos(ta) * 6, py - Math.sin(ta) * 6, px + Math.cos(ta) * 7, py + Math.sin(ta) * 7, { color: '#15803d', width: 2, head: 5.5 });
        }
        text(ctx, 'K = I / (2πa)', ix, iy + 2, { size: 11, weight: 800, color: '#1c615a', align: 'center' });
        text(ctx, 'a = 2 mm', ix, iy + 17, { size: 10, weight: 600, color: '#51625c', align: 'center' });
      } else {
        // volume: small + charges filling the disc + J out of the section (toward the viewer)
        for (let q = 0; q < 10; q++) {
          const a = q * 2.4, rr1 = ir * (0.22 + 0.62 * ((q * 0.37) % 1));
          const px = ix + Math.cos(a) * rr1, py = iy + Math.sin(a) * rr1;
          dot(ctx, px, py, 3.3, 'rgba(22,163,74,.82)');
        }
        ctx.save(); ctx.strokeStyle = 'rgba(28,97,90,.8)'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ix - 12, iy + 8); ctx.lineTo(ix + 12, iy + 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ix + 12, iy + 8); ctx.lineTo(ix + 5, iy + 4); ctx.moveTo(ix + 12, iy + 8); ctx.lineTo(ix + 5, iy + 12); ctx.stroke(); ctx.restore();
        text(ctx, 'J out of section', ix, iy + 26, { size: 10, weight: 700, color: '#1c615a', align: 'center', bg: 'rgba(255,253,248,.97)', bgStroke: false });
      }
      // small explanatory caption under the disc
      text(ctx, p.mode === 'surface' ? 'charge spreads over 2πa' : 'charge fills πa²', ix, iy + 58, { size: 10, weight: 600, color: '#51625c', align: 'center' });
    }
    void TAU;
  },
  readouts(p, d) {
    const list = [
      { label: 'Charge density', value: p.mode === 'line' ? fmt(d.lam * 1e9, 3) : p.mode === 'surface' ? fmt(d.sigma * 1e6, 3) : fmt(d.rho * 1e3, 3), unit: d.densUnit, color: COL.ink2 },
      { label: 'Drift speed v', value: fmt(d.v, 3), unit: 'm/s', color: COL.v },
      { label: 'Total current I', value: fmt(d.I, 4), unit: 'A', color: COL.j },
      { label: 'Force on 1 m in B', value: fmt(d.F, 3), unit: 'N', color: COL.f },
    ];
    if (p.mode === 'line') list.push({ label: 'Line relation', value: 'I = λ v', color: COL.muted }, { label: 'Ribbon width', value: 'none (thin wire)', color: COL.muted });
    if (p.mode === 'surface') list.push({ label: 'Surface density K = σv', value: fmt(d.K, 3), unit: 'A/m', color: COL.j }, { label: 'Total I = K·2πa', value: fmt(d.I, 4), unit: 'A', color: COL.j });
    if (p.mode === 'volume') list.push({ label: 'Volume density J = ρv', value: fmt(d.J, 3), unit: 'A/m²', color: COL.j }, { label: 'Total I = J·πa²', value: fmt(d.I, 4), unit: 'A', color: COL.j });
    return list;
  },
  equations: (p, d) => {
    const base = [
      { tag: 'Magnetic force on a line current', tex: String.raw`\vF_{\text{mag}}=\int I\left(d\vdl\times\vB\right)` },
      { tag: 'Magnetic force on a surface current', tex: String.raw`\vF_{\text{mag}}=\int\left(\vK\times\vB\right)da` },
      { tag: 'Magnetic force on a volume current', tex: String.raw`\vF_{\text{mag}}=\int\left(\vJ\times\vB\right)d\tau` },
    ];
    if (p.mode === 'line') return [{ tag: 'Line current — charge λ moving at speed v', tex: String.raw`I=\lambda v=(${texNum(d.lam, 3)}\ \text{C/m})(${texNum(d.v, 3)}\ \text{m/s})=${texNum(d.I, 3)}\ \text{A}` }, ...base, { tag: 'Force on the wire', tex: String.raw`\vF=ILB=(${texNum(d.I, 3)})(1.00)(\text{${p.B.toFixed(2)} T})=${texNum(d.F, 3)}\ \text{N}\quad(\text{downward for }\vB\text{ out})` }];
    if (p.mode === 'surface') return [{ tag: 'Surface current density (Problem 5a)', tex: String.raw`K=\sigma v=\left(\frac{dI}{d\ell_\perp}\right),\qquad K=(${texNum(d.sigma, 3)}\ \text{C/m}^2)(${texNum(d.v, 3)}\ \text{m/s})=${texNum(d.K, 3)}\ \text{A/m}` }, { tag: 'Total current on a wire of radius a = 2 mm', tex: String.raw`I=\oint K\,d\ell_\perp=K(2\pi a)=(${texNum(d.K, 3)})(2\pi\times0.002)=${texNum(d.I, 3)}\ \text{A}` }, ...base];
    return [{ tag: 'Volume current density', tex: String.raw`J=\rho v=\left(\frac{dI}{da_\perp}\right),\qquad J=(${texNum(d.rho, 3)}\ \text{C/m}^3)(${texNum(d.v, 3)}\ \text{m/s})=${texNum(d.J, 3)}\ \text{A/m}^2` }, { tag: 'Total current through a wire of radius a = 2 mm', tex: String.raw`I=\int J\,da=J(\pi a^2)=(${texNum(d.J, 3)})(\pi\times0.002^2)=${texNum(d.I, 4)}\ \text{A}` }, ...base];
  },
  steps: [
    { title: 'Line current: charge moving along a wire', params: { mode: 'line', q: 20, v: 1.5, B: 0.2 },
      text: 'A line charge \\(\\lambda\\) drifting at speed \\(v\\) carries current \\(I=\\lambda v\\). In a time \\(\\Delta t\\) the charge in a length \\(v\\Delta t\\), namely \\(\\lambda v\\Delta t\\), passes any point. Here \\(I=20\\,\\text{nC/m}\\times1.5\\times10^6\\,\\text{m/s}=0.030\\,\\text{A}\\). The current is a vector \\(\\vI=\\lambda\\vv\\) pointing along the wire.' },
    { title: 'Force on a wire segment: F = I L×B', params: { mode: 'line', q: 20, v: 1.5, B: 0.2 },
      text: 'Each moving charge feels \\(q\\,\\vv\\times\\vB\\). Adding them up over a length \\(L\\) gives \\(\\vF=I\\,L\\times\\vB\\). With \\(L\\) to the right and \\(\\vB\\) out of the page, \\(\\hat{\\mathbf{x}}\\times\\hat{\\mathbf{z}}=-\\hat{\\mathbf{y}}\\): the force is <b>downward</b>, of magnitude \\(ILB\\). Increase the field and watch the red arrow grow.' },
    { title: 'Surface current: K = σ v (A per metre of width)', params: { mode: 'surface', q: 20, v: 1.5, B: 0.2 },
      text: 'When charge flows over a sheet we measure current per unit length <em>perpendicular</em> to the flow: \\(K=dI/d\\ell_\\perp=\\sigma v\\). For Problem 5(a), a current \\(I\\) spread uniformly around the rim of a wire of radius \\(a\\) gives \\(K=I/2\\pi a\\). The simulation uses \\(a=2\\) mm and the whole rim, so \\(I=2\\pi aK\\).' },
    { title: 'Volume current: J = ρ v (A per m²)', params: { mode: 'volume', q: 20, v: 1.5, B: 0.2 },
      text: 'Inside a conductor the flow is described by \\(\\vJ=\\rho\\vv\\), the current per unit area perpendicular to the flow. Through a wire of cross-section \\(\\pi a^2\\), \\(I=\\int J\\,da=J\\pi a^2\\). Only when \\(J\\) is uniform does \\(I=JA\\) simplify; in general it is an integral — the theme of Problems 3, 5 and 12.' },
    { title: 'Turn the field off', params: { mode: 'volume', q: 60, v: 3, B: 0 },
      text: 'With \\(B=0\\) there is no magnetic force: currents are the <em>sources</em> of magnetic fields, not necessarily acted on by one. Switch \\(B\\) up again and notice the force scales with \\(I\\) and with \\(B\\), never with the sign of the mobile charge — only the conventional current direction matters.' },
  ],
  quiz: [
    { q: 'A wire carries a line charge λ = 20 nC/m moving at 1.5×10⁶ m/s. The current is',
      options: ['0.030 A', '0.30 A', '30 mA per square metre', '1.5×10⁶ A'], answer: 0,
      explain: 'I = λv = 20×10⁻⁹ C/m × 1.5×10⁶ m/s = 3.0×10⁻² A = 30 mA.' },
    { q: 'The units of the volume current density J are',
      options: ['A/m', 'A/m²', 'A·m²', 'C/m³'], answer: 1,
      explain: 'J = dI/da⊥ is current per unit area: A/m². Surface current density K is A/m, and the line current I is A.' },
    { q: 'A current I is uniformly spread over the outside surface of a long wire of radius a. The surface current density is',
      options: ['I/(πa²)', 'I/(2πa)', 'I/(2a)', 'Ia/(2π)'], answer: 1,
      explain: 'The length perpendicular to the flow around the rim is the circumference 2πa, so K = I/(2πa) — Problem 5(a).' },
    { q: 'A straight wire segment of length L carries current I along +x in a uniform field B out of the page (+z). The force on it is',
      options: ['ILB along +y', 'ILB along −y', 'ILB along +z', 'Zero'], answer: 1,
      explain: 'F = I L×B = IL (x̂×ẑ) = −ILB ŷ: downward on the page.' },
  ],
};

