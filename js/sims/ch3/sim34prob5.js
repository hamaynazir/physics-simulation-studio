// Problem 5 (§3.4) — metal sphere radius a carrying charge q, inside a dielectric shell out to radius b.
import { COL, bg, text, arrow, dot, circle, FONT, TAU, clamp, panel, line } from '../../core/draw.js';
import { fmt, texNum } from '../../core/vec.js';
import * as C3 from '../../core/physics-ch3.js';
import { probe, charge as chargeMark, note, dashedCircle } from './_shared.js';

const CX = 380, CY = 234, PX_PER_CM = 24, A_CM = 2, B_CM = 4;

const derive = (p) => {
  const q = p.q * 1e-9, epsR = p.epsR;
  const a = A_CM * 0.01, b = B_CM * 0.01, r = p.r * 0.01;
  const E = C3.prob5Field(q, a, b, epsR, r);          // V/m
  const V = C3.prob5Potential(q, a, b, epsR, r);      // V
  const V0 = C3.prob5PotentialCenter(q, a, b, epsR);
  const bs = C3.prob5BoundSurface(q, a, b, epsR);     // C/m² at outer b (+) and inner a (−)
  return {
    q, r, a, b, E, Ekv: E * 1e-3, V, V0, outerU: bs.outer * 1e6, innerU: bs.inner * 1e6,
    region: r < a ? 'metal' : r < b ? 'dielectric' : 'outside', rPx: r * 100 * PX_PER_CM, aPx: A_CM * PX_PER_CM, bPx: B_CM * PX_PER_CM,
  };
};

export default {
  id: 'sim34prob5', title: 'Problem 5 · A metal sphere inside a dielectric shell', kicker: 'Worked problem · §3.4',
  sub: 'A metal sphere of radius a = 2 cm carries charge q and is surrounded by a linear dielectric of constant ε_r out to radius b = 4 cm. E = 0 in the metal, E = q/(4πε₀ε_r r²) in the dielectric and E = q/(4πε₀ r²) outside. The potential at the centre is V(0) = q/(4πε₀)(1/(ε_r a) − 1/(ε_r b) + 1/b). Drag the probe through the three regions.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true, hint: 'Drag the probe from the metal through the dielectric to the outside',
  params: [
    { key: 'q', label: 'Charge on the metal <span class="sym">q</span>', min: 1, max: 20, step: 1, value: 5, unit: 'nC' },
    { key: 'epsR', label: 'Dielectric constant <span class="sym">ε_r</span>', min: 1, max: 10, step: 0.1, value: 3, unit: '' },
    { key: 'r', label: 'Probe radius <span class="sym">r</span>', min: 0, max: 8, step: 0.1, value: 2.6, unit: 'cm' },
  ],
  simpleParams: ['q', 'epsR', 'r'],
  legend: [
    { color: COL.ink2, label: 'Metal sphere (radius a = 2 cm)' },
    { color: COL.m, label: 'Dielectric shell (a < r < b = 4 cm)' },
    { color: COL.e, label: 'Field E at the probe' },
    { color: COL.pos, label: 'Bound charge: + on r = b, − on r = a' },
  ],
  derive,
  onMove(S, x, y) {
    const dx = x - CX, dy = y - CY;
    S.local.angle = Math.atan2(dy, dx);
    const rcm = clamp(Math.hypot(dx, dy) / PX_PER_CM, 0, 8);
    S.p.r = Math.round(rcm * 10) / 10;
    S.d = derive(S.p);
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const ang = s.local.angle ?? -0.6;

    // dielectric shell
    ctx.save(); ctx.shadowColor = 'rgba(219,39,119,.16)'; ctx.shadowBlur = 14;
    circle(ctx, CX, CY, d.bPx, { fill: 'rgba(219,39,119,.08)', color: COL.m, width: 2.4 });
    ctx.restore();
    // metal sphere
    ctx.save(); ctx.shadowColor = 'rgba(13,27,54,.25)'; ctx.shadowBlur = 12;
    circle(ctx, CX, CY, d.aPx, { fill: '#dfe6f2', color: COL.ink2, width: 2.4 });
    ctx.restore();
    text(ctx, 'metal', CX, CY - 10, { size: 11, weight: 800, color: COL.ink2, align: 'center' });
    text(ctx, '+q', CX, CY + 10, { size: 12, weight: 800, color: COL.pos, align: 'center' });

    // bound charge markers: negative on the inner face (r = a), positive on r = b
    const nSign = 20;
    for (let i = 0; i < nSign; i++) {
      const a = (i / nSign) * TAU + 0.08;
      dot(ctx, CX + Math.cos(a) * (d.aPx + 5), CY + Math.sin(a) * (d.aPx + 5), 3.4, COL.neg, { alpha: 0.8 });
      dot(ctx, CX + Math.cos(a) * (d.bPx - 4), CY + Math.sin(a) * (d.bPx - 4), 4, COL.pos, { alpha: 0.85 });
    }
    text(ctx, '−σ_b at r = a', CX + d.aPx + 12, CY + d.aPx + 2, { size: 10.5, weight: 800, color: COL.neg, bg: 'rgba(255,255,255,.86)' });
    text(ctx, '+σ_b at r = b', CX + d.bPx - 4, CY + d.bPx + 16, { size: 10.5, weight: 800, color: COL.pos, align: 'right', bg: 'rgba(255,255,255,.86)' });

    // radial E arrows in dielectric/outside (short ∝ E at the probe's radius as a guide)
    // probe
    const rPx = d.rPx;
    const pxp = CX + Math.cos(ang) * rPx, pyp = CY + Math.sin(ang) * rPx;
    ctx.save(); ctx.strokeStyle = 'rgba(13,27,54,.28)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(pxp, pyp); ctx.stroke(); ctx.restore();
    if (d.E > 0.5) {
      // keep the arrow tip inside the canvas when the probe is near an edge
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const edgeRoom = (u, pos, lo, hi) => (u > 1e-6 ? (hi - pos) / u : u < -1e-6 ? (lo - pos) / u : Infinity);
      const room = Math.min(edgeRoom(ux, pxp, 12, W - 12), edgeRoom(uy, pyp, 12, H - 12));
      const len = Math.max(8, Math.min(clamp(18 + 38 * Math.log10(1 + d.Ekv / 4), 20, 92), room));
      arrow(ctx, pxp, pyp, pxp + ux * len, pyp + uy * len, { color: COL.e, width: 2.8, head: 9 });
    } else {
      text(ctx, 'E = 0 inside the metal', pxp + 12, pyp - 14, { size: 10.5, weight: 700, color: COL.muted, bg: 'rgba(255,255,255,.86)' });
    }
    probe(ctx, pxp, pyp, 'P', COL.e, 7);
    text(ctx, `r = ${fmt(p.r, 3)} cm`, pxp + 12, pyp + 16, { size: 11.5, weight: 800, color: COL.ink2, bg: 'rgba(255,255,255,.88)' });

    // panel
    panel(ctx, 16, 16, 286, 112);
    text(ctx, d.region === 'metal' ? 'Inside the metal (r < a)' : d.region === 'dielectric' ? 'Inside the dielectric (a < r < b)' : 'Outside the shell (r > b)', 28, 36, { size: 11.5, weight: 800, color: d.region === 'dielectric' ? COL.m : COL.ink2 });
    text(ctx, `E(r) = ${fmt(d.Ekv, 3)} kV/m`, 28, 58, { size: 13, weight: 800, color: COL.e });
    text(ctx, `V(r) = ${fmt(d.V, 3)} V`, 28, 80, { size: 13, weight: 800, color: COL.b });
    text(ctx, `V(0) = ${fmt(d.V0, 3)} V`, 28, 102, { size: 12, weight: 800, color: COL.b });
    text(ctx, `σ_b(r = b) = ${fmt(d.outerU, 3)} µC/m²,  σ_b(r = a) = ${fmt(d.innerU, 3)} µC/m²`, 28, H - 28, { size: 10.5, weight: 700, color: COL.m });
    text(ctx, 'ρ_b = 0 in the homogeneous dielectric', W - 24, 34, { size: 10.5, weight: 700, color: COL.muted, align: 'right', bg: 'rgba(255,255,255,.85)' });
    void chargeMark; void FONT; void line; void dashedCircle;
  },
  readouts(p, d) {
    return [
      { label: 'Potential at the probe V(r)', value: fmt(d.V, 3), unit: 'V', color: COL.b },
      { label: 'Field at the probe E(r)', value: fmt(d.Ekv, 3), unit: 'kV/m', color: COL.e },
      { label: 'Potential at the centre V(0)', value: fmt(d.V0, 3), unit: 'V', color: COL.b },
      { label: 'Bound surface charge: outer / inner', value: `${fmt(d.outerU, 3)} / ${fmt(d.innerU, 3)}`, unit: 'µC/m²', color: COL.m },
    ];
  },
  equations: (p, d) => [
    { tag: 'Field in each region', tex: String.raw`r<a:\ E=0;\quad a<r<b:\ E=\frac{q}{4\pi\epso\eps_r r^2};\quad r>b:\ E=\frac{q}{4\pi\epso r^2}` },
    { tag: 'Potential at the centre', tex: String.raw`V(0)=\frac{q}{4\pi\epso}\left(\frac{1}{\eps_r a}-\frac{1}{\eps_r b}+\frac{1}{b}\right)` },
    { tag: 'With the chosen values', tex: String.raw`V(0)=${texNum(d.V0, 3)}\ \text{V},\qquad V(r)=${texNum(d.V, 3)}\ \text{V}` },
    { tag: 'Bound charge on the outer surface of the dielectric (r = b)', tex: String.raw`\sigma_b(b)=+\frac{\epso\chi_e q}{4\pi\eps b^2}=${texNum(d.outerU * 1e-6, 3)}\ \frac{\text{C}}{\text{m}^2}` },
    { tag: 'Bound charge on the inner surface (r = a)', tex: String.raw`\sigma_b(a)=-\frac{\epso\chi_e q}{4\pi\eps a^2}=${texNum(d.innerU * 1e-6, 3)}\ \frac{\text{C}}{\text{m}^2}` },
  ],  presets: [
    { label: 'Textbook setup: q = 5 nC, ε_r = 3, probe at r = 2.6 cm', params: { q: 5, epsR: 3, r: 2.6 } },
    { label: 'Probe inside the metal (r = 1 cm): E = 0', params: { q: 5, epsR: 3, r: 1 } },
    { label: 'Probe outside the shell (r = 6 cm)', params: { q: 5, epsR: 3, r: 6 } },
    { label: 'Vacuum shell (ε_r = 1)', params: { q: 5, epsR: 1, r: 2.6 } },
    { label: 'More charge, stronger dielectric (q = 12 nC, ε_r = 6)', params: { q: 12, epsR: 6, r: 2.6 } },
  ],
  steps: [
    { title: 'Field in the metal is zero', params: { q: 5, epsR: 3, r: 1 }, text: 'Inside the conducting sphere \\(E=0\\): the free charge \\(q\\) sits on its surface at \\(r=a\\), and the whole metal is at one potential.' },
    { title: 'Field in the dielectric shell', params: { q: 5, epsR: 3, r: 2.6 }, text: 'For \\(a\\lt r\\lt b\\) a Gaussian sphere encloses free charge \\(q\\), so \\(D=q/(4\\pi r^2)\\) and \\(E=D/(\\varepsilon_0\\varepsilon_r)=q/(4\\pi\\varepsilon_0\\varepsilon_r r^2)\\). The field is \\(\\varepsilon_r\\) times weaker than it would be in vacuum.' },
    { title: 'Field outside the shell', params: { q: 5, epsR: 3, r: 6 }, text: 'For \\(r>b\\) the Gaussian surface encloses the free charge \\(q\\) plus zero net bound charge of the dielectric (its total bound charge is zero), so \\(E=q/(4\\pi\\varepsilon_0r^2)\\) — the same as a point charge \\(q\\).' },
    { title: 'Potential at the centre', params: { q: 5, epsR: 3, r: 1 }, text: 'Integrate \\(E\\) from infinity to the centre: \\(V(0)=\\frac{q}{4\\pi\\varepsilon_0}\\left(\\frac{1}{\\varepsilon_ra}-\\frac{1}{\\varepsilon_rb}+\\frac{1}{b}\\right)\\). The dielectric lowers the potential difference across the shell compared with vacuum.' },
    { title: 'Bound charge on the two faces', params: { q: 12, epsR: 6, r: 2.6 }, text: 'Polarization places negative bound charge \\(-\\varepsilon_0\\chi_eq/(4\\pi\\varepsilon a^2)\\) on the inner face at \\(r=a\\) and positive bound charge on the outer face at \\(r=b\\). Their totals are equal and opposite, so the dielectric as a whole is neutral and \\(\\rho_b=0\\) inside.' },
  ],
};