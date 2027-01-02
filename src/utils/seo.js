// One place for page titles, descriptions, breadcrumbs and video data (SEO).
// Used by the website (React) AND by the build scripts, so Google's copy and the visitor's page always match.
// Plain JavaScript only: no React and no browser code here, because Node scripts import it too.

export const SITE = 'https://egurukulamforias.com';
export const DEFAULT_IMAGE = `${SITE}/images/og-image.png`;
export const ROBOTS_INDEX = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const BRAND_LONG = ' | e-Gurukulam for IAS';
const BRAND_SHORT = ' | e-Gurukulam';

const oneLine = (t) => String(t || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Cut at a word boundary
export function clip(text, max) {
  const t = oneLine(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.\-–—]+$/, '') + '…';
}

export const metaDescription = (text) => clip(text, 155);

// Titles: keep the real headline whole whenever possible. The brand is added only when it fits
// (Google shows the site name above every result anyway).
export function fitTitle(core) {
  const t = oneLine(core);
  if ((t + BRAND_LONG).length <= 60) return t + BRAND_LONG;
  if ((t + BRAND_SHORT).length <= 64) return t + BRAND_SHORT;
  if (t.length <= 72) return t;
  // Very long headline: stop at a natural break (colon, dash, question mark) if the first part says enough
  const m = t.slice(0, 70).match(/^(.{28,}?)(?:\?|:|\s[—–-]\s)(?!.*(?:\?|:|\s[—–-]\s))/);
  if (m) {
    const head = m[1] + (t[m[1].length] === '?' ? '?' : '');
    return (head + BRAND_LONG).length <= 60 ? head + BRAND_LONG : head + BRAND_SHORT;
  }
  return clip(t, 68);
}

// ---------- Question papers and syllabus ----------
const stageLabel = (s) => (/prelim/i.test(String(s || '')) ? 'Prelims' : 'Mains');
const STREAMS = { 'general-studies': 'General Studies', gs: 'General Studies', csat: 'CSAT', essay: 'Essay', optional: 'Optional' };

export function pyqPaperName(title) {
  const t = oneLine(title)
    .replace(/previous\s*year\s*question\s*papers?/gi, ' ')
    .replace(/upsc\s*cse|upsc|civil\s*services/gi, ' ')
    .replace(/\b(19\d{2}|20\d{2})\b/g, ' ')
    .replace(/\b(prelims?|preliminary|mains?)\b/gi, ' ')
    .replace(/[()[\]]/g, ' ')
    .replace(/paper\s*[-–]\s*(\d|I{1,3}|IV)\b/gi, 'Paper $1')
    .replace(/\s+/g, ' ')
    .replace(/^[\s–-]+|[\s–-]+$/g, '');
  if (!t) return 'Question Paper';
  return /^essay\s*paper$/i.test(t) ? 'Essay' : t;
}

export function pyqSeo({ title, year, stage }) {
  const paper = pyqPaperName(title);
  const y = year && year !== 'General' ? `${year} ` : '';
  const st = stageLabel(stage);
  const short = paper.replace(/^general\s*studies\s*/i, 'GS ');
  const full = `UPSC ${st} ${y}${paper}`;
  return {
    paper,
    title: fitTitle(/question paper$/i.test(short) ? `UPSC ${st} ${y}${short}` : `UPSC ${st} ${y}${short} Question Paper`),
    description: metaDescription(`${full} question paper. Read every question with its marks and word limit, and compare it with papers of other years.`),
  };
}

export function pyqLevelSeo({ year, stage, stream }) {
  const st = stage ? stageLabel(stage) : '';
  const sm = stream ? STREAMS[String(stream).toLowerCase()] || '' : '';
  if (!year) {
    return { title: fitTitle(st ? `UPSC ${st} Previous Year Questions` : 'UPSC Previous Year Questions (PYQs)'), h1: 'UPSC Previous Year Questions', description: STATIC_SEO['/resources/pyqs'].description };
  }
  if (!st) {
    return {
      title: fitTitle(`UPSC ${year} Question Papers (PYQs)`),
      h1: `UPSC Previous Year Questions ${year}`,
      description: `UPSC Civil Services Examination ${year} previous year question papers, grouped by stage and paper. Open any paper to read all its questions.`,
    };
  }
  const name = `UPSC ${st} ${year}${sm ? ` ${sm}` : ''} Question Papers`;
  return { title: fitTitle(name), h1: name, description: `${name} for the Civil Services Examination, listed paper by paper. Open a paper to read every question with its marks.` };
}

export function syllabusName(title) {
  const t = oneLine(title);
  const m = t.match(/\(+([^()]+)\)\s*$/);
  const subject = m && !/^cse$/i.test(m[1].trim()) ? m[1].trim().replace(/\bPISR\b/g, 'PSIR') : '';
  if (!subject) return /civil services/i.test(t) ? 'UPSC Civil Services (CSE) Syllabus' : t;
  if (/^(gs|general|prelims|mains|essay|csat)/i.test(subject)) return `UPSC ${subject} Syllabus`;
  if (/optional/i.test(subject)) return `UPSC ${subject} Syllabus`;
  return `UPSC ${/^telugu$/i.test(subject) ? 'Telugu Literature' : subject} Optional Syllabus`;
}

export const syllabusSeo = ({ title, summary }) => ({
  title: fitTitle(syllabusName(title)),
  description: metaDescription(summary || `${syllabusName(title)}: topics and papers explained for the Civil Services Examination.`),
});

// ---------- Main pages ----------
export const STATIC_SEO = {
  '/': {
    title: 'IAS Online Coaching & Mentoring | e-Gurukulam for IAS',
    description: 'Online IAS coaching for UPSC with personal mentoring, current affairs and regular tests by Akella Raghavendra Sir. Call 88978 26108 to book an appointment.',
    crumb: 'Home',
  },
  '/programs': {
    title: 'Programs: IAS Coaching and Group 1 Mentoring | e-Gurukulam',
    description: 'Online IAS coaching for UPSC with personal mentoring, and mentoring for APPSC and TGPSC Group 1. See our programs and book an appointment: 88978 26108.',
    crumb: 'Programs',
  },
  '/current-affairs': {
    title: 'Daily Current Affairs for UPSC & APPSC | e-Gurukulam',
    description: 'Current affairs for UPSC and APPSC, explained in simple points and linked to the GS papers, with summaries and notes from e-Gurukulam for IAS.',
    crumb: 'Current Affairs',
  },
  '/resources': {
    title: 'Free UPSC Resources: Syllabus, PYQs & Notes | e-Gurukulam',
    description: 'Free UPSC resources from e-Gurukulam for IAS: Civil Services syllabus for GS and optional subjects, and Mains previous year question papers by year.',
    crumb: 'Resources',
  },
  '/resources/upsc-syllabus': {
    title: 'UPSC CSE Syllabus: GS & Optionals | e-Gurukulam for IAS',
    description: 'UPSC Civil Services Examination syllabus for General Studies and optional subjects such as Geography, History, Sociology, PSIR and Anthropology.',
    crumb: 'UPSC Syllabus',
  },
  '/resources/pyqs': {
    title: 'UPSC Previous Year Questions (PYQs) | e-Gurukulam',
    description: 'UPSC Civil Services Examination previous year question papers arranged by year and paper: General Studies Papers 1 to 4 and Essay. Free to read.',
    crumb: 'Previous Year Questions',
  },
  '/xfactor': {
    title: 'XFactor UPSC Videos: Mindset, DAAP, Prelims | e-Gurukulam',
    description: 'Watch XFactor videos by Akella Raghavendra Sir: Beyond Your Preparation, DAAP (Daily Answer Analysis Program) and Vijayapatham for UPSC Prelims 2027.',
    crumb: 'XFactor',
  },
  '/xfactor/all': {
    title: 'All XFactor Episodes: UPSC Videos & Notes | e-Gurukulam',
    description: 'Search every XFactor episode by Akella Raghavendra Sir: mindset videos, DAAP answer analysis and Vijayapatham PYQ videos and notes for UPSC.',
    crumb: 'All Episodes',
  },
  '/test-series': {
    title: 'UPSC Test Series: Prelims & Mains | e-Gurukulam for IAS',
    description: 'Practise for UPSC Prelims and Mains with the e-Gurukulam for IAS test series. Find out where you stand and track your preparation with regular tests.',
    crumb: 'Test Series',
  },
  '/about': {
    title: 'Akella Raghavendra | About e-Gurukulam for IAS',
    description: 'Meet Akella Raghavendra, founder and mentor of e-Gurukulam for IAS. Read his story, vision and mentoring approach for UPSC Civil Services aspirants.',
    crumb: 'About',
  },
  '/contact': {
    title: 'Contact e-Gurukulam for IAS | Book an Appointment',
    description: 'Call 88978 26108 or message e-Gurukulam for IAS in Hyderabad to book an appointment with the mentor and plan your UPSC, APPSC or TGPSC preparation.',
    crumb: 'Contact',
  },
};

// ---------- Breadcrumbs ----------
// Returns [{ name, path }], Home first. `lastName` is the title of a detail page (article, paper, video).
export function crumbsFor(path, lastName = '') {
  const p = String(path || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const home = { name: 'Home', path: '/' };
  if (p === '/') return [home];
  const S = (k) => ({ name: STATIC_SEO[k].crumb, path: k });
  const parts = p.split('/').filter(Boolean);
  if (STATIC_SEO[p]) return p.startsWith('/resources/') ? [home, S('/resources'), S(p)] : p.startsWith('/xfactor/') ? [home, S('/xfactor'), S(p)] : [home, S(p)];

  const pretty = (s) => { let t = s; try { t = decodeURIComponent(s); } catch (e) { /* keep */ } t = t.replace(/-/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
  const last = { name: lastName || pretty(parts[parts.length - 1]), path: p };

  if (parts[0] === 'current-affairs') return [home, S('/current-affairs'), last];
  if (parts[0] === 'xfactor') return [home, S('/xfactor'), last];
  if (parts[0] === 'resources' && parts[1] === 'upsc-syllabus') return [home, S('/resources'), S('/resources/upsc-syllabus'), last];
  if (parts[0] === 'resources' && parts[1] === 'pyqs') {
    const out = [home, S('/resources'), S('/resources/pyqs')];
    const rest = parts.slice(2);
    let acc = '/resources/pyqs';
    rest.forEach((seg, i) => {
      acc += `/${seg}`;
      let name = '';
      if (/^\d{4}$/.test(seg)) name = seg;
      else if (/^(mains|prelims)$/.test(seg)) name = stageLabel(seg);
      else if (STREAMS[seg]) name = STREAMS[seg];
      else if (i === rest.length - 1) name = last.name;
      if (name) out.push({ name, path: acc });
    });
    return out;
  }
  if (parts[0] === 'resources') return [home, S('/resources'), last];
  return [home, last];
}

export function breadcrumbLd(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${SITE}${c.path}` })),
  };
}

// ---------- XFactor videos ----------
// Accepts watch, youtu.be, shorts, live and embed links (or a bare video ID). A YouTube ID is exactly
// 11 characters, so sample links such as ...?v=PASTE_VIDEO_ID are ignored and never published.
export function parseYouTube(raw) {
  const v = String(raw || '').trim();
  if (!v) return null;
  const m = v.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})(?![\w-])/) || v.match(/^([\w-]{11})$/);
  return m ? { id: m[1], short: /\/shorts\//.test(v) } : null;
}

// First picture inside the content (Google Doc HTML), used as the banner when there is no video
export function firstImage(html) {
  for (const m of String(html || '').matchAll(/<img[^>]*\ssrc=["']([^"']+)["']/gi)) {
    const u = m[1].replace(/&amp;/g, '&').trim();
    if (/^https?:\/\//i.test(u)) return u;
  }
  return '';
}

// Opening lines of the content: the first full paragraph (skips headings, bullets and "GS Paper" lines)
export function excerptOf(html, max = 200) {
  const ent = { amp: '&', quot: '"', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', nbsp: ' ' };
  const paras = String(html || '')
    .replace(/<(style|script|table)[\s\S]*?<\/\1>/gi, ' ')
    .split(/<\/(?:p|li|h[1-6]|div)>|\n\s*\n/i)
    .map((x) => oneLine(x).replace(/&#39;/g, "'").replace(/&([a-z]+);/gi, (m, k) => ent[k.toLowerCase()] || ' '));
  const p = paras.find((x) => x.length > 80 && !/^([·•▪●*-]|\d+[.)]|GS\b|Essay\b|UPSC relevance)/i.test(x) && !/\b(Prelims|Mains)\b.{0,12}\bGS\b/i.test(x));
  return p ? clip(p, max) : '';
}

// What an XFactor row has to show. Works on a full row (with Content) and on a list row, where the
// build script has already stored the answers as Image and Has_Content.
export function xfactorMedia(row) {
  const content = String(row.Content || row.content || row.Full_Content || row.full_content || '');
  const own = String(row.Banner_Image || row.Banner || '').trim();
  const id = own.includes('drive.google.com') && (own.match(/\/d\/([\w-]+)/) || own.match(/id=([\w-]+)/));
  const video = parseYouTube(row.YouTube_Link || row.Youtube_Link || row.youtube_link || row.YouTube || row.Video_Link || row.Video || row.Link);
  const hasContent = row.Has_Content !== undefined ? Boolean(row.Has_Content) : content.replace(/<[^>]*>|&nbsp;/g, '').trim() !== '';
  const fromContent = !own;
  // Is_Short is worked out by the build script for links that do not say /shorts/
  if (video && row.Is_Short === true) video.short = true;
  return {
    video,
    hasContent,
    fromContent,
    excerpt: row.Excerpt !== undefined ? row.Excerpt : excerptOf(content),
    image: id ? `https://drive.google.com/thumbnail?id=${id[1]}&sz=w1200` : own || row.Image || firstImage(content),
    // Show the row when there is something to watch or read
    // and the row belongs to one of the three series (otherwise the site cannot place it)
    show: /beyond|daap|answer|vijaya|patham/i.test(String(row.Section || row.section || row.Category || row.Series || row.Type || '')) && Boolean(video || hasContent || realText(row.Description || row.description)),
  };
}

export function xfactorArticleLd({ title, description, image, date, url }) {
  const ymd = toYMD(date);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: oneLine(title).slice(0, 110),
    description,
    image: [image || DEFAULT_IMAGE],
    ...(ymd ? { datePublished: ymd, dateModified: ymd } : {}),
    isAccessibleForFree: true,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: { '@type': 'Person', name: 'Akella Raghavendra', url: `${SITE}/about` },
    publisher: { '@type': 'EducationalOrganization', name: 'e-Gurukulam for IAS', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/images/Logo.png` } },
  };
}

// Is this YouTube video vertical? Reads the size of YouTube's first-frame picture (build scripts only).
export async function isVerticalVideo(id) {
  try {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/frame0.jpg`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return false;
    const b = new Uint8Array(await r.arrayBuffer());
    for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
      const k = b[i + 1];
      if (k >= 0xc0 && k <= 0xc3) return b[i + 5] * 256 + b[i + 6] > b[i + 7] * 256 + b[i + 8]; // height > width
      i += 2 + b[i + 2] * 256 + b[i + 3];
    }
  } catch (e) { /* not reachable: treat as a normal video */ }
  return false;
}

// Sample text left in the Sheet ("Write the description here.") must not reach visitors or Google
export const realText = (t) => (/^\s*(write|paste|add|type) (the|your) /i.test(String(t || '')) ? '' : String(t || '').trim());

const pad = (n) => String(n).padStart(2, '0');
// Any sheet date -> 2026-12-31 (no time-zone shift)
export function toYMD(d) {
  if (d === null || d === undefined || d === '') return '';
  const s = String(d).trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  const x = new Date(typeof d === 'number' ? d : s);
  if (isNaN(x.getTime())) return '';
  const ist = new Date(x.getTime() + 5.5 * 3600 * 1000); // sheet dates are Indian dates
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`;
}

export function xfactorSeo({ title, description, series, hasVideo = true }) {
  const t = oneLine(title);
  const desc = realText(description) || `${t}${/[.!?…]$/.test(t) ? '' : '.'} ${hasVideo ? `Watch this ${series || 'XFactor'} video by Akella Raghavendra Sir and read the notes.` : `Read this ${series || 'XFactor'} piece by Akella Raghavendra Sir for UPSC aspirants.`}`;
  return { title: fitTitle(t), description: metaDescription(desc) };
}

export function videoLd({ title, description, id, date, url }) {
  const ymd = toYMD(date);
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: oneLine(title),
    description,
    thumbnailUrl: [`https://i.ytimg.com/vi/${id}/hqdefault.jpg`],
    ...(ymd ? { uploadDate: `${ymd}T00:00:00+05:30` } : {}),
    embedUrl: `https://www.youtube.com/embed/${id}`,
    url,
    isFamilyFriendly: true,
    publisher: { '@type': 'EducationalOrganization', name: 'e-Gurukulam for IAS', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/favicon-512x512.png` } },
  };
}
