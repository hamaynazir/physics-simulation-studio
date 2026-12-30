// ============================================================================
//  chapters.js — multi-chapter registry.
//  Every chapter contributes its own catalogue, sections, topic groups and
//  search index.  The studio shell renders whichever chapter is active; the
//  simulations themselves are unchanged configs registered in js/sims/index.js.
//
//  To add a future chapter N:
//    1. add js/studio/catalog-chN.js exporting SECTIONSn, GROUPSn, CATALOGn
//       (every entry carries chapter: 'N' and a section: 'N.x');
//    2. register it in CHAPTER_DEFS below;
//    3. add its simulation configs under js/sims/chN/ and register them in
//       js/sims/index.js;
//    4. add the chapter's physics engine and node tests under js/core/.
// ============================================================================
import {
  CATALOG as CATALOG4, SECTIONS as SECTIONS4, GROUPS as GROUPS4, normalizeText,
} from './catalog.js';
import { CATALOG2, SECTIONS2, GROUPS2 } from './catalog-ch2.js';
import { CATALOG3, SECTIONS3, GROUPS3 } from './catalog-ch3.js';
import { CATALOG1, SECTIONS1, GROUPS1 } from './catalog-ch1.js';

export const DEFAULT_CHAPTER = '4';

const CHAPTER_DEFS = [
  {
    id: '1', short: 'Ch 1', name: 'Chapter 1', title: 'Vector Analysis',
    navLabel: 'Ch 1 · Vector Analysis', heading: 'Explore vector analysis',
    range: '§§1.1–1.9', catalog: CATALOG1, sections: SECTIONS1, groups: GROUPS1,
  },
  {
    id: '2', short: 'Ch 2', name: 'Chapter 2', title: 'Electrostatics',
    navLabel: 'Ch 2 · Electrostatics', heading: 'Explore electrostatics',
    range: '§§2.1–2.9', catalog: CATALOG2, sections: SECTIONS2, groups: GROUPS2,
  },
  {
    id: '3', short: 'Ch 3', name: 'Chapter 3', title: 'Electric Field in Matter',
    navLabel: 'Ch 3 · Electric Field in Matter', heading: 'Explore electric fields in matter',
    range: '§§3.1–3.4', catalog: CATALOG3, sections: SECTIONS3, groups: GROUPS3,
  },
  {
    id: '4', short: 'Ch 4', name: 'Chapter 4', title: 'Magnetostatics',
    navLabel: 'Ch 4 · Magnetostatics', heading: 'Explore magnetostatics',
    range: '§§4.1–4.14', catalog: CATALOG4, sections: SECTIONS4, groups: GROUPS4,
  },
];

function buildChapter(def) {
  const ch = def.id;
  const catalog = def.catalog.map((sim) => ({ ...sim, chapter: ch }));
  const byId = Object.fromEntries(catalog.map((s) => [s.id, s]));
  const index = Object.fromEntries(catalog.map((s, i) => [s.id, i]));
  const sectionByN = Object.fromEntries(def.sections.map((s) => [s.n, s]));
  const groupById = Object.fromEntries(def.groups.map((g) => [g.id, g]));

  function simsInSection(n) {
    return catalog.filter((s) => s.section === n || (s.relatedSections || []).includes(n));
  }

  // Same ranking rules as the original Chapter 4 search, applied to this chapter.
  function search(query) {
    const q = normalizeText(query).trim();
    if (!q) return [];
    const terms = q.split(/\s+/).filter(Boolean);
    const hits = [];
    for (const sim of catalog) {
      const sec = sectionByN[sim.section];
      const hay = normalizeText([
        sim.title, sim.tagline, sim.badge || '', sim.type, `section ${sec.n} ${sec.title}`, `problem ${sim.badge || ''}`,
        ...(sim.keywords || []),
      ].join(' '));
      let score = 0;
      let ok = true;
      for (const t of terms) {
        if (!hay.includes(t)) { ok = false; break; }
        if (normalizeText(sim.title).includes(t)) score += 5;
        if (normalizeText(sim.badge || '').includes(t)) score += 4;
        if (normalizeText(sec.title).includes(t) || sec.n.includes(t)) score += 3;
        if (normalizeText(sim.tagline).includes(t)) score += 2;
        score += 1;
      }
      if (ok) hits.push({ sim, score });
    }
    return hits.sort((a, b) => b.score - a.score || index[a.sim.id] - index[b.sim.id]).map((h) => h.sim);
  }

  return {
    ...def, chapter: ch, catalog, byId, index, sectionByN, groupById,
    simsInSection, search,
    footer: `${catalog.length} simulations · ${def.sections.length} sections`,
  };
}

export const CHAPTERS = CHAPTER_DEFS.map(buildChapter);
export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));
export const DEFAULT_CHAPTER_OBJ = CHAPTER_BY_ID[DEFAULT_CHAPTER];

export const ALL_CATALOG = CHAPTERS.flatMap((c) => c.catalog);
export const ALL_BY_ID = Object.fromEntries(ALL_CATALOG.map((s) => [s.id, s]));

/** Section number → section metadata (across all chapters). */
export const SECTION_BY_N_ALL = Object.fromEntries(
  CHAPTERS.flatMap((c) => c.sections.map((s) => [s.n, { ...s, chapter: c.id }])),
);
/** Section number → owning chapter id. */
export const SECTION_CHAPTER = Object.fromEntries(
  CHAPTERS.flatMap((c) => c.sections.map((s) => [s.n, c.id])),
);

/** Gallery hash for a chapter.  Chapter 4 keeps the legacy bare #/gallery routes. */
export function galleryHashFor(chapterId, { group = 'all', section = '', q = '' } = {}) {
  const p = new URLSearchParams();
  if (chapterId !== DEFAULT_CHAPTER) p.set('chapter', chapterId);
  if (group && group !== 'all') p.set('group', group);
  if (section) p.set('section', section);
  if (q && q.trim()) p.set('q', q.trim());
  const qs = p.toString();
  return `#/gallery${qs ? '?' + qs : ''}`;
}

/** Default gallery route for a chapter id (falls back to the default chapter). */
export function defaultGalleryHash(chapterId) {
  const id = CHAPTER_BY_ID[chapterId] ? chapterId : DEFAULT_CHAPTER;
  return galleryHashFor(id);
}
