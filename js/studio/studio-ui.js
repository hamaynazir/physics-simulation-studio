// ============================================================================
//  studio-ui.js — simulation workbench for the Simulation Studio.
//  A simulation remains the declarative config { params, presets, steps,
//  derive, draw, readouts, equations, … } from js/sims/*.js.  This shell adds
//  the studio chrome: Simple/Advanced levels, live measurements, optional
//  drawers (guided help, presets, equations, measurements, response graph),
//  keyboard control, pointer probing, playbar and fullscreen.
// ============================================================================
import { fmt, clamp } from '../core/vec.js';
import { texHtml, renderMath, escapeHtml as esc, toast, ICONS, prefersReducedMotion, qualityDprCap, qualityProfile, noteFrame, noteRenderCost } from '../core/ui.js';
import { SECTION_BY_N_ALL } from './chapters.js';

const ICONS_EXTRA = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const ICON_STEP = '<svg class="step-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l9 7-9 7zM16.5 5h2v14h-2z"/></svg>';
// UI-04: at this width (same breakpoint as the CSS drawer rules) the inspector is
// a non-modal-looking overlay, so it must behave as a real dialog for keyboard
// and assistive-technology users. Desktop keeps the inline non-modal inspector.
const INSPECTOR_MODAL_MQ = window.matchMedia('(max-width: 1100px)');
// PERF-02 / P4: the backing-store DPR cap now comes from the shared,
// user-selectable display-quality profile (qualityDprCap in core/ui.js).
// The logical 760-px canvas, pointer mapping and all physics are unchanged.
const PILOT_KINDS = new Set(['stokes', 'coax', 'flux', 'gauss', 'shells', 'solenoid', 'layers', 'cross', 'capacitor', 'cyclotron', 'atom']);

// Stage 4 cinematic studio renders (Blender Cycles, OptiX on the RTX 4070): a
// 1280x720 still and a 48-frame 24 fps orbit clip per rendered apparatus. The
// panel is a closed <details> under the plate; nothing loads until it is opened.
const CINE_SCENES = {
  sim29cap: {
    scene: 'capacitor', title: 'Parallel-plate capacitor',
    still: 'Still · 1280×720 · 96 samples · OptiX',
    clip: '48-frame orbit · 768×432 · 36 samples/frame · 24 fps',
    alt: 'Cycles studio render of a parallel-plate capacitor: two square plates with charge beads on the inner faces and field arrows between them.',
  },
  sim44cyclotron: {
    scene: 'cyclotron', title: 'Cyclotron dees',
    still: 'Still · 1280×720 · 96 samples · OptiX',
    clip: '48-frame orbit · 768×432 · 36 samples/frame · 24 fps',
    alt: 'Cycles studio render of a cyclotron: two hollow D-shaped electrodes separated by a gap, with an ion path and magnetic-field arrows.',
  },
  sim31atom: {
    scene: 'atom', title: 'Polarised electron cloud',
    still: 'Still · 1280×720 · 96 samples · OptiX',
    clip: '48-frame orbit · 768×432 · 36 samples/frame · 24 fps',
    alt: 'Cycles studio render of an atom dipole: a bright nucleus inside a translucent electron cloud displaced from it.',
  },
  sim411solenoid: {
    scene: 'solenoid', title: 'Long solenoid',
    still: 'Still · 1280×720 · 96 samples · OptiX',
    clip: '48-frame orbit · 768×432 · 36 samples/frame · 24 fps',
    alt: 'Cycles studio render of a long solenoid coil with field arrows along the inside and return paths outside.',
  },
};

const DEFAULT_KEY_READOUTS = {
  sim41: [1, 2, 0], sim42: [0, 1, 2], sim44lorentz: [0, 1, 4], sim44cyclotron: [0, 1, 3],
  sim44prob1: [0, 1, 3], sim44prob2: [0, 2, 3], sim45currents: [2, 0, 3], sim45jprofiles: [2, 3, 1],
  sim46continuity: [0, 1, 4], sim46prob4: [3, 0, 2], sim47steady: [2, 3, 5], sim48biot: [3, 2, 0],
  sim48prob6: [3, 5, 1], sim48prob7: [1, 2, 3], sim48prob8a: [3, 2, 0], sim48prob8b: [3, 4, 0],
  sim49ampere: [1, 3, 5], sim410divcurl: [1, 3, 5], sim411wire: [1, 3, 5], sim411sheet: [1, 4, 5],
  sim411solenoid: [1, 3, 5], sim412cylinder: [2, 3, 5], sim413vecpot: [2, 3, 5], sim415jfroma: [2, 3, 4],
  sim416flux: [5, 6, 7], sim417solenoidA: [3, 4, 5], sim418cylA: [4, 5, 6], sim414multipole: [6, 3, 7],
  sim414prob19: [1, 2, 3],
};

const ADVANCED_TOOLS = new Set(['equations', 'measurements', 'graph']);

function formatValue(def, value) {
  const dec = def.dec ?? (String(def.step ?? 1).includes('.') ? String(def.step).split('.')[1].length : 0);
  const disp = def.fmt ?? ((v) => `${Number(v).toFixed(dec).replace('-', '−')}${def.unit ? ' ' + def.unit : ''}`);
  return disp(value);
}

function paramIsNumeric(def) {
  return def && !def.type && Number.isFinite(def.min) && Number.isFinite(def.max);
}

function getY(desc, d, p) {
  let y;
  if (typeof desc.y === 'function') y = desc.y(d, p);
  else y = String(desc.y).split('.').reduce((v, k) => (v == null ? undefined : v[k]), d);
  return typeof y === 'number' ? y : NaN;
}

// ----------------------------------------------------------------------------
//  Live response graph (used only when the catalogue declares a graph for a sim)
//  UI-08: curves are sampled adaptively and SPLIT at discontinuities. Explicit
//  analytical boundaries come from desc.breaks (array, or (P) => array, in the
//  x-parameter's own units); remaining jumps are located by bisection and drawn
//  with hollow one-sided limit markers instead of a false connecting line.
// ----------------------------------------------------------------------------
function drawResponseGraph(canvas, cfg, desc, P, d, probeX) {
  const box = canvas.parentElement;
  const bw = Math.max(180, Math.round((box?.clientWidth || 300)));
  const bh = 238;
  const dpr = Math.min(window.devicePixelRatio || 1, qualityDprCap());
  canvas.width = Math.round(bw * dpr); canvas.height = Math.round(bh * dpr);
  canvas.style.width = `${bw}px`; canvas.style.height = `${bh}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, bw, bh);
  ctx.fillStyle = '#fbfdff'; ctx.fillRect(0, 0, bw, bh);

  const def = (cfg.params || []).find((q) => q.key === desc.x);
  const pad = { l: 66, r: 16, t: 24, b: 56 };
  const plotW = bw - pad.l - pad.r, plotH = bh - pad.t - pad.b;
  const axisStyle = '#93a1b8';
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 1;
  if (!def || !paramIsNumeric(def) || plotW < 30) {
    ctx.fillStyle = '#5f6f8d'; ctx.fillText('Graph unavailable for this parameter.', 16, 36);
    return;
  }
  const xScale = desc.xScale ?? 1, yScale = desc.yScale ?? 1;
  const spanU = def.max - def.min || 1;
  const evalAt = (xv) => {
    try {
      const q = { ...P, [def.key]: xv };
      const dd = cfg.derive ? cfg.derive(q) : {};
      const raw = getY(desc, dd, q);
      return Number.isFinite(raw) ? raw * yScale : raw;
    } catch { return Number.NaN; }
  };
  // Explicit analytical boundaries (in parameter units), e.g. a charged shell at r = R.
  let breaks = [];
  try {
    const raw = typeof desc.breaks === 'function' ? desc.breaks(P) : desc.breaks;
    if (Array.isArray(raw)) breaks = [...new Set(raw.filter((b) => Number.isFinite(b) && b > def.min + 1e-12 && b < def.max - 1e-12))].sort((a, b) => a - b);
  } catch { breaks = []; }
  const edges = [def.min, ...breaks, def.max];

  const N = 140;
  const segments = [];   // { xs: [param units], ys: [] }
  const markers = [];    // { x, yL, yR } — one-sided limits at a jump / boundary

  function tracePiece(a, b) {
    const sample = (t) => evalAt(a + (b - a) * t);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= N; i++) { const v = sample(i / N); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    const spanY = Number.isFinite(hi - lo) && hi > lo ? hi - lo : 0;
    const tol = 0.09 * Math.max(spanY, 1e-300);
    // A jump shows up as a midpoint far from the chord of its neighbours.
    const jumpIn = (ta, tb) => {
      const fa = sample(ta), fb = sample(tb), fm = sample((ta + tb) / 2);
      const fin = [fa, fb, fm].map(Number.isFinite);
      if (fin[0] && fin[1] && fin[2]) return Math.abs(fm - (fa + fb) / 2) > tol && Math.abs(fa - fb) > 0.04 * spanY;
      return (fin[0] !== fin[2]) || (fin[1] !== fin[2]);
    };
    let curX = [a], curY = [sample(0)];
    for (let i = 1; i <= N; i++) {
      const t = i / N, xv = a + (b - a) * t, y = sample(t);
      if (jumpIn((i - 1) / N, t)) {
        // Bisect on the sub-interval that still contains the jump.
        let jl = (i - 1) / N, jh = t;
        for (let k = 0; k < 32 && jh - jl > 1e-12; k++) {
          const mid = (jl + jh) / 2;
          if (jumpIn(jl, mid)) jh = mid; else jl = mid;
        }
        const xb = a + (b - a) * (jl + jh) / 2;
        const e = Math.max(1e-12, Math.min(spanU * 1e-5, (xv - (a + (b - a) * (i - 1) / N)) * 0.02));
        const yL = evalAt(xb - e), yR = evalAt(xb + e);
        if (Number.isFinite(yL) || Number.isFinite(yR)) markers.push({ x: xb, yL, yR });
        curX.push(xb - e); curY.push(yL);
        if (curX.length) segments.push({ xs: curX, ys: curY });
        curX = [xb + e]; curY = [yR];
      }
      curX.push(xv); curY.push(y);
    }
    if (curX.length) segments.push({ xs: curX, ys: curY });
  }
  for (let k = 0; k < edges.length - 1; k++) tracePiece(edges[k], edges[k + 1]);
  // One-sided limits at every explicit analytical boundary.
  const eb = Math.max(1e-12, spanU * 1e-6);
  for (const bnd of breaks) markers.push({ x: bnd, yL: evalAt(bnd - eb), yR: evalAt(bnd + eb), explicit: true });

  const finite = [];
  for (const sg of segments) for (const y of sg.ys) if (Number.isFinite(y)) finite.push(y);
  for (const mk of markers) { if (Number.isFinite(mk.yL)) finite.push(mk.yL); if (Number.isFinite(mk.yR)) finite.push(mk.yR); }
  if (!finite.length) {
    ctx.fillStyle = '#5f6f8d'; ctx.fillText('No finite values for this curve.', 16, 36);
    return;
  }
  const rawMin = Math.min(...finite), rawMax = Math.max(...finite);
  let y0 = rawMin, y1 = rawMax;
  if (!isFinite(y0) || !isFinite(y1)) { y0 = 0; y1 = 1; }
  if (y0 === y1) { const padY = Math.max(Math.abs(y0) * 0.08, 1e-12); y0 -= padY; y1 += padY; }
  else { const padY = (y1 - y0) * 0.1; y0 -= padY; y1 += padY; }
  // Keep zero visible when the curve is entirely on one side and close to it.
  if (y0 > 0 && y0 < (y1 - y0) * 0.55) y0 = 0;
  if (y1 < 0 && -y1 < (y1 - y0) * 0.55) y1 = 0;
  // A non-negative curve (magnitude) never dips below its physical floor of 0.
  if (rawMin >= 0 && y0 < 0) y0 = 0;
  if (rawMax <= 0 && y1 > 0) y1 = 0;
  const yRange = y1 - y0 || 1;
  const xMin = def.min * xScale, xMax = def.max * xScale;
  const X = (v) => pad.l + ((v - xMin) / (xMax - xMin || 1)) * plotW;
  const Y = (v) => pad.t + plotH - ((v - y0) / yRange) * plotH;

  // plot area + grid
  ctx.fillStyle = '#ffffff'; ctx.fillRect(pad.l, pad.t, plotW, plotH);
  ctx.strokeStyle = '#dfe7f3'; ctx.strokeRect(pad.l + .5, pad.t + .5, plotW, plotH);
  const yTicks = 4, xTicks = 4;
  ctx.strokeStyle = '#edf2fa'; ctx.fillStyle = axisStyle;
  for (let i = 1; i < yTicks; i++) {
    const yy = Math.round(pad.t + (plotH * i) / yTicks) + .5;
    ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(pad.l + plotW, yy); ctx.stroke();
  }
  for (let i = 1; i < xTicks; i++) {
    const xx = Math.round(pad.l + (plotW * i) / xTicks) + .5;
    ctx.beginPath(); ctx.moveTo(xx, pad.t); ctx.lineTo(xx, pad.t + plotH); ctx.stroke();
  }
  // zero line
  if (y0 < 0 && y1 > 0) {
    ctx.strokeStyle = '#c7d3e6'; ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + plotW, Y(0)); ctx.stroke();
  }

  ctx.save(); ctx.beginPath(); ctx.rect(pad.l, pad.t, plotW, plotH); ctx.clip();
  // jump connectors + hollow one-sided limit markers
  for (const mk of markers) {
    const fl = Number.isFinite(mk.yL), fr = Number.isFinite(mk.yR);
    const jump = fl && fr && Math.abs(mk.yL - mk.yR) > Math.max(1e-4 * yRange, 1e-30);
    const px = X(mk.x * xScale);
    if (jump) {
      ctx.save(); ctx.strokeStyle = 'rgba(147,161,184,.75)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, Y(mk.yL)); ctx.lineTo(px, Y(mk.yR)); ctx.stroke(); ctx.restore();
    }
    if (!jump && mk.explicit && fl && fr) continue;
    ctx.save(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#2563eb'; ctx.fillStyle = '#ffffff';
    for (const yv of [mk.yL, mk.yR]) {
      if (!Number.isFinite(yv)) continue;
      ctx.beginPath(); ctx.arc(px, Y(yv), 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // curve pieces (a non-finite sample breaks the stroke)
  ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const sg of segments) {
    let started = false;
    for (let i = 0; i < sg.xs.length; i++) {
      if (!Number.isFinite(sg.ys[i])) { started = false; continue; }
      const xx = X(sg.xs[i] * xScale), yy = Y(sg.ys[i]);
      if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
    }
  }
  ctx.stroke(); ctx.restore();

  // probe cursor (hover/tap on the graph)
  if (Number.isFinite(probeX)) {
    const xv = clamp(probeX, def.min, def.max), yv = evalAt(xv);
    const px = X(xv * xScale);
    ctx.save(); ctx.strokeStyle = 'rgba(37,99,235,.45)'; ctx.lineWidth = 1.1; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + plotH); ctx.stroke(); ctx.restore();
    if (Number.isFinite(yv)) {
      ctx.save(); ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(px, Y(clamp(yv, y0, y1)), 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.font = '600 10.5px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const unitOf = (s) => { const m = /(([^)]+))/.exec(String(s || '')); return m ? m[1] : ''; };
    const xu = unitOf(desc.xLabel), yu = unitOf(desc.yLabel);
    const label = `(${fmt(xv * xScale, 4)}${xu ? ' ' + xu : ''}, ${Number.isFinite(yv) ? fmt(yv, 4) : 'undefined'}${Number.isFinite(yv) && yu ? ' ' + yu : ''})`;
    const tw = ctx.measureText(label).width + 10;
    const bx = clamp(px + 6, pad.l + 2, pad.l + plotW - tw - 2);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(bx, pad.t + 4, tw, 16);
    ctx.fillStyle = '#1e3a8a'; ctx.fillText(label, bx + 5, pad.t + 7);
    ctx.restore();
  }

  // current operating point
  const curX = Number(P[def.key]) * xScale;
  let curY = getY(desc, d || {}, P) * yScale;
  if (Number.isFinite(curX) && Number.isFinite(curY)) {
    curY = clamp(curY, y0, y1);
    const px = X(clamp(curX, xMin, xMax)), py = Y(curY);
    ctx.save(); ctx.strokeStyle = 'rgba(249,115,22,.35)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + plotH); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(249,115,22,.45)'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }

  // labels
  ctx.fillStyle = '#5f6f8d'; ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i = 0; i <= xTicks; i++) {
    const val = xMin + ((xMax - xMin) * i) / xTicks;
    ctx.fillText(fmt(val, 3), pad.l + (plotW * i) / xTicks, pad.t + plotH + 8);
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let i = 0; i <= yTicks; i++) {
    const val = y1 - ((y1 - y0) * i) / yTicks;
    ctx.fillText(fmt(val, 3), pad.l - 8, pad.t + (plotH * i) / yTicks);
  }
  ctx.fillStyle = '#2b3a57'; ctx.font = '600 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(desc.xLabel || def.key, pad.l + plotW / 2, bh - 4);
  ctx.save(); ctx.translate(9, pad.t + plotH / 2); ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'top'; ctx.fillText(desc.yLabel || 'value', 0, 0); ctx.restore();
}

// ----------------------------------------------------------------------------
//  mountStudioSim(host, cfg, meta)
// ----------------------------------------------------------------------------
export function mountStudioSim(host, cfg, meta) {
  host.classList.add('sim-workspace');
  host.id = host.id || `sim-${cfg.id}`;
  host.dataset.sim = cfg.id;
  host.dataset.level = 'simple';
  const aspect = cfg.aspect ?? 1.62;
  const hasSteps = Array.isArray(cfg.steps) && cfg.steps.length > 0;
  const hasPresets = Array.isArray(cfg.presets) && cfg.presets.length > 0;
  const animated = cfg.animate !== false;
  const sec = SECTION_BY_N_ALL[meta.section];
  const keyReadouts = meta.keyReadouts || DEFAULT_KEY_READOUTS[cfg.id] || [0, 1, 2];
  const hiddenInSimple = new Set((cfg.params || []).map((p) => p.key).filter((k) => !(meta.simpleParams || []).includes(k)));
  // P2 selective 3-D pilots: only catalogue entries naming a supported kind get
  // the toggle and overlay; every other simulation keeps its 2-D baseline.
  const pilotKind = PILOT_KINDS.has(meta.pilot3d) ? meta.pilot3d : null;
  const cine = CINE_SCENES[cfg.id] || null;

  host.innerHTML = `
    <header class="sim-header">
      <div class="sim-heading">
        <div class="sim-meta">
          <span class="meta-pill meta-section">§${sec.n} · ${sec.title}</span>
          <span class="meta-pill meta-type">${meta.badge || meta.type}</span>
        </div>
        <h1 class="sim-title">${cfg.title}</h1>
        ${meta.tagline ? `<p class="sim-concept">${meta.tagline}</p>` : ''}
        <p class="sim-howto">${meta.howto}</p>
      </div>
      <div class="sim-header-actions">
        <div class="level-switch" role="group" aria-label="Interaction level">
          <button type="button" data-level="simple" aria-pressed="true">Simple</button>
          <button type="button" data-level="advanced" aria-pressed="false">Advanced</button>
        </div>
        <button type="button" class="btn btn-quiet sim-reset" data-act="reset" title="Reset parameters and animation" aria-label="Reset parameters and animation">${ICONS.reset}<span>Reset</span></button>
        <button type="button" class="btn btn-quiet sim-fs" data-act="fs" title="Fullscreen simulation" aria-label="Enter fullscreen simulation" aria-pressed="false">${ICONS.expand}<span>Fullscreen</span></button>
      </div>
    </header>

    <div class="sim-workbench">
      <section class="sim-primary" aria-label="Simulation workspace">
        <nav class="sim-tools" aria-label="Simulation panels">
          ${hasSteps ? `<button type="button" class="tool-btn" data-tool="guide" aria-expanded="false" aria-controls="simInspector"><span class="tool-dot"></span>Guided exploration</button>` : ''}
          ${hasPresets ? `<button type="button" class="tool-btn" data-tool="presets" aria-expanded="false" aria-controls="simInspector"><span class="tool-dot"></span>Presets</button>` : ''}
          ${hasPresets ? `<button type="button" class="tool-btn" data-tool="reel" aria-expanded="false" aria-controls="simInspector"><span class="tool-dot"></span>Motion reel</button>` : ''}
          ${(cfg.equations) ? `<button type="button" class="tool-btn adv-only" data-tool="equations" aria-expanded="false" aria-controls="simInspector" hidden><span class="tool-dot"></span>Live equations</button>` : ''}
          ${(cfg.readouts) ? `<button type="button" class="tool-btn adv-only" data-tool="measurements" aria-expanded="false" aria-controls="simInspector" hidden><span class="tool-dot"></span>Measurements</button>` : ''}
          ${(meta.graph && meta.graph.x) ? `<button type="button" class="tool-btn adv-only" data-tool="graph" aria-expanded="false" aria-controls="simInspector" hidden><span class="tool-dot"></span>Response graph</button>` : ''}
        </nav>
        <div class="sim-stage">
          <div class="sim-figure-bar">
            <span class="fig-tag"><b>Fig. §${sec.n}</b><span>${esc(meta.badge || meta.type || 'Interactive plate')}</span></span>
            <span class="fig-mode">${pilotKind ? '2-D plate · 3-D view available' : 'Interactive plate'}</span>
          </div>
          <div class="sim-canvas-wrap${cfg.orbit ? ' orbit' : ''}${(cfg.draggable || cfg.onMove) ? ' draggable' : ''}" style="--aspect:${aspect}" tabindex="0" aria-label="Interactive simulation view. Use arrow keys to move the probe, or drag with a pointer.">
            <canvas role="img" aria-label="${esc(cfg.title)}"></canvas>
            ${pilotKind ? `<button type="button" class="sim-3d-btn" data-act="pilot3d" aria-pressed="false" aria-label="Open the 3-D pilot view (experimental)" hidden>3-D pilot</button>
            <div class="sim-3d" hidden><canvas class="sim-3d-canvas" tabindex="0" aria-label="3-D pilot view. Drag or use the arrow keys to orbit, plus and minus to zoom, Home to reset."></canvas><div class="sim-3d-note"></div></div>` : ''}
          </div>
          <div class="sim-stage-hint">${cfg.hint ? `<span class="sim-hint">${cfg.hint}</span>` : ''}<button type="button" class="sim-zoom-btn" aria-pressed="false" title="Show the 760-px drawing at full size and scroll sideways">Zoom stage</button></div>
          ${cine ? `<details class="cine-panel" data-cine="${cine.scene}">
            <summary><span class="cine-kicker">Studio render</span><span class="cine-title">${esc(cine.title)}</span><span class="cine-meta">Cycles · orbit clip</span></summary>
            <div class="cine-body">
              <figure class="cine-still"><img src="assets/stage4/renders/${cine.scene}.png" width="1280" height="720" loading="lazy" decoding="async" alt="${esc(cine.alt)}"><figcaption>${esc(cine.still)}</figcaption></figure>
              <figure class="cine-clip"><video src="assets/stage4/clips/${cine.scene}.mp4" width="768" height="432" muted loop playsinline controls preload="none" aria-label="${esc(cine.alt)} Orbit clip."></video><figcaption>${esc(cine.clip)}</figcaption></figure>
            </div>
          </details>` : ''}
          <div class="sim-reel-caption" hidden aria-live="polite">
            <span class="reel-kicker">Motion reel</span>
            <strong class="reel-title"></strong>
            <span class="reel-count"></span>
            <span class="reel-progress" aria-hidden="true"><i></i></span>
          </div>
          <div class="sim-eqstrip adv-only" aria-label="Primary live equation" hidden></div>
          <div class="sim-legend" aria-label="Colour legend"></div>
          ${animated ? `<div class="sim-playbar">
            <button type="button" class="play-btn" data-act="play" aria-pressed="true">${ICONS.pause}<span>Pause</span></button>
            <button type="button" class="btn btn-quiet step-btn" data-act="step" title="Advance one frame and pause" aria-label="Advance one frame and pause">${ICON_STEP}<span>Step</span></button>
            <button type="button" class="btn btn-quiet step-btn" data-act="restart">Restart motion</button>
            <span class="play-time mono" aria-label="Elapsed simulation time">t = 0.00 s</span>
            <label class="speed-ctrl">Speed <input type="range" data-act="speed" min="0.25" max="2.5" step="0.05" value="1" aria-label="Playback speed"><span class="speed-val mono">1.00×</span></label>
          </div>` : ''}
        </div>

        <section class="sim-control-dock" aria-label="Simulation parameters">
          <div class="dock-head">
            <h2 class="dock-title">Parameters</h2>
            <span class="dock-sub">Drag a slider or choose an option — the simulation updates live.</span>
          </div>
          <div class="sim-controls"></div>
        </section>

        <section class="sim-results" aria-label="Live measurements">
          <div class="results-head">
            <h2 class="dock-title">Live measurements</h2>
            <button type="button" class="link-btn adv-only" data-tool="measurements" aria-controls="simInspector" aria-expanded="false" hidden>Full table</button>
          </div>
          <div class="readout-grid" aria-live="off"></div>
        </section>
      </section>

      <aside class="inspector" id="simInspector" aria-label="Simulation details" hidden>
        <div class="inspector-head">
          <div>
            <span class="inspector-kicker">Optional tools</span>
            <h2 class="inspector-title" id="inspectorTitle"></h2>
          </div>
          <button type="button" class="icon-btn" data-act="closePanel" aria-label="Close panel" title="Close panel">${ICONS_EXTRA.close}</button>
        </div>
        <div class="inspector-body"></div>
      </aside>
    </div>
    <div class="inspector-scrim" data-act="closePanel" hidden></div>
  `;

  const $ = (sel) => host.querySelector(sel);
  const $$ = (sel) => [...host.querySelectorAll(sel)];
  const wrap = $('.sim-canvas-wrap');
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const pilotBtn = $('.sim-3d-btn');
  const pilotBox = $('.sim-3d');
  const pilotCanvas = $('.sim-3d-canvas');
  const pilotNote = $('.sim-3d-note');
  const legendEl = $('.sim-legend');
  const controlsEl = $('.sim-controls');
  const readoutsEl = $('.readout-grid');
  const inspector = $('.inspector');
  const inspectorBody = $('.inspector-body');
  const inspectorTitle = $('.inspector-title');
  const scrim = $('.inspector-scrim');
  const workbench = $('.sim-workbench');
  const stageEl = $('.sim-stage');
  const zoomBtn = $('.sim-zoom-btn');
  const reelCaption = $('.sim-reel-caption');
  const eqStrip = $('.sim-eqstrip');

  // ---------- state (never reset by switching Simple/Advanced) ----------
  const P = {};
  const defaults = {};
  for (const def of cfg.params ?? []) { defaults[def.key] = def.value; P[def.key] = def.value; }
  const S = {
    p: P, local: {}, t: 0, w: 300, h: 200, dt: 0, d: {},
    pointer: { x: 150, y: 100, down: false, inside: false, moved: 0 },
    orbit: cfg.orbit ? { ...cfg.orbit } : null,
    playing: animated && !prefersReducedMotion(),
  };
  // Fixed logical drawing surface: every simulation is laid out once on a
  // 760-px-wide canvas coordinate system and then uniformly scaled to the
  // element's CSS size. Layouts, labels and hit-testing stay stable from
  // desktop down to a 320-px phone (no reflowing or clipping on the canvas).
  const LOGICAL_W = 760, LOGICAL_H = Math.round(LOGICAL_W / aspect);
  let level = 'simple';
  let panel = null;
  let guideStep = 0;
  let speed = 1, W = LOGICAL_W, H = LOGICAL_H, cssW = 0, cssH = 0, dprNow = 1;
  let needsDraw = true, raf = 0, last = performance.now(), lastHud = 0, lastTimeHud = 0;
  let paintTime = () => {};
  let fsFaux = false, fsTimer = 0;
  let destroyed = false;
  let lastToolFocus = null;
  let measureFrame = 0;
  let inspectorModal = false;
  let modalOpener = null;
  let pilot = null, pilotOpen = false, pilotBusy = false;
  const reel = { raf: 0, playing: false, index: 0, phase: 'idle', from: null, to: null, t0: 0, dur: 1400, hold: 800 };
  let eqStripRaf = 0;

  // ---------- controls ----------
  const controlRefs = [];
  function buildControls() {
    controlsEl.innerHTML = '';
    for (const def of cfg.params ?? []) {
      const id = `c-${cfg.id}-${def.key}`;
      const div = document.createElement('div');
      const type = def.type ?? 'range';
      div.className = `ctrl ctrl-${type}` + (hiddenInSimple.has(def.key) ? ' ctrl-extra' : '');
      div.dataset.param = def.key;
      if (type === 'range') {
        const plainLabel = def.label.replace(/<[^>]+>/g, '');
        const msgId = `${id}-msg`;
        div.innerHTML = `<div class="ctrl-top"><label class="ctrl-label" for="${id}">${def.label}</label><output class="ctrl-val" for="${id}" contenteditable="true" role="textbox" inputmode="decimal" spellcheck="false" title="Click to type an exact value" aria-label="Exact value for ${esc(plainLabel)}" aria-describedby="${msgId}"></output></div>
          <input class="ctrl-input" id="${id}" type="range" min="${def.min}" max="${def.max}" step="${def.step ?? 1}" value="${P[def.key]}" aria-label="${esc(def.aria ?? plainLabel)}">
          <div class="ctrl-msg" id="${msgId}" role="alert" hidden></div>`;
        const input = div.querySelector('input'), val = div.querySelector('.ctrl-val'), msgEl = div.querySelector('.ctrl-msg');
        let editingValue = false, freshFocus = false, dirtyValue = false;
        const selectAllValue = () => {
          const sel = window.getSelection();
          if (!sel) return;
          const range = document.createRange();
          range.selectNodeContents(val);
          sel.removeAllRanges();
          sel.addRange(range);
        };
        const caretToEnd = () => {
          const sel = window.getSelection();
          if (!sel) return;
          const range = document.createRange();
          range.selectNodeContents(val);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        };
        const unit = (def.unit || '').trim();
        const numText = (v) => String(v).replace('-', '−');
        const rangeText = () => `${numText(def.min)} to ${numText(def.max)}${unit ? ' ' + unit : ''}`;
        const showMsg = (text) => {
          msgEl.textContent = text; msgEl.hidden = !text;
          val.setAttribute('aria-invalid', text ? 'true' : 'false');
        };
        // UI-03: strict whole-string parser. Accepts an optional sign, decimals,
        // scientific notation (1.5e-3), exact thousands separators (1,234) and an
        // optional matching unit suffix; rejects "2abc", "", "NaN", bare-locale
        // commas and anything else as a whole — never parseFloat prefix parsing.
        const strictParse = (raw) => {
          let s = (raw || '').replace(/[−–—]/g, '-').replace(/\u00a0/g, ' ').trim();
          if (!s) return { ok: false, reason: 'empty' };
          if (unit) {
            const u = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            s = s.replace(new RegExp('\\s*' + u + '\\s*$', 'i'), '');
          }
          s = s.replace(/\s+/g, '');
          if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?([eE][-+]?\d+)?$/.test(s)) s = s.replace(/,/g, '');
          else if (s.includes(',')) return { ok: false, reason: 'format' };
          if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return { ok: false, reason: 'format' };
          const num = Number(s);
          return Number.isFinite(num) ? { ok: true, value: num } : { ok: false, reason: 'format' };
        };
        const commitTyped = () => {
          if (!editingValue) return;
          editingValue = false; freshFocus = false;
          if (dirtyValue) {
            dirtyValue = false;
            const raw = (val.textContent || '').trim();
            const res = strictParse(raw);
            const kept = formatValue(def, P[def.key]);
            if (!res.ok) {
              showMsg(res.reason === 'empty'
                ? `Enter a number from ${rangeText()}. Kept ${kept}.`
                : `“${raw.slice(0, 24)}” is not a number. Enter a value from ${rangeText()} (e.g. 2, 1.5e-3); kept ${kept}.`);
            } else if (res.value < def.min - 1e-12 || res.value > def.max + 1e-12) {
              showMsg(`${numText(res.value)}${unit ? ' ' + unit : ''} is outside the allowed range ${rangeText()}. Kept ${kept}.`);
            } else {
              // Keep what the user typed (within float noise) instead of snapping
              // it back onto the slider step; the slider simply shows the nearest
              // notch while the readouts and the physics use the exact number.
              const step = Number(def.step ?? 1);
              const dec = Math.min(12, Math.max(0, String(step).includes('.') ? String(step).split('.')[1].length : 0));
              let v = Number(res.value.toFixed(dec + 4));
              v = Math.min(def.max, Math.max(def.min, v));
              showMsg('');
              input.value = String(v);
              if (v !== P[def.key]) { P[def.key] = v; paramChanged(); }
            }
          }
          val.textContent = formatValue(def, P[def.key]);
        };
        val.addEventListener('focus', () => {
          editingValue = true; freshFocus = true; dirtyValue = false;
          try { selectAllValue(); } catch (err) { /* selection not available */ }
        });
        val.addEventListener('mouseup', (ev) => {
          if (freshFocus) { ev.preventDefault(); selectAllValue(); }
        });
        val.addEventListener('compositionstart', () => { freshFocus = false; dirtyValue = true; });
        val.addEventListener('compositionend', () => { dirtyValue = true; });
        val.addEventListener('keydown', (ev) => {
          // Never intercept IME composition keystrokes.
          if (ev.isComposing || ev.key === 'Process' || ev.keyCode === 229) return;
          if (ev.key === 'Enter') { ev.preventDefault(); val.blur(); return; }
          if (ev.key === 'Escape') { ev.preventDefault(); editingValue = false; dirtyValue = false; freshFocus = false; showMsg(''); val.textContent = formatValue(def, P[def.key]); val.blur(); return; }
          if (ev.key === 'Tab' || ev.key === 'Home' || ev.key === 'End' || ev.key.indexOf('Arrow') === 0) { freshFocus = false; return; }
          if (freshFocus && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
            ev.preventDefault();
            freshFocus = false; dirtyValue = true;
            val.textContent = ev.key === '−' ? '-' : ev.key;
            caretToEnd();
            return;
          }
          if (freshFocus && (ev.key === 'Backspace' || ev.key === 'Delete')) {
            ev.preventDefault(); freshFocus = false; dirtyValue = true; val.textContent = ''; return;
          }
          if (ev.key.length === 1 || ev.key === 'Backspace' || ev.key === 'Delete') dirtyValue = true;
        });
        val.addEventListener('paste', (ev) => {
          ev.preventDefault();
          const text = (ev.clipboardData ? ev.clipboardData.getData('text/plain') : '').replace(/[^0-9eE+.,−\-\s]/g, '').slice(0, 24);
          freshFocus = false; dirtyValue = true;
          val.textContent = text;
          caretToEnd();
        });
        val.addEventListener('blur', commitTyped);
        input.addEventListener('input', () => { editingValue = false; dirtyValue = false; freshFocus = false; P[def.key] = +input.value; val.textContent = formatValue(def, P[def.key]); showMsg(''); paramChanged(); });
        controlRefs.push({ def, sync: () => { input.value = P[def.key]; if (!editingValue) val.textContent = formatValue(def, P[def.key]); } });
      } else if (type === 'toggle') {
        div.innerHTML = `<label class="ctrl-toggle" for="${id}"><input type="checkbox" id="${id}"><span class="ctrl-switch" aria-hidden="true"></span><span class="ctrl-label">${def.label}</span></label>`;
        const input = div.querySelector('input');
        input.addEventListener('change', () => { P[def.key] = input.checked; paramChanged(); });
        controlRefs.push({ def, sync: () => { input.checked = !!P[def.key]; } });
      } else if (type === 'select') {
        div.innerHTML = `<div class="ctrl-top"><label class="ctrl-label" for="${id}">${def.label}</label></div>
          <select id="${id}">${def.options.map((o) => `<option value="${o.value}">${o.label}</option>`).join('')}</select>`;
        const input = div.querySelector('select');
        input.addEventListener('change', () => { P[def.key] = def.numeric ? +input.value : input.value; paramChanged(); });
        controlRefs.push({ def, sync: () => { input.value = P[def.key]; } });
      } else if (type === 'seg') {
        div.innerHTML = `<div class="ctrl-top"><span class="ctrl-label">${def.label}</span></div><div class="ctrl-seg" role="group" aria-label="${esc(def.aria ?? def.label.replace(/<[^>]+>/g, ''))}">${def.options.map((o) => `<button type="button" data-val="${o.value}">${o.label}</button>`).join('')}</div>`;
        const btns = [...div.querySelectorAll('button')];
        btns.forEach((b) => b.addEventListener('click', () => {
          const raw = b.dataset.val;
          const opt = def.options.find((o) => String(o.value) === raw);
          P[def.key] = opt ? opt.value : raw;
          syncControls(); paramChanged();
        }));
        controlRefs.push({ def, sync: () => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val) === String(P[def.key]))) });
      }
      controlsEl.appendChild(div);
    }
    syncControls();
  }
  function syncControls() { for (const c of controlRefs) c.sync(); }

  // ---------- readouts ----------
  function currentReadoutList() {
    if (!cfg.readouts) return [];
    try { return cfg.readouts(P, S.d, S) || []; } catch (e) { console.warn('[readouts]', cfg.id, e); return [{ label: 'Readout error', value: '—' }]; }
  }
  function readoutHtml(r, index) {
    const isKey = keyReadouts.includes(index);
    return `<div class="ro${isKey ? '' : ' ro-extra'}"${r.color ? ` style="--ro:${r.color}"` : ''} data-ro="${index}"><div class="ro-l">${r.label}</div><div class="ro-v"><span class="ro-val">${r.value}</span>${r.unit ? ` <small>${r.unit}</small>` : ''}</div></div>`;
  }
  function updateReadouts() {
    const list = currentReadoutList();
    readoutsEl.innerHTML = list.map(readoutHtml).join('');
    if (panel === 'measurements') renderMeasurements();
    if (panel === 'graph') drawGraphPanel();
    if (panel === 'presets') updatePresetActive();
  }
  function renderMeasurements() {
    const list = currentReadoutList();
    inspectorBody.innerHTML = `<div class="measure-grid">${list.map((r) => `<div class="ro ro-full"${r.color ? ` style="--ro:${r.color}"` : ''}><div class="ro-l">${r.label}</div><div class="ro-v"><span class="ro-val">${r.value}</span>${r.unit ? ` <small>${r.unit}</small>` : ''}</div></div>`).join('')}</div>
      <p class="panel-note">Every value is recomputed from the same physics engine that draws the simulation.</p>`;
  }

  // ---------- legend ----------
  function updateLegend() {
    if (!cfg.legend) { legendEl.hidden = true; return; }
    legendEl.hidden = false;
    let list = [];
    try { list = typeof cfg.legend === 'function' ? cfg.legend(P, S.d) : cfg.legend; } catch { list = []; }
    legendEl.innerHTML = (list || []).map((l) => `<span class="lg"><i class="${l.kind ?? ''}" style="${l.kind === 'dash' ? `color:${l.color}` : `background:${l.color}`}"></i>${l.label}</span>`).join('');
  }

  // ---------- derive / update ----------
  function recompute() {
    try { S.d = cfg.derive ? cfg.derive(P) : {}; } catch (e) { console.warn('[derive]', cfg.id, e); S.d = {}; }
  }
  function paramChanged() {
    recompute(); updateReadouts(); updateLegend();
    if (panel === 'reel' && !reel.syncing) stopReel(false);
    if (panel === 'equations') renderEquations();
    scheduleEqStrip();
    markDirty();
    if (pilotOpen && pilot) pilot.render(false);
  }

  // ---------- primary live equation strip (Advanced) ----------
  function paintEqStrip() {
    if (!eqStrip) return;
    if (level !== 'advanced' || !cfg.equations) { eqStrip.hidden = true; eqStrip.innerHTML = ''; return; }
    eqStrip.hidden = false;
    let list = [];
    try { list = cfg.equations(P, S.d, S) || []; } catch (e) { list = []; }
    if (!list.length) { eqStrip.hidden = true; eqStrip.innerHTML = ''; return; }
    const e = list[0];
    eqStrip.innerHTML = `<span class="eqstrip-tag">${e.tag ? esc(e.tag) : 'Live relation'}</span><div class="eqstrip-card">${texHtml(e.tex, true)}</div>`;
    fitEqStrip();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!destroyed && level === 'advanced') fitEqStrip(); });
  }
  function fitEqStrip() {
    if (!eqStrip || eqStrip.hidden) return;
    const disp = eqStrip.querySelector('.katex-display');
    if (!disp) return;
    disp.style.zoom = '1';
    const cs = getComputedStyle(eqStrip);
    const avail = eqStrip.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
    const katex = disp.querySelector('.katex') || disp.firstElementChild || disp;
    const nat = Math.max(katex.scrollWidth, disp.scrollWidth);
    const s = avail > 0 && nat > avail + 1 ? Math.max(0.62, avail / nat) : 1;
    disp.style.zoom = s >= 0.999 ? '' : s.toFixed(3);
  }
  function scheduleEqStrip() {
    if (level !== 'advanced' || !cfg.equations) return;
    if (eqStripRaf) return;
    eqStripRaf = requestAnimationFrame(() => { eqStripRaf = 0; if (!destroyed) paintEqStrip(); });
  }

  // ---------- fit display equations to the panel width ----------
  function fitEquations(root) {
    const cards = [...root.querySelectorAll('.eqline')];
    if (!cards.length) return;
    const plans = [];
    for (const card of cards) {
      const disp = card.querySelector('.katex-display');
      if (!disp) continue;
      const prev = parseFloat(disp.style.zoom) || 1;
      disp.style.zoom = '1';
      const cs = getComputedStyle(card);
      const avail = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
      const katex = disp.querySelector('.katex') || disp.firstElementChild || disp;
      const nat = Math.max(katex.scrollWidth, disp.scrollWidth);
      let s = 1;
      if (avail > 0 && nat > avail + 1) s = Math.max(0.58, avail / nat);
      plans.push([disp, s, prev]);
    }
    for (const [disp, s] of plans) disp.style.zoom = s >= 0.999 ? '' : s.toFixed(3);
  }

  // ---------- inspector panels ----------
  function panelTitle(name) {
    return { guide: 'Guided exploration', presets: 'Preset setups', reel: 'Motion reel', equations: 'Live equations', measurements: 'Detailed measurements', graph: 'Live response graph' }[name] || '';
  }
  function setToolStates() {
    $$('.tool-btn').forEach((b) => {
      const on = b.dataset.tool === panel;
      b.setAttribute('aria-expanded', String(on));
      b.classList.toggle('is-active', on);
    });
    $$('.link-btn[data-tool]').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.tool === panel)));
  }
  // UI-04: modal semantics only while the overlay layout is active (<= 1100px).
  function setBackgroundInert(on) {
    const bg = [
      document.getElementById('toolbar'), document.getElementById('sidebar'),
      document.getElementById('sidebarScrim'), document.querySelector('.skip-link'),
      host.querySelector('.sim-header'), host.querySelector('.sim-tools'), host.querySelector('.sim-primary'),
    ].filter(Boolean);
    for (const el of bg) {
      if (on) {
        if (!el.hasAttribute('inert')) { el.setAttribute('inert', ''); el.dataset.modalInert = '1'; }
      } else if (el.dataset.modalInert) {
        el.removeAttribute('inert'); delete el.dataset.modalInert;
      }
    }
  }
  function applyInspectorModal() {
    const want = INSPECTOR_MODAL_MQ.matches && !!panel && !inspector.hidden;
    if (want === inspectorModal) return;
    if (want) {
      inspectorModal = true;
      modalOpener = (document.activeElement && document.activeElement !== document.body && !inspector.contains(document.activeElement))
        ? document.activeElement : lastToolFocus;
      inspector.setAttribute('role', 'dialog');
      inspector.setAttribute('aria-modal', 'true');
      inspector.setAttribute('aria-labelledby', 'inspectorTitle');
      inspector.removeAttribute('aria-label');
      setBackgroundInert(true);
      const close = inspector.querySelector('[data-act="closePanel"]');
      if (close) close.focus({ preventScroll: true });
      else { inspector.tabIndex = -1; inspector.focus({ preventScroll: true }); }
    } else {
      inspectorModal = false;
      inspector.removeAttribute('role');
      inspector.removeAttribute('aria-modal');
      inspector.removeAttribute('aria-labelledby');
      inspector.setAttribute('aria-label', 'Simulation details');
      setBackgroundInert(false);
      const op = modalOpener || lastToolFocus;
      modalOpener = null;
      if (op && document.contains(op) && typeof op.focus === 'function') {
        try { op.focus({ preventScroll: true }); } catch { /* ignore */ }
      }
    }
  }
  const onInspectorMq = () => { if (!destroyed) applyInspectorModal(); };
  INSPECTOR_MODAL_MQ.addEventListener('change', onInspectorMq);
  function renderPanel(name) {
    if (!name) return;
    panel = name;
    inspectorTitle.textContent = panelTitle(name);
    inspector.hidden = false;
    inspector.dataset.panel = name;
    workbench.classList.add('has-inspector');
    scrim.hidden = false;
    host.classList.add('inspector-open');
    document.body.classList.add('studio-drawer-open');
    setToolStates();
    if (name === 'guide') renderGuide();
    else if (name === 'presets') renderPresets();
    else if (name === 'reel') renderReel();
    else if (name === 'equations') renderEquations();
    else if (name === 'measurements') renderMeasurements();
    else if (name === 'graph') renderGraphPanel();
    inspectorBody.scrollTop = 0;
    applyInspectorModal();
  }
  function openPanel(name) {
    if (name === 'graph' && !(meta.graph && meta.graph.x)) return;
    if (!host.querySelector(`.tool-btn[data-tool="${name}"]`)) return;
    if (panel === name) { closePanel(); return; }
    renderPanel(name);
    const close = inspector.querySelector('[data-act="closePanel"]');
    // Remember whichever button opened the drawer (tool button or the inline
    // "Full table" link) so closing can return focus exactly where it came from.
    const opener = document.activeElement && document.activeElement.closest
      ? document.activeElement.closest('.tool-btn, .link-btn[data-tool]') : null;
    if (opener) {
      lastToolFocus = opener;
      // Do not steal focus on pointer click; only move focus into the drawer for
      // keyboard activation of the toolbar-style tool button.
      if (opener.classList.contains('tool-btn') && opener.matches(':focus-visible')) close.focus({ preventScroll: true });
    }
  }
  function closePanel(returnFocus = false) {
    if (!panel && inspector.hidden) return;
    stopReel(true);
    panel = null;
    inspector.hidden = true;
    inspector.removeAttribute('data-panel');
    workbench.classList.remove('has-inspector');
    scrim.hidden = true;
    host.classList.remove('inspector-open');
    document.body.classList.remove('studio-drawer-open');
    setToolStates();
    applyInspectorModal();
    if (returnFocus && lastToolFocus && document.activeElement !== lastToolFocus) { lastToolFocus.focus({ preventScroll: true }); }
    if (returnFocus) lastToolFocus = null;
  }

  // guide ----------------------------------------------------------------
  function renderGuide() {
    if (!hasSteps) return;
    const steps = cfg.steps;
    guideStep = clamp(guideStep, 0, steps.length - 1);
    inspectorBody.innerHTML = `<div class="guide-panel">
      <div class="guide-steps" role="tablist" aria-label="Exploration steps">
        ${steps.map((st, i) => `<button type="button" role="tab" class="guide-pill" data-guide-step="${i}" aria-selected="${i === guideStep}" aria-controls="guideStepCard" tabindex="${i === guideStep ? 0 : -1}" aria-label="Step ${i + 1}: ${esc(st.title)}" title="${esc(st.title)}">${i + 1}</button>`).join('')}
      </div>
      <div class="guide-progress" aria-hidden="true"><span></span></div>
      <div class="guide-card" id="guideStepCard" role="tabpanel" aria-live="polite">
        <div class="guide-eyebrow">Step ${guideStep + 1} of ${steps.length}</div>
        <h3 class="guide-title"></h3>
        <div class="guide-text"></div>
        <div class="guide-actions">
          <button type="button" class="btn" data-guide="prev">← Previous</button>
          <button type="button" class="btn btn-primary" data-guide="apply">Apply this setup</button>
          <button type="button" class="btn" data-guide="next">Next →</button>
        </div>
      </div>
      <div class="guide-end" hidden>
        <p>That is the whole tour. Reset the simulation and try your own values — change one parameter at a time and watch the measurements answer.</p>
        <button type="button" class="btn btn-primary" data-guide="free">Reset &amp; explore freely</button>
      </div>
      <p class="panel-note">Guided steps are optional. Reading a step changes nothing; <b>Apply this setup</b> loads the parameters described in it.</p>
    </div>`;
    paintGuide();
  }
  function paintGuide() {
    if (!hasSteps || panel !== 'guide') return;
    const steps = cfg.steps;
    guideStep = clamp(guideStep, 0, steps.length - 1);
    const st = steps[guideStep];
    $$('.guide-pill').forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === guideStep));
      b.setAttribute('tabindex', i === guideStep ? '0' : '-1');
      b.classList.toggle('on', i === guideStep);
    });
    const bar = inspectorBody.querySelector('.guide-progress span');
    if (bar) bar.style.width = `${(((guideStep + 1) / steps.length) * 100).toFixed(1)}%`;
    inspectorBody.querySelector('.guide-eyebrow').textContent = `Step ${guideStep + 1} of ${steps.length}`;
    inspectorBody.querySelector('.guide-title').textContent = st.title;
    const textEl = inspectorBody.querySelector('.guide-text');
    textEl.innerHTML = st.text;
    renderMath(textEl);
    inspectorBody.querySelector('[data-guide="prev"]').disabled = guideStep === 0;
    inspectorBody.querySelector('[data-guide="next"]').disabled = guideStep === steps.length - 1;
    const end = inspectorBody.querySelector('.guide-end');
    if (end) end.hidden = guideStep !== steps.length - 1;
  }
  function applyGuideStep() {
    if (!hasSteps) return;
    const st = cfg.steps[guideStep];
    if (st.params) Object.assign(P, st.params);
    if (st.apply && !cfg.noStepApply) st.apply(S);
    syncControls(); paramChanged(); markDirty();
    toast(`Applied setup: ${st.title}`);
    paintGuide();
  }

  // presets --------------------------------------------------------------
  function presetMatches(pr) {
    if (!pr.params) return false;
    return Object.keys(pr.params).every((k) => {
      const a = P[k], b = pr.params[k];
      return typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b;
    });
  }
  function renderPresets() {
    inspectorBody.innerHTML = `<div class="preset-list">
      ${cfg.presets.map((pr, i) => `<button type="button" class="preset-btn" data-preset="${i}"><span class="preset-num">${String(i + 1).padStart(2, '0')}</span><span class="preset-label">${pr.label}</span></button>`).join('')}
    </div>
    <p class="panel-note">Presets load a ready-made parameter setup. You can keep adjusting any control afterwards.</p>`;
    updatePresetActive();
  }
  function updatePresetActive() {
    if (panel !== 'presets') return;
    inspectorBody.querySelectorAll('.preset-btn').forEach((b) => {
      const on = presetMatches(cfg.presets[+b.dataset.preset]);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  // motion reel ----------------------------------------------------------
  // A dependency-free cinematic tour through the simulation's own presets:
  // numeric parameters glide with ease-in-out, discrete switches apply at
  // the start of each move, and the 2-D/3-D stage redraws live.
  function updateReelUi(progress = 0) {
    const pr = cfg.presets && cfg.presets[reel.index];
    if (!pr) return;
    const pct = Math.round(clamp(progress, 0, 1) * 100);
    if (reelCaption) {
      reelCaption.hidden = false;
      const titleEl = reelCaption.querySelector('.reel-title');
      const countEl = reelCaption.querySelector('.reel-count');
      const bar = reelCaption.querySelector('.reel-progress i');
      if (titleEl) titleEl.textContent = pr.label;
      if (countEl) countEl.textContent = `${String(reel.index + 1).padStart(2, '0')} / ${String(cfg.presets.length).padStart(2, '0')}`;
      if (bar) bar.style.width = pct + '%';
    }
    if (panel === 'reel') {
      inspectorBody.querySelectorAll('[data-reel-preset]').forEach((b) => {
        const on = +b.dataset.reelPreset === reel.index;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const playBtn = inspectorBody.querySelector('[data-reel="play"]');
      if (playBtn) {
        playBtn.setAttribute('aria-pressed', String(reel.playing));
        playBtn.textContent = reel.playing ? 'Pause reel' : (reel.phase === 'done' ? 'Replay reel' : 'Play reel');
      }
    }
    host.classList.toggle('reel-running', reel.playing);
  }
  function stopReel(hideCaption) {
    if (reel.raf) { cancelAnimationFrame(reel.raf); reel.raf = 0; }
    reel.playing = false;
    reel.phase = 'idle';
    host.classList.remove('reel-running');
    if (hideCaption && reelCaption) reelCaption.hidden = true;
    if (panel === 'reel') {
      const playBtn = inspectorBody.querySelector('[data-reel="play"]');
      if (playBtn) { playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = 'Play reel'; }
    }
  }
  function animateReelTo(index, dur = 1200, keepPlaying = false) {
    if (!hasPresets) return;
    const n = cfg.presets.length;
    const i = ((index % n) + n) % n;
    const pr = cfg.presets[i];
    if (!pr) return;
    if (reel.raf) { cancelAnimationFrame(reel.raf); reel.raf = 0; }
    if (!keepPlaying) reel.playing = false;
    const from = {}, to = {};
    for (const k of Object.keys(P)) if (typeof P[k] === 'number') from[k] = P[k];
    const merged = { ...P, ...(pr.params || {}) };
    for (const k of Object.keys(merged)) {
      if (typeof merged[k] === 'number' && typeof from[k] === 'number') to[k] = merged[k];
      else P[k] = merged[k];
    }
    if (pr.apply) pr.apply(S);
    reel.index = i; reel.from = from; reel.to = to;
    reel.dur = prefersReducedMotion() ? 0 : dur;
    reel.phase = 'move'; reel.t0 = performance.now();
    updateReelUi(0);
    reel.raf = requestAnimationFrame(reelTick);
  }
  function reelTick(now) {
    reel.raf = 0;
    if (destroyed || panel !== 'reel' || !cfg.presets) return;
    let progress = 1;
    if (reel.phase === 'move') {
      progress = reel.dur <= 0 ? 1 : clamp((now - reel.t0) / reel.dur, 0, 1);
      const e = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      reel.syncing = true;
      for (const k of Object.keys(reel.to)) P[k] = reel.from[k] + (reel.to[k] - reel.from[k]) * e;
      if (progress >= 1) for (const k of Object.keys(reel.to)) P[k] = reel.to[k];
      try { syncControls(); paramChanged(); markDirty(); } finally { reel.syncing = false; }
      if (progress >= 1) { reel.phase = reel.playing ? 'hold' : 'done'; reel.t0 = now; }
    }
    updateReelUi(progress);
    if (reel.phase === 'hold' && reel.playing && now - reel.t0 >= reel.hold) {
      animateReelTo(reel.index + 1, 1500, true);
      return;
    }
    if (reel.phase === 'hold' && !reel.playing) reel.phase = 'done';
    if (reel.phase === 'move' || reel.phase === 'hold') reel.raf = requestAnimationFrame(reelTick);
  }
  function toggleReelPlay() {
    if (!hasPresets) return;
    if (reel.playing) { stopReel(false); updateReelUi(1); return; }
    reel.playing = true;
    let next = reel.index;
    if (reel.phase === 'idle' || reel.phase === 'done') {
      const cur = cfg.presets[reel.index];
      if (cur && presetMatches(cur)) next = (reel.index + 1) % cfg.presets.length;
    }
    animateReelTo(next, 1500, true);
  }
  function renderReel() {
    if (!hasPresets) return;
    const match = cfg.presets.findIndex(presetMatches);
    if (match >= 0) reel.index = match;
    inspectorBody.innerHTML = `<div class="reel-panel">
      <div class="reel-transport">
        <button type="button" class="btn btn-primary reel-play" data-reel="play" aria-pressed="false">Play reel</button>
        <button type="button" class="btn reel-step" data-reel="prev" aria-label="Previous reel setup">← Prev</button>
        <button type="button" class="btn reel-step" data-reel="next" aria-label="Next reel setup">Next →</button>
      </div>
      <p class="reel-lede">A smooth, captioned tour through this simulation’s saved setups. Numeric parameters glide between states while the stage redraws live.</p>
      <div class="reel-list" role="group" aria-label="Motion reel setups">
        ${cfg.presets.map((pr, i) => `<button type="button" class="reel-btn" data-reel-preset="${i}" aria-pressed="false"><span class="reel-num">${String(i + 1).padStart(2, '0')}</span><span class="reel-label">${pr.label}</span></button>`).join('')}
      </div>
      <p class="panel-note">Pause at any setup and keep exploring with the controls. Discrete switches apply at the start of each move; everything else interpolates smoothly.</p>
    </div>`;
    reel.phase = 'idle'; reel.playing = false;
    updateReelUi(0);
  }

  // equations ------------------------------------------------------------
  function renderEquations() {
    if (!cfg.equations) return;
    let list = [];
    try { list = cfg.equations(P, S.d, S) || []; } catch (e) { console.warn('[equations]', cfg.id, e); list = []; }
    inspectorBody.innerHTML = `<div class="eq-list">${list.map((e) => `<div class="eqline"><div class="eq-card">${e.tag ? `<span class="el-tag">${e.tag}</span>` : ''}${texHtml(e.tex, true)}</div></div>`).join('')}</div>
      <p class="panel-note">Equations substitute your current parameter values live.</p>`;
    fitEquations(inspectorBody);
    requestAnimationFrame(() => requestAnimationFrame(() => fitEquations(inspectorBody)));
    // KaTeX web fonts can arrive after the first layout and widen formulas; refit once they are ready.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!destroyed && panel === 'equations') requestAnimationFrame(() => fitEquations(inspectorBody));
      });
    }
  }

  // graph ----------------------------------------------------------------
  let graphProbe = null;
  function renderGraphPanel() {
    if (!(meta.graph && meta.graph.x)) return;
    const desc = meta.graph;
    graphProbe = null;
    inspectorBody.innerHTML = `<div class="graph-panel">
      <div class="graph-heading"><strong>${desc.title || 'Response curve'}</strong><span class="graph-sub">x: ${desc.xLabel || desc.x} · y: ${desc.yLabel || 'output'}</span></div>
      <div class="graph-canvas-wrap"><canvas role="img" tabindex="0" aria-label="${esc(desc.title || 'Response graph')}. Hover, tap or use the arrow keys to read a point."></canvas></div>
      <div class="graph-legend"><span class="graph-key graph-key-curve">Full curve</span><span class="graph-key graph-key-point">Current setup</span><span class="graph-key graph-key-jump">Hollow dots: one-sided limits at a jump</span></div>
      <p class="panel-note">Computed live from the same physics engine. Curves are split at discontinuities with hollow one-sided limits; hover, tap or use ← → on the graph to probe a value.</p>
    </div>`;
    const cv = inspectorBody.querySelector('.graph-canvas-wrap canvas');
    if (cv) {
      const def = (cfg.params || []).find((q) => q.key === desc.x);
      const fromPointer = (ev) => {
        if (!def || typeof def.min !== 'number') return null;
        const box = cv.getBoundingClientRect();
        const plotW = box.width - 66 - 16;
        if (!(plotW > 0)) return null;
        const r = clamp((ev.clientX - box.left - 66) / plotW, 0, 1);
        return def.min + r * (def.max - def.min);
      };
      cv.addEventListener('pointermove', (ev) => { graphProbe = fromPointer(ev); drawGraphPanel(); });
      cv.addEventListener('pointerdown', (ev) => { graphProbe = fromPointer(ev); drawGraphPanel(); });
      cv.addEventListener('pointerleave', () => { graphProbe = null; drawGraphPanel(); });
      cv.addEventListener('keydown', (ev) => {
        if (!def || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'Escape')) return;
        ev.preventDefault();
        if (ev.key === 'Escape') { graphProbe = null; drawGraphPanel(); return; }
        const stepX = (def.max - def.min) * (ev.shiftKey ? 0.05 : 0.01);
        const base = Number.isFinite(graphProbe) ? graphProbe : Number(P[def.key]);
        graphProbe = clamp(base + (ev.key === 'ArrowRight' ? stepX : -stepX), def.min, def.max);
        drawGraphPanel();
      });
      cv.addEventListener('blur', () => { graphProbe = null; drawGraphPanel(); });
    }
    drawGraphPanel();
  }
  function drawGraphPanel() {
    if (panel !== 'graph') return;
    const cv = inspectorBody.querySelector('.graph-canvas-wrap canvas');
    if (!cv) return;
    cancelAnimationFrame(measureFrame);
    measureFrame = requestAnimationFrame(() => {
      if (panel === 'graph' && !destroyed) {
        try { drawResponseGraph(cv, cfg, meta.graph, P, S.d, graphProbe); }
        catch (e) { console.warn('[graph]', cfg.id, e); }
      }
    });
  }

  // ---------- guide/presets/equations inspector events ----------
  inspector.addEventListener('click', (ev) => {
    const guideBtn = ev.target.closest('[data-guide-step],[data-guide]');
    if (guideBtn) {
      if (guideBtn.dataset.guideStep != null) { guideStep = +guideBtn.dataset.guideStep; paintGuide(); }
      else if (guideBtn.dataset.guide === 'prev') { guideStep -= 1; paintGuide(); }
      else if (guideBtn.dataset.guide === 'next') { guideStep += 1; paintGuide(); }
      else if (guideBtn.dataset.guide === 'apply') applyGuideStep();
      else if (guideBtn.dataset.guide === 'free') { resetSimulation(); closePanel(true); }
      return;
    }
    const presetBtn = ev.target.closest('.preset-btn');
    if (presetBtn) {
      const pr = cfg.presets[+presetBtn.dataset.preset];
      if (!pr) return;
      if (pr.params) Object.assign(P, pr.params);
      if (pr.apply) pr.apply(S);
      syncControls(); paramChanged(); markDirty();
      updatePresetActive();
      toast(`Preset: ${pr.label}`);
      return;
    }
    const reelBtn = ev.target.closest('[data-reel],[data-reel-preset]');
    if (reelBtn) {
      if (reelBtn.dataset.reel === 'play') toggleReelPlay();
      else if (reelBtn.dataset.reel === 'prev') animateReelTo(reel.index - 1, 750);
      else if (reelBtn.dataset.reel === 'next') animateReelTo(reel.index + 1, 750);
      else if (reelBtn.dataset.reelPreset != null) animateReelTo(+reelBtn.dataset.reelPreset, 900);
      return;
    }
    const closeBtn = ev.target.closest('[data-act="closePanel"]');
    if (closeBtn) closePanel(true);
  });

  // UI-04: trap Tab inside the modal inspector and close on Escape.
  inspector.addEventListener('keydown', (ev) => {
    if (!inspectorModal) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closePanel(true); return; }
    if (ev.key !== 'Tab') return;
    const focusables = [...inspector.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && !el.hidden && el.getClientRects().length > 0);
    if (!focusables.length) { ev.preventDefault(); return; }
    const first = focusables[0], lastF = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (ev.shiftKey) {
      if (active === first || !inspector.contains(active)) { ev.preventDefault(); lastF.focus(); }
    } else if (active === lastF || !inspector.contains(active)) { ev.preventDefault(); first.focus(); }
  });
  const onModalKey = (ev) => {
    if (ev.key === 'Escape' && inspectorModal && !destroyed) { ev.preventDefault(); ev.stopPropagation(); closePanel(true); }
  };
  document.addEventListener('keydown', onModalKey);

  // ---------- pointer / orbit / keyboard ----------
  let drag = null;
  function localPoint(ev) {
    const r = wrap.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (W / Math.max(1, r.width)),
      y: (ev.clientY - r.top) * (H / Math.max(1, r.height)),
    };
  }
  wrap.addEventListener('pointerdown', (ev) => {
    const pt = localPoint(ev);
    S.pointer.x = pt.x; S.pointer.y = pt.y; S.pointer.down = true; S.pointer.inside = true;
    try { wrap.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
    if (S.orbit) {
      drag = { x: ev.clientX, y: ev.clientY }; wrap.classList.add('dragging');
    } else if (cfg.onDown) {
      cfg.onDown(S, pt.x, pt.y, ev);
      updateReadouts();
    }
    markDirty();
  });
  wrap.addEventListener('pointermove', (ev) => {
    const pt = localPoint(ev);
    S.pointer.x = pt.x; S.pointer.y = pt.y; S.pointer.inside = true; S.pointer.moved++;
    if (S.orbit && drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY;
      S.orbit.yaw -= dx * 0.0075;
      S.orbit.pitch = clamp(S.orbit.pitch - dy * 0.0075, -1.45, 1.45);
    } else if (cfg.onMove) {
      cfg.onMove(S, pt.x, pt.y, ev);
      updateReadouts();
    }
    markDirty();
  });
  const endDrag = (ev) => {
    S.pointer.down = false; wrap.classList.remove('dragging'); drag = null;
    if (!S.orbit && cfg.onUp) cfg.onUp(S, ev);
    markDirty();
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);
  wrap.addEventListener('pointerleave', () => { S.pointer.inside = false; if (cfg.onLeave) cfg.onLeave(S); markDirty(); });
  wrap.addEventListener('wheel', (ev) => {
    if (!S.orbit) return;
    ev.preventDefault();
    S.orbit.zoom = clamp(S.orbit.zoom * Math.exp(-ev.deltaY * 0.0012), 0.45, 2.8);
    markDirty();
  }, { passive: false });
  wrap.addEventListener('dblclick', () => {
    if (S.orbit) { Object.assign(S.orbit, cfg.orbit); markDirty(); if (cfg.onResetLocal) cfg.onResetLocal(S); }
  });
  wrap.addEventListener('keydown', (ev) => {
    const key = ev.key;
    const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (key === 'Home') {
      if (S.orbit) { Object.assign(S.orbit, cfg.orbit); markDirty(); ev.preventDefault(); }
      return;
    }
    if (key === '+' || key === '=' || key === '-' || key === '_') {
      if (!S.orbit) return;
      S.orbit.zoom = clamp(S.orbit.zoom * (key === '+' || key === '=' ? 1.12 : 0.89), 0.45, 2.8);
      markDirty(); ev.preventDefault(); return;
    }
    if (!moveKeys.includes(key)) return;
    if (S.orbit) {
      const yawStep = 0.09, pitchStep = 0.07;
      if (key === 'ArrowLeft') S.orbit.yaw += yawStep;
      else if (key === 'ArrowRight') S.orbit.yaw -= yawStep;
      else if (key === 'ArrowUp') S.orbit.pitch = clamp(S.orbit.pitch + pitchStep, -1.45, 1.45);
      else S.orbit.pitch = clamp(S.orbit.pitch - pitchStep, -1.45, 1.45);
      markDirty(); ev.preventDefault(); return;
    }
    if (cfg.onMove) {
      if (!S.pointer.inside) { S.pointer.x = W * 0.5; S.pointer.y = H * 0.5; S.pointer.inside = true; }
      const dx = (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0) * Math.max(6, W * 0.04);
      const dy = (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0) * Math.max(6, H * 0.04);
      S.pointer.x = clamp(S.pointer.x + dx, 0, W); S.pointer.y = clamp(S.pointer.y + dy, 0, H);
      S.pointer.moved++;
      cfg.onMove(S, S.pointer.x, S.pointer.y, null);
      updateReadouts();
      markDirty(); ev.preventDefault();
    }
  });

  // ---------- fullscreen (simulation workspace) ----------
  function setFsIcon() {
    const b = host.querySelector('[data-act="fs"]');
    if (!b) return;
    const on = document.fullscreenElement === host || fsFaux;
    b.innerHTML = `${on ? ICONS.shrink : ICONS.expand}<span>${on ? 'Exit fullscreen' : 'Fullscreen'}</span>`;
    b.title = on ? 'Exit fullscreen' : 'Fullscreen simulation';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Exit fullscreen simulation' : 'Enter fullscreen simulation');
    host.classList.toggle('is-faux-fullscreen', fsFaux);
    markDirty();
  }
  function setFaux(on) { fsFaux = on; setFsIcon(); }
  function toggleFs() {
    if (document.fullscreenElement === host) { document.exitFullscreen?.(); return; }
    if (fsFaux) { setFaux(false); return; }
    if (host.requestFullscreen) {
      let settled = false;
      try {
        const p = host.requestFullscreen();
        clearTimeout(fsTimer);
        fsTimer = setTimeout(() => { if (!settled && document.fullscreenElement !== host) setFaux(true); }, 650);
        if (p && p.then) p.then(() => { settled = true; clearTimeout(fsTimer); }, () => { settled = true; clearTimeout(fsTimer); if (document.fullscreenElement !== host) setFaux(true); });
        else settled = true;
      } catch { setFaux(true); }
    } else { setFaux(true); }
  }
  const onFsChange = () => {
    if (document.fullscreenElement === host && fsFaux) { fsFaux = false; host.classList.remove('is-faux-fullscreen'); }
    setFsIcon();
  };
  const onFsKey = (ev) => { if (ev.key === 'Escape' && fsFaux) setFaux(false); };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('keydown', onFsKey);

  // ---------- playbar ----------
  function setPlaying(on) {
    S.playing = on;
    if (on) { last = performance.now(); kick(); }
    const b = host.querySelector('[data-act="play"]');
    if (!b) return;
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = on ? `${ICONS.pause}<span>Pause</span>` : `${ICONS.play}<span>Play</span>`;
  }
  const playBtn = host.querySelector('[data-act="play"]');
  if (playBtn) {
    setPlaying(S.playing);
    playBtn.addEventListener('click', () => setPlaying(!S.playing));
    host.querySelector('[data-act="restart"]').addEventListener('click', () => { S.t = 0; if (cfg.onRestart) cfg.onRestart(S); lastHud = 0; markDirty(); paintTime(); });
    const tEl = host.querySelector('.play-time');
    paintTime = () => { if (tEl) tEl.textContent = `t = ${S.t.toFixed(2)} s`; };
    paintTime();
    // Single-step: pause, advance one fixed 20 ms frame (scaled by playback speed),
    // redraw and refresh measurements. Physics that advances inside draw() sees
    // S.playing true for exactly that one call; S.t advances for phase-driven sims.
    host.querySelector('[data-act="step"]').addEventListener('click', () => {
      setPlaying(false);
      const dt = 0.02 * speed;
      S.dt = dt; S.t += dt;
      S.playing = true;
      try { drawFrame(); } finally { S.playing = false; }
      recompute(); updateReadouts(); updateLegend(); paintTime();
      needsDraw = false; lastHud = performance.now(); lastTimeHud = lastHud;
    });
    const sp = host.querySelector('[data-act="speed"]'); const spv = host.querySelector('.speed-val');
    sp.addEventListener('input', () => { speed = +sp.value; spv.textContent = `${speed.toFixed(2)}×`; });
  }

  // ---------- level switch ----------
  function setLevel(next, opts = {}) {
    if (next !== 'simple' && next !== 'advanced') return;
    const changed = level !== next;
    level = next;
    host.dataset.level = level;
    $$('.level-switch [data-level]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === level)));
    $$('.adv-only').forEach((el) => { el.hidden = level !== 'advanced'; if (el.classList.contains('tool-btn')) el.disabled = level !== 'advanced'; });
    if (level === 'advanced') scheduleEqStrip();
    else if (eqStrip) { eqStrip.hidden = true; eqStrip.innerHTML = ''; }
    if (level === 'simple' && panel && ADVANCED_TOOLS.has(panel)) closePanel();
    if (level === 'advanced' && !panel && opts.autoPanel !== false) renderPanel('measurements');
    // Resizing the canvas happens through ResizeObserver; state is untouched.
    markDirty();
    if (level === 'advanced' && panel === 'equations') requestAnimationFrame(() => fitEquations(inspectorBody));
  }

  // ---------- reset / restart ----------
  function resetSimulation() {
    stopReel(true);
    Object.assign(P, defaults);
    S.t = 0; S.local = {};
    speed = 1; paintTime();
    const sp = host.querySelector('[data-act="speed"]');
    if (sp) { sp.value = '1'; const spv = host.querySelector('.speed-val'); if (spv) spv.textContent = '1.00×'; }
    if (cfg.onRestart) cfg.onRestart(S);
    if (cfg.onResetLocal) cfg.onResetLocal(S);
    if (S.orbit) Object.assign(S.orbit, cfg.orbit);
    if (animated) setPlaying(!prefersReducedMotion());
    syncControls();
    recompute(); updateReadouts(); updateLegend();
    if (panel === 'equations') renderEquations();
    if (panel === 'presets') updatePresetActive();
    if (panel === 'reel') renderReel();
    guideStep = 0; if (panel === 'guide') paintGuide();
    if (pilotOpen && pilot) pilot.render(false);
    markDirty(); lastHud = 0;
    toast('Simulation reset');
  }

  // ---------- static header / tool actions ----------
  $$('.level-switch [data-level]').forEach((b) => b.addEventListener('click', () => setLevel(b.dataset.level)));
  $$('.tool-btn').forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.tool)));
  $$('.link-btn[data-tool]').forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.tool)));
  if (zoomBtn && stageEl) zoomBtn.addEventListener('click', () => {
    const on = !stageEl.classList.contains('is-zoomed');
    stageEl.classList.toggle('is-zoomed', on);
    zoomBtn.setAttribute('aria-pressed', String(on));
    zoomBtn.textContent = on ? 'Fit stage' : 'Zoom stage';
    if (on) requestAnimationFrame(() => { stageEl.scrollLeft = Math.max(0, (wrap.offsetWidth - stageEl.clientWidth) / 2); });
    else stageEl.scrollLeft = 0;
  });
  host.querySelector('.sim-reset').addEventListener('click', resetSimulation);
  host.querySelector('.sim-fs').addEventListener('click', toggleFs);
  scrim.addEventListener('click', () => closePanel(true));

  // ---------- canvas size & draw loop ----------
  function resize() {
    if (destroyed) return;
    const r = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, qualityDprCap());
    const nw = Math.max(40, Math.round(r.width)), nh = Math.max(40, Math.round(r.height));
    if (nw === cssW && nh === cssH && dpr === dprNow && canvas.width > 0) return;
    cssW = nw; cssH = nh; dprNow = dpr;
    canvas.width = Math.round(nw * dpr); canvas.height = Math.round(nh * dpr);
    // Map the fixed logical viewport onto the backing store (uniform DPR scale).
    ctx.setTransform(canvas.width / LOGICAL_W, 0, 0, canvas.height / LOGICAL_H, 0, 0);
    S.w = LOGICAL_W; S.h = LOGICAL_H; markDirty();
    if (pilotOpen && pilot) pilot.resize();
  }
  const roObserver = new ResizeObserver(resize);
  roObserver.observe(wrap);
  const eqObserver = new ResizeObserver(() => {
    if (panel === 'equations') requestAnimationFrame(() => fitEquations(inspectorBody));
    if (panel === 'graph') drawGraphPanel();
  });
  eqObserver.observe(inspectorBody);

  function drawFrame() {
    S.d = S.d || {};
    ctx.save();
    try { cfg.draw(ctx, S); }
    catch (e) {
      console.error('[draw]', cfg.id, e); ctx.restore(); ctx.save();
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#b91c1c'; ctx.font = '13px sans-serif'; ctx.fillText(`Drawing error in "${cfg.id}": ${e.message}`, 16, 24);
    }
    ctx.restore();
  }
  // PERF-01: event-driven drawing. A frame is requested only for motion
  // (animated & playing), live readouts (cfg.live) or an actual dirty flag;
  // static simulations stop their rAF loop entirely and redraw on demand.
  function wantsLoop() {
    // Only real motion keeps the loop alive. A `live` HUD is refreshed while
    // playing, but a paused or reduced-motion simulation must rest at 0 rAF.
    return !destroyed && !document.hidden && animated && S.playing;
  }
  function kick() {
    if (destroyed || raf) return;
    if (!wantsLoop() && !needsDraw) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function markDirty() { needsDraw = true; kick(); }
  function frame(now) {
    raf = 0;
    if (destroyed) return;
    const dtMs = now - last;
    const dtRaw = Math.min(0.05, Math.max(0, dtMs / 1000)); last = now;
    S.dt = dtRaw * speed;
    if (S.playing) { S.t += S.dt; needsDraw = true; }
    if (needsDraw) {
      const t0 = performance.now();
      drawFrame();
      noteRenderCost(performance.now() - t0);
      needsDraw = false;
    }
    if (cfg.live && now - lastHud > 90) { lastHud = now; recompute(); updateReadouts(); updateLegend(); }
    if (animated && S.playing && now - lastTimeHud > 100) { lastTimeHud = now; paintTime(); }
    if (wantsLoop()) {
      // Adaptive quality watches real frame pacing + draw cost; it only ever
      // changes the backing-store resolution, never S.t, S.dt or the physics.
      noteFrame(dtMs);
      raf = requestAnimationFrame(frame);
    }
  }
  const onVisibility = () => {
    if (destroyed) return;
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } return; }
    kick();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // ---------- P2 3-D pilot (lazy Three.js overlay; 2-D canvas stays underneath) ----------
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch { return false; }
  }
  function closePilot3d() {
    if (!pilotOpen) return;
    pilotOpen = false;
    if (pilotBox) pilotBox.hidden = true;
    wrap.classList.remove('pilot-3d-open');
    if (pilotBtn) {
      pilotBtn.setAttribute('aria-pressed', 'false');
      pilotBtn.textContent = '3-D pilot';
    }
    // Release the WebGL context and geometry when the overlay is closed; the
    // next open rebuilds from the still-live parameters and derived state.
    if (pilot) { try { pilot.dispose(); } catch { /* ignore */ } pilot = null; }
  }
  async function togglePilot3d() {
    if (!pilotKind || pilotBusy || destroyed) return;
    if (pilotOpen) { closePilot3d(); return; }
    pilotBusy = true;
    try {
      const mod = await import('./pilot3d.js');
      if (destroyed) return;
      if (!pilot) {
        pilot = await mod.createPilot3d(pilotKind, pilotCanvas, pilotNote, () => ({ p: P, d: S.d, t: S.t }), () => qualityProfile(), () => {
          closePilot3d();
          if (pilotBtn) pilotBtn.hidden = true;
          toast('3-D view unavailable on this device; showing the 2-D simulation');
        });
      }
      if (destroyed) { try { pilot.dispose(); } catch { /* ignore */ } pilot = null; return; }
      pilotOpen = true;
      pilotBox.hidden = false;
      wrap.classList.add('pilot-3d-open');
      if (pilotBtn) { pilotBtn.setAttribute('aria-pressed', 'true'); pilotBtn.textContent = 'Back to 2-D'; }
      pilot.resize();
    } catch (e) {
      console.warn('[pilot3d] unavailable, keeping the 2-D simulation', e);
      if (pilot) { try { pilot.dispose(); } catch { /* ignore */ } pilot = null; }
      pilotOpen = false;
      if (pilotBox) pilotBox.hidden = true;
      wrap.classList.remove('pilot-3d-open');
      if (pilotBtn) { pilotBtn.hidden = true; pilotBtn.setAttribute('aria-pressed', 'false'); pilotBtn.textContent = '3-D pilot'; }
      toast('3-D view unavailable on this device; showing the 2-D simulation');
    } finally { pilotBusy = false; }
  }
  // ---------- Stage 4 cinematic studio render (Cycles still + orbit clip)
  // Closed by default; the clip only plays while the panel is open and never
  // autoplays under prefers-reduced-motion (controls stay available).
  const cineEl = $('.cine-panel');
  if (cineEl) {
    const cineVideo = $('.cine-clip video');
    cineEl.addEventListener('toggle', () => {
      if (!cineVideo || destroyed) return;
      if (cineEl.open) { if (!prefersReducedMotion()) { const p = cineVideo.play(); if (p && p.catch) p.catch(() => {}); } }
      else { try { cineVideo.pause(); } catch { /* ignore */ } }
    });
  }
  const onQualityChange = () => {
    if (destroyed) return;
    resize();
    if (pilotOpen && pilot) pilot.render(false);
  };
  const onQualityTier = () => {
    if (destroyed) return;
    resize();
    if (pilotOpen && pilot) pilot.resize();
  };
  window.addEventListener('studio-qualitychange', onQualityChange);
  window.addEventListener('studio-qualitytier', onQualityTier);
  if (pilotBtn && pilotKind) {
    if (hasWebGL()) pilotBtn.hidden = false;
    // Keep ALL of the button's pointer events away from the 2-D orbit/drag
    // handlers on the wrap (its pointermove maps hover position onto params).
    for (const evName of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'dblclick', 'keydown', 'pointerleave']) {
      pilotBtn.addEventListener(evName, (ev) => ev.stopPropagation(), evName === 'wheel' ? { passive: true } : undefined);
    }
    pilotBtn.addEventListener('click', (ev) => { ev.stopPropagation(); togglePilot3d(); });
  }

  // ---------- init ----------
  buildControls();
  S.sync = syncControls;
  recompute();
  updateLegend();
  updateReadouts();
  resize();
  kick();

  return {
    el: host, S, P,
    setParams(obj) { Object.assign(P, obj); syncControls(); paramChanged(); markDirty(); },
    getParams() { return { ...P }; },
    redraw() { markDirty(); },
    setLevel,
    openPanel,
    closePanel,
    reset: resetSimulation,
    applyPreset(i) {
      const pr = cfg.presets?.[i]; if (!pr) return;
      if (pr.params) Object.assign(P, pr.params);
      if (pr.apply) pr.apply(S);
      syncControls(); paramChanged(); markDirty();
      updatePresetActive();
    },
    getLevel() { return level; },
    getPanel() { return panel; },
    destroy() {
      destroyed = true;
      if (pilot) { try { pilot.dispose(); } catch { /* ignore */ } pilot = null; }
      pilotOpen = false;
      const cineVid = host.querySelector('.cine-clip video');
      if (cineVid) { try { cineVid.pause(); cineVid.removeAttribute('src'); } catch { /* ignore */ } }
      cancelAnimationFrame(raf); cancelAnimationFrame(measureFrame);
      if (reel.raf) { cancelAnimationFrame(reel.raf); reel.raf = 0; }
      if (eqStripRaf) { cancelAnimationFrame(eqStripRaf); eqStripRaf = 0; }
      roObserver.disconnect(); eqObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('studio-qualitychange', onQualityChange);
      window.removeEventListener('studio-qualitytier', onQualityTier);
      document.removeEventListener('keydown', onModalKey);
      INSPECTOR_MODAL_MQ.removeEventListener('change', onInspectorMq);
      if (inspectorModal) {
        inspectorModal = false;
        inspector.removeAttribute('role');
        inspector.removeAttribute('aria-modal');
        inspector.removeAttribute('aria-labelledby');
        inspector.setAttribute('aria-label', 'Simulation details');
        setBackgroundInert(false);
      }
      clearTimeout(fsTimer);
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onFsKey);
      if (document.fullscreenElement === host) { try { document.exitFullscreen?.(); } catch { /* ignore */ } }
      if (fsFaux) host.classList.remove('is-faux-fullscreen');
      document.body.classList.remove('studio-drawer-open');
    },
  };
}
