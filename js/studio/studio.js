// ============================================================================
//  studio.js — Studio shell: library, section sidebar, search and routing.
//  Hash routes:
//    #/chapters                                    chapter selection (default entry)
//    #/gallery[?chapter=3&group=…&section=…&q=…]   simulation library
//    #/sim/<id>                                    one simulation workspace
//  Chapter 4 keeps the legacy bare #/gallery routes; other chapters always
//  carry ?chapter=N.  The physics lives in js/sims/*.js; each workspace is
//  mounted by studio-ui.js.
// ============================================================================
import { sims } from '../sims/index.js';
import { normalizeText } from './catalog.js';
import {
  CHAPTERS, CHAPTER_BY_ID, DEFAULT_CHAPTER, DEFAULT_CHAPTER_OBJ, ALL_BY_ID,
  SECTION_BY_N_ALL, SECTION_CHAPTER, galleryHashFor, defaultGalleryHash,
} from './chapters.js';
import { mountStudioSim } from './studio-ui.js';
import { ICONS, escapeHtml as esc, getQualityMode, setQualityMode, getQualityState } from '../core/ui.js';

const ICO = {
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9h11v-9"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
  chevron: '<svg class="sec-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 9 3.5 3.5L15.5 9"/></svg>',
  collapse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 7l-5 5 5 5"/><path d="M19 5v14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  search: '<svg class="search-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
};

const MOBILE_MQ = window.matchMedia('(max-width: 1100px)');
const isMobile = () => MOBILE_MQ.matches;

// ---------------------------------------------------------------------------
//  DOM references (index.html is parsed before this deferred module runs)
// ---------------------------------------------------------------------------
const $ = (sel, root = document) => root.querySelector(sel);
const els = {
  shell: $('#studioShell'),
  toolbar: $('#toolbar'),
  menuBtn: $('#menuBtn'),
  sidebar: $('#sidebar'),
  sideNav: $('#sideNav'),
  sideScrim: $('#sidebarScrim'),
  sidebarClose: $('#sidebarClose'),
  sideExpandAll: $('#sideExpandAll'),
  qualitySelect: $('#qualitySelect'),
  view: $('#view'),
  searchWrap: $('#searchWrap'),
  search: $('#simSearch'),
  searchResults: $('#searchResults'),
  homeBtn: $('#homeBtn'),
  brand: $('#brandLink'),
  chapterSelect: $('#chapterSelect'),
  sideTitle: $('#sideTitle'),
  sideFootCount: $('#sideFootCount'),
  prevSim: $('#prevSim'),
  nextSim: $('#nextSim'),
  globalFs: $('#globalFs'),
  toast: $('#toast'),
};

const state = {
  route: null,
  handle: null,
  chapterId: DEFAULT_CHAPTER,
  openByChapter: {},
  openSections: new Set(),
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  searchHits: [],
  searchIndex: -1,
  globalFsFaux: false,
  globalFsTimer: 0,
};

// ---------------------------------------------------------------------------
//  Active chapter helpers
// ---------------------------------------------------------------------------
function activeChapter() {
  return CHAPTER_BY_ID[state.chapterId] || DEFAULT_CHAPTER_OBJ;
}

// ---------------------------------------------------------------------------
//  Small helpers
// ---------------------------------------------------------------------------
function setLeader(hash, mode = 'push') {
  if (location.hash === hash) return;
  if (mode === 'replace') history.replaceState(null, '', hash);
  else location.hash = hash;
}

function galleryHash({ group = 'all', section = '', q = '' } = {}) {
  return galleryHashFor(state.chapterId, { group, section, q });
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw) return { name: 'chapters', query: new URLSearchParams() };
  const cut = raw.indexOf('?');
  const path = cut >= 0 ? raw.slice(0, cut) : raw;
  let params = new URLSearchParams(cut >= 0 ? raw.slice(cut + 1) : '');
  if (path === '' || path === 'chapters') return { name: 'chapters', query: params };
  if (path === 'gallery') return { name: 'gallery', query: params };
  if (path.startsWith('sim/')) {
    let id = path.slice(4);
    try { id = decodeURIComponent(id); } catch { /* keep raw */ }
    return { name: 'sim', id, query: params };
  }
  return { name: 'notfound', path, query: params };
}

function iconSvg(html, cls = '') {
  return `<span class="ui-ico${cls ? ' ' + cls : ''}" aria-hidden="true">${html}</span>`;
}

// ---------------------------------------------------------------------------
//  Toolbar search (catalog combobox → direct simulation launch)
// ---------------------------------------------------------------------------
function closeSearch(clear = false) {
  els.searchResults.hidden = true;
  els.searchResults.innerHTML = '';
  els.search.setAttribute('aria-expanded', 'false');
  els.search.removeAttribute('aria-activedescendant');
  state.searchHits = [];
  state.searchIndex = -1;
  if (clear) els.search.value = '';
}

function paintSearchResults(query) {
  const hits = activeChapter().search(query).slice(0, 9);
  state.searchHits = hits;
  state.searchIndex = hits.length ? 0 : -1;
  if (!hits.length) {
    els.searchResults.innerHTML = `<div class="search-empty" role="status"><strong>No simulation matches “${esc(query)}”</strong><span>Press Enter to filter the library instead.</span></div>`;
    els.searchResults.hidden = false;
    els.search.setAttribute('aria-expanded', 'true');
    els.search.removeAttribute('aria-activedescendant');
    return;
  }
  els.searchResults.innerHTML = hits.map((sim, i) => {
    const sec = SECTION_BY_N_ALL[sim.section];
    return `<div class="search-hit${i === 0 ? ' is-active' : ''}" id="search-opt-${i}" role="option" aria-selected="${i === 0}" data-search-id="${sim.id}">
      <span class="hit-sec">§${sec.n}</span>
      <span class="hit-body"><span class="hit-title">${esc(sim.title)}</span><span class="hit-tag">${esc(sim.badge || sim.type)} · ${esc(sec.title)}</span></span>
      <span class="hit-go" aria-hidden="true">↵</span>
    </div>`;
  }).join('');
  els.searchResults.hidden = false;
  els.search.setAttribute('aria-expanded', 'true');
  setSearchActive(0, false);
}

function setSearchActive(i, scroll = true) {
  if (!state.searchHits.length) return;
  const n = state.searchHits.length;
  state.searchIndex = ((i % n) + n) % n;
  const opts = [...els.searchResults.querySelectorAll('.search-hit')];
  opts.forEach((el, k) => {
    const on = k === state.searchIndex;
    el.classList.toggle('is-active', on);
    el.setAttribute('aria-selected', String(on));
    if (on) {
      els.search.setAttribute('aria-activedescendant', el.id);
      if (scroll) el.scrollIntoView({ block: 'nearest' });
    }
  });
}

function onSearchInput() {
  const q = els.search.value.trim();
  if (!q) { closeSearch(); return; }
  paintSearchResults(q);
}

function launchSearchResult(simId) {
  if (!ALL_BY_ID[simId]) return;
  closeSearch(true);
  setLeader(`#/sim/${simId}`);
  if (els.search.blur) els.search.blur();
}

function onSearchKey(ev) {
  const key = ev.key;
  if (key === 'ArrowDown') {
    ev.preventDefault();
    if (!state.searchHits.length) onSearchInput();
    else setSearchActive(state.searchIndex + 1);
  } else if (key === 'ArrowUp') {
    ev.preventDefault();
    if (state.searchHits.length) setSearchActive(state.searchIndex - 1);
  } else if (key === 'Enter') {
    ev.preventDefault();
    if (!els.search.value.trim()) return;
    if (!state.searchHits.length) onSearchInput();
    if (state.searchHits.length) {
      const sim = state.searchHits[state.searchIndex] || state.searchHits[0];
      launchSearchResult(sim.id);
    } else {
      const q = els.search.value.trim();
      closeSearch(true);
      setLeader(galleryHash({ q }));
      if (els.search.blur) els.search.blur();
    }
  } else if (key === 'Escape') {
    if (!els.searchResults.hidden) {
      ev.preventDefault();
      closeSearch();
    } else {
      els.search.blur();
    }
  }
}

// ---------------------------------------------------------------------------
//  Sidebar (active chapter's lecture sections; each expands to its simulations)
// ---------------------------------------------------------------------------
function renderSidebar() {
  const ch = activeChapter();
  els.sideNav.innerHTML = ch.sections.map((sec) => {
    const list = ch.simsInSection(sec.n);
    const listId = `sec-list-${sec.n.replace('.', '-')}`;
    const open = state.openSections.has(sec.n);
    const rows = list.map((sim) => {
      const primary = sim.section === sec.n;
      const kind = !primary ? `<span class="side-related">§${sim.section} · related</span>` : (sim.badge ? `<span class="side-tag">${esc(sim.badge)}</span>` : '');
      return `<li><a class="side-link" href="#/sim/${sim.id}" data-sim-id="${sim.id}" title="${esc(sim.title)}">
        <span class="side-link-text">${esc(sim.title)}</span>${kind}
      </a></li>`;
    }).join('');
    return `<section class="side-section" data-section="${sec.n}">
      <button type="button" class="side-section-btn" aria-expanded="${open}" aria-controls="${listId}">
        <span class="sec-n">§${sec.n}</span>
        <span class="sec-name">${esc(sec.title)}</span>
        <span class="sec-count">${list.length}</span>
        ${ICO.chevron}
      </button>
      <ul class="side-sims" id="${listId}"${open ? '' : ' hidden'}>${rows}</ul>
    </section>`;
  }).join('');
  updateSidebarExpansion();
}

function updateSidebarExpansion() {
  els.sideNav.querySelectorAll('.side-section').forEach((section) => {
    const n = section.dataset.section;
    const open = state.openSections.has(n);
    section.classList.toggle('is-open', open);
    const btn = section.querySelector('.side-section-btn');
    const list = section.querySelector('.side-sims');
    btn.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  });
  const allOpen = activeChapter().sections.every((s) => state.openSections.has(s.n));
  els.sideExpandAll.textContent = allOpen ? 'Collapse all' : 'Expand all';
  els.sideExpandAll.setAttribute('aria-expanded', String(allOpen));
}

function toggleSection(n, force) {
  if (!activeChapter().sectionByN[n]) return;
  const open = force ?? !state.openSections.has(n);
  if (open) state.openSections.add(n); else state.openSections.delete(n);
  updateSidebarExpansion();
}

function syncSidebar(route) {
  const ch = activeChapter();
  const activeId = route && route.name === 'sim' && ch.byId[route.id] ? route.id : null;
  if (activeId) {
    const meta = ch.byId[activeId];
    state.openSections.add(meta.section);
    for (const rel of meta.relatedSections || []) state.openSections.add(rel);
  }
  updateSidebarExpansion();
  let activeLink = null;
  els.sideNav.querySelectorAll('.side-link').forEach((a) => {
    const on = a.dataset.simId === activeId;
    a.classList.toggle('is-active', on);
    if (on) {
      a.setAttribute('aria-current', 'page');
      activeLink = a;
    } else a.removeAttribute('aria-current');
  });
  if (activeLink) requestAnimationFrame(() => activeLink.scrollIntoView({ block: 'nearest' }));
  updateMenuButton();
}

// ---------------------------------------------------------------------------
//  Mobile drawer and desktop collapse for the sidebar
// ---------------------------------------------------------------------------
function updateMenuButton() {
  const expanded = isMobile() ? state.mobileSidebarOpen : !state.sidebarCollapsed;
  els.menuBtn.setAttribute('aria-expanded', String(expanded));
  els.menuBtn.setAttribute('aria-label', expanded ? 'Hide simulation library' : 'Show simulation library');
  els.menuBtn.title = expanded ? 'Hide library' : 'Show library';
}

function setMobileSidebar(open) {
  state.mobileSidebarOpen = !!open;
  els.sidebar.classList.toggle('is-open', state.mobileSidebarOpen);
  els.sideScrim.hidden = !state.mobileSidebarOpen;
  document.body.classList.toggle('sidebar-open', state.mobileSidebarOpen);
  updateMenuButton();
}

function setSidebarCollapsed(collapsed, persist = true) {
  state.sidebarCollapsed = !!collapsed;
  els.shell.classList.toggle('is-collapsed', state.sidebarCollapsed);
  if (persist) {
    try { localStorage.setItem('studio-sidebar-collapsed', state.sidebarCollapsed ? '1' : '0'); } catch { /* storage unavailable */ }
  }
  // A freshly shown desktop sidebar must be able to receive focus later; no state reset.
  updateMenuButton();
}

function onMenuClick() {
  if (isMobile()) setMobileSidebar(!state.mobileSidebarOpen);
  else setSidebarCollapsed(!state.sidebarCollapsed);
}

function onSidebarCloseClick() {
  if (isMobile()) setMobileSidebar(false);
  else setSidebarCollapsed(true);
}

function onBreakpointChange() {
  if (!isMobile()) setMobileSidebar(false);
  updateMenuButton();
}

// ---------------------------------------------------------------------------
//  Global fullscreen (toolbar) with a fixed-overlay fallback
// ---------------------------------------------------------------------------
function globalFsOn() {
  return document.fullscreenElement === document.documentElement || state.globalFsFaux;
}

function setGlobalFsFaux(on) {
  state.globalFsFaux = !!on;
  clearTimeout(state.globalFsTimer);
  document.documentElement.classList.toggle('studio-faux-fs', state.globalFsFaux);
  updateGlobalFsButton();
}

function updateGlobalFsButton() {
  const on = globalFsOn();
  els.globalFs.innerHTML = `${iconSvg(on ? ICONS.shrink : ICONS.expand)}<span>${on ? 'Exit fullscreen' : 'Fullscreen'}</span>`;
  els.globalFs.setAttribute('aria-pressed', String(on));
  els.globalFs.title = on ? 'Exit fullscreen (Esc)' : 'Fullscreen';
  els.globalFs.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Fullscreen studio');
}

function toggleGlobalFs() {
  if (state.globalFsFaux) { setGlobalFsFaux(false); return; }
  if (document.fullscreenElement) {
    try { document.exitFullscreen?.(); } catch { /* ignore */ }
    return;
  }
  const root = document.documentElement;
  if (root.requestFullscreen) {
    let settled = false;
    try {
      const p = root.requestFullscreen();
      clearTimeout(state.globalFsTimer);
      state.globalFsTimer = setTimeout(() => {
        if (!settled && document.fullscreenElement !== root) setGlobalFsFaux(true);
      }, 650);
      if (p && p.then) {
        p.then(() => { settled = true; clearTimeout(state.globalFsTimer); })
          .catch(() => { settled = true; clearTimeout(state.globalFsTimer); setGlobalFsFaux(true); });
      } else settled = true;
    } catch { setGlobalFsFaux(true); }
  } else setGlobalFsFaux(true);
}

function onFullscreenChange() {
  if (document.fullscreenElement === document.documentElement && state.globalFsFaux) {
    state.globalFsFaux = false;
    document.documentElement.classList.remove('studio-faux-fs');
  }
  updateGlobalFsButton();
}

// ---------------------------------------------------------------------------
//  Gallery (card library with group, section and text filters)
// ---------------------------------------------------------------------------
function cardHtml(sim) {
  const sec = SECTION_BY_N_ALL[sim.section];
  const badge = sim.badge || sim.type;
  return `<a class="sim-card" href="#/sim/${sim.id}" data-sim-id="${sim.id}" aria-label="Open simulation: ${esc(sim.title)}. Section ${sec.n} ${esc(sec.title)}. ${esc(badge)}">
    <span class="card-thumb">
      <span class="card-thumb-fallback" aria-hidden="true">
        <span class="thumb-field"></span>
        <span class="thumb-sec">§${sec.n}</span>
      </span>
      <img src="assets/thumbs/${sim.id}.png" alt="" loading="lazy" decoding="async" width="640" height="400">
      <span class="card-open" aria-hidden="true">Open simulation ${iconSvg(ICO.arrow)}</span>
    </span>
    <span class="card-body">
      <span class="card-meta">
        <span class="card-sec">§${sec.n} · ${esc(sec.title)}</span>
        <span class="card-type${sim.badge ? ' is-badge' : ''}">${esc(badge)}</span>
      </span>
      <span class="card-title">${esc(sim.title)}</span>
      <span class="card-related" hidden></span>
      <span class="card-tagline">${esc(sim.tagline)}</span>
    </span>
  </a>`;
}

function chapterDeck(ch) {
  const lede = {
    '1': 'Vectors, fields, and the operators that connect them: twenty-four studies that turn arrow algebra, gradients, divergence, curl and the integral theorems into objects you can drag, rotate and test.',
    '2': 'From Coulomb’s inverse-square law to conductors, dielectrics and Laplace’s equation: thirty-eight studies built around the electric field and what it does in space.',
    '3': 'What happens to an electric field inside matter? Twenty studies of dipoles, polarization, bound charge and the fields that emerge when a dielectric responds.',
    '4': 'Twenty-nine studies of magnetic fields, from compass needles and current-carrying wires to the Biot–Savart law, Ampère’s law and magnetic materials.',
  }[ch.id] || 'Pick a simulation, adjust its parameters, and watch the field respond.';
  const counts = {};
  for (const sim of ch.catalog) counts[sim.type] = (counts[sim.type] || 0) + 1;
  const types = Object.keys(counts).map((t) => `${counts[t]} ${String(t).toLowerCase()}${counts[t] === 1 ? '' : 's'}`);
  return { lede, index: String(ch.id).padStart(2, '0'), volume: `Vol. ${String(ch.id).padStart(2, '0')}`, ledger: [`${ch.catalog.length} simulations`, `${ch.sections.length} sections`, ...types] };
}

function renderChapters() {
  const previews = {
    '1': ['thumbs/sim1cross.png', 'Vectors, fields and integral theorems'],
    '2': ['stage4/renders/capacitor.png', 'Electric charges, fields, potential and capacitance'],
    '3': ['stage4/renders/atom.png', 'Dipoles, polarization and dielectrics'],
    '4': ['stage4/renders/solenoid.png', 'Magnetic fields, currents and forces'],
  };
  const total = CHAPTERS.reduce((sum, ch) => sum + ch.catalog.length, 0);
  els.view.innerHTML = `<section class="chapter-library" aria-labelledby="chapterLibraryTitle">
    <header class="chapter-library-head">
      <p class="chapter-library-kicker">University of Sulaimani · College of Science · Department of Physics</p>
      <h1 id="chapterLibraryTitle">Electromagnetic Theory Lab</h1>
      <p class="chapter-library-intro">Choose a chapter and explore ${total} interactive simulations.</p>
      <div class="chapter-credits" aria-label="Academic and project credits">
        <div><span>Lecturer</span><a href="https://sites.google.com/univsul.edu.iq/taha-yasin/home" target="_blank" rel="noopener noreferrer">Mr. Taha Yasin Ahmed</a></div>
        <div><span>Website &amp; simulation developer</span><a href="https://www.linkedin.com/in/hamaynazir/" target="_blank" rel="noopener noreferrer">Mohammed Ghazali Fadhil Tahir</a></div>
      </div>
    </header>
    <div class="chapter-library-grid">${CHAPTERS.map(ch => {
      const [preview, summary] = previews[ch.id] || [`thumbs/${ch.catalog[0]?.id}.png`, ch.title];
      return `<a class="chapter-choice" href="${defaultGalleryHash(ch.id)}" data-chapter-choice="${esc(ch.id)}" aria-label="${esc(ch.name)}: ${esc(ch.title)}, ${ch.catalog.length} simulations">
        <div class="chapter-choice-art"><img src="assets/${esc(preview)}" alt="" decoding="async"></div>
        <div class="chapter-choice-body"><span class="chapter-choice-number">${esc(ch.name)}</span>
          <h2>${esc(ch.title)}</h2><p>${esc(summary)}</p>
          <span class="chapter-choice-footer"><span>${ch.catalog.length} simulations</span><span class="chapter-choice-action">Explore chapter ${iconSvg(ICO.arrow)}</span></span>
        </div></a>`;
    }).join('')}</div>
  </section>`;
}

function renderGallery(query) {
  const ch = activeChapter();
  const deck = chapterDeck(ch);
  const group = ch.groupById[query.get('group')] ? query.get('group') : 'all';
  const secRaw = query.get('section') || '';
  const section = ch.sectionByN[secRaw] ? secRaw : '';
  const q = query.get('q') || '';
  const hayById = new Map(ch.catalog.map((sim) => {
    const sec = ch.sectionByN[sim.section];
    return [sim.id, normalizeText([
      sim.title, sim.tagline, sim.badge || '', sim.type, sec.n, sec.title,
      `problem ${sim.badge || ''}`, ...(sim.keywords || []),
    ].join(' '))];
  }));

  els.view.innerHTML = `<section class="gallery-page" aria-labelledby="galleryTitle" data-chapter="${esc(ch.id)}">
    <a class="chapter-library-back" href="#/chapters">All chapters</a>
    <header class="gallery-head">
      <div class="gallery-plate" aria-hidden="true">
        <span class="plate-overline">${esc(deck.volume)}</span>
        <span class="plate-no">${esc(deck.index)}</span>
        <span class="plate-rule"></span>
        <span class="plate-caption">${esc(ch.title)}</span>
      </div>
      <div class="gallery-intro">
        <p class="eyebrow">Simulation library · ${esc(ch.name)}</p>
        <h1 id="galleryTitle">${esc(ch.heading)}</h1>
        <p class="gallery-sub">${esc(deck.lede)}</p>
        <div class="gallery-ledger" aria-label="Library at a glance">${deck.ledger.map((item) => `<span>${esc(item)}</span>`).join('')}</div>
      </div>
      <div class="gallery-search">
        ${ICO.search}
        <input id="gallerySearch" type="search" placeholder="Search this chapter…" autocomplete="off" spellcheck="false" aria-label="Filter simulation library" value="${esc(q)}">
      </div>
    </header>

    <div class="gallery-filters" aria-label="Simulation filters">
      <div class="group-tabs" role="group" aria-label="Topic group">
        ${ch.groups.map((g) => `<button type="button" class="filter-chip" data-group="${g.id}" aria-pressed="${g.id === group}">${esc(g.label)}</button>`).join('')}
      </div>
      <label class="section-filter" for="gallerySection">
        <span>Lecture section</span>
        <select id="gallerySection">
          <option value="">All sections</option>
          ${ch.sections.map((s) => `<option value="${s.n}"${s.n === section ? ' selected' : ''}>§${s.n} · ${esc(s.title)}</option>`).join('')}
        </select>
      </label>
    </div>

    <div class="gallery-status" id="galleryStatus" role="status" aria-live="polite"></div>
    <div class="card-grid" id="cardGrid">${ch.catalog.map(cardHtml).join('')}</div>
    <div class="gallery-empty" id="galleryEmpty" hidden>
      <span class="empty-ring" aria-hidden="true"></span>
      <h2>No simulations match these filters</h2>
      <p>Try a broader search or clear the topic and section filters.</p>
      <button type="button" class="btn btn-primary" data-clear-gallery>Clear filters</button>
    </div>
  </section>`;

  const grid = $('#cardGrid', els.view);
  const status = $('#galleryStatus', els.view);
  const empty = $('#galleryEmpty', els.view);
  const searchEl = $('#gallerySearch', els.view);
  const sectionEl = $('#gallerySection', els.view);
  const cards = [...grid.querySelectorAll('.sim-card')];
  const cardById = new Map(cards.map((c) => [c.dataset.simId, c]));

  const viewState = { group, section, q };

  function applyFilters(updateUrl = true) {
    const terms = normalizeText(viewState.q).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const sim of ch.catalog) {
      const card = cardById.get(sim.id);
      const sec = ch.sectionByN[sim.section];
      const okGroup = viewState.group === 'all' || sec.group === viewState.group;
      const okSection = !viewState.section || sim.section === viewState.section || (sim.relatedSections || []).includes(viewState.section);
      const relEl = card.querySelector('.card-related');
      const relSec = viewState.section && sim.section !== viewState.section && (sim.relatedSections || []).includes(viewState.section)
        ? ch.sectionByN[viewState.section] : null;
      if (relEl) {
        relEl.hidden = !relSec;
        relEl.textContent = relSec ? `Cross-listed · §${relSec.n} ${relSec.title}` : '';
      }
      let okQ = true;
      if (terms.length) {
        const hay = hayById.get(sim.id) || '';
        okQ = terms.every((t) => hay.includes(t));
      }
      const show = okGroup && okSection && okQ;
      card.hidden = !show;
      if (show) visible += 1;
    }
    const filtered = viewState.group !== 'all' || viewState.section || terms.length > 0;
    grid.hidden = visible === 0;
    empty.hidden = visible !== 0;
    status.innerHTML = `<span>Showing <b>${visible}</b> of ${ch.catalog.length} simulations${filtered ? '' : ''}</span>${filtered ? '<button type="button" class="link-btn" data-clear-gallery>Clear filters</button>' : ''}`;

    els.view.querySelectorAll('.filter-chip').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.group === viewState.group));
    });
    if (sectionEl.value !== viewState.section) sectionEl.value = viewState.section;
    if (updateUrl) setLeader(galleryHash(viewState), 'replace');
  }

  function clearFilters() {
    viewState.group = 'all'; viewState.section = ''; viewState.q = '';
    searchEl.value = '';
    sectionEl.value = '';
    applyFilters(true);
    if (searchEl.focus) searchEl.focus({ preventScroll: true });
  }

  // Delegated events scoped to this rendering of the gallery.
  els.view.querySelector('.gallery-filters').addEventListener('click', (ev) => {
    const chip = ev.target.closest('.filter-chip');
    if (!chip) return;
    viewState.group = chip.dataset.group;
    // A topic and a section from another topic would produce an empty list;
    // choosing a topic therefore releases the section constraint.
    viewState.section = '';
    sectionEl.value = '';
    applyFilters(true);
  });
  sectionEl.addEventListener('change', () => {
    viewState.section = sectionEl.value;
    if (viewState.section) viewState.group = 'all';
    applyFilters(true);
  });
  searchEl.addEventListener('input', () => {
    viewState.q = searchEl.value;
    applyFilters(true);
  });
  const viewClick = (ev) => {
    if (ev.target.closest('[data-clear-gallery]')) { ev.preventDefault(); clearFilters(); }
  };
  status.addEventListener('click', viewClick);
  empty.addEventListener('click', viewClick);

  applyFilters(false);
  if (sectionEl.value !== section) sectionEl.value = section;
}

// ---------------------------------------------------------------------------
//  Simulation workspace / not-found
// ---------------------------------------------------------------------------
function teardownSim() {
  if (state.handle) {
    try { state.handle.destroy(); } catch (e) { console.warn('[studio] teardown', e); }
    state.handle = null;
  }
  window.__studioHandle = null;
  document.body.classList.remove('studio-drawer-open');
}

function updateNavButtons(route) {
  const ch = activeChapter();
  const id = route && route.name === 'sim' && ch.byId[route.id] ? route.id : null;
  const idx = id ? ch.index[id] : -1;
  const prev = idx > 0 ? ch.catalog[idx - 1] : null;
  const next = idx >= 0 && idx < ch.catalog.length - 1 ? ch.catalog[idx + 1] : null;
  els.prevSim.disabled = !prev;
  els.nextSim.disabled = !next;
  els.prevSim.title = prev ? `Previous: ${prev.title}` : 'No previous simulation';
  els.nextSim.title = next ? `Next: ${next.title}` : 'No next simulation';
  els.prevSim.setAttribute('aria-label', prev ? `Previous simulation: ${prev.title}` : 'No previous simulation');
  els.nextSim.setAttribute('aria-label', next ? `Next simulation: ${next.title}` : 'No next simulation');
  els.prevSim.dataset.target = prev ? prev.id : '';
  els.nextSim.dataset.target = next ? next.id : '';
}

function renderSim(id) {
  const cfg = sims[id];
  const meta = ALL_BY_ID[id];
  els.view.innerHTML = '<div class="sim-host" id="simHost"></div>';
  const host = $('#simHost', els.view);
  try {
    state.handle = mountStudioSim(host, cfg, meta);
    window.__studioHandle = state.handle;
  } catch (e) {
    console.error('[studio] mount error', id, e);
    teardownSim();
    els.view.innerHTML = `<section class="notfound">
      <p class="eyebrow">Simulation error</p>
      <h1>This simulation could not start</h1>
      <p>The workspace reported: <code>${esc(e && e.message ? e.message : String(e))}</code></p>
      <a class="btn btn-primary" href="${defaultGalleryHash(state.chapterId)}">Back to library</a>
    </section>`;
  }
}

function renderNotFound(route) {
  const label = route.name === 'sim' ? 'Simulation not found' : 'Page not found';
  const which = route.name === 'sim' ? route.id : route.path;
  els.view.innerHTML = `<section class="notfound">
    <p class="eyebrow">Not in the library</p>
    <h1>${label}</h1>
    <p>${which ? `<code>${esc(which)}</code> does not match a simulation in this studio.` : 'That address does not match a page in this studio.'}</p>
    <a class="btn btn-primary" href="${defaultGalleryHash(state.chapterId)}">Back to simulation library</a>
  </section>`;
}

/** Which chapter does this route belong to? */
function resolveChapter(route) {
  if (route.name === 'sim') {
    const meta = ALL_BY_ID[route.id];
    if (meta && CHAPTER_BY_ID[meta.chapter]) return meta.chapter;
  }
  const qc = route.query ? route.query.get('chapter') : null;
  if (qc !== null && qc !== '') return CHAPTER_BY_ID[qc] ? qc : DEFAULT_CHAPTER;
  if (route.name === 'gallery') {
    const sec = route.query.get('section') || '';
    if (SECTION_CHAPTER[sec]) return SECTION_CHAPTER[sec];
    return DEFAULT_CHAPTER;
  }
  return state.chapterId || DEFAULT_CHAPTER;
}

/** Switch the active chapter: sidebar, brand link, toolbar chrome and open sections. */
function applyChapter(chapterId) {
  const ch = CHAPTER_BY_ID[chapterId] || DEFAULT_CHAPTER_OBJ;
  state.chapterId = ch.id;
  if (!state.openByChapter[ch.id]) state.openByChapter[ch.id] = new Set();
  state.openSections = state.openByChapter[ch.id];

  const galleryHref = defaultGalleryHash(ch.id);
  if (els.brand) {
    const choosing = state.route?.name === 'chapters';
    els.brand.href = choosing ? '#/chapters' : galleryHref;
    els.brand.setAttribute('aria-label', choosing ? 'Electromagnetic Theory Lab, choose a chapter' : `Electromagnetic Theory Lab - ${ch.name}: ${ch.title}, open simulation library`);
  }
  els.homeBtn.href = galleryHref;
  els.homeBtn.title = `Home · ${ch.name} library`;
  els.homeBtn.setAttribute('aria-label', `Home · ${ch.name} simulation library`);
  if (els.chapterSelect) els.chapterSelect.value = ch.id;
  if (els.sideTitle) els.sideTitle.textContent = `${ch.name} · ${ch.range}`;
  if (els.sideFootCount) els.sideFootCount.textContent = ch.footer;
  renderSidebar();
  return ch;
}

function handleRoute() {
  let route = parseHash();
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    history.replaceState(null, '', '#/chapters');
    route = { name: 'chapters', query: new URLSearchParams() };
  }
  const prevRoute = state.route;
  const prevChapterId = state.chapterId;
  state.route = route;
  document.documentElement.dataset.studioRoute = route.name;

  teardownSim();
  setMobileSidebar(false);
  closeSearch(true);

  const ch = applyChapter(resolveChapter(route));
  const brandTitle = `${ch.name}: ${ch.title}`;

  if (route.name === 'chapters') {
    renderChapters();
    document.title = 'Choose a chapter - Electromagnetic Theory Lab';
  } else if (route.name === 'gallery') {
    renderGallery(route.query);
    document.title = `${brandTitle} — Electromagnetic Theory Lab`;
  } else if (route.name === 'sim') {
    const meta = ALL_BY_ID[route.id];
    if (meta && sims[route.id]) {
      renderSim(route.id);
      document.title = `${sims[route.id].title} · ${brandTitle} — Electromagnetic Theory Lab`;
    } else {
      renderNotFound(route);
      document.title = `Simulation not found · ${brandTitle} — Electromagnetic Theory Lab`;
    }
  } else {
    renderNotFound(route);
    document.title = `Page not found · ${brandTitle} — Electromagnetic Theory Lab`;
  }

  updateNavButtons(route);
  syncSidebar(route);
  window.scrollTo(0, 0);
  window.__studioRoute = { ...route, chapter: ch.id };

  // UI-05: move keyboard focus to the new view's heading on a real route transition
  // (gallery <-> simulation, or simulation -> another simulation). Gallery filter
  // changes keep focus where it is so typing in search/filters is never hijacked.
  const changed = prevRoute && (prevRoute.name !== route.name || (route.name === 'sim' && prevRoute.id !== route.id)
    || (route.name === 'gallery' && prevRoute.name === 'gallery' && prevChapterId !== ch.id));
  if (changed) focusRouteHeading(route);
}

function focusRouteHeading(route) {
  let target = null;
  if (route.name === 'gallery') target = $('#galleryTitle', els.view);
  else if (route.name === 'sim') target = $('.sim-title', els.view);
  if (!target) target = $('h1, h2', els.view) || els.view;
  if (!target) return;
  target.setAttribute('tabindex', '-1');
  try { target.focus({ preventScroll: true }); } catch { /* focus unsupported */ }
}

// ---------------------------------------------------------------------------
//  Global event wiring
// ---------------------------------------------------------------------------
function bindEvents() {
  window.addEventListener('hashchange', handleRoute);

  // UI-01: "Skip to simulation workspace" must move focus without changing the
  // hash — href="#view" would be parsed by the hash router as an unknown route.
  const skip = $('.skip-link');
  if (skip) skip.addEventListener('click', (ev) => {
    ev.preventDefault();
    els.view.focus();
    if (els.view.scrollIntoView) els.view.scrollIntoView({ block: 'start' });
  });

  els.menuBtn.addEventListener('click', onMenuClick);
  els.sidebarClose.addEventListener('click', onSidebarCloseClick);
  els.sideScrim.addEventListener('click', () => setMobileSidebar(false));
  MOBILE_MQ.addEventListener('change', onBreakpointChange);

  els.sideNav.addEventListener('click', (ev) => {
    const secBtn = ev.target.closest('.side-section-btn');
    if (secBtn) {
      const sec = secBtn.closest('.side-section');
      toggleSection(sec.dataset.section);
      return;
    }
    const link = ev.target.closest('.side-link');
    if (link && isMobile()) setMobileSidebar(false);
  });
  els.sideExpandAll.addEventListener('click', () => {
    const sections = activeChapter().sections;
    const allOpen = sections.every((s) => state.openSections.has(s.n));
    if (allOpen) state.openSections.clear();
    else sections.forEach((s) => state.openSections.add(s.n));
    updateSidebarExpansion();
  });

  // Chapter selector: jump to the chosen chapter's gallery.
  if (els.chapterSelect) {
    els.chapterSelect.addEventListener('change', () => {
      const id = CHAPTER_BY_ID[els.chapterSelect.value] ? els.chapterSelect.value : DEFAULT_CHAPTER;
      closeSearch(true);
      setMobileSidebar(false);
      setLeader(defaultGalleryHash(id));
    });
  }

  // Toolbar search
  els.search.addEventListener('input', onSearchInput);
  els.search.addEventListener('keydown', onSearchKey);
  els.search.addEventListener('focus', () => { if (els.search.value.trim()) onSearchInput(); });
  els.searchResults.addEventListener('click', (ev) => {
    const hit = ev.target.closest('.search-hit');
    if (hit) launchSearchResult(hit.dataset.searchId);
  });
  document.addEventListener('pointerdown', (ev) => {
    if (!els.searchResults.hidden && !els.searchWrap.contains(ev.target)) closeSearch();
  });

  // Navigation buttons
  els.homeBtn.addEventListener('click', () => { closeSearch(true); setMobileSidebar(false); });
  if (els.brand) els.brand.addEventListener('click', () => { closeSearch(true); setMobileSidebar(false); });
  els.prevSim.addEventListener('click', () => {
    if (els.prevSim.dataset.target) setLeader(`#/sim/${els.prevSim.dataset.target}`);
  });
  els.nextSim.addEventListener('click', () => {
    if (els.nextSim.dataset.target) setLeader(`#/sim/${els.nextSim.dataset.target}`);
  });
  els.globalFs.addEventListener('click', toggleGlobalFs);
  document.addEventListener('fullscreenchange', onFullscreenChange);

  // "/" jumps to the simulation search unless the user is typing somewhere.
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented) return;
    if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const t = ev.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (!typing) { ev.preventDefault(); els.search.focus(); }
    } else if (ev.key === 'Escape') {
      if (state.globalFsFaux) { setGlobalFsFaux(false); return; }
      if (!els.searchResults.hidden) { closeSearch(); return; }
      if (state.mobileSidebarOpen) setMobileSidebar(false);
    }
  });

  // Thumbnail loading states (delegated: error/load do not bubble).
  els.view.addEventListener('load', (ev) => {
    if (ev.target instanceof HTMLImageElement) {
      const thumb = ev.target.closest('.card-thumb');
      if (thumb) thumb.classList.add('img-loaded');
    }
  }, true);
  els.view.addEventListener('error', (ev) => {
    if (ev.target instanceof HTMLImageElement) {
      const thumb = ev.target.closest('.card-thumb');
      if (thumb) { thumb.classList.add('img-missing'); thumb.classList.remove('img-loaded'); }
    }
  }, true);

  // Keep the sidebar and fixed overlays positioned below the (possibly wrapped) toolbar.
  const measureToolbar = () => {
    const h = Math.round(els.toolbar.getBoundingClientRect().height || 64);
    document.documentElement.style.setProperty('--tb-h', `${h}px`);
  };
  if (window.ResizeObserver) new ResizeObserver(measureToolbar).observe(els.toolbar);
  window.addEventListener('resize', measureToolbar, { passive: true });
  measureToolbar();
}

function init() {
  try { state.sidebarCollapsed = localStorage.getItem('studio-sidebar-collapsed') === '1'; } catch { state.sidebarCollapsed = false; }
  els.shell.classList.toggle('is-collapsed', state.sidebarCollapsed);
  // data-quality = the user's choice (drives CSS trims); data-quality-tier = the
  // effective adaptive tier when the choice is 'auto' (GPU-aware, see core/ui.js).
  const tierLabel = (t) => ({ low: 'Low', balanced: 'Balanced', high: 'High', cinematic: 'Cinematic' }[t] || 'High');
  const paintQuality = (mode) => {
    const m = mode || getQualityMode();
    const state = getQualityState();
    const active = m === 'auto' ? state.tier : m;
    const root = document.documentElement;
    root.dataset.quality = m;
    root.dataset.qualityTier = active;
    const autoOpt = els.qualitySelect && els.qualitySelect.querySelector('option[value="auto"]');
    if (autoOpt) autoOpt.textContent = 'Auto · ' + tierLabel(state.tier);
  };
  paintQuality();
  window.addEventListener('studio-qualitychange', (ev) => paintQuality(ev.detail));
  window.addEventListener('studio-qualitytier', () => paintQuality());
  if (els.qualitySelect) {
    els.qualitySelect.value = getQualityMode();
    els.qualitySelect.addEventListener('change', () => setQualityMode(els.qualitySelect.value));
  }
  renderSidebar();
  bindEvents();
  updateGlobalFsButton();
  handleRoute();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

// Exposed only for automated verification / debugging in the console.
// catalog / sections / groups always describe the active chapter (default Ch 4).
window.__studio = {
  state, chapters: CHAPTERS,
  get chapter() { return activeChapter(); },
  get catalog() { return activeChapter().catalog; },
  get sections() { return activeChapter().sections; },
  get groups() { return activeChapter().groups; },
  go: (hash) => { location.hash = hash; },
  get handle() { return state.handle; },
};
