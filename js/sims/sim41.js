// §4.1–4.2 — Field lines of a bar magnet, compass probe and the impossibility of an isolated pole.
import { COL, bg, text, polyline, dot, FONT, TAU, traceLine, clamp, line, panel } from '../core/draw.js';
import { barMagnet, compass } from './_common.js';
import { fmt } from '../core/vec.js';

const POLE_EPS = 0.05;
const polesOf = (split) => split
  ? [{ x: 0.7, q: 1 }, { x: 0.2, q: -1 }, { x: -0.2, q: 1 }, { x: -0.7, q: -1 }]
  : [{ x: 0.7, q: 1 }, { x: -0.7, q: -1 }];

function fieldAt(poles, x, y) {
  let bx = 0, by = 0;
  for (const p of poles) {
    const dx = x - p.x, dy = y, r2 = dx * dx + dy * dy;
    if (r2 < POLE_EPS * POLE_EPS) return [0, 0];
    const f = p.q / (r2 * Math.sqrt(r2));
    bx += f * dx; by += f * dy;
  }
  return [bx, by];
}

// Seeds on the top/bottom faces near each N pole make complete loops that fit the
// stage; the fan seeds leave N towards the right and leave the frame, as in a
// textbook field map. No seed is drawn inside the magnet body.
const SEEDS_WHOLE = {
  arch: [0.34, 0.44, 0.53, 0.61],
  fan: [-60, -36, -14, 14, 36, 60],
};
const SEEDS_SPLIT = {
  rightArch: [0.36, 0.46, 0.56, 0.62],
  rightFan: [-58, -32, -8, 8, 32, 58],
  leftFan: [120, 148, 180, 212, 240, -24, 0, 24],
};
const FACE_Y = 0.17; // just above the magnet face

function linesFor(split) {
  const poles = polesOf(split);
  const out = [];
  const add = (seed, dir = 1) => {
    // Trace only inside the part of the field the 760 x 469 stage actually shows.
    const pts = traceLine((x, y) => fieldAt(poles, x, y), seed, { step: 0.018, maxSteps: 1800, bounds: [-1.285, 1.285, -0.8, 0.8], dir });
    if (pts.length > 4) out.push(pts);
  };
  const R = 0.082;
  const fan = (cx, angles) => { for (const a of angles) { const t = (a * Math.PI) / 180; add([cx + R * Math.cos(t), R * Math.sin(t)], 1); } };
  const arches = (xs) => { for (const x of xs) { add([x, FACE_Y], 1); add([x, -FACE_Y], 1); } };
  if (!split) {
    arches(SEEDS_WHOLE.arch);
    fan(0.7, SEEDS_WHOLE.fan);
  } else {
    arches(SEEDS_SPLIT.rightArch);
    fan(0.7, SEEDS_SPLIT.rightFan);
    fan(-0.2, SEEDS_SPLIT.leftFan);
  }
  return out;
}

function magnetRects(split) {
  return split
    ? [{ x0: -0.7, x1: -0.2 }, { x0: 0.2, x1: 0.7 }]
    : [{ x0: -0.7, x1: 0.7 }];
}

export default {
  id: 'sim41', title: 'Field lines, compasses and the bar magnet', kicker: 'Exploration · §4.1–4.2',
  sub: 'Drag the compass through the field. Watch how the needle always lies tangent to a line, how lines leave N and enter S outside, and how they continue through the magnet as closed loops.',
  aspect: 1.62, animate: false, draggable: true, livePointer: true,
  hint: 'Drag the compass',
  params: [
    { key: 'split', label: 'Cut the magnet in half', type: 'toggle', value: false },
    { key: 'inside', label: 'Show field inside the magnet', type: 'toggle', value: true },
  ],
  legend: [
    { color: COL.b, label: 'Magnetic field line (outside: N → S)', kind: 'line' },
    { color: '#e11d48', label: 'Compass north end' },
    { color: '#7d8ba3', label: 'Interior lines run S → N', kind: 'line' },
  ],
  presets: [
    { label: 'Whole magnet', params: { split: false, inside: true } },
    { label: 'Cut in half → two dipoles', params: { split: true, inside: true } },
    { label: 'Hide interior lines', params: { split: false, inside: false } },
  ],
  derive: (p) => {
    const poles = polesOf(p.split);
    return { poles };
  },
  draw(ctx, s) {
    const { w, h, p } = s;
    const split = !!p.split;
    const poles = polesOf(split);
    const key = split ? 'split' : 'whole';
    if (!s.local.cache || s.local.cache.key !== key) s.local.cache = { key, lines: linesFor(split) };
    const lines = s.local.cache.lines;
    const scale = Math.min(w / 2.55, h / 1.52);
    const cx = w / 2, cy = h / 2 + 4;
    const map = (x, y) => [cx + x * scale, cy - y * scale];

    // Warm paper field map with a fine drafting grid.
    const paper = ctx.createLinearGradient(0, 0, 0, h);
    paper.addColorStop(0, '#fbf9f3'); paper.addColorStop(1, '#f4f1e8');
    ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.strokeStyle = 'rgba(16,35,29,.045)'; ctx.lineWidth = 1;
    for (let x = cx % 32; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, h); ctx.stroke(); }
    for (let y = cy % 32; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(w, Math.round(y) + .5); ctx.stroke(); }
    ctx.restore();

    // Soft pole halos: strongest field sits next to each end of the bar.
    for (const pole of poles) {
      const [hx, hy] = map(pole.x, 0);
      const halo = ctx.createRadialGradient(hx, hy, 2, hx, hy, 0.42 * scale);
      const tint = pole.q > 0 ? '168,69,40' : '28,97,90';
      halo.addColorStop(0, `rgba(${tint},.13)`); halo.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(hx, hy, 0.42 * scale, 0, TAU); ctx.fill();
    }

    // Field lines: soft outer stroke, crisp teal-blue core, arrowheads along the flow.
    ctx.save(); ctx.beginPath(); ctx.rect(1, 1, w - 2, h - 2); ctx.clip();
    for (const pts of lines) {
      const px = pts.map((q) => map(q[0], q[1]));
      polyline(ctx, px, { color: 'rgba(37,99,235,.11)', width: 5.2 });
      polyline(ctx, px, { color: 'rgba(28,97,144,.72)', width: 1.65 });
      for (let i = 13, k = 0; i < px.length - 3; i += 21, k++) {
        const a = px[i - 2], b = px[i + 2], q = px[i];
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(ang); ctx.fillStyle = 'rgba(28,97,144,.92)';
        ctx.beginPath(); ctx.moveTo(5.4, 0); ctx.lineTo(-3.5, 3.2); ctx.lineTo(-1.7, 0); ctx.lineTo(-3.5, -3.2); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();

    // Magnets, with a slim cut face when the bar is split.
    const rects = magnetRects(split);
    const mh = 0.3 * scale;
    for (const r of rects) {
      const mx = (r.x0 + r.x1) / 2, mw = (r.x1 - r.x0) * scale;
      ctx.save(); ctx.shadowColor = 'rgba(16,35,29,.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
      barMagnet(ctx, cx + mx * scale, cy, mw, mh);
      ctx.restore();
      if (p.inside) {
        const x1 = cx + (r.x0 + 0.055) * scale, x2 = cx + (r.x1 - 0.055) * scale;
        const pulse = 0.5 + 0.5 * Math.sin((s.t || 0) * 1.8);
        for (const off of [-0.086, 0, 0.086]) {
          const y = cy - off * scale;
          ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.fillStyle = 'rgba(255,255,255,.95)';
          ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2 - 8, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 8.5, y - 4.2); ctx.lineTo(x2 - 8.5, y + 4.2); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        // subtle travelling glint along the central interior line
        const gx = x1 + ((x2 - x1) * ((s.t || 0) * 0.35 % 1 + 1) % 1);
        ctx.save(); ctx.globalAlpha = .22 + .18 * pulse; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(Math.max(x1, gx - 16), cy); ctx.lineTo(Math.min(x2, gx + 16), cy); ctx.stroke(); ctx.restore();
      }
    }
    // Cut faces: brass hairline and a narrow gap label when split.
    if (split) {
      for (const xCut of [-0.2, 0.2]) {
        const xx = cx + xCut * scale;
        ctx.save(); ctx.strokeStyle = 'rgba(195,154,95,.95)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(xx, cy - mh / 2 - 7); ctx.lineTo(xx, cy + mh / 2 + 7); ctx.stroke(); ctx.restore();
      }
      text(ctx, 'cut', cx, cy - mh / 2 - 14, { size: 10, weight: 700, color: '#8a6a38', align: 'center' });
    }
    // Inside/outside direction key below the bar.
    text(ctx, p.inside ? 'inside the magnet:  S → N  (closes the loop)' : 'outside only:  N → S', cx, cy + mh / 2 + (split ? 22 : 20), {
      size: 11.5, weight: 700, color: p.inside ? 'rgba(28,97,90,.92)' : 'rgba(37,99,235,.9)', align: 'center', bg: 'rgba(251,249,243,.86)', padX: 12, padY: 7, bgStroke: false,
    });

    // Compass probe
    const pr = s.local.probe || (s.local.probe = { x: 0.95, y: 0.45 });
    const [px, py] = map(pr.x, pr.y);
    const B = fieldAt(poles, pr.x, pr.y);
    const mag = Math.hypot(B[0], B[1]);
    const ang = Math.atan2(-B[1], B[0]); // canvas angle (y down)
    const ux = Math.cos(ang), uy = Math.sin(ang);
    ctx.save(); ctx.strokeStyle = 'rgba(168,69,40,.42)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.arc(px, py, 28, 0, TAU); ctx.stroke(); ctx.restore();
    if (mag > 1e-6) {
      const L = 27 + 17 * Math.min(1, mag / 3);
      ctx.save(); ctx.globalAlpha = .95; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(168,69,40,.22)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px + ux * 32, py + uy * 32); ctx.lineTo(px + ux * (32 + L), py + uy * (32 + L)); ctx.stroke();
      ctx.strokeStyle = '#a84528'; ctx.fillStyle = '#a84528'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px + ux * 32, py + uy * 32); ctx.lineTo(px + ux * (32 + L), py + uy * (32 + L)); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + ux * (32 + L), py + uy * (32 + L), 3.2, 0, TAU); ctx.fill(); ctx.restore();
      // Chip for B, flipped/clamped so the whole label stays inside the stage.
      const label = 'B tangent';
      ctx.save(); ctx.font = '800 11.5px ' + FONT.sans; const chipW = ctx.measureText(label).width + 10; ctx.restore();
      const tipX = px + ux * (32 + L), tipY = py + uy * (32 + L);
      let align = ux >= 0 ? 'left' : 'right';
      let bx = tipX + (align === 'left' ? 12 : -12);
      if (align === 'left' && bx + chipW > w - 8) { align = 'right'; bx = tipX - 12; }
      if (align === 'right' && bx - chipW < 8) { align = 'left'; bx = tipX + 12; }
      bx = align === 'left' ? Math.min(bx, w - 8 - chipW) : Math.max(bx, chipW - 3);
      const by = clamp(tipY - 12, 18, h - 42);
      text(ctx, label, bx, by, { size: 11.5, weight: 800, italic: false, family: FONT.sans, color: '#a84528', align, bg: 'rgba(251,249,243,.94)', bgStroke: 'rgba(168,69,40,.25)' });
    }
    compass(ctx, px, py, ang, 21);

    // Bottom-left interpretation chip with a brass rule.
    const note = split ? 'Two magnets — each piece still has both poles' : 'One magnet: N and S always come as a pair';
    ctx.save(); ctx.font = '700 11.5px ' + FONT.sans; const nw = ctx.measureText(note).width; ctx.restore();
    panel(ctx, 12, h - 38, nw + 34, 28, { fill: 'rgba(251,249,243,.92)', r: 8, stroke: 'rgba(16,35,29,.1)' });
    ctx.save(); ctx.strokeStyle = '#c39a5f'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, h - 31); ctx.lineTo(22, h - 17); ctx.stroke(); ctx.restore();
    text(ctx, note, 31, h - 24, { size: 11.5, color: '#10231d', weight: 700 });
    void line; void dot;
  },
  onMove(s, x, y) {
    const { w, h } = s;
    const scale = Math.min(w / 2.55, h / 1.52);
    const cx = w / 2, cy = h / 2 + 4;
    let wx = (x - cx) / scale, wy = (cy - y) / scale;
    wx = clamp(wx, -0.97, 0.97); wy = clamp(wy, -0.48, 0.48);
    // keep the compass off the magnet body
    if (Math.abs(wy) < 0.24) {
      for (const r of magnetRects(!!s.p.split)) {
        if (wx > r.x0 - 0.12 && wx < r.x1 + 0.12) { wy = wy >= 0 ? 0.25 : -0.25; break; }
      }
    }
    s.local.probe = { x: wx, y: wy };
  },
  readouts(p, d, s) {
    const pr = s.local.probe || { x: 0.95, y: 0.45 };
    const B = fieldAt(polesOf(p.split), pr.x, pr.y);
    const mag = Math.hypot(B[0], B[1]);
    const deg = (Math.atan2(B[1], B[0]) * 180) / Math.PI;
    return [
      { label: 'Compass position (x, y)', value: `${fmt(pr.x, 2)}, ${fmt(pr.y, 2)}`, unit: 'm', color: COL.teal },
      { label: '|B| at the compass', value: fmt(mag * 1.0, 3), unit: 'rel. units', color: COL.e },
      { label: 'Field direction (from +x)', value: `${fmt(deg, 3)}°`, color: COL.b },
      { label: 'Poles present', value: p.split ? 'N, S, N, S' : 'N and S', color: COL.a },
    ];
  },
  equations: () => [
    { tag: 'Superposition of the two poles (model field)', tex: String.raw`\vB(\vr)\;\propto\;\sum_i q_i\,\frac{\vr-\vr_i}{\left|\vr-\vr_i\right|^3}` },
    { tag: 'No magnetic monopoles', tex: String.raw`\nabla\cdot\vB=0\quad\Longrightarrow\quad\text{every field line closes on itself}` },
  ],
  steps: [
    { title: 'Lines leave the north pole and enter the south pole', params: { split: false, inside: true }, apply: (s) => { s.local.probe = { x: 0.95, y: 0.45 }; },
      text: 'Outside a bar magnet the field points away from the red <b>N</b> pole and toward the blue <b>S</b> pole. The compass needle’s red north end is a small test dipole: it swings to point along the local field \\(\\vB\\), whichever way you drag it.' },
    { title: 'The needle is always tangent to a field line', apply: (s) => { s.local.probe = { x: 0.2, y: 0.45 }; },
      text: 'Move the compass above the magnet: the needle turns until it lies <em>tangent</em> to the nearest line. Near the pole the lines crowd together (stronger field); far away they spread out. That is why a compass is a field-direction detector, not a “north-seeking arrow” that always points north.' },
    { title: 'Count the lines through the magnet itself', params: { split: false, inside: true },
      text: 'Field lines do not stop at the south pole. Inside the magnet they continue from <b>S to N</b> (the white arrows), so every line is a <b>closed loop</b>. If you draw a closed Gaussian surface around the north pole, every line that leaves must re-enter: the net magnetic flux is zero.' },
    { title: 'Cut the magnet in half', params: { split: true, inside: true }, apply: (s) => { s.local.probe = { x: 0.0, y: 0.45 }; },
      text: 'Cutting the bar produces <b>two complete magnets</b>, each with its own N and S pole. Across the gap the field runs from the new N pole of the left piece to the new S pole of the right piece. Cut again and you get four dipoles — an isolated magnetic pole is never produced.' },
    { title: 'From far away: a magnetic dipole', params: { split: false, inside: true }, apply: (s) => { s.local.probe = { x: 0.97, y: 0.48 }; },
      text: 'Far from the magnet the two poles nearly cancel and the pattern becomes the universal <b>dipole</b> shape, with field falling as \\(1/r^3\\). This is the same field that the current loop of §4.8 and the multipole expansion of §4.14 produce.' },
  ],
  quiz: [
    { q: 'A compass is placed at a point where the magnetic field points straight into the page. Which way does the compass needle’s red (north) end point?',
      options: ['Into the page', 'Out of the page', 'Toward the north pole of the magnet', 'At right angles to the field'], answer: 0,
      explain: 'The north end of the needle follows the field direction, so it points into the page (the compass would have to be held flat in the plane of the page).' },
    { q: 'You cut a bar magnet into three pieces. What do you get?',
      options: ['Two monopoles and one dipole', 'Three dipoles, each with a north and a south pole', 'One dipole and two non-magnetic pieces', 'It depends on where you cut'], answer: 1,
      explain: 'Magnetic poles always come in N–S pairs: each piece is a complete dipole. This is the experimental statement of \(\\nabla\\cdot\\vB=0\).' },
    { q: 'Inside the body of a permanent bar magnet, the magnetic field \\(\\vB\\) points',
      options: ['from N to S, the same as outside', 'from S to N, completing closed loops', 'Nowhere — B is zero inside a magnet', 'Radially outward from the centre'], answer: 1,
      explain: 'Field lines are continuous closed loops: outside they run N → S, inside they return S → N. (In some old textbooks this is called the “demagnetising” H field direction; the B lines always close.)' },
  ],
};
