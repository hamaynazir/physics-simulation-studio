// Problem 19 (§4.14) — magnetic dipole moment of a folded square wire: two w×w squares sharing an edge,
// one in the xz-plane (m1 = I w² ŷ) and one in the xy-plane (m2 = I w² ẑ):
//   m = I w² (ŷ + ẑ),  |m| = √2 I w²,  pointing along the 45° line z = y.
import { COL, bg, text, arrow, line, dot, FONT, TAU, panel, clamp } from '../core/draw.js';
import { fmt, texNum } from '../core/vec.js';
import { defaultOrbit, projector, arrow3, line3, label3, path3, axes3 } from '../core/orbit.js';
import { nonplanarDipole, vectorArea } from '../core/physics.js';

const C1 = '#e879a6', C2 = '#14b8a6', CM = '#be185d';

export default {
  id: 'sim414prob19', title: 'Problem 19 · Dipole moment of a folded square loop', kicker: 'Worked problem · §4.14',
  sub: 'A wire bent into two w×w squares at right angles — one vertical (xz-plane), one horizontal (xy-plane) — behaves as two plane loops in superposition. Their dipole moments add as perpendicular vectors: m = I w²(ŷ + ẑ), pointing at 45° along z = y. Drag to rotate, scroll to zoom.',
  aspect: 1.62, animate: false, orbit: defaultOrbit(-0.9, 0.42, 1),
  params: [
    { key: 'I', label: 'Current <span class="sym">I</span>', min: 1, max: 10, step: 0.5, value: 4, unit: 'A' },
    { key: 'w', label: 'Side length <span class="sym">w</span>', min: 3, max: 14, step: 0.5, value: 8, unit: 'cm' },
    { key: 'decomp', label: 'Show the component moments m₁ and m₂', type: 'toggle', value: true },
  ],
  legend: [
    { color: COL.j, label: 'Folded wire carrying current I (the shared edge carries none)' },
    { color: C1, label: 'm₁ = I w² ŷ : moment of the vertical square (xz-plane)' },
    { color: C2, label: 'm₂ = I w² ẑ : moment of the horizontal square (xy-plane)' },
    { color: CM, label: 'm = m₁ + m₂ = I w² (ŷ + ẑ), 45° to both axes' },
  ],
  presets: [
    { label: 'Reference (w = 8 cm, I = 4 A)', params: { I: 4, w: 8, decomp: true } },
    { label: 'Components only (hide m₁, m₂)', params: { I: 4, w: 8, decomp: false } },
    { label: 'Bigger loop (w = 12 cm)', params: { I: 4, w: 12, decomp: true } },
    { label: 'Doubled current (I = 8 A)', params: { I: 8, w: 8, decomp: true } },
    { label: 'Small loop (w = 4 cm, I = 6 A)', params: { I: 6, w: 4, decomp: true } },
  ],
  derive(p) {
    const w = p.w / 100, I = p.I;
    const { m1, m2, m, mag } = nonplanarDipole(I, w);
    const w2 = w * w;
    // Independent check: vector area of the actual non-planar 6-edge wire path
    const verts = [[0, 0, 0], [0, 0, w], [w, 0, w], [w, 0, 0], [w, w, 0], [0, w, 0], [0, 0, 0]];
    const va = vectorArea(verts);                        // = (0, w², w²)
    const mPath = va.map((c) => c * I);
    const ratio = Math.hypot(mPath[1], mPath[2]) / mag;
    return { w, I, w2, m1, m2, m, mag, va, mPath, ratio, mScalar: I * w2, angle: 45, decomp: p.decomp };
  },
  draw(ctx, s) {
    const { w: W, h: H, p, d } = s;
    bg(ctx, W, H, 0);
    const leftW = W * 0.60;
    const scene = Math.min(leftW - 34, H * 0.86 - 54);
    const sc = scene / (d.w * 1.9);
    const ox = leftW * 0.28, oy = H * 0.82;
    const pr = projector(s.orbit, ox, oy, sc);
    const ww = d.w;
    const V = (x, y, z) => [x, y, z];
    const P = (v) => pr.p(v);

    // axes
    axes3(ctx, pr, { len: 0.185, alpha: 0.9 });

    // faint floor grid lines in the xy-plane
    line3(ctx, pr, [ww, 0, 0], [ww, ww, 0], { color: 'rgba(20,184,166,.35)', width: 1.2, dash: [3, 4] });
    line3(ctx, pr, [0, ww, 0], [ww, ww, 0], { color: 'rgba(20,184,166,.35)', width: 1.2, dash: [3, 4] });

    // translucent faces
    path3(ctx, pr, [V(0, 0, 0), V(ww, 0, 0), V(ww, 0, ww), V(0, 0, ww)], { fill: 'rgba(232,121,166,.16)', color: 'rgba(190,24,93,.55)', width: 1.4, close: true });
    path3(ctx, pr, [V(0, 0, 0), V(ww, 0, 0), V(ww, ww, 0), V(0, ww, 0)], { fill: 'rgba(20,184,166,.15)', color: 'rgba(15,118,110,.55)', width: 1.4, close: true });

    // shared edge (in the full wire it carries zero current: I − I = 0)
    line3(ctx, pr, [0, 0, 0], [ww, 0, 0], { color: 'rgba(22,163,74,.55)', width: 5, dash: [7, 5] });

    // the actual folded wire: hexagonal path
    const hex = [V(0, 0, 0), V(0, 0, ww), V(ww, 0, ww), V(ww, 0, 0), V(ww, ww, 0), V(0, ww, 0), V(0, 0, 0)];
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass === 0 ? 'rgba(22,163,74,.2)' : COL.j; ctx.lineWidth = pass === 0 ? 11 : 3.8;
      ctx.beginPath();
      hex.forEach((v, i) => { const q = P(v); if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); });
      ctx.stroke();
    }
    ctx.restore();
    // current arrows along every edge of the path (mid-segment, pointing in path order)
    for (let i = 0; i < hex.length - 1; i++) {
      const a = hex[i], b = hex[i + 1];
      const A = [a[0] + (b[0] - a[0]) * 0.30, a[1] + (b[1] - a[1]) * 0.30, a[2] + (b[2] - a[2]) * 0.30];
      const B = [a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62, a[2] + (b[2] - a[2]) * 0.62];
      arrow3(ctx, pr, A, B, { color: '#0b5f2c', width: 2.4, head: 8 });
    }

    // dimensions
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    label3(ctx, pr, m(V(0, 0, ww), V(ww, 0, ww)), 'w', { dx: 0, dy: -10, size: 12.5, italic: true, family: FONT.serif, weight: 800, color: COL.jDark, bg: 'rgba(255,255,255,.82)' });
    label3(ctx, pr, m(V(ww, ww, 0), V(0, ww, 0)), 'w', { dx: 0, dy: 11, size: 12.5, italic: true, family: FONT.serif, weight: 800, color: COL.jDark, bg: 'rgba(255,255,255,.82)' });
    label3(ctx, pr, m(V(ww, 0, 0), V(ww, 0, ww)), 'w', { dx: 15, dy: 2, size: 12.5, italic: true, family: FONT.serif, weight: 800, color: COL.jDark, bg: 'rgba(255,255,255,.82)' });

    // moment vectors from the origin
    const Lm = 0.125;
    if (d.decomp) {
      arrow3(ctx, pr, [0, 0, 0], [0, Lm, 0], { color: C1, width: 3, head: 10 });
      arrow3(ctx, pr, [0, 0, 0], [0, 0, Lm], { color: C2, width: 3, head: 10 });
      // parallelogram edges
      line3(ctx, pr, [0, Lm, 0], [0, Lm, Lm], { color: 'rgba(190,24,93,.45)', width: 1.4, dash: [4, 4] });
      line3(ctx, pr, [0, 0, Lm], [0, Lm, Lm], { color: 'rgba(190,24,93,.45)', width: 1.4, dash: [4, 4] });
      label3(ctx, pr, [0, Lm * 1.1, 0], 'm₁ = I w² ŷ', { dx: 4, dy: 14, size: 11.5, weight: 800, color: '#9d174d', bg: 'rgba(255,255,255,.84)' });
      label3(ctx, pr, [0, 0, Lm * 1.1], 'm₂ = I w² ẑ', { dx: 30, dy: 2, size: 11.5, weight: 800, color: '#0f766e', bg: 'rgba(255,255,255,.84)' });
    }
    // resultant m
    arrow3(ctx, pr, [0, 0, 0], [0, Lm, Lm], { color: CM, width: 4, head: 12 });
    label3(ctx, pr, [0, Lm * 1.02, Lm * 1.02], 'm', { dx: 16, dy: -10, size: 15, weight: 800, italic: true, family: FONT.serif, color: CM });
    // 45° arc in the yz-plane
    const rArc = 0.062; const pts = [];
    for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI / 4; pts.push([0, rArc * Math.cos(a), rArc * Math.sin(a)]); }
    ctx.save(); ctx.strokeStyle = COL.f; ctx.lineWidth = 2.4; ctx.beginPath();
    pts.forEach((v, i) => { const q = P(v); if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); });
    ctx.stroke(); ctx.restore();
    label3(ctx, pr, [0, rArc * 1.22 * Math.cos(Math.PI / 8), rArc * 1.22 * Math.sin(Math.PI / 8)], '45°', { dx: 8, dy: -8, size: 11.5, weight: 800, color: COL.f, bg: 'rgba(255,255,255,.82)' });

    // origin dot
    const q0 = P([0, 0, 0]); dot(ctx, q0[0], q0[1], 3.6, COL.ink2);

    // headline + footnote (kept short so the 3-D hint overlay never covers them)
    text(ctx, 'Two w×w loops sharing an edge', 14, 24, { size: 11.5, weight: 800, color: COL.ink, bg: 'rgba(255,255,255,.92)' });
    text(ctx, 'shared edge: I − I = 0', 14, H - 16, { size: 10.3, weight: 600, color: COL.jDark, bg: 'rgba(255,255,255,.86)' });

    // ---------- right panel ----------
    const gx = W * 0.615, gw = W - gx - 12;
    panel(ctx, gx, 12, gw, H - 26, { fill: 'rgba(255,255,255,.95)' });
    if (gw < 250) {
      // Compact layout for the normal desktop canvas width: the full derivations live
      // in the side panel and equations below, so the canvas keeps only the key result
      // and a clean vector-addition diagram (no clipped labels).
      text(ctx, 'TWO PLANE LOOPS', gx + 10, 30, { size: 10, weight: 800, color: COL.faint });
      text(ctx, `m₁ = ${fmt(d.m1[1], 4)} ŷ`, gx + 10, 53, { size: 11.5, weight: 800, color: '#9d174d' });
      text(ctx, `m₂ = ${fmt(d.m2[2], 4)} ẑ`, gx + 10, 72, { size: 11.5, weight: 800, color: '#0f766e' });
      ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 10, 84); ctx.lineTo(gx + gw - 10, 84); ctx.stroke(); ctx.restore();
      text(ctx, 'm = m₁ + m₂', gx + 10, 103, { size: 10.5, weight: 700, color: COL.ink2 });
      text(ctx, `= ${fmt(d.m[1], 4)} (ŷ + ẑ)`, gx + 10, 121, { size: 11, weight: 800, color: CM });
      text(ctx, `|m| = ${fmt(d.mag, 4)} A·m²`, gx + 10, 143, { size: 11.5, weight: 800, color: CM });
      text(ctx, '45° along z = y', gx + 10, 161, { size: 10, weight: 600, color: COL.muted });
      const py = 176, ph = H - 24 - py;
      if (ph > 84) {
        panel(ctx, gx + 8, py, gw - 16, ph, { fill: '#f8faff' });
        text(ctx, 'Vector addition', gx + 18, py + 14, { size: 10, weight: 800, color: COL.ink2 });
        const ax = gx + 30, ay = py + ph - 22, L = Math.min(66, gw - 70, ph - 48);
        arrow(ctx, ax, ay, ax + L, ay, { color: C2, width: 2.6, head: 8 });
        text(ctx, 'ŷ', ax + L + 5, ay, { size: 10.5, weight: 800, italic: true, family: FONT.serif, color: '#0f766e' });
        text(ctx, 'm₁', ax + L * 0.42, ay + 12, { size: 10, weight: 800, color: '#0f766e' });
        arrow(ctx, ax, ay, ax, ay - L, { color: C1, width: 2.6, head: 8 });
        text(ctx, 'ẑ', ax, ay - L - 9, { size: 10.5, weight: 800, italic: true, family: FONT.serif, color: '#9d174d', align: 'center' });
        text(ctx, 'm₂', ax + 5, ay - L * 0.55, { size: 10, weight: 800, color: '#9d174d' });
        line(ctx, ax + L, ay, ax + L, ay - L, { color: 'rgba(190,24,93,.35)', width: 1.2, dash: [3, 3] });
        line(ctx, ax, ay - L, ax + L, ay - L, { color: 'rgba(190,24,93,.35)', width: 1.2, dash: [3, 3] });
        arrow(ctx, ax, ay, ax + L, ay - L, { color: CM, width: 3, head: 9 });
        text(ctx, 'm', ax + L * 0.64, ay - L * 0.58, { size: 12, weight: 800, italic: true, family: FONT.serif, color: CM });
        text(ctx, '|m| = √2 I w²', gx + 18, py + ph - 8, { size: 10, weight: 700, color: COL.ink2 });
      }
    } else {
      text(ctx, 'PROBLEM 19 · TWO PLANE LOOPS ADD', gx + 12, 30, { size: 10, weight: 800, color: COL.faint });
      let y = 54;
      const row = (lab, val, col) => { text(ctx, lab, gx + 12, y, { size: 10.6, weight: 700, color: col }); text(ctx, val, gx + gw - 12, y, { size: 11.5, weight: 800, color: col, align: 'right', family: 'ui-monospace, Consolas, monospace' }); y += 20; };
      text(ctx, 'Loop 1 — vertical square in the xz-plane', gx + 12, y, { size: 10.6, weight: 800, color: '#9d174d' }); y += 17;
      row('area vector = w² ŷ', `m₁ = ${fmt(d.m1[1], 4)} A·m²`, C1 === '#e879a6' ? '#9d174d' : COL.ink2);
      text(ctx, 'Loop 2 — horizontal square in the xy-plane', gx + 12, y, { size: 10.6, weight: 800, color: '#0f766e' }); y += 17;
      row('area vector = w² ẑ', `m₂ = ${fmt(d.m2[2], 4)} A·m²`, '#0f766e');
      ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 20;
      text(ctx, 'm = m₁ + m₂ = I w² (ŷ + ẑ)', gx + 12, y, { size: 13.5, weight: 800, color: CM, family: FONT.serif, italic: true }); y += 24;
      text(ctx, `= (${fmt(d.m[1], 4)} ŷ + ${fmt(d.m[2], 4)} ẑ) A·m²`, gx + 12, y, { size: 11.5, weight: 800, color: CM }); y += 21;
      text(ctx, `|m| = √2 I w² = ${fmt(d.mag, 4)} A·m²`, gx + 12, y, { size: 13.5, weight: 800, color: CM }); y += 19;
      text(ctx, 'direction: 45° from ŷ and ẑ — line z = y', gx + 12, y, { size: 10, weight: 600, color: COL.muted }); y += 20;
      ctx.save(); ctx.strokeStyle = COL.line; ctx.beginPath(); ctx.moveTo(gx + 12, y); ctx.lineTo(gx + gw - 12, y); ctx.stroke(); ctx.restore(); y += 18;
      text(ctx, 'CHECK: vector area of the 6-edge wire path', gx + 12, y, { size: 10, weight: 800, color: COL.faint }); y += 18;
      row('a = ½∮ r × dl', `(0, ${fmt(d.va[1] * 1e4, 3)}, ${fmt(d.va[2] * 1e4, 3)}) cm²`, COL.ink2);
      row('m = I a  vs  √2 I w²', fmt(d.ratio, 4) + ' ✓', COL.teal);
      y += 6;
      // 2-D vector triangle inset in the yz-plane
      const ih = Math.min(118, H - 30 - y), iw = gw - 24;
      if (ih > 70) {
        panel(ctx, gx + 10, y, gw - 20, ih, { fill: '#f8faff' });
        text(ctx, 'Addition in the yz-plane', gx + 20, y + 14, { size: 10, weight: 800, color: COL.ink2 });
        const ax = gx + 30, ay = y + ih - 22, L = Math.min(ih - 52, iw * 0.42);
        arrow(ctx, ax, ay, ax + L * 1.25, ay, { color: C2, width: 2.8, head: 9 });
        text(ctx, 'ŷ', ax + L * 1.25 + 6, ay, { size: 11.5, weight: 800, italic: true, family: FONT.serif, color: '#0f766e' });
        text(ctx, 'm₁ = I w² ŷ', ax + L * 0.52, ay + 13, { size: 10, weight: 800, color: '#0f766e' });
        arrow(ctx, ax, ay, ax, ay - L * 1.25, { color: C1, width: 2.8, head: 9 });
        text(ctx, 'ẑ', ax, ay - L * 1.25 - 11, { size: 11.5, weight: 800, italic: true, family: FONT.serif, color: '#9d174d', align: 'center' });
        text(ctx, 'm₂ = I w² ẑ', ax + 8, ay - L * 0.62, { size: 10, weight: 800, color: '#9d174d' });
        line(ctx, ax + L * 1.25, ay, ax + L * 1.25, ay - L * 1.25, { color: 'rgba(190,24,93,.35)', width: 1.2, dash: [3, 3] });
        line(ctx, ax, ay - L * 1.25, ax + L * 1.25, ay - L * 1.25, { color: 'rgba(190,24,93,.35)', width: 1.2, dash: [3, 3] });
        arrow(ctx, ax, ay, ax + L * 1.25, ay - L * 1.25, { color: CM, width: 3.2, head: 10 });
        text(ctx, 'm', ax + L * 0.70, ay - L * 0.55, { size: 12.5, weight: 800, italic: true, family: FONT.serif, color: CM });
        text(ctx, '|m| = √(m₁² + m₂²) = √2 I w²', gx + 20, y + ih - 9, { size: 10, weight: 700, color: COL.ink2 });
      }
    }
  },
  readouts(p, d) {
    return [
      { label: 'Current I  ·  side w', value: `${fmt(d.I, 3)} A · ${fmt(d.w * 100, 3)} cm`, color: COL.j },
      { label: 'Magnitude |m| = √2 I w²', value: fmt(d.mag, 4), unit: 'A·m²', color: CM },
      { label: 'Direction', value: '45° from ŷ and ẑ (line z = y)', color: COL.f },
      { label: 'Check: I · vector area / |m|', value: fmt(d.ratio, 4) + ' ✓', color: COL.teal },
      { label: 'Loop 1: m₁ = I w² ŷ', value: `(0, ${fmt(d.m1[1], 4)}, 0)`, unit: 'A·m²', color: '#9d174d', wide: true },
      { label: 'Loop 2: m₂ = I w² ẑ', value: `(0, 0, ${fmt(d.m2[2], 4)})`, unit: 'A·m²', color: '#0f766e', wide: true },
      { label: 'Total m = m₁ + m₂', value: `(0, ${fmt(d.m[1], 4)}, ${fmt(d.m[2], 4)})`, unit: 'A·m²', color: CM, wide: true },
      { label: 'Wire-path check ½∮ r × dl', value: `(0, ${fmt(d.mPath[1], 4)}, ${fmt(d.mPath[2], 4)})`, unit: 'A·m²', color: COL.teal, wide: true },
    ];
  },
  equations: (p, d) => [
    { tag: 'Magnetic dipole moment of a plane loop (Problem 19)', tex: String.raw`\vm=I\,\va,\qquad |\va|=w^2` },
    { tag: 'Loop 1: vertical square in the xz-plane (normal ŷ)', tex: String.raw`\vm_1=I\,w^2\,\ay=${texNum(d.m1[1], 3)}\ \ay\ \text{A}\cdot\text{m}^2` },
    { tag: 'Loop 2: horizontal square in the xy-plane (normal ẑ)', tex: String.raw`\vm_2=I\,w^2\,\az=${texNum(d.m2[2], 3)}\ \az\ \text{A}\cdot\text{m}^2` },
    { tag: 'Superposition: shared edge cancels (I − I = 0)', tex: String.raw`\vm=\vm_1+\vm_2=I\,w^2\,(\ay+\az)` },
    { tag: 'Total moment', tex: String.raw`\vm=(0,\ ${texNum(d.m[1], 3)},\ ${texNum(d.m[2], 3)})\ \text{A}\cdot\text{m}^2` },
    { tag: 'Magnitude and direction', tex: String.raw`|\vm|=\sqrt2\,Iw^2=${texNum(d.mag, 3)}\ \text{A}\cdot\text{m}^2` },
    { tag: 'Direction', tex: String.raw`\tan\theta=\frac{m_z}{m_y}=1\ \Rightarrow\ \theta=45^\circ\ (z=y)` },
  ],
  steps: [
    { title: 'Fold the wire into two plane squares', params: { I: 4, w: 8, decomp: true },
      text: 'The non-planar wire has six edges of length \\(w\\): three in the vertical \\(xz\\)-plane and three in the horizontal \\(xy\\)-plane, with the edge along the \\(x\\)-axis shared. Superpose a current \\(I\\) around the vertical square and a current \\(I\\) around the horizontal square: along the shared edge they run in opposite directions and cancel (green dashed edge, net current zero), while every outer edge carries \\(I\\) — exactly the given wire. So \\(\\vm=\\vm_1+\\vm_2\\).' },
    { title: 'Loop 1 — vertical square in the xz-plane', params: { I: 4, w: 8, decomp: true },
      text: 'This square lies in the \\(xz\\)-plane, so its vector area is perpendicular to that plane, along \\(\\pm\\hat{\\mathbf{y}}\\). With the current sense shown, \\(\\va_1=w^2\\hat{\\mathbf{y}}\\) and \\(\\vm_1=Iw^2\\hat{\\mathbf{y}}\\) (pink arrow). For \\(w=8\\) cm and \\(I=4\\) A: \\(m_1=4\\times(0.08)^2=0.0256\\) A·m².' },
    { title: 'Loop 2 — horizontal square in the xy-plane', params: { I: 4, w: 8, decomp: true },
      text: 'The second square lies in the \\(xy\\)-plane, so \\(\\va_2=w^2\\hat{\\mathbf{z}}\\) and \\(\\vm_2=Iw^2\\hat{\\mathbf{z}}\\) (teal arrow) — the same magnitude \\(0.0256\\) A·m² but pointing along \\(z\\). The two moments are perpendicular, so they add like the legs of a right triangle, not like scalars.' },
    { title: 'Add the vectors: 45° along z = y', params: { I: 4, w: 8, decomp: true },
      text: '\\(\\vm=Iw^2(\\hat{\\mathbf{y}}+\\hat{\\mathbf{z}})=0.0256(\\hat{\\mathbf{y}}+\\hat{\\mathbf{z}})\\) A·m², so \\(|\\vm|=\\sqrt2\\,Iw^2=0.0362\\) A·m². The resultant makes \\(45^\\circ\\) with both \\(\\hat{\\mathbf{y}}\\) and \\(\\hat{\\mathbf{z}}\\): it lies in the \\(yz\\)-plane on the line \\(z=y\\). Check it independently: the vector area of the actual six-edge path, \\(\\tfrac12\\oint\\vr\\times d\\vdl\\), gives \\((0,w^2,w^2)\\), and multiplying by \\(I\\) reproduces the same vector.' },
    { title: 'Scale it: m ∝ I w²', params: { I: 8, w: 12, decomp: false },
      text: 'Hide the components with the toggle (or keep them on): doubling \\(I\\) and increasing \\(w\\) from 8 to 12 cm multiplies \\(|\\vm|\\) by \\(2\\times(12/8)^2=4.5\\) — the direction never changes. Rotate the 3-D view to see that \\(\\vm\\) is not normal to either face: it bisects the right angle between the two faces’ normals, which is the generic situation for a non-planar loop.' },
  ],
  quiz: [
    { q: 'A w×w square loop in the xz-plane carrying current I has magnetic dipole moment', options: ['I w² ẑ', 'I w² ŷ', 'I w² x̂', 'Zero, because it is vertical'], answer: 1, explain: 'The dipole moment is I times the vector area, normal to the plane of the loop. The normal to the xz-plane is ±ŷ; with the given current sense it is +I w² ŷ.' },
    { q: 'The folded wire of Problem 19 (two perpendicular w×w squares) has dipole moment magnitude', options: ['2 I w²', 'I w²', '√2 I w²', 'I w²/√2'], answer: 2, explain: 'The two moments I w² ŷ and I w² ẑ are perpendicular, so |m| = √((Iw²)² + (Iw²)²) = √2 I w².' },
    { q: 'The total dipole moment of the folded wire points along', options: ['The x-axis', 'The line z = y in the yz-plane', 'The line z = −y', 'The z-axis'], answer: 1, explain: 'm = I w²(ŷ + ẑ) has equal positive y and z components and no x component: 45° between y and z, i.e. along z = y.' },
    { q: 'Why can the folded wire be replaced by two plane square loops?', options: ['Because B is linear in the current distribution', 'Because the current is steady', 'Because the wire is thin', 'Only as an approximation for large loops'], answer: 0, explain: 'The Biot–Savart law (and hence A and m) is linear in the current: superposing the two loops gives current I around each square and cancels along the shared edge, reproducing the actual wire exactly.' },
  ],
};
