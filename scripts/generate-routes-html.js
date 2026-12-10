// scripts/generate-routes-html.js
// Automated Route-Specific Static HTML & Social Meta Generator for e-Gurukulam for IAS
// Generates pre-rendered HTML for all active Current Affairs, Resources, and static routes
// using the freshly synced build-time CMS data.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { LANDING_PAGES, LANDING_PATHS } from '../src/content/landingPages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = 'https://egurukulamforias.com';
const DEFAULT_IMAGE = 'https://egurukulamforias.com/images/og-image.png';
const DIST_DIR = path.resolve(__dirname, '../dist');
const DATA_DIR = path.resolve(__dirname, '../public/data');
const METADATA_OUT = path.resolve(__dirname, '../api/_route_metadata.json');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return String(str || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanText(str) {
  return String(str || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SITE_SUFFIX = ' | e-Gurukulam for IAS';

// Cut at a word boundary so Google shows a clean, complete-looking snippet.
function clip(text, max) {
  const t = cleanText(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.\-–]+$/, '') + '…';
}

// Titles: keep the whole thing near 60 characters, brand suffix always kept.
function buildTitle(core, suffix = SITE_SUFFIX) {
  return clip(core, 60 - suffix.length) + suffix;
}

function createSlug(text) {
  if (!text) return '';
  return String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function getDirectImageUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.includes("drive.google.com")) {
    const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1200`;
    }
  }
  return trimmed;
}

function isItemActive(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.Active === false || obj.active === false || obj.Is_Active === false || obj.is_active === false) return false;
  if (obj.Status && String(obj.Status).toLowerCase() === 'inactive') return false;
  if (obj.status && String(obj.status).toLowerCase() === 'inactive') return false;
  return true;
}


// ---------------------------------------------------------------------------
// Crawler-readable page content (SEO)
// The app is a single-page app, so the file Google downloads first is an empty shell.
// These helpers put the page heading, summary, breadcrumbs and links inside <div id="root">
// as plain HTML. React replaces it the moment the app starts, so visitors see no difference.
// Only text the page already shows (title, summary) is used. Nothing is hidden.
// ---------------------------------------------------------------------------
const SEO_START = '<!--seo:start-->';
const SEO_END = '<!--seo:end-->';

const MAIN_NAV = [
  ['Home', '/'],
  ['Programs', '/programs'],
  ['Current Affairs', '/current-affairs'],
  ['Resources', '/resources'],
  ['Test Series', '/test-series'],
  ['About', '/about'],
  ['Contact', '/contact']
];

function seoLink(name, urlPath) {
  return `<a href="${escapeAttr(urlPath)}">${escapeHtml(name)}</a>`;
}

function buildBreadcrumbLd(id, crumbs) {
  if (!crumbs || crumbs.length < 2) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: `${BASE_URL}${c.path === '/' ? '/' : c.path}`
    }))
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="${id}">${json}</script>`;
}

function buildSeoBody({ h1, paras = [], sections = [], crumbs = [], links = [], linksHeading = '' }) {
  // Visually hidden until React mounts (prevents a flash of unstyled text); content stays in the HTML for crawlers.
  const parts = ['<main data-seo-prerender="1" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">'];
  if (crumbs.length > 1) {
    parts.push('<nav aria-label="Breadcrumb"><ol>' +
      crumbs.map((c) => `<li>${seoLink(c.name, c.path)}</li>`).join('') + '</ol></nav>');
  }
  parts.push(`<h1>${escapeHtml(h1)}</h1>`);
  for (const t of paras) if (t) parts.push(`<p>${escapeHtml(t)}</p>`);
  for (const sec of sections) {
    parts.push(`<section><h2>${escapeHtml(sec.h2)}</h2>` +
      (sec.paras || []).map((t) => `<p>${escapeHtml(t)}</p>`).join('') +
      ((sec.bullets && sec.bullets.length) ? '<ul>' + sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('') + '</ul>' : '') +
      '</section>');
  }
  if (links.length) {
    parts.push(`<section>${linksHeading ? `<h2>${escapeHtml(linksHeading)}</h2>` : ''}<ul>` +
      links.map((l) => `<li>${seoLink(l.name, l.path)}</li>`).join('') + '</ul></section>');
  }
  parts.push('<nav aria-label="Main">' + MAIN_NAV.map(([n, p]) => seoLink(n, p)).join(' ') + '</nav>');
  parts.push('</main>');
  return parts.join('');
}

// Put the SEO block inside <div id="root"> (replacing an older block if there is one)
export function withSeoBody(html, bodyHtml) {
  const re = /<div id="root">(?:<!--seo:start-->[\s\S]*?<!--seo:end-->)?<\/div>/;
  if (!re.test(html)) return html;
  return html.replace(re, () => `<div id="root">${SEO_START}${bodyHtml || ''}${SEO_END}</div>`);
}

/**
 * Replaces the metadata in index.html with the route-specific metadata.
 */
export function injectRouteMetadata(baseHtml, meta) {
  const {
    title,
    description,
    canonicalUrl,
    imageUrl,
    ogType = 'website'
  } = meta;

  let html = baseHtml;

  // 1. Replace <title>
  if (/<title>.*?<\/title>/is.test(html)) {
    html = html.replace(/<title>.*?<\/title>/is, `<title>${escapeHtml(title)}</title>`);
  }

  // 2. Replace meta description
  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${escapeAttr(description)}" />`
    );
  }

  // 3. Replace or inject canonical link
  if (/<link[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<link[^>]*rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`
    );
  } else {
    html = html.replace('</head>', `  <link rel="canonical" href="${escapeAttr(canonicalUrl)}" />\n  </head>`);
  }

  // 4. Replace og:type
  if (/<meta[^>]*property=["']og:type["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*property=["']og:type["'][^>]*>/i,
      `<meta property="og:type" content="${escapeAttr(ogType)}" />`
    );
  }

  // 5. Replace og:title
  if (/<meta[^>]*property=["']og:title["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*property=["']og:title["'][^>]*>/i,
      `<meta property="og:title" content="${escapeAttr(title)}" />`
    );
  }

  // 6. Replace og:description
  if (/<meta[^>]*property=["']og:description["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*property=["']og:description["'][^>]*>/i,
      `<meta property="og:description" content="${escapeAttr(description)}" />`
    );
  }

  // 7. Replace og:url
  if (/<meta[^>]*property=["']og:url["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*property=["']og:url["'][^>]*>/i,
      `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`
    );
  }

  // 8. Replace og:image
  if (/<meta[^>]*property=["']og:image["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*property=["']og:image["'][^>]*>/i,
      `<meta property="og:image" content="${escapeAttr(imageUrl)}" />`
    );
  }

  // 9. Replace twitter:card
  if (/<meta[^>]*name=["']twitter:card["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*name=["']twitter:card["'][^>]*>/i,
      `<meta name="twitter:card" content="summary_large_image" />`
    );
  }

  // 10. Replace twitter:title
  if (/<meta[^>]*name=["']twitter:title["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*name=["']twitter:title["'][^>]*>/i,
      `<meta name="twitter:title" content="${escapeAttr(title)}" />`
    );
  }

  // 11. Replace twitter:description
  if (/<meta[^>]*name=["']twitter:description["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*name=["']twitter:description["'][^>]*>/i,
      `<meta name="twitter:description" content="${escapeAttr(description)}" />`
    );
  }

  // 12. Replace twitter:image
  if (/<meta[^>]*name=["']twitter:image["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta[^>]*name=["']twitter:image["'][^>]*>/i,
      `<meta name="twitter:image" content="${escapeAttr(imageUrl)}" />`
    );
  }

  // 13. Crawler-readable content and breadcrumb data (SEO)
  if (meta.body) html = withSeoBody(html, meta.body);
  if (meta.ld) html = html.replace('</head>', `  ${meta.ld}\n  </head>`);

  return html;
}

// Title and description for each program landing page come from src/content/landingPages.js
const LANDING_PAGE_METAS = LANDING_PATHS.map((routePath) => ({
  routePath,
  title: LANDING_PAGES[routePath].metaTitle,
  description: LANDING_PAGES[routePath].metaDescription,
  canonicalUrl: `${BASE_URL}${routePath}`,
  imageUrl: DEFAULT_IMAGE,
  ogType: 'website'
}));

const STATIC_PAGE_METAS = [
  ...LANDING_PAGE_METAS,
  {
    routePath: '/programs',
    title: "Programs: IAS Coaching and Group 1 Mentoring | e-Gurukulam",
    description: "Online IAS coaching for UPSC with personal mentoring, and mentoring for APPSC and TGPSC Group 1. See our programs and book an appointment. Call 88978 26108.",
    canonicalUrl: `${BASE_URL}/programs`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/mentorship',
    title: "Mentorship | e-Gurukulam for IAS",
    description: "Learn about Akella Raghavendra Sir's personalized UPSC mentorship philosophy, offering disciplined direction, strategic partnership, and individual guidance.",
    canonicalUrl: `${BASE_URL}/mentorship`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/current-affairs',
    title: "Current Affairs | e-Gurukulam for IAS",
    description: "Access daily UPSC current affairs, in-depth editorial analysis, and syllabus-mapped dispatches curated for Civil Services Examination preparation.",
    canonicalUrl: `${BASE_URL}/current-affairs`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/resources',
    title: "Resources | e-Gurukulam for IAS",
    description: "Explore authentic UPSC study resources, comprehensive civil services syllabus breakdowns, categorized previous year questions (PYQs), and prep notes.",
    canonicalUrl: `${BASE_URL}/resources`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/contact',
    title: "Contact | e-Gurukulam for IAS",
    description: "Connect with Akella Raghavendra's e-Gurukulam for IAS. Book a personal mentorship appointment, enquire about admissions, or visit our Hyderabad center.",
    canonicalUrl: `${BASE_URL}/contact`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/about',
    title: "Akella Raghavendra | About e-Gurukulam for IAS",
    description: "Meet Akella Raghavendra, founder and mentor of e-Gurukulam for IAS. Read his story, vision and mentoring approach for UPSC Civil Services aspirants.",
    canonicalUrl: `${BASE_URL}/about`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/test-series',
    title: "Test Series & Sadhana | e-Gurukulam for IAS",
    description: "Practice authentic UPSC Prelims and Mains test series, Ekadasa Sadhana mock examinations, and structured question papers with detailed answer reviews.",
    canonicalUrl: `${BASE_URL}/test-series`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/resources/upsc-syllabus',
    title: "UPSC CSE Syllabus Breakdown | e-Gurukulam for IAS",
    description: "Detailed UPSC Civil Services Examination syllabus breakdown covering Prelims and Mains (General Studies I–IV, Essay, and Optionals) with topic analysis.",
    canonicalUrl: `${BASE_URL}/resources/upsc-syllabus`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/resources/pyqs',
    title: "UPSC Previous Year Questions (PYQs) | e-Gurukulam for IAS",
    description: "Authentic archive of UPSC Civil Services Examination previous year question papers (PYQs) categorized by year, stage (Prelims/Mains), and subject.",
    canonicalUrl: `${BASE_URL}/resources/pyqs`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  },
  {
    routePath: '/apply',
    title: "Contact | e-Gurukulam for IAS",
    description: "Connect with Akella Raghavendra's e-Gurukulam for IAS. Book a personal mentorship appointment, enquire about admissions, or visit our Hyderabad center.",
    canonicalUrl: `${BASE_URL}/contact`,
    imageUrl: DEFAULT_IMAGE,
    ogType: 'website'
  }
];

export function generateRoutesHtml() {
  const masterHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(masterHtmlPath)) {
    throw new Error(`Master index.html not found at ${masterHtmlPath}. Run vite build first.`);
  }

  const masterHtml = fs.readFileSync(masterHtmlPath, 'utf8');

  // Load CMS metadata
  const caPath = path.join(DATA_DIR, 'ca-meta.json');
  const resPath = path.join(DATA_DIR, 'resources-meta.json');

  const currentAffairs = fs.existsSync(caPath) ? JSON.parse(fs.readFileSync(caPath, 'utf8')) : [];
  const resources = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, 'utf8')) : [];

  const routesToGenerate = [];
  const metadataMap = {};
  const caList = [];
  const resList = [];

  // 1. Process Static Pages
  for (const page of STATIC_PAGE_METAS) {
    routesToGenerate.push(page);
    metadataMap[page.routePath] = page;
  }

  // 2. Process Current Affairs
  const activeAffairs = currentAffairs.filter(isItemActive);
  for (const art of activeAffairs) {
    const title = cleanText(art.Title || art.title);
    const rawSlug = art.slug || art.Slug || createSlug(title);
    if (!rawSlug) continue;
    const slug = createSlug(rawSlug);
    const pageTitle = buildTitle(title);

    let rawSummary = cleanText(art.Short_Summary || art.short_summary || art.Summary || art.summary || art.Description || art.description);
    if (!rawSummary) {
      const contentStr = String(art.Full_Content || art.full_content || art.Article_HTML || art.Content || '');
      const cleanBody = contentStr.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
      rawSummary = cleanBody ? `${cleanBody}...` : `${title} - Daily UPSC Current Affairs and editorial analysis by e-Gurukulam for IAS.`;
    }
    const description = clip(rawSummary, 155);

    const rawBanner = art.Banner_Image || art.banner_image || art.Banner || art.banner || art.Image || art.image;
    const directBanner = getDirectImageUrl(rawBanner);
    const imageUrl = directBanner 
      ? (directBanner.startsWith('http') ? directBanner : `${BASE_URL}${directBanner}`)
      : DEFAULT_IMAGE;

    const routePath = `/current-affairs/${slug}`;
    const canonicalUrl = `${BASE_URL}/current-affairs/${slug}`;

    const metaObj = {
      routePath,
      canonicalUrl,
      title: pageTitle,
      description,
      imageUrl,
      ogType: 'article'
    };

    routesToGenerate.push(metaObj);
    metadataMap[routePath] = metaObj;
    caList.push({ metaObj, fullTitle: title, summary: rawSummary });
  }

  // 3. Process Resources
  const activeResources = resources.filter(isItemActive);
  for (const resItem of activeResources) {
    const title = cleanText(resItem.Title || resItem.title);
    const rawSlug = resItem.slug || resItem.Slug || createSlug(title);
    if (!rawSlug) continue;
    const slug = createSlug(rawSlug);

    const isPYQ = 
      /previous\s*year\s*questions?|pyqs?|past\s*years?\s*papers?|question\s*paper/i.test(title) || 
      /previous\s*year\s*questions?|pyqs?|past\s*years?\s*papers?|question\s*paper/i.test(resItem.Category || resItem.category || '') || 
      /previous\s*year\s*questions?|pyqs?|past\s*years?\s*papers?|question\s*paper/i.test(resItem.Subcategory || resItem.subcategory || '');

    const isSyllabus = 
      /syllabus/i.test(title) || 
      /syllabus/i.test(resItem.Category || resItem.category || '') || 
      /syllabus/i.test(resItem.Subcategory || resItem.subcategory || '');

    let pageTitle = '';
    let canonicalPath = '';
    let defaultDesc = '';

    if (isPYQ) {
      let year = '';
      if (resItem.Year || resItem.year) {
        const yr = String(resItem.Year || resItem.year).trim();
        if (/^\d{4}$/.test(yr)) year = yr;
      }
      if (!year) {
        const titleMatch = title.match(/\b(19\d{2}|20\d{2})\b/);
        if (titleMatch) year = titleMatch[1];
      }
      if (!year) {
        const catMatch = String(resItem.Category || resItem.category || '').match(/\b(19\d{2}|20\d{2})\b/);
        if (catMatch) year = catMatch[1];
      }
      if (!year) {
        const dateMatch = String(resItem.Date || resItem.date || '').match(/\b(19\d{2}|20\d{2})\b/);
        if (dateMatch) year = dateMatch[1];
      }

      const combined = `${title} ${resItem.Category || ''} ${resItem.Subcategory || ''} ${resItem.Tags || ''}`;
      let stage = 'mains';
      if (/prelims|preliminary/i.test(combined) || /csat/i.test(combined)) {
        stage = 'prelims';
      }

      let paperName = title
        .replace(/previous\s*year\s*question\s*papers?/gi, '')
        .replace(/upsc\s*cse|upsc|civil\s*services/gi, '')
        .replace(/\b(19\d{2}|20\d{2})\b/g, '')
        .replace(/\b(prelims?|preliminary|mains?)\b/gi, '')
        .replace(/[()\[\]]/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/^[\s–-]+|[\s–-]+$/g, '')
        .trim();
      if (!paperName) paperName = 'Question Paper';

      const stageLabel = stage === 'prelims' ? 'Prelims' : 'Mains';
      const yearLabel = year || 'UPSC';
      pageTitle = buildTitle(`${paperName} ${yearLabel} - UPSC ${stageLabel} PYQ`);
      
      canonicalPath = year 
        ? `/resources/pyqs/${year}/${stage}/${slug}`
        : `/resources/pyqs/${stage}/${slug}`;

      defaultDesc = `Authentic UPSC Civil Services Examination ${paperName} (${yearLabel}) question paper with structured model answers, evaluation rubrics, and answer keys.`;
    } else if (isSyllabus) {
      pageTitle = buildTitle(`${title} - UPSC Syllabus`);
      canonicalPath = `/resources/upsc-syllabus/${slug}`;
      defaultDesc = `Detailed UPSC Civil Services Examination syllabus breakdown and comprehensive topic analysis for ${title}.`;
    } else {
      pageTitle = buildTitle(title);
      canonicalPath = `/resources/${slug}`;
      defaultDesc = `${title} - In-depth study resource and analytical notes by e-Gurukulam for IAS.`;
    }

    let rawSummary = cleanText(resItem.Short_Summary || resItem.short_summary || resItem.Summary || resItem.summary || resItem.Description || resItem.description);
    if (!rawSummary) {
      rawSummary = defaultDesc;
    }
    const description = clip(rawSummary, 155);

    const rawBanner = resItem.Banner_Image || resItem.banner_image || resItem.Banner || resItem.banner || resItem.Image || resItem.image;
    const directBanner = getDirectImageUrl(rawBanner);
    const imageUrl = directBanner 
      ? (directBanner.startsWith('http') ? directBanner : `${BASE_URL}${directBanner}`)
      : DEFAULT_IMAGE;

    const canonicalUrl = `${BASE_URL}${canonicalPath}`;

    const metaObj = {
      routePath: canonicalPath,
      canonicalUrl,
      title: pageTitle,
      description,
      imageUrl,
      ogType: 'article',
      aliases: isPYQ ? [
        `/resources/pyqs/${slug}`,
        `/resources/${slug}`
      ] : []
    };

    routesToGenerate.push(metaObj);
    metadataMap[canonicalPath] = metaObj;
    resList.push({ metaObj, fullTitle: title, summary: rawSummary, isPYQ, canonicalPath });
    if (metaObj.aliases) {
      for (const alias of metaObj.aliases) {
        metadataMap[alias] = metaObj;
      }
    }
  }


  // 3b. Crawler-readable content, breadcrumbs and links for every page (SEO)
  const HOME = { name: 'Home', path: '/' };
  const CA_CRUMB = { name: 'Current Affairs', path: '/current-affairs' };
  const RES_CRUMB = { name: 'Resources', path: '/resources' };
  const PYQ_CRUMB = { name: 'Previous Year Questions', path: '/resources/pyqs' };
  const stripSuffix = (t) => String(t || '').replace(/\s*\|\s*e-Gurukulam( for IAS)?\s*$/i, '');
  const neighbours = (list, i, n) => {
    const out = [];
    for (let k = 1; out.length < n && k < list.length; k++) {
      const a = list[(i + k) % list.length];
      if (a && !out.includes(a)) out.push(a);
    }
    return out;
  };

  // Current affairs articles
  const caLinks = caList.map((it) => ({ name: it.fullTitle, path: it.metaObj.routePath }));
  caList.forEach((it, i) => {
    const m = it.metaObj;
    const crumbs = [HOME, CA_CRUMB, { name: it.fullTitle, path: m.routePath }];
    m.body = buildSeoBody({
      h1: it.fullTitle,
      paras: [it.summary],
      crumbs,
      links: neighbours(caLinks, i, 6),
      linksHeading: 'More current affairs'
    });
    m.ld = buildBreadcrumbLd('ca-breadcrumbs-jsonld', crumbs);
  });

  // PYQ hierarchy: group leaf papers by year and stage
  const pyqTree = {};
  const pyqLeafRe = /^\/resources\/pyqs\/(\d{4})\/(mains|prelims)\/(.+)$/;
  for (const it of resList) {
    const mm = it.canonicalPath.match(pyqLeafRe);
    if (!mm) continue;
    const [, y, st, leafSlug] = mm;
    pyqTree[y] = pyqTree[y] || {};
    pyqTree[y][st] = pyqTree[y][st] || [];
    pyqTree[y][st].push({ name: it.fullTitle, path: it.canonicalPath, slug: leafSlug });
  }
  const years = Object.keys(pyqTree).sort((a, b) => b.localeCompare(a));

  // Resource detail pages
  const resLinks = resList.filter((it) => !it.isPYQ).map((it) => ({ name: it.fullTitle, path: it.canonicalPath }));
  resList.forEach((it, i) => {
    const m = it.metaObj;
    const mm = it.canonicalPath.match(pyqLeafRe);
    let crumbs;
    let links;
    if (mm) {
      const [, y, st] = mm;
      crumbs = [HOME, RES_CRUMB, PYQ_CRUMB, { name: y, path: `/resources/pyqs/${y}` }, { name: st === 'prelims' ? 'Prelims' : 'Mains', path: `/resources/pyqs/${y}/${st}` }, { name: it.fullTitle, path: it.canonicalPath }];
      links = pyqTree[y][st].filter((x) => x.path !== it.canonicalPath).slice(0, 10).map((x) => ({ name: x.name, path: x.path }));
      links.unshift({ name: `All ${st === 'prelims' ? 'Prelims' : 'Mains'} papers of ${y}`, path: `/resources/pyqs/${y}/${st}` });
    } else {
      crumbs = [HOME, RES_CRUMB, { name: it.fullTitle, path: it.canonicalPath }];
      const idx = resLinks.findIndex((x) => x.path === it.canonicalPath);
      links = neighbours(resLinks, idx < 0 ? 0 : idx, 6);
    }
    m.body = buildSeoBody({ h1: it.fullTitle, paras: [it.summary], crumbs, links, linksHeading: 'More resources' });
    m.ld = buildBreadcrumbLd('resource-breadcrumbs-jsonld', crumbs);
  });

  // PYQ level pages (year, stage, general studies). They have their own address but no own entry yet.
  const addLevelPage = (routePath, title, description, h1, links, crumbs) => {
    if (metadataMap[routePath]) return;
    const metaObj = {
      routePath,
      canonicalUrl: `${BASE_URL}${routePath}`,
      title: buildTitle(title),
      description,
      imageUrl: DEFAULT_IMAGE,
      ogType: 'website'
    };
    metaObj.body = buildSeoBody({ h1, paras: [description], crumbs, links, linksHeading: 'Question papers' });
    metaObj.ld = buildBreadcrumbLd('seo-breadcrumbs-jsonld', crumbs);
    routesToGenerate.push(metaObj);
    metadataMap[routePath] = metaObj;
  };
  for (const y of years) {
    const yPath = `/resources/pyqs/${y}`;
    const yCrumbs = [HOME, RES_CRUMB, PYQ_CRUMB, { name: y, path: yPath }];
    const stages = Object.keys(pyqTree[y]).sort();
    const yearLinks = [];
    for (const st of stages) {
      const label = st === 'prelims' ? 'Prelims' : 'Mains';
      yearLinks.push({ name: `UPSC ${label} ${y}`, path: `${yPath}/${st}` });
    }
    for (const st of stages) yearLinks.push(...pyqTree[y][st].map((x) => ({ name: x.name, path: x.path })));
    addLevelPage(yPath, `UPSC Previous Year Questions ${y}`,
      `UPSC Civil Services Examination ${y} question papers, grouped by stage and paper, with a link to each paper.`,
      `UPSC Previous Year Questions ${y}`, yearLinks, yCrumbs);
    for (const st of stages) {
      const label = st === 'prelims' ? 'Prelims' : 'Mains';
      const sPath = `${yPath}/${st}`;
      const sCrumbs = [...yCrumbs, { name: label, path: sPath }];
      addLevelPage(sPath, `UPSC ${label} ${y} Question Papers`,
        `UPSC ${label} ${y} previous year question papers, listed paper by paper.`,
        `UPSC ${label} ${y} Question Papers`,
        pyqTree[y][st].map((x) => ({ name: x.name, path: x.path })), sCrumbs);
      if (st === 'mains') {
        const gs = pyqTree[y][st].filter((x) => /^general-studies/.test(x.slug));
        if (gs.length) {
          addLevelPage(`${sPath}/general-studies`, `UPSC Mains ${y} General Studies Papers`,
            `UPSC Mains ${y} General Studies question papers, listed paper by paper.`,
            `UPSC Mains ${y} General Studies Papers`,
            gs.map((x) => ({ name: x.name, path: x.path })), [...sCrumbs, { name: 'General Studies', path: `${sPath}/general-studies` }]);
        }
      }
    }
  }

  // Main pages (static) use the text that is already in the app
  const programLinks = LANDING_PATHS.map((rp) => ({ name: LANDING_PAGES[rp].h1, path: rp }));
  for (const page of STATIC_PAGE_METAS) {
    const rp = page.routePath;
    if (rp === '/apply') continue; // its canonical is /contact
    const land = LANDING_PAGES[rp];
    const h1 = land ? land.h1 : stripSuffix(page.title);
    const crumbs = rp.startsWith('/resources/') ? [HOME, RES_CRUMB, { name: h1, path: rp }] : [HOME, { name: h1, path: rp }];
    let links = [];
    let linksHeading = '';
    if (rp === '/current-affairs') { links = caLinks; linksHeading = 'Current affairs'; }
    else if (rp === '/resources') {
      links = [{ name: 'Previous Year Questions', path: '/resources/pyqs' }, ...resLinks];
      linksHeading = 'Study resources';
    } else if (rp === '/resources/pyqs') {
      links = years.map((y) => ({ name: `UPSC Previous Year Questions ${y}`, path: `/resources/pyqs/${y}` }));
      linksHeading = 'Question papers by year';
    } else if (rp === '/programs') { links = programLinks; linksHeading = 'Our programs'; }
    page.body = buildSeoBody({
      h1,
      paras: land ? land.intro : [page.description],
      sections: land ? land.sections.map((sec) => ({ h2: sec.h2, paras: sec.paras || [], bullets: sec.bullets || [] })) : [],
      crumbs,
      links,
      linksHeading
    });
    page.ld = buildBreadcrumbLd('seo-breadcrumbs-jsonld', crumbs);
  }

  // Home page body. Stored separately: the home page file is the master template.
  const homeDescMatch = masterHtml.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  const homeBody = buildSeoBody({
    h1: "Akella Raghavendra's e-Gurukulam for IAS",
    paras: [homeDescMatch ? homeDescMatch[1] : ''],
    links: [...programLinks, ...caLinks.slice(0, 12)],
    linksHeading: 'Programs and latest current affairs'
  });
  metadataMap.__home__ = { body: homeBody };

  // 4. Generate Physical HTML files in dist/
  let fileCount = 0;
  for (const r of routesToGenerate) {
    const routeHtml = injectRouteMetadata(masterHtml, r);

    // Primary route
    const pathsToWrite = [r.routePath, ...(r.aliases || [])];
    for (const p of pathsToWrite) {
      const cleanP = p.replace(/^\/+/, '');
      const dirPath = path.join(DIST_DIR, cleanP);
      const indexPath = path.join(dirPath, 'index.html');
      const flatHtmlPath = path.join(DIST_DIR, `${cleanP}.html`);

      fs.mkdirSync(dirPath, { recursive: true });
      fs.writeFileSync(indexPath, routeHtml, 'utf8');
      fs.writeFileSync(flatHtmlPath, routeHtml, 'utf8');
      fileCount += 2;
    }
  }

  // Home page: add the crawler-readable block to the master file (the edge function clears it on other routes)
  fs.writeFileSync(masterHtmlPath, withSeoBody(masterHtml, homeBody), 'utf8');

  // Write metadata lookup for edge template fallback
  fs.mkdirSync(path.dirname(METADATA_OUT), { recursive: true });
  fs.writeFileSync(METADATA_OUT, JSON.stringify(metadataMap, null, 2), 'utf8');

  console.log(`[generate-routes-html] Generated static route HTML for ${routesToGenerate.length} routes (${fileCount} files written).`);
  console.log(`[generate-routes-html] Current Affairs routes: ${activeAffairs.length}`);
  console.log(`[generate-routes-html] Resources routes: ${activeResources.length}`);
  console.log(`[generate-routes-html] Static routes: ${STATIC_PAGE_METAS.length}`);

  return {
    totalRoutes: routesToGenerate.length,
    caCount: activeAffairs.length,
    resCount: activeResources.length,
    staticCount: STATIC_PAGE_METAS.length,
    fileCount
  };
}

// Auto-run if executed directly via CLI
const isDirectExecution = process.argv[1] && (
  process.argv[1].endsWith('generate-routes-html.js') || 
  process.argv[1].endsWith('generate-routes-html')
);

if (isDirectExecution) {
  try {
    generateRoutesHtml();
  } catch (err) {
    console.error('[generate-routes-html] Critical error generating route HTML:', err);
    process.exit(1);
  }
}
