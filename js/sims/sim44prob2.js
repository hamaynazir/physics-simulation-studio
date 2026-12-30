// Problem 2 (§4.4) — Thomson's crossed-field velocity selector and the charge-to-mass ratio.
import { COL, bg, text, arrow, polyline, dot, circle, FONT, TAU, panel, currentSymbol, clamp, rr } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { QE, ME } from '../core/physics.js';

const E_OVER_M = QE / ME; // 1.7588e11 C/kg

export default {
  id: 'sim44prob2', title: 'Problem 2 · Thomson’s measurement of q/m', kicker: 'Worked problem · §4.4',
  sub: 'Stage 1: crossed electric and magnetic fields are tuned until the beam is undeflected, giving its speed v = E/B. Stage 2: with E switched off, the radius R of the circular arc in B alone gives q/m.',
  aspect: 1.62, animate: true, hint: 'Stage 1: crossed fields · Stage 2: B only',
  params: [
    { key: 'E', label: 'Electric field <span class="sym">E</span>', min: 0.1, max: 2, step: 0.05, value: 0.4, fmt: (v) => `${v.toFixed(2)} kV/m` },
    { key: 'B', label: 'Magnetic field <span class="sym">B</span>', min: 0.1, max: 1.5, step: 0.05, value: 0.4, fmt: (v) => `${v.toFixed(2)} mT` },
    { key: 'R', label: 'Measured radius <span class="sym">R</span>', min: 0.5, max: 25, step: 0.01, value: 1.42, unit: 'cm' },
  ],
  legend: [
    { color: COL.e, label: 'Electric field E (plates)' },
    { color: COL.b, label: 'Magnetic field B out of page ⊙' },
    { color: COL.v, label: 'Cathode-ray beam' },
  ],
  presets: [
    { label: 'Thomson’s electron', params: { E: 0.4, B: 0.4, R: 1.42 } },
    { label: 'Slower beam, same radius', params: { E: 0.1, B: 0.4, R: 1.42 } },
    { label: 'Same fields, R = 4 cm', params: { E: 0.4, B: 0.4, R: 4 } },
    { label: 'Stronger B (B = 0.8 mT)', params: { E: 0.4, B: 0.8, R: 0.71 } },
  ],
  derive: (p) => {
    const E = p.E * 1e3, B = p.B * 1e-3, R = p.R / 100;
    const v = E / B;
    const qm = E / (B * B * R);
    return { E, B, R, v, qm, ratio: qm / E_OVER_M };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    const xs = 318, yc = Math.round(H * 0.60) + 4;
    // Warm paper ground, two subtle stage washes.
    const paper = ctx.createLinearGradient(0, 0, 0, H);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f2efe6');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    const g1 = ctx.createLinearGradient(0, 0, xs, 0); g1.addColorStop(0, 'rgba(249,115,22,.055)'); g1.addColorStop(1, 'rgba(249,115,22,.018)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, xs, H);
    const g2 = ctx.createLinearGradient(xs, 0, W, 0); g2.addColorStop(0, 'rgba(37,99,235,.02)'); g2.addColorStop(1, 'rgba(37,99,235,.07)');
    ctx.fillStyle = g2; ctx.fillRect(xs, 0, W - xs, H);

    // ---------- stage 1: velocity selector ----------
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, xs - 1, H); ctx.clip();
    // B symbols in the selector, kept clear of the header and the plates
    for (let gx = 38; gx < xs - 22; gx += 44) for (let gy = 104; gy < H - 14; gy += 44) {
      if (gy > yc - 52 && gy < yc + 52) continue;
      if (gx < 110 && gy < 82) continue; // keep the stage-1 caption clear
      currentSymbol(ctx, gx, gy, 4.4, true, { color: 'rgba(37,99,235,.3)', width: 1.35 });
    }
    // plates with bevel and terminal labels
    for (const [yy, sign] of [[yc - 38, '+'], [yc + 38, '−']]) {
      ctx.save(); ctx.shadowColor = 'rgba(168,69,40,.24)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 2;
      rr(ctx, 30, yy - 4.5, xs - 62, 9, 4.5);
      const pg = ctx.createLinearGradient(0, yy - 5, 0, yy + 5); pg.addColorStop(0, '#f6c38e'); pg.addColorStop(.5, '#e88a47'); pg.addColorStop(1, '#b85c24'); ctx.fillStyle = pg; ctx.fill(); ctx.restore();
      ctx.save(); ctx.fillStyle = '#fbf9f3'; ctx.beginPath(); ctx.arc(15, yy, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(168,69,40,.55)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
      text(ctx, sign, 15, yy + .5, { size: sign === '+' ? 14 : 16, weight: 800, color: '#a84528', align: 'center', baseline: 'middle' });
    }
    // E arrows upward
    for (let i = 0; i < 7; i++) {
      const x = 46 + i * (xs - 108) / 6;
      arrow(ctx, x, yc + 29, x, yc - 27, { color: 'rgba(168,69,40,.55)', width: 1.7, head: 6 });
    }
    text(ctx, 'E', xs * 0.5, yc - 56, { size: 13.5, weight: 700, italic: true, family: FONT.serif, color: '#a84528', align: 'center', bg: 'rgba(251,249,243,.9)', bgStroke: false });
    ctx.restore();
    text(ctx, 'STAGE 1', 34, 21, { size: 10, weight: 800, color: '#a84528' });
    text(ctx, 'Crossed E and B', 34, 39, { size: 13.5, weight: 800, color: '#10231d' });
    text(ctx, 'undeflected when qE = qvB', 34, 56, { size: 11, color: '#51625c' });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(23, 14); ctx.lineTo(23, 28); ctx.stroke(); ctx.restore();

    // ---------- stage 2: B only ----------
    ctx.save(); ctx.beginPath(); ctx.rect(xs, 0, W - xs, H); ctx.clip();
    ctx.strokeStyle = 'rgba(28,97,90,.32)'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(xs, 0); ctx.lineTo(xs, H); ctx.stroke(); ctx.setLineDash([]);
    for (let gx = xs + 24; gx < W - 10; gx += 42) for (let gy = 112; gy < H - 10; gy += 42) {
      if (gx < xs + 212 && gy < 80) continue;   // stage caption
      if (gx > W - 238 && gy < 112) continue; // result card
      currentSymbol(ctx, gx, gy, 4.7, true, { color: 'rgba(37,99,235,.34)', width: 1.35 });
    }
    text(ctx, 'STAGE 2', xs + 15, 21, { size: 10, weight: 800, color: '#1e40af' });
    text(ctx, 'E off · B only', xs + 15, 39, { size: 13.5, weight: 800, color: '#10231d' });
    text(ctx, 'beam bends: qvB = mv²/R', xs + 15, 56, { size: 11, color: '#51625c' });
    ctx.restore(); // beam, electron and force sketch are drawn across both stages

    // ---------- beam geometry: scale R so the default arc is clearly readable ----------
    // The electron is negative, so with B out of the page the magnetic force qv×B is UP:
    // the circle centre lies above the entry line and the beam curves upward.
    const pxPerM = (H * 0.36) / 0.0142;
    const Rpx = d.R * pxPerM;
    const cx0 = xs, cy0 = yc - Rpx; // circle centre above the entry point; the beam bends upward
    const roomX = W - xs - 48;
    const limitTop = (() => { const want = 1 - (yc - 112) / Rpx; return want >= -1 && want <= 1 ? Math.acos(want) : 0; })();
    const maxAng = Math.min((74 * Math.PI) / 180, Math.asin(clamp(roomX / Rpx, 0, 0.999)), limitTop > 0.02 ? limitTop : Math.PI);
    const arc = []; const N = 56;
    const a0 = Math.PI / 2, a1 = Math.PI / 2 - maxAng;
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * (i / N); arc.push([cx0 + Rpx * Math.cos(a), cy0 + Rpx * Math.sin(a)]); }
    // entry edge fade so the beam reads as continuous across the stage split
    const path = [[14, yc], [xs, yc], ...arc];
    polyline(ctx, path, { color: 'rgba(28,97,90,.14)', width: 8 });
    // animated head along the beam (same speed phase as before)
    const seg = [0]; for (let i = 1; i < path.length; i++) seg.push(seg[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = seg[seg.length - 1];
    const u = ((s.t * 0.36) % 1 + 1) % 1, tgt = u * total;
    let k = 1; while (k < seg.length - 1 && seg[k] < tgt) k++;
    const f = (tgt - seg[k - 1]) / Math.max(1e-9, seg[k] - seg[k - 1]);
    const hx = path[k - 1][0] + (path[k][0] - path[k - 1][0]) * f, hy = path[k - 1][1] + (path[k][1] - path[k - 1][1]) * f;
    const drawn = path.filter((_, i) => seg[i] <= tgt).concat([[hx, hy]]);
    if (drawn.length > 1) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(28,97,90,.16)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(drawn[0][0], drawn[0][1]); for (const q of drawn) ctx.lineTo(q[0], q[1]); ctx.stroke();
      ctx.shadowColor = 'rgba(28,97,90,.5)'; ctx.shadowBlur = 8; polyline(ctx, drawn, { color: '#1c615a', width: 3 });
      ctx.restore();
    }

    // radius lines and label (only where visible)
    const ex = cx0 + Rpx * Math.cos(a1), ey = cy0 + Rpx * Math.sin(a1);
    ctx.save(); ctx.beginPath(); ctx.rect(xs + 2, 80, W - xs - 4, H - 80); ctx.clip();
    ctx.strokeStyle = 'rgba(219,39,119,.78)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(cx0, yc); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(ex, ey); ctx.stroke(); ctx.restore();
    if (cy0 > 84 && cx0 > xs + 8) { ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.35)'; ctx.shadowBlur = 7; dot(ctx, cx0, cy0, 4.2, COL.m, { ring: '#fff', ringW: 1.4 }); ctx.restore(); }
    const midA = a0 + (a1 - a0) * 0.56;
    const rlx = cx0 + Rpx * Math.cos(midA) + 12, rly = cy0 + Rpx * Math.sin(midA) + 12;
    text(ctx, `R = ${fmt(p.R, 3)} cm`, clamp(rlx, xs + 112, W - 112), clamp(rly, 96, H - 16), { size: 11.5, weight: 800, color: COL.m, bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(219,39,119,.24)' });
    // speed chip on the straight pass, clear of the moving electron
    text(ctx, 'v = E/B', 62, yc - 20, { size: 11.5, weight: 800, color: '#1c615a', bg: 'rgba(255,253,248,.94)', bgStroke: 'rgba(28,97,90,.22)' });
    // force sketch at entry for the electron: qE down (E is upward), qvB up
    const fxB = xs - 30;
    arrow(ctx, fxB, yc - 7, fxB, yc - 41, { color: '#dc2626', width: 2.2, head: 7 });
    arrow(ctx, fxB + 14, yc + 7, fxB + 14, yc + 41, { color: '#e08a55', width: 2.2, head: 7 });
    text(ctx, 'qvB', fxB - 2, yc - 47, { size: 10.5, weight: 800, color: '#b91c1c', align: 'center', bg: 'rgba(251,249,243,.88)', bgStroke: false });
    text(ctx, 'qE', fxB + 14, yc + 48, { size: 10.5, weight: 800, color: '#a84528', align: 'center', bg: 'rgba(251,249,243,.88)', bgStroke: false });

    // moving electron
    ctx.save(); ctx.shadowColor = COL.neg; ctx.shadowBlur = 15; dot(ctx, hx, hy, 9.5, COL.neg, { ring: '#fff', ringW: 2.2 }); ctx.restore();
    text(ctx, '−', hx, hy + .5, { size: 15, weight: 800, color: '#fff', align: 'center', baseline: 'middle' });

    // result card (top-right)
    panel(ctx, W - 232, 12, 220, 88, { fill: 'rgba(255,253,248,.96)', r: 10, stroke: 'rgba(16,35,29,.12)' });
    ctx.save(); ctx.strokeStyle = '#1c615a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W - 222, 24); ctx.lineTo(W - 222, 40); ctx.stroke(); ctx.restore();
    text(ctx, `v = E/B = ${fmt(d.v, 3)} m/s`, W - 211, 32, { size: 12, weight: 800, color: '#1c615a' });
    text(ctx, `q/m = E/(B²R) = ${fmt(d.qm, 3)} C/kg`, W - 211, 54, { size: 11.5, weight: 700, color: '#10231d' });
    const isE = Math.abs(d.ratio - 1) < 0.08;
    const id = isE ? 'electron' : `${fmt(d.ratio, 2)} × electron`;
    text(ctx, `= ${fmt(d.ratio, 3)} × (e/mₑ) → ${id}`, W - 211, 75, { size: 11, weight: 800, color: isE ? '#1c615a' : '#a84528' });
    void circle; void TAU; void bg;
  },
  readouts(p, d) {
    return [
      { label: 'Speed from the selector', value: fmt(d.v, 3), unit: 'm/s', color: COL.v },
      { label: 'Measured radius R', value: fmt(p.R, 3), unit: 'cm', color: COL.m },
      { label: 'Charge-to-mass ratio', value: fmt(d.qm, 4), unit: 'C/kg', color: COL.b },
      { label: 'Compared with the electron', value: `${fmt(d.ratio, 3)} × e/mₑ`, color: Math.abs(d.ratio - 1) < 0.08 ? COL.teal : COL.e },
      { label: 'Electric force |qE| / q', value: fmt(d.E, 3), unit: 'V/m', color: COL.e },
      { label: 'Magnetic force |qvB| / q at v=E/B', value: fmt(d.v * d.B, 3), unit: 'V/m = E ✓', color: COL.b },
    ];
  },
  equations: (p, d) => [
    { tag: '(a) Zero deflection: qE = qvB', tex: String.raw`v=\frac{E}{B}=\frac{${texNum(d.E, 3)}\ \text{V/m}}{${texNum(d.B, 3)}\ \text{T}}=${texNum(d.v, 3)}\ \text{m/s}` },
    { tag: '(b) E off: p = mv = qBR with v = E/B', tex: String.raw`\frac{q}{m}=\frac{v}{BR}=\frac{E}{B^2R}` },
    { tag: 'Mass-to-charge ratio for the chosen fields', tex: String.raw`\frac{q}{m}=\frac{${texNum(d.E, 3)}}{(${texNum(d.B, 3)})^2\,(${texNum(d.R, 3)})}=${texNum(d.qm, 3)}\ \text{C/kg}` },
    { tag: 'Identification', tex: String.raw`\frac{q/m}{e/m_e}=${texNum(d.ratio, 3)}\qquad\left(\frac{e}{m_e}=1.7588\times10^{11}\ \text{C/kg}\right)` },
  ],
  steps: [
    { title: 'Crossed fields: balance the forces', params: { E: 0.4, B: 0.4, R: 1.42 },
      text: 'In stage 1 the electron feels an electric force and a magnetic force in opposite directions. With \\(E=0.40\\) kV/m upward and \\(B=0.40\\) mT out of the page, they cancel when \\(qE=qvB\\), i.e. \\(v=E/B=1.00\\times10^6\\) m/s. Only particles with this speed go straight through — a <b>velocity selector</b>.' },
    { title: 'Switch off E: the magnetic field bends the beam', params: { E: 0.4, B: 0.4, R: 1.42 },
      text: 'Now only \\(\\vB\\) acts. The electron is negative, so \\(\\vF=q\\,\\vv\\times\\vB\\) points <b>upward</b> (with \\(\\vB\\) out of the page) and the beam curves up into a circular arc of radius \\(R\\). The magnetic force is centripetal: \\(qvB=mv^2/R\\), or \\(mv=qBR\\).' },
    { title: 'Combine (a) and (b)', params: { E: 0.4, B: 0.4, R: 1.42 },
      text: 'From the selector \\(v=E/B\\); from the curvature \\(q/m=v/(BR)\\). Eliminating \\(v\\): \\(q/m=E/(B^2R)\\). With the measured radius \\(R=1.42\\) cm this gives \\(1.76\\times10^{11}\\) C/kg — 1836 times the proton’s charge-to-mass ratio, the discovery of the electron.' },
    { title: 'How sensitive is the result to R?', params: { E: 0.4, B: 0.4, R: 4 },
      text: 'If the same fields produced an arc of radius 4.0 cm instead, the inferred \\(q/m\\) would fall to \\(6.2\\times10^{10}\\) C/kg — only 0.35 of the electron value. Because \\(q/m\\propto 1/R\\), an accurate radius measurement is essential; the quoted result is really a statement about the beam’s charge-to-mass ratio.' },
  ],
  quiz: [
    { q: 'In the crossed-field stage of Thomson’s experiment, the beam goes undeflected. If the electric field is doubled while B is fixed, the undeflected speed',
      options: ['Stays the same', 'Doubles', 'Halves', 'Becomes four times larger'], answer: 1,
      explain: 'Balance requires \(qE = qvB\), so \(v = E/B\). Doubling E doubles the selected speed.' },
    { q: 'With E switched off, electrons of speed v curve in a field B with radius R. The charge-to-mass ratio is',
      options: ['e/m = v/(BR)', 'e/m = vB/R', 'e/m = BR/v', 'e/m = v/(B²R)'], answer: 0,
      explain: 'From \(qvB = mv^2/R\) we get \(q/m = v/(BR)\). Using \(v=E/B\) gives the equivalent form \(E/(B^2R)\).' },
    { q: 'Thomson found q/m ≈ 1.76×10¹¹ C/kg, far larger than the proton’s 9.58×10⁷ C/kg. This implies cathode rays',
      options: ['Carry twice the proton charge', 'Are much lighter than hydrogen ions (or have a much larger charge)', 'Travel faster than light', 'Are neutral'], answer: 1,
      explain: 'A ratio about 1836 times larger than the proton’s pointed to particles far lighter than any ion — eventually identified as electrons with \(q \approx e\) and \(m \approx m_e\).' },
  ],
};
