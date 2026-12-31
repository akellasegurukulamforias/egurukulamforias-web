import { useEffect, useState } from 'react';
import { parseDateToTimestamp, formatDisplayDate } from './dateUtils';
import { createSlug } from './urlUtils';
import { parseYouTube, realText, xfactorMedia } from './seo';

// Shared by the XFactor list page and the XFactor detail page.
// List rows come from /data/xfactor-meta.json (no Content, small and fast).
// A video's full Content is loaded on its own page from /data/xfactor/<slug>.json.

export const SERIES = [
  {
    key: 'beyond',
    match: /beyond/i,
    label: 'Beyond Your Preparation',
    short: 'Beyond Your Preparation',
    tagline: 'Mindset, courage and life skills that no syllabus teaches.',
    empty: 'New episodes in this section are coming soon.',
  },
  {
    key: 'daap',
    match: /daap|answer/i,
    label: 'DAAP',
    short: 'DAAP',
    tagline: 'Daily Answer Analysis Program: write, compare and improve your answers every day.',
    empty: 'DAAP episodes will appear here as soon as they are uploaded.',
  },
  {
    key: 'vijaya',
    match: /vijaya|patham/i,
    label: 'Vijayapatham',
    short: 'Vijayapatham',
    tagline: 'The Prelims 2027 path: plans, priorities and PYQ-based strategy.',
    empty: 'Vijayapatham episodes will appear here as soon as they are uploaded.',
  },
];

export const CHANNEL_URL = 'https://www.youtube.com/@IASForAll';

export { parseYouTube };

const pick = (o, names) => {
  for (const n of names) if (o[n] != null && String(o[n]).trim() !== '') return String(o[n]).trim();
  return '';
};

const isActive = (o) => {
  const a = o.Active ?? o.active ?? o.Is_Active;
  const t = String(a).toLowerCase();
  return !(a === false || t === 'false' || t === 'no');
};

export const plainText = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function buildRows(raw) {
  const list = (Array.isArray(raw) ? raw : [])
    .filter((r) => r && typeof r === 'object' && isActive(r))
    .map((r, i) => {
      const media = xfactorMedia(r);
      const sec = SERIES.find((s) => s.match.test(pick(r, ['Section', 'section', 'Category', 'Series', 'Type'])));
      const title = pick(r, ['Title', 'title', 'Headline']);
      const dateRaw = pick(r, ['Date', 'date']);
      return {
        i,
        video: media.video,
        image: media.image,          // banner used when there is no video
        imageFromContent: media.fromContent,
        show: media.show,
        section: sec ? sec.key : null,
        title,
        description: realText(pick(r, ['Description', 'description', 'Body', 'body', 'Details'])),
        excerpt: media.excerpt,      // shown when the Description cell is empty
        slug: pick(r, ['Slug', 'slug']),
        ts: parseDateToTimestamp(dateRaw) || 0,
        isoDate: dateRaw,
        date: formatDisplayDate(dateRaw) || '',
        num: Number((title.match(/(\d+)/) || [])[1]) || 0,
      };
    })
    .filter((r) => r.show && r.section && r.title);

  // newest date first, then higher episode number (DAAP 54 above DAAP 53), then sheet order
  list.sort((a, b) => b.ts - a.ts || b.num - a.num || a.i - b.i);

  const used = new Set();
  list.forEach((r) => {
    let slug = r.slug || createSlug(r.title) || `item-${r.i + 1}`;
    if (used.has(slug)) slug = `${slug}-${r.i + 1}`;
    used.add(slug);
    r.slug = slug;
  });
  return list;
}

let cache = null;
let inflight = null;
let legacy = null;

// JSON or null (a page that is not JSON, like the site's index.html, counts as null)
function getJson(url) {
  return fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
}

function load() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = getJson('/data/xfactor-meta.json')
      // local testing only: the dev server may not see new files until it is restarted
      .then((j) => j || getJson('/data/xfactor.json'))
      .then((j) => { legacy = Array.isArray(j) && j.some((r) => r && (r.Content || r.content)) ? j : null; cache = buildRows(j || []); return cache; });
  }
  return inflight;
}

// Returns { rows, loading }
export function useXFactorRows() {
  const [rows, setRows] = useState(cache);
  useEffect(() => {
    let alive = true;
    if (!cache) load().then((r) => { if (alive) setRows(r); });
    return () => { alive = false; };
  }, []);
  return { rows: rows || [], loading: rows === null };
}

// Full row (with Content) for one video page
export async function loadXFactorItem(slug) {
  try {
    let j = await getJson(`/data/xfactor/${encodeURIComponent(slug)}.json`);
    if (!j && legacy) {
      // local testing only: same rows from the older single file
      const match = buildRows(legacy).find((r) => r.slug === slug);
      j = match ? legacy.find((r) => createSlug(String(r.Title || r.title || '').trim()) === slug) : null;
    }
    if (!j) return null;
    const content = pick(j, ['Content', 'content', 'Full_Content', 'full_content']);
    return { content, isHtml: /<\/?[a-z][\s\S]*>/i.test(content) };
  } catch (e) {
    return null;
  }
}
