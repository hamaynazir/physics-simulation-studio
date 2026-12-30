// Problem 6 (§3.4) — parallel-plate capacitor with a dielectric: isolated fixed Q versus battery fixed V.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line, rr } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { fieldArrows, note } from './_shared.js';

const CX = 380, CY = 192;

const derive = (p) => {
  const A = p.A * 1e-4, d = p.d * 1e-3, epsR = p.epsR;
  const r = C3.prob6Capacitor({ A, d, epsR, Q: p.Q * 1e-9, V: p.V, mode: p.mode });
  const V0 = p.mode === 'V' ? p.V : p.Q * 1e-9 / r.C0;
  const E0 = V0 / d;
  return {
    A, d, epsR, C: r.C, Cp: r.C * 1e12, C0p: r.C0 * 1e12, Q: r.Q, Qn: r.Q * 1e9, V: r.V, E: r.E, Ekv: r.E * 1e-3,
    D: r.D, U: r.U, Uu: r.U * 1e6, U0: r.U0, U0u: r.U0 * 1e6, V0, E0, mode: p.mode,
    ratioE: r.E / E0, ratioV: r.V / V0, ratioQ: r.Q / (p.mode === 'V' ? C3.capC0(A, d) * p.V : p.Q * 1e-9), ratioU: r.U / r.U0,
  };
};

export default {
  id: 'sim34prob6', title: 'Problem 6 · A parallel-plate capacitor with a dielectric', kicker: 'Worked problem · §3.4',
  sub: 'Inserting a dielectric of constant ε_r multiplies the capacitance by ε_r. If the capacitor is isolated (free charge Q fixed), D stays the same while E, V and U all fall by ε_r. If a battery keeps the voltage V fixed, E stays the same while Q, D and U all rise by ε_r.',
  aspect: 1.62, animate: false, hint: 'Switch between isolated (fixed Q) and battery (fixed V) operation',
  params: [
    { key: 'mode', label: 'Operation', type: 'seg', options: [{ value: 'Q', label: 'Isolated · Q fixed' }, { value: 'V', label: 'Battery · V fixed' }], value: 'Q' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'd', label: 'Plate separation <span class="sym">d</span>', min: 0.5, max: 5, step: 0.1, value: 1, unit: 'mm' },
    { key: 'A', label: 'Plate area <span class="sym">A</span>', min: 1, max: 50, step: 1, value: 10, unit: 'cm²' },
    { key: 'Q', label: 'Free charge <span class="sym">Q</span> (isolated)', min: 0.1, max: 10, step: 0.1, value: 2, unit: 'nC' },
    { key: 'V', label: 'Battery voltage <span class="sym">V</span> (connected)', min: 10, max: 500, step: 10, value: 100, unit: 'V' },
  ],
  simpleParams: ['mode', 'epsR', 'd'],
  legend: [
    { color: COL.pos, label: 'Positive free plate charge' },
    { color: COL.neg, label: 'Negative free plate charge' },
    { color: COL.e, label: 'Field E in the gap' },
    { color: COL.m, label: 'Dielectric (polarization P)' },
  ],
  derive,
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const gap = 32 + (p.d - 0.5) * 13;       // px gap ∝ d
    const pw = 248, x0 = CX - pw / 2, x1 = CX + pw / 2;
    const yTop = CY - gap / 2, yBot = CY + gap / 2;

    // field arrows in the gap (length/alpha ∝ E)
    const eFrac = clamp(d.Ekv / 350, 0, 1);
    fieldArrows(ctx, x0 + 8, yTop + 8, x1 - 8, yBot - 4, 56, -Math.PI / 2, COL.e, 0.25 + 0.6 * eFrac, 14 + 12 * eFrac);

    // dielectric slab between the plates
    ctx.save();
    ctx.fillStyle = `rgba(219,39,119,${clamp(0.05 + 0.05 * d.epsR, 0.05, 0.28)})`;
    rr(ctx, x0 + 6, yTop + 3, pw - 12, gap - 6, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(219,39,119,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    // dipoles inside the slab (row)
    if (gap > 26) {
      for (let i = 0; i < 9; i++) {
        const x = x0 + 34 + i * ((pw - 68) / 8), y = CY;
        const str = clamp(Math.log10(d.epsR), 0, 1.1);
        ctx.save(); ctx.strokeStyle = COL.m; ctx.globalAlpha = 0.3 + 0.6 * str; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 6 - 4 * str); ctx.lineTo(x, y + 6 + 4 * str); ctx.stroke(); ctx.restore();
      }
    }
    // plates
    ctx.save();
    ctx.shadowColor = 'rgba(13,27,54,.2)'; ctx.shadowBlur = 8;
    ctx.fillStyle = COL.pos; ctx.fillRect(x0, yTop - 10, pw, 9);
    ctx.fillStyle = COL.neg; ctx.fillRect(x0, yBot + 1, pw, 9);
    ctx.restore();
    // charge symbols on plates (count ∝ Q / Q_0 factor)
    const qFrac = clamp(Math.log10(1 + d.Qn * 5) / 2.2, 0.15, 1);
    const nQ = Math.round(4 + 12 * qFrac);
    for (let i = 0; i < nQ; i++) {
      const x = x0 + 14 + (i / (nQ - 1)) * (pw - 28);
      text(ctx, '+', x, yTop - 22, { size: 12, weight: 800, color: COL.pos, align: 'center' });
      text(ctx, '−', x, yBot + 24, { size: 13, weight: 800, color: COL.neg, align: 'center' });
    }

    // battery or open switch on the right
    const wx0 = x1, wx1 = W - 40, my = CY;
    if (p.mode === 'V') {
      // connected wires + battery symbol
      line(ctx, wx0, yTop - 5, wx1 - 16, yTop - 5, { color: COL.ink2, width: 2.4 });
      line(ctx, wx1 - 16, yTop - 5, wx1 - 16, my - 16, { color: COL.ink2, width: 2.4 });
      line(ctx, wx0, yBot + 5, wx1 - 16, yBot + 5, { color: COL.ink2, width: 2.4 });
      line(ctx, wx1 - 16, yBot + 5, wx1 - 16, my + 16, { color: COL.ink2, width: 2.4 });
      line(ctx, wx1 - 26, my - 16, wx1 - 6, my - 16, { color: COL.ink, width: 2.6 });
      line(ctx, wx1 - 21, my - 7, wx1 - 11, my - 7, { color: COL.ink, width: 4.4 });
      text(ctx, `battery ${fmt(p.V, 3)} V`, wx1 - 24, my + 34, { size: 10.5, weight: 800, color: COL.j, align: 'right', bg: 'rgba(255,255,255,.85)' });
      text(ctx, 'V fixed', wx1 - 24, my - 34, { size: 10.5, weight: 800, color: COL.j, align: 'right', bg: 'rgba(255,255,255,.85)' });
    } else {
      // disconnected switch: short wire stubs with a gap
      line(ctx, wx0, yTop - 5, wx0 + 20, yTop - 5, { color: COL.ink2, width: 2.4 });
      line(ctx, wx0, yBot + 5, wx0 + 20, yBot + 5, { color: COL.ink2, width: 2.4 });
      line(ctx, wx0 + 20, yTop - 5, wx0 + 32, yTop + 6, { color: COL.ink2, width: 2.4 });
      circle(ctx, wx0 + 20, yTop - 5, 3, { fill: '#fff', color: COL.ink2, width: 1.8 });
      circle(ctx, wx0 + 20, yBot + 5, 3, { fill: '#fff', color: COL.ink2, width: 1.8 });
      text(ctx, 'disconnected', wx0 + 40, (yTop + yBot) / 2, { size: 10.5, weight: 800, color: COL.ink2 });
      text(ctx, 'Q fixed', wx0 + 40, (yTop + yBot) / 2 + 16, { size: 10.5, weight: 800, color: COL.ink2 });
    }

    // title labels
    text(ctx, `dielectric ε_r = ${fmt(p.epsR, 3)} between the plates`, CX, 28, { size: 12.5, weight: 800, color: COL.ink2, align: 'center', bg: 'rgba(255,255,255,.85)' });
    text(ctx, `d = ${fmt(p.d, 3)} mm, A = ${fmt(p.A, 3)} cm²`, CX, 48, { size: 11, weight: 600, color: COL.muted, align: 'center' });

    // live values panel on the left of the capacitor
    panel(ctx, 16, 84, 218, 156);
    text(ctx, 'Live values', 28, 100, { size: 11.5, weight: 800, color: COL.ink2 });
    const lv = [
      ['C', `${fmt(d.Cp, 3)} pF`, COL.b],
      ['C₀ (vacuum)', `${fmt(d.C0p, 3)} pF`, COL.muted],
      ['V', `${fmt(d.V, 3)} V`, COL.j],
      ['Q', `${fmt(d.Qn, 3)} nC`, COL.pos],
      ['E', `${fmt(d.Ekv, 3)} kV/m`, COL.e],
      ['U', `${fmt(d.Uu, 3)} µJ`, COL.a],
    ];
    lv.forEach(([k, v, c], i) => {
      const y = 122 + i * 20;
      text(ctx, k, 28, y, { size: 11, weight: 800, color: c });
      text(ctx, v, 222, y, { size: 11, weight: 700, color: c, align: 'right' });
    });

    // comparison panel: both boundary conditions side by side, each relative to vacuum (ε_r = 1)
    const py = 280;
    panel(ctx, 20, py, W - 40, 174);
    const cols = [
      { key: 'Q', title: 'Isolated · Q fixed', color: COL.b, x: 32, rows: [
        ['C = ε_r C₀', d.Cp / d.C0p], ['D = D₀  (fixed)', 1], ['E = E₀ / ε_r', d.ratioE], ['V = V₀ / ε_r', d.ratioV], ['Q = Q₀  (fixed)', 1], ['U = U₀ / ε_r', d.ratioU]] },
      { key: 'V', title: 'Battery · V fixed', color: COL.j, x: 390, rows: [
        ['C = ε_r C₀', d.Cp / d.C0p], ['D = ε_r D₀', d.ratioQ], ['E = E₀ = V/d', 1], ['V = V₀  (fixed)', 1], ['Q = ε_r Q₀', d.ratioQ], ['U = ε_r U₀', d.ratioU]] },
    ];
    cols.forEach((col) => {
      const on = col.key === p.mode, cw = 338;
      ctx.save();
      rr(ctx, col.x, py + 10, cw, 22, 6);
      ctx.fillStyle = on ? (col.key === 'Q' ? 'rgba(37,99,235,.12)' : 'rgba(22,163,74,.12)') : 'rgba(13,27,54,.035)'; ctx.fill();
      if (on) { ctx.strokeStyle = col.color; ctx.lineWidth = 1.4; ctx.stroke(); }
      ctx.restore();
      text(ctx, col.title + (on ? '   ◀ active' : ''), col.x + cw / 2, py + 21, { size: 11, weight: 800, color: on ? col.color : COL.muted, align: 'center' });
      col.rows.forEach(([lab, fac], i) => {
        const y = py + 47 + i * 17;
        const c = fac > 1.02 ? COL.pos : fac < 0.98 ? COL.neg : COL.muted;
        text(ctx, lab, col.x + 12, y, { size: 10.5, weight: on ? 700 : 600, color: on ? COL.ink2 : COL.muted });
        text(ctx, `× ${fmt(fac, 3)}`, col.x + cw - 12, y, { size: 10.5, weight: 800, color: on ? c : COL.faint, align: 'right' });
      });
    });
    note(ctx, 'D = σ_f = Q/A: fixed in mode Q, × ε_r in mode V.', 34, py + 158, { size: 10, color: COL.muted });
    note(ctx, `vacuum (ε_r = 1): C₀ = ${fmt(d.C0p, 3)} pF, U₀ = ${fmt(d.U0u, 3)} µJ`, W - 34, py + 158, { size: 10, align: 'right', color: COL.muted });
    void arrow; void dot; void FONT; void TAU; void H;
  },
  readouts(p, d) {
    return [
      { label: 'Capacitance C = ε_r C₀', value: fmt(d.Cp, 3), unit: 'pF', color: COL.b },
      { label: 'Potential difference V', value: fmt(d.V, 3), unit: 'V', color: COL.j },
      { label: 'Free charge on each plate Q', value: fmt(d.Qn, 3), unit: 'nC', color: COL.pos },
      { label: 'Electric field in the gap E', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
    ];
  },
  equations: (p, d) => [
    { tag: 'Capacitance with and without the dielectric', tex: String.raw`C_0=\frac{\epso A}{d}=${texNum(d.C0p * 1e-12, 3)}\ \text{F},\qquad C=\eps_r C_0=${texNum(d.C, 3)}\ \text{F}` },
    { tag: 'Isolated (Q fixed): D = σ_f does not change', tex: String.raw`E=\frac{D}{\epso\eps_r}=\frac{Q}{\eps_r\epso A}=${texNum(d.E, 3)}\ \text{V/m},\qquad V=\frac{Q}{C}=${texNum(d.V, 3)}\ \text{V}` },
    { tag: 'Battery (V fixed): E = V/d does not change', tex: String.raw`E=\frac{V}{d},\qquad Q=CV=\eps_r C_0V=${texNum(d.Q, 3)}\ \text{C},\qquad D=\eps_r\epso E` },
    { tag: 'Stored energy', tex: String.raw`U=\tfrac12 CV^2=\tfrac12 QV=\tfrac12\vD\cdot\vE\,(Ad)=${texNum(d.U, 3)}\ \text{J}` },
  ],
  presets: [
    { label: 'Isolated: Q = 2 nC, ε_r = 3, d = 1 mm, A = 10 cm²', params: { mode: 'Q', epsR: 3, d: 1, A: 10, Q: 2, V: 100 } },
    { label: 'Battery connected: V = 100 V, ε_r = 3', params: { mode: 'V', epsR: 3, d: 1, A: 10, Q: 2, V: 100 } },
    { label: 'Isolated, no dielectric (ε_r = 1)', params: { mode: 'Q', epsR: 1, d: 1, A: 10, Q: 2, V: 100 } },
    { label: 'Battery, ε_r = 6 and wider gap d = 2 mm', params: { mode: 'V', epsR: 6, d: 2, A: 10, Q: 2, V: 200 } },
    { label: 'Isolated, stronger dielectric ε_r = 8, V was 300 V', params: { mode: 'Q', epsR: 8, d: 1, A: 20, Q: 4, V: 300 } },
  ],
  steps: [
    { title: 'Vacuum capacitor as the reference', params: { mode: 'Q', epsR: 1, d: 1, A: 10, Q: 2, V: 100 }, text: 'With no dielectric \\(C_0=\\varepsilon_0A/d\\). For \\(A=10\\) cm² and \\(d=1\\) mm this is about 8.85 pF. Charging it to \\(Q=2\\) nC gives \\(V=Q/C_0\\) and \\(E=V/d\\).' },
    { title: 'Insert the dielectric while isolated', params: { mode: 'Q', epsR: 3, d: 1, A: 10, Q: 2, V: 100 }, text: 'The free charge \\(Q\\) cannot change because the plates are disconnected. The capacitance becomes \\(C=\\varepsilon_rC_0\\), so \\(V=Q/C\\) falls by \\(\\varepsilon_r\\). The field \\(E=D/(\\varepsilon_0\\varepsilon_r)\\) and the energy \\(U=\\tfrac12QV\\) fall by \\(\\varepsilon_r\\) too, while \\(D=\\sigma_f=Q/A\\) is unchanged.' },
    { title: 'Now connect the battery', params: { mode: 'V', epsR: 3, d: 1, A: 10, Q: 2, V: 100 }, text: 'With the battery attached the voltage \\(V\\) is held fixed. Then \\(E=V/d\\) is unchanged, so \\(D=\\varepsilon_0\\varepsilon_rE\\) and the free charge \\(Q=CV=\\varepsilon_rC_0V\\) both grow by \\(\\varepsilon_r\\). The battery supplies the extra charge.' },
    { title: 'Energy in the two cases', params: { mode: 'V', epsR: 3, d: 1, A: 10, Q: 2, V: 100 }, text: 'Isolated: \\(U=\\tfrac12CV^2=\\tfrac12Q^2/C\\) falls by \\(\\varepsilon_r\\) (the slab is pulled in and does work). Battery: \\(U=\\tfrac12CV^2\\) rises by \\(\\varepsilon_r\\) (the battery does work). Switch the mode and watch the energy row flip from ÷ε_r to ×ε_r.' },
    { title: 'Geometry matters too', params: { mode: 'Q', epsR: 8, d: 1, A: 20, Q: 4, V: 300 }, text: '\\(C=\\varepsilon_0\\varepsilon_rA/d\\) is proportional to the plate area and inversely proportional to the separation. Doubling \\(A\\) doubles \\(C\\); doubling \\(d\\) halves it — independently of the dielectric constant.' },
  ],
};