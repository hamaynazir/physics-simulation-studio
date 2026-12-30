// ============================================================================
//  ui.js — KaTeX rendering + the declarative simulation shell
//  A simulation is a plain config object { params, presets, steps, derive,
//  draw, readouts, equations, quiz, ... }. mountSim() builds the full UI.
// ============================================================================
import { fmt, texNum, clamp } from './vec.js';
import { COL } from './draw.js';

// ---------- GPU-aware adaptive display quality (Stage 4 / P4) ----------
// A user-selectable profile that only changes backing-store resolution and the
// 3-D preview renderer; the logical canvas, physics, parameters and time are
// never touched. A manual choice ('low' … 'cinematic') is a fixed ceiling.
// 'auto' starts at High on capable hardware (Balanced on low-memory/few-core
// devices) and then watches real frame intervals and draw/render cost:
//   * sustained slow frames (interval EMA > 24 ms, i.e. below ~42 fps) step
//     one tier down after 24 slow frames, with a 2.5 s cooldown;
//   * sustained headroom (>= 240 frames at vsync with < 7.5 ms of draw/render
//     work) steps one tier up, also behind the cooldown.
// Downgrade is fast and upgrade is slow, so the profile never oscillates.
const QUALITY_KEY = 'studio-quality-profile';
export const QUALITY_MODES = ['auto', 'low', 'balanced', 'high', 'cinematic'];
const QUALITY_TIERS = ['low', 'balanced', 'high', 'cinematic'];
const TIER_PROFILES = {
  low: { dprCap: 1, pilotCap: 1, antialias: false, power: 'low-power', label: 'Low' },
  balanced: { dprCap: 1.5, pilotCap: 1.5, antialias: true, power: 'low-power', label: 'Balanced' },
  high: { dprCap: 2, pilotCap: 1.75, antialias: true, power: 'high-performance', label: 'High' },
  cinematic: { dprCap: 2, pilotCap: 2, antialias: true, power: 'high-performance', label: 'Cinematic' },
};
const lowPowerDevice = () => Number(navigator.deviceMemory || 8) <= 4 || Number(navigator.hardwareConcurrency || 8) <= 4;
const ADAPT = {
  tier: 'high', intervalEma: 16.7, workEma: 0, fastCount: 0, slowCount: 0,
  lastChange: 0, changes: 0, samples: 0, downgrades: 0, upgrades: 0,
};
function resetAdaptive() {
  ADAPT.tier = lowPowerDevice() ? 'balanced' : 'high';
  ADAPT.intervalEma = 16.7; ADAPT.workEma = 0; ADAPT.fastCount = 0; ADAPT.slowCount = 0;
  ADAPT.lastChange = 0; ADAPT.changes = 0; ADAPT.samples = 0; ADAPT.downgrades = 0; ADAPT.upgrades = 0;
}
resetAdaptive();
function announceTier() {
  try {
    window.dispatchEvent(new CustomEvent('studio-qualitytier', {
      detail: { tier: ADAPT.tier, label: TIER_PROFILES[ADAPT.tier].label },
    }));
  } catch { /* non-DOM environment */ }
}
// One adaptive decision per frame/render at most; returns true when the tier moved.
function adaptStep(now, allowUpgrade) {
  if (getQualityMode() !== 'auto') return false;
  const idx = QUALITY_TIERS.indexOf(ADAPT.tier);
  const cooled = ADAPT.lastChange === 0 || now - ADAPT.lastChange > 2500;
  if (ADAPT.slowCount >= 24 && idx > 0 && cooled) {
    ADAPT.tier = QUALITY_TIERS[idx - 1];
    ADAPT.changes++; ADAPT.downgrades++; ADAPT.lastChange = now;
    ADAPT.slowCount = 0; ADAPT.fastCount = 0; ADAPT.intervalEma = 16.7;
    announceTier();
    return true;
  }
  if (allowUpgrade && ADAPT.fastCount >= 240 && ADAPT.intervalEma < 19 && ADAPT.workEma < 7.5 && idx < QUALITY_TIERS.length - 1 && cooled) {
    ADAPT.tier = QUALITY_TIERS[idx + 1];
    ADAPT.changes++; ADAPT.upgrades++; ADAPT.lastChange = now;
    ADAPT.slowCount = 0; ADAPT.fastCount = 0; ADAPT.intervalEma = 16.7;
    announceTier();
    return true;
  }
  return false;
}
/** Feed one animation-frame interval (ms) from the live simulation loop. */
export function noteFrame(dtMs) {
  if (!(dtMs > 0) || dtMs > 250) return;
  ADAPT.intervalEma += (dtMs - ADAPT.intervalEma) * (ADAPT.samples === 0 ? 1 : 0.1);
  ADAPT.samples++;
  if (ADAPT.intervalEma > 24) ADAPT.slowCount++; else ADAPT.slowCount = Math.max(0, ADAPT.slowCount - 1);
  if (ADAPT.intervalEma < 19) ADAPT.fastCount++; else ADAPT.fastCount = 0;
  adaptStep(performance.now(), true);
}
/** Feed the measured cost (ms) of one canvas/3-D draw or pilot render. */
export function noteRenderCost(ms) {
  if (!(ms >= 0) || ms > 500) return;
  ADAPT.workEma = ADAPT.workEma > 0 ? ADAPT.workEma + (ms - ADAPT.workEma) * 0.2 : ms;
  if (ms > 26) {
    ADAPT.slowCount += 2;
    adaptStep(performance.now(), false);
  }
}
/** Snapshot for the UI label, benchmarks and tests (never used by physics). */
export function getQualityState() {
  return {
    mode: getQualityMode(), tier: ADAPT.tier, intervalMs: +ADAPT.intervalEma.toFixed(2),
    workMs: +ADAPT.workEma.toFixed(2), samples: ADAPT.samples, changes: ADAPT.changes,
    downgrades: ADAPT.downgrades, upgrades: ADAPT.upgrades,
  };
}
export function getQualityMode() {
  try {
    const v = localStorage.getItem(QUALITY_KEY);
    return QUALITY_MODES.includes(v) ? v : 'auto';
  } catch { return 'auto'; }
}
// One profile drives both the 2-D backing store and the 3-D preview renderer.
// Physics, parameters, logical canvas size and timing are never touched.
export function qualityProfile(mode = getQualityMode()) {
  if (mode === 'auto') {
    const tier = ADAPT.tier;
    return { mode: 'auto', tier, ...TIER_PROFILES[tier], label: 'Auto · ' + TIER_PROFILES[tier].label };
  }
  const key = QUALITY_TIERS.includes(mode) ? mode : 'high';
  const base = mode === 'auto' ? TIER_PROFILES[ADAPT.tier] : TIER_PROFILES[key];
  return { mode, tier: key, ...base };
}
export function qualityDprCap(mode = getQualityMode()) {
  return qualityProfile(mode).dprCap;
}
export function setQualityMode(mode) {
  const m = QUALITY_MODES.includes(mode) ? mode : 'auto';
  try { localStorage.setItem(QUALITY_KEY, m); } catch { /* storage unavailable */ }
  resetAdaptive();
  window.dispatchEvent(new CustomEvent('studio-qualitychange', { detail: m }));
  announceTier();
  return m;
}

// ---------- semantic colours used inside KaTeX ----------
// KaTeX treats "#1" inside a macro body as its first argument, so hex colours are
// written without the leading "#" (KaTeX re-adds it for 6-digit hex tokens).
const hex = (c) => String(c).replace('#', '');
export const KCOL = { b: COL.b, e: COL.e, j: COL.j, v: COL.v, f: COL.f, a: COL.a, m: COL.m };

/** KaTeX macros: colour-coded vector quantities following the textbook palette. */
export const KATEX_MACROS = {
  '\\vB': `\\textcolor{${hex(KCOL.b)}}{\\mathbf{B}}`,
  '\\vP': `\\textcolor{${hex(KCOL.m)}}{\\mathbf{P}}`,
  '\\vD': `\\textcolor{${hex(KCOL.v)}}{\\mathbf{D}}`,
  '\\vE': `\\textcolor{${hex(KCOL.e)}}{\\mathbf{E}}`,
  '\\vJ': `\\textcolor{${hex(KCOL.j)}}{\\mathbf{J}}`,
  '\\vK': `\\textcolor{${hex(KCOL.j)}}{\\mathbf{K}}`,
  '\\vv': `\\textcolor{${hex(KCOL.v)}}{\\mathbf{v}}`,
  '\\vF': `\\textcolor{${hex(KCOL.f)}}{\\mathbf{F}}`,
  '\\vA': `\\textcolor{${hex(KCOL.a)}}{\\mathbf{A}}`,
  '\\va': `\\textcolor{${hex(KCOL.a)}}{\\mathbf{a}}`,
  '\\vm': `\\textcolor{${hex(KCOL.m)}}{\\mathbf{m}}`,
  '\\vI': `\\textcolor{${hex(KCOL.j)}}{\\mathbf{I}}`,
  '\\vdl': `d\\textcolor{${hex(KCOL.j)}}{\\boldsymbol{\\ell}}`,
  '\\vds': `d\\textcolor{${hex(KCOL.j)}}{\\mathbf{s}}`,
  '\\vda': `d\\textcolor{${hex(KCOL.j)}}{\\mathbf{a}}`,
  '\\vr': '\\boldsymbol{\\mathcal{r}}',
  '\\vrhat': '\\hat{\\boldsymbol{\\mathcal{r}}}',
  '\\vRp': '\\boldsymbol{\\mathcal{R}}',
  '\\vrp': "\\boldsymbol{\\mathcal{r}}'",
  '\\ax': '\\hat{\\mathbf{x}}',
  '\\ay': '\\hat{\\mathbf{y}}',
  '\\az': '\\hat{\\mathbf{z}}',
  '\\arho': '\\hat{\\boldsymbol{\\rho}}',
  '\\aphi': '\\hat{\\boldsymbol{\\phi}}',
  '\\azh': '\\hat{\\mathbf{z}}',
  '\\muo': '\\mu_0',
  '\\epso': '\\varepsilon_0',
  '\\dd': '\\mathrm{d}',
  '\\dv': '\\dfrac',
  '\\tb': '\\tfrac',
  '\\abs': '\\left|#1\\right|',
  '\\norm': '\\left\\lVert#1\\right\\rVert',
  '\\pvec': '\\mathbf{p}',
  '\\Lz': '\\mathbf{L}',
};

function freshMacros() { return { ...KATEX_MACROS }; }

/** Render a TeX string to HTML using the bundled KaTeX. Never throws. */
export function texHtml(tex, display = true) {
  const k = window.katex;
  if (!k) return `<code>${escapeHtml(tex)}</code>`;
  try {
    return k.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', macros: freshMacros(), trust: false });
  } catch (e) {
    return `<span class="eqline err">${escapeHtml(tex)}</span>`;
  }
}

/** Typeset all \(...\) and \[...\] inside an element (after HTML injection). */
export function renderMath(root) {
  const rme = window.renderMathInElement;
  if (!rme || !window.katex || !root) return;
  try {
    rme(root, {
      delimiters: [
        { left: '\\(', right: '\\)', display: false },
        { left: '\\[', right: '\\]', display: true },
      ],
      macros: freshMacros(),
      throwOnError: false,
      strict: 'ignore',
      ignoredClasses: ['no-math'],
    });
  } catch (e) { console.warn('[math]', e); }
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer = 0;
export function toast(msg, ms = 2200) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// ---------- readout helpers ----------
/** Standard readout tile: value is pre-formatted HTML. */
export const ro = (label, value, unit = '', color = '', extra = {}) => ({ label, value, unit, color, ...extra });
/** Numeric readout in SI with 3 significant digits (scientific when needed). */
export function roNum(label, x, unit = '', color = '', sig = 3) {
  return { label, value: fmt(x, sig), unit, color };
}
/** Numeric readout converted to a scaled unit: roScaled('B', B, 1e6, 'µT'). */
export function roScaled(label, x, k, unit, color = '', sig = 3) {
  return { label, value: fmt(x * k, sig), unit, color };
}

// ---------- icons ----------
const ICONS = {
  reset: '<svg viewBox="0 0 24 24"><path d="M4 4v6h6"/><path d="M4.5 15a8 8 0 1 0 1.7-8.3L4 10"/></svg>',
  expand: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  shrink: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
};

const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/**
 * Mount a declarative simulation into `host` (an element with data-sim).
 * Returns a small handle { el, setParams, getParams, redraw }.
 */
export function mountSim(host, cfg) {
  host.classList.add('sim');
  host.id = host.id || `sim-${cfg.id}`;
  const aspect = cfg.aspect ?? 1.62;
  const hasSteps = Array.isArray(cfg.steps) && cfg.steps.length > 0;
  const animated = cfg.animate !== false;

  host.innerHTML = `
    <header class="sim-head">
      <div class="sim-head-main">
        <span class="sim-kicker">${cfg.kicker ?? 'Interactive simulation'}</span>
        <h3 class="sim-title">${cfg.title}</h3>
        ${cfg.sub ? `<p class="sim-sub">${cfg.sub}</p>` : ''}
      </div>
      <div class="sim-actions">
        ${hasSteps ? `<div class="seg" role="group" aria-label="Simulation mode">
          <button type="button" data-mode="guided" aria-pressed="true">Guided</button>
          <button type="button" data-mode="explore" aria-pressed="false">Explore</button>
        </div>` : ''}
        <button type="button" class="sim-iconbtn" data-act="reset" title="Reset simulation" aria-label="Reset simulation">${ICONS.reset}</button>
        <button type="button" class="sim-iconbtn" data-act="fs" title="Fullscreen" aria-label="Toggle fullscreen">${ICONS.expand}</button>
      </div>
    </header>
    <div class="sim-body">
      <div class="sim-stage">
        <div class="sim-canvas-wrap${cfg.orbit ? ' orbit' : ''}${(cfg.draggable || cfg.onMove) ? ' draggable' : ''}" style="--aspect:${aspect}">
          <canvas role="img" aria-label="${escapeHtml(cfg.title)}"></canvas>
          ${cfg.hint ? `<span class="sim-hint">${cfg.hint}</span>` : ''}
        </div>
        <div class="sim-legend" aria-hidden="true"></div>
        <div class="sim-controls"></div>
        ${animated ? `<div class="sim-playbar">
          <button type="button" class="play-btn" data-act="play" aria-pressed="true">${ICONS.pause}<span>Pause</span></button>
          <button type="button" class="step-btn" data-act="restart">Restart</button>
          <label class="speed-ctrl">Speed <input type="range" class="ctrl-input" data-act="speed" min="0.25" max="2.5" step="0.05" value="1" aria-label="Playback speed"></label>
          <span class="speed-val mono" style="font-size:.72rem;color:var(--muted)">1.00×</span>
        </div>` : ''}
      </div>
      <aside class="sim-side">
        ${hasSteps ? `<div class="sim-panel guide-panel">
          <div class="guide-head">
            <span class="sim-panel-title" style="margin:0">Guided exploration</span>
            <div class="guide-dots" role="tablist" aria-label="Steps"></div>
          </div>
          <div class="guide-body">
            <h4 class="guide-title"></h4>
            <p class="guide-text"></p>
          </div>
          <div class="guide-nav">
            <button type="button" class="gn-btn" data-guide="prev">← Back</button>
            <span class="guide-count"></span>
            <button type="button" class="gn-btn next" data-guide="next">Next →</button>
          </div>
        </div>` : ''}
        <div class="sim-panel">
          <div class="sim-panel-title">Readouts</div>
          <div class="readouts"></div>
        </div>
      </aside>
    </div>
    <div class="sim-eqs">
      <div class="sim-panel-title">Live equations</div>
      <div class="liveeq"></div>
    </div>
    <div class="sim-foot">
      ${(cfg.presets && cfg.presets.length) ? `<div class="presets"><span class="plabel">Presets</span>${cfg.presets.map((p, i) => `<button type="button" class="chip" data-preset="${i}">${p.label}</button>`).join('')}</div>` : ''}
      ${(cfg.quiz && cfg.quiz.length) ? `<details class="quiz"><summary>Check your understanding <span class="qmeta">${cfg.quiz.length} question${cfg.quiz.length > 1 ? 's' : ''}</span></summary><div class="quiz-body"></div></details>` : ''}
    </div>`;

  const $ = (sel) => host.querySelector(sel);
  const wrap = $('.sim-canvas-wrap');
  const canvas = $('canvas');
  const ctx = canvas.getContext('2d');
  const legendEl = $('.sim-legend');
  const controlsEl = $('.sim-controls');
  const readoutsEl = $('.readouts');
  const eqEl = $('.liveeq');
  const guidePanel = $('.guide-panel');

  // ---------- state ----------
  const P = {};
  const defaults = {};
  for (const def of cfg.params ?? []) { defaults[def.key] = def.value; P[def.key] = def.value; }
  const S = {
    p: P, local: {}, t: 0, w: 300, h: 200, dt: 0, d: {},
    pointer: { x: 0, y: 0, down: false, inside: false, moved: 0 },
    orbit: cfg.orbit ? { ...cfg.orbit } : null,
    playing: animated && !prefersReducedMotion(),
  };
  let mode = hasSteps ? 'guided' : 'explore';
  let step = 0;
  let speed = 1, W = 300, H = 200, needsDraw = true, raf = 0, last = performance.now(), lastHud = 0;
  let fsFaux = false, fsTimer = 0;

  // ---------- controls ----------
  const controlRefs = [];
  function buildControls() {
    controlsEl.innerHTML = '';
    for (const def of cfg.params ?? []) {
      const id = `c-${cfg.id}-${def.key}`;
      const div = document.createElement('div');
      div.className = `ctrl ctrl-${def.type ?? 'range'}`;
      if ((def.type ?? 'range') === 'range') {
        const dec = def.dec ?? (String(def.step ?? 1).includes('.') ? String(def.step).split('.')[1].length : 0);
        const disp = def.fmt ?? ((v) => `${Number(v).toFixed(dec).replace('-', '−')}${def.unit ? ' ' + def.unit : ''}`);
        div.innerHTML = `<div class="ctrl-top"><label class="ctrl-label" for="${id}">${def.label}</label><span class="ctrl-val"></span></div>
          <input class="ctrl-input" id="${id}" type="range" min="${def.min}" max="${def.max}" step="${def.step ?? 1}" value="${P[def.key]}" aria-label="${escapeHtml(def.aria ?? def.label.replace(/<[^>]+>/g, ''))}">`;
        const input = div.querySelector('input'), val = div.querySelector('.ctrl-val');
        input.addEventListener('input', () => { P[def.key] = +input.value; val.textContent = disp(P[def.key]); paramChanged(); });
        controlRefs.push({ def, sync: () => { input.value = P[def.key]; val.textContent = disp(P[def.key]); } });
      } else if (def.type === 'toggle') {
        div.innerHTML = `<label class="ctrl-toggle"><input type="checkbox" id="${id}"><span class="ctrl-switch"></span><span class="ctrl-label">${def.label}</span></label>`;
        const input = div.querySelector('input');
        input.addEventListener('change', () => { P[def.key] = input.checked; paramChanged(); });
        controlRefs.push({ def, sync: () => { input.checked = !!P[def.key]; } });
      } else if (def.type === 'select') {
        div.innerHTML = `<div class="ctrl-top"><label class="ctrl-label" for="${id}">${def.label}</label></div>
          <select id="${id}">${def.options.map((o) => `<option value="${o.value}">${o.label}</option>`).join('')}</select>`;
        const input = div.querySelector('select');
        input.addEventListener('change', () => { P[def.key] = def.numeric ? +input.value : input.value; paramChanged(); });
        controlRefs.push({ def, sync: () => { input.value = P[def.key]; } });
      } else if (def.type === 'seg') {
        div.innerHTML = `<div class="ctrl-top"><span class="ctrl-label">${def.label}</span></div><div class="ctrl-seg" role="group" aria-label="${escapeHtml(def.aria ?? def.label.replace(/<[^>]+>/g, ''))}">${def.options.map((o) => `<button type="button" data-val="${o.value}">${o.label}</button>`).join('')}</div>`;
        const btns = [...div.querySelectorAll('button')];
        btns.forEach((b) => b.addEventListener('click', () => {
          const raw = b.dataset.val; const opt = def.options.find((o) => String(o.value) === raw);
          P[def.key] = opt ? opt.value : raw; syncControls(); paramChanged();
        }));
        controlRefs.push({ def, sync: () => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val) === String(P[def.key]))) });
      }
      controlsEl.appendChild(div);
    }
    syncControls();
  }
  function syncControls() { for (const c of controlRefs) c.sync(); }

  // ---------- readouts / equations / legend ----------
  function updateReadouts() {
    if (!cfg.readouts) return;
    let list = [];
    try { list = cfg.readouts(P, S.d, S) || []; } catch (e) { console.warn('[readouts]', cfg.id, e); list = [{ label: 'Error', value: '—' }]; }
    readoutsEl.innerHTML = list.map((r) => `<div class="ro${r.wide ? ' wide' : ''}"${r.color ? ` style="--ro:${r.color}"` : ''}><div class="ro-l">${r.label}</div><div class="ro-v">${r.value}${r.unit ? ` <small>${r.unit}</small>` : ''}</div></div>`).join('');
  }
  // Display math cannot wrap, so shrink a card's formula just enough to fit the
  // card instead of clipping it (the card still scrolls if it is extremely long).
  // Measurements must happen after KaTeX/fonts have laid out and again whenever
  // the card width changes (responsive breakpoints, fullscreen, orientation).
  function fitEquations() {
    const cards = [...eqEl.querySelectorAll('.eqline')];
    if (!cards.length) return;
    const plans = [];
    for (const card of cards) {
      const disp = card.querySelector('.katex-display');
      if (!disp) continue;
      const prev = parseFloat(disp.style.zoom) || 1;
      disp.style.zoom = '1';
      const cs = getComputedStyle(card);
      const avail = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 6;
      const katex = disp.querySelector('.katex') || disp.firstElementChild || disp;
      // scrollWidth (not getBoundingClientRect) exposes the true unwrapped formula
      // width: display KaTeX is a block whose inline-block atoms can overflow it.
      const nat = Math.max(katex.scrollWidth, disp.scrollWidth);
      let s = 1;
      if (avail > 0 && nat > avail + 1) s = Math.max(0.6, avail / nat);
      plans.push([disp, s, prev]);
    }
    for (const [disp, s] of plans) disp.style.zoom = s >= 0.999 ? '' : s.toFixed(3);
  }
  function updateEquations() {
    if (!cfg.equations) return;
    let list = [];
    try { list = cfg.equations(P, S.d) || []; } catch (e) { console.warn('[equations]', cfg.id, e); list = []; }
    eqEl.innerHTML = list.map((e) => `<div class="eqline">${e.tag ? `<span class="el-tag">${e.tag}</span>` : ''}${texHtml(e.tex, true)}</div>`).join('');
    fitEquations();
    // re-fit once the browser has settled the responsive layout and fonts
    requestAnimationFrame(() => requestAnimationFrame(fitEquations));
  }
  function updateLegend() {
    if (!cfg.legend) { legendEl.style.display = 'none'; return; }
    let list = typeof cfg.legend === 'function' ? cfg.legend(P, S.d) : cfg.legend;
    legendEl.innerHTML = (list || []).map((l) => `<span class="lg"><i class="${l.kind ?? ''}" style="${l.kind === 'dash' ? `color:${l.color}` : `background:${l.color}`}"></i>${l.label}</span>`).join('');
  }
  function recompute() {
    try { S.d = cfg.derive ? cfg.derive(P) : {}; } catch (e) { console.warn('[derive]', cfg.id, e); S.d = {}; }
  }
  function paramChanged() {
    recompute(); updateReadouts(); updateEquations(); updateLegend(); needsDraw = true;
  }

  // ---------- guide ----------
  function renderGuide() {
    if (!hasSteps) return;
    const steps = cfg.steps;
    const g = guidePanel;
    g.querySelector('.guide-dots').innerHTML = steps.map((st, i) => `<button type="button" role="tab" aria-label="Step ${i + 1}: ${escapeHtml(st.title)}" data-step="${i}" class="${i === step ? 'on' : ''}" aria-selected="${i === step}"></button>`).join('');
    const titleEl = g.querySelector('.guide-title'), textEl = g.querySelector('.guide-text');
    titleEl.textContent = `${step + 1}. ${steps[step].title}`;
    textEl.innerHTML = steps[step].text;
    renderMath(textEl);
    g.querySelector('.guide-count').textContent = `${step + 1} / ${steps.length}`;
    g.querySelector('[data-guide="prev"]').disabled = step === 0;
    g.querySelector('[data-guide="next"]').disabled = step === steps.length - 1;
  }
  function goStep(i, apply = true) {
    if (!hasSteps) return;
    step = clamp(i, 0, cfg.steps.length - 1);
    const st = cfg.steps[step];
    if (apply && st.params) { Object.assign(P, st.params); syncControls(); }
    if (apply && st.apply && !cfg.noStepApply) st.apply(S);
    renderGuide(); paramChanged(); needsDraw = true;
  }

  // ---------- quiz ----------
  function buildQuiz() {
    const body = $('.quiz-body'); if (!body || !cfg.quiz) return;
    body.innerHTML = cfg.quiz.map((q, qi) => `<div class="quiz-q" data-q="${qi}">
      <p class="qq-text">${q.q}</p>
      <div class="quiz-opts">${q.options.map((op, oi) => `<button type="button" class="quiz-opt" data-o="${oi}"><span class="qo-key">${'ABCD'[oi]}</span><span>${op}</span></button>`).join('')}</div>
      <div class="quiz-exp" hidden></div>
    </div>`).join('');
    renderMath(body);
    body.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.quiz-opt'); if (!btn) return;
      const qEl = btn.closest('.quiz-q'); if (qEl.dataset.done) return;
      qEl.dataset.done = '1';
      const qi = +qEl.dataset.q, q = cfg.quiz[qi], pick = +btn.dataset.o, ok = pick === q.answer;
      qEl.querySelectorAll('.quiz-opt').forEach((b, oi) => {
        b.disabled = true;
        if (oi === q.answer) b.classList.add('correct');
        else if (oi === pick) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      const exp = qEl.querySelector('.quiz-exp');
      exp.hidden = false; exp.className = `quiz-exp${ok ? ' ok' : ''}`;
      exp.innerHTML = `<b>${ok ? 'Correct.' : `Not quite — the answer is ${'ABCD'[q.answer]}.`}</b> ${q.explain ?? ''}`;
      renderMath(exp);
    });
  }

  // ---------- pointer / orbit ----------
  let drag = null;
  function localPoint(ev) { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  wrap.addEventListener('pointerdown', (ev) => {
    const pt = localPoint(ev);
    S.pointer.x = pt.x; S.pointer.y = pt.y; S.pointer.down = true; S.pointer.inside = true;
    try { wrap.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
    if (S.orbit) {
      drag = { x: ev.clientX, y: ev.clientY }; wrap.classList.add('dragging');
    } else if (cfg.onDown) cfg.onDown(S, pt.x, pt.y, ev);
    needsDraw = true;
  });
  wrap.addEventListener('pointermove', (ev) => {
    const pt = localPoint(ev);
    S.pointer.x = pt.x; S.pointer.y = pt.y; S.pointer.inside = true; S.pointer.moved++;
    if (S.orbit && drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY;
      S.orbit.yaw -= dx * 0.0075;
      S.orbit.pitch = clamp(S.orbit.pitch - dy * 0.0075, -1.45, 1.45);
    } else if (cfg.onMove) cfg.onMove(S, pt.x, pt.y, ev);
    if (cfg.livePointer && !S.orbit) updateReadouts();
    needsDraw = true;
  });
  const endDrag = (ev) => {
    S.pointer.down = false; wrap.classList.remove('dragging'); drag = null;
    if (!S.orbit && cfg.onUp) cfg.onUp(S, ev);
    needsDraw = true;
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);
  wrap.addEventListener('pointerleave', () => { S.pointer.inside = false; if (cfg.onLeave) cfg.onLeave(S); needsDraw = true; });
  wrap.addEventListener('wheel', (ev) => {
    if (!S.orbit) return;
    ev.preventDefault();
    S.orbit.zoom = clamp(S.orbit.zoom * Math.exp(-ev.deltaY * 0.0012), 0.45, 2.8);
    needsDraw = true;
  }, { passive: false });
  wrap.addEventListener('dblclick', () => {
    if (S.orbit) { Object.assign(S.orbit, cfg.orbit); needsDraw = true; if (cfg.onResetLocal) cfg.onResetLocal(S); }
  });

  // ---------- fullscreen ----------
  function setFsIcon() { const b = host.querySelector('[data-act="fs"]'); const on = document.fullscreenElement === host || fsFaux; b.innerHTML = on ? ICONS.shrink : ICONS.expand; b.title = on ? 'Exit fullscreen' : 'Fullscreen'; needsDraw = true; }
  function setFaux(on) { fsFaux = on; host.classList.toggle('faux-full', on); setFsIcon(); }
  function toggleFs() {
    if (document.fullscreenElement === host) { document.exitFullscreen?.(); return; }
    if (fsFaux) { setFaux(false); return; }
    if (host.requestFullscreen) {
      let settled = false;
      const p = host.requestFullscreen();
      // If the browser never answers the request (no user activation, kiosk, embedded
      // webview), fall back to a CSS fixed overlay so the control still works.
      clearTimeout(fsTimer);
      fsTimer = setTimeout(() => { if (!settled && document.fullscreenElement !== host) setFaux(true); }, 700);
      if (p && p.then) {
        p.then(() => { settled = true; clearTimeout(fsTimer); }, () => { settled = true; clearTimeout(fsTimer); if (document.fullscreenElement !== host) setFaux(true); });
      } else settled = true;
    } else { setFaux(true); }
  }
  const onFsChange = () => {
    if (document.fullscreenElement === host) { clearTimeout(fsTimer); if (fsFaux) { fsFaux = false; host.classList.remove('faux-full'); } }
    setFsIcon(); needsDraw = true;
  };
  const onFsKey = (ev) => { if (ev.key === 'Escape' && fsFaux) setFaux(false); };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('keydown', onFsKey);

  // ---------- playbar ----------
  function setPlaying(on) {
    S.playing = on;
    const b = host.querySelector('[data-act="play"]'); if (!b) return;
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = on ? `${ICONS.pause}<span>Pause</span>` : `${ICONS.play}<span>Play</span>`;
  }
  const playBtn = host.querySelector('[data-act="play"]');
  if (playBtn) {
    setPlaying(S.playing);
    playBtn.addEventListener('click', () => setPlaying(!S.playing));
    host.querySelector('[data-act="restart"]').addEventListener('click', () => { S.t = 0; if (cfg.onRestart) cfg.onRestart(S); lastHud = 0; needsDraw = true; });
    const sp = host.querySelector('[data-act="speed"]'); const spv = host.querySelector('.speed-val');
    sp.addEventListener('input', () => { speed = +sp.value; spv.textContent = `${speed.toFixed(2)}×`; });
  }

  // ---------- header actions ----------
  host.querySelectorAll('.seg [data-mode]').forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    host.querySelectorAll('.seg [data-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.mode === mode)));
    if (guidePanel) guidePanel.style.display = mode === 'guided' ? '' : 'none';
    if (mode === 'guided') goStep(step, true); else needsDraw = true;
    host.style.setProperty('--mode', mode);
  }));
  host.querySelector('[data-act="reset"]').addEventListener('click', () => {
    Object.assign(P, defaults); S.t = 0; if (cfg.onRestart) cfg.onRestart(S); S.local = {}; if (cfg.onResetLocal) cfg.onResetLocal(S);
    if (S.orbit) Object.assign(S.orbit, cfg.orbit);
    syncControls();
    if (hasSteps && mode === 'guided') goStep(0, true); else paramChanged();
    needsDraw = true; lastHud = 0; toast('Simulation reset');
  });
  host.querySelector('[data-act="fs"]').addEventListener('click', toggleFs);
  host.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const pr = cfg.presets[+b.dataset.preset];
    Object.assign(P, pr.params); syncControls(); if (pr.apply) pr.apply(S); paramChanged(); needsDraw = true;
    toast(`Preset: ${pr.label}`);
  }));
  if (guidePanel) {
    guidePanel.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-guide],[data-step]'); if (!b) return;
      if (b.dataset.step != null) goStep(+b.dataset.step, true);
      else if (b.dataset.guide === 'prev') goStep(step - 1, true);
      else if (b.dataset.guide === 'next') goStep(step + 1, true);
    });
  }

  // ---------- canvas size & loop ----------
  function resize() {
    const r = wrap.getBoundingClientRect();
    W = Math.max(40, Math.round(r.width)); H = Math.max(40, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.w = W; S.h = H; needsDraw = true;
  }
  const roObserver = new ResizeObserver(resize); roObserver.observe(wrap);
  // equation cards change width at breakpoints / in fullscreen — refit their math
  let eqFitRaf = 0;
  const eqObserver = new ResizeObserver(() => {
    cancelAnimationFrame(eqFitRaf);
    eqFitRaf = requestAnimationFrame(fitEquations);
  });
  eqObserver.observe(eqEl);

  function drawFrame() {
    S.d = S.d || {};
    ctx.save();
    try { cfg.draw(ctx, S); } catch (e) { console.error('[draw]', cfg.id, e); ctx.restore(); ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#b91c1c'; ctx.font = '13px sans-serif'; ctx.fillText(`Drawing error in "${cfg.id}": ${e.message}`, 16, 24); }
    ctx.restore();
  }
  function frame(now) {
    const dtRaw = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    S.dt = dtRaw * speed;
    if (S.playing) { S.t += S.dt; needsDraw = true; }
    if (needsDraw) { drawFrame(); needsDraw = false; }
    if (cfg.live && now - lastHud > 90) { lastHud = now; recompute(); updateReadouts(); }
    raf = requestAnimationFrame(frame);
  }

  // ---------- init ----------
  buildControls(); buildQuiz();
  S.sync = syncControls;
  if (hasSteps) { guidePanel.style.display = ''; goStep(0, true); }
  else { if (guidePanel) guidePanel.style.display = 'none'; paramChanged(); }
  resize();
  raf = requestAnimationFrame(frame);

  return {
    el: host, S, P,
    setParams(obj) { Object.assign(P, obj); syncControls(); paramChanged(); needsDraw = true; },
    getParams() { return { ...P }; },
    redraw() { needsDraw = true; },
    destroy() {
      cancelAnimationFrame(raf); roObserver.disconnect(); eqObserver.disconnect(); cancelAnimationFrame(eqFitRaf); clearTimeout(fsTimer);
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onFsKey);
      if (document.fullscreenElement === host) { try { document.exitFullscreen?.(); } catch (e) { /* ignore */ } }
      if (fsFaux) host.classList.remove('faux-full');
    },
  };
}

/** Mount every [data-sim] placeholder inside `root` using a registry { id: cfg }. */
export function mountAll(root, registry) {
  const handles = [];
  root.querySelectorAll('[data-sim]').forEach((el) => {
    const id = el.dataset.sim;
    const cfg = registry[id];
    if (!cfg) { el.innerHTML = `<div class="callout warn"><div class="co-ico">!</div><div><div class="co-title">Simulation unavailable</div><p>The simulation <code>${escapeHtml(id)}</code> could not be loaded.</p></div></div>`; return; }
    try { handles.push(mountSim(el, cfg)); } catch (e) { console.error('[sim]', id, e); el.innerHTML = `<div class="callout warn"><div class="co-ico">!</div><div><div class="co-title">Simulation failed to start</div><p>${escapeHtml(e.message)}</p></div></div>`; }
  });
  return handles;
}

export { ICONS, smooth, prefersReducedMotion };
