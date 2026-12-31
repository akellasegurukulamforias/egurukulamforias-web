// api/html.js - Vercel Edge Function for Authoritative Route-Derived Canonical & Social Meta Injection
import { indexHtml, routeMetadata } from './_html_template.js';

export const config = {
  runtime: 'edge',
};

const REDIRECTS = {
  '/home': '/',
  '/courses': '/programs',
  '/connect': '/contact',
  '/admission': '/contact',
  '/philosophy': '/about',
  '/sadhana': '/test-series',
  '/repository': '/resources',
  '/blog': '/current-affairs',
  '/insights': '/current-affairs',
  '/journal': '/current-affairs',
  '/apply': '/contact',
  '/mentorship': '/programs',
  '/ias-with-life': '/programs'
};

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

// Pages the app really has. Anything else is a genuine 404 (not a "soft 404" with status 200).
const KNOWN_PATHS = new Set([
  '/', '/home', '/about', '/philosophy', '/programs', '/courses', '/mentorship', '/ias-with-life',
  '/test-series', '/sadhana', '/current-affairs', '/blog', '/insights', '/journal', '/resources', '/xfactor',
  '/repository', '/contact', '/connect', '/admission', '/apply'
]);
const DETAIL_PREFIXES = ['/current-affairs/', '/resources/', '/blog/', '/xfactor/'];
const DEFAULT_IMAGE = 'https://egurukulamforias.com/images/og-image.png';
// Every published article, paper and video is in routeMetadata (rebuilt on each Publish), so a detail
// address that is not there is a page that does not exist. Safety: only trust this when the list is loaded.
const HAS_FULL_LIST = Object.keys(routeMetadata || {}).length > 40;

export default function handler(req) {
  try {
    const url = new URL(req.url);
    const rawPath = url.pathname || '/';
    const cleanPath = rawPath.split('?')[0].split('#')[0].toLowerCase().replace(/\/+$/, '') || '/';
    
    let target = REDIRECTS[cleanPath] || cleanPath;
    if (target.startsWith('/blog/')) {
      target = target.replace('/blog/', '/current-affairs/');
    }

    const meta = (routeMetadata && (routeMetadata[cleanPath] || routeMetadata[target])) || null;

    let html = indexHtml;

    if (meta) {
      if (/<title>.*?<\/title>/is.test(html)) {
        html = html.replace(/<title>.*?<\/title>/is, `<title>${escapeHtml(meta.title)}</title>`);
      }
      if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta\s+name=["']description["'][^>]*>/i,
          `<meta name="description" content="${escapeAttr(meta.description)}" />`
        );
      }
      const canonicalUrl = meta.canonicalUrl;
      if (/<link[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<link[^>]*rel=["']canonical["'][^>]*>/i,
          `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`
        );
      } else {
        html = html.replace('</head>', `  <link rel="canonical" href="${escapeAttr(canonicalUrl)}" />\n  </head>`);
      }
      if (/<meta[^>]*property=["']og:type["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*property=["']og:type["'][^>]*>/i,
          `<meta property="og:type" content="${escapeAttr(meta.ogType || 'article')}" />`
        );
      }
      if (/<meta[^>]*property=["']og:title["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*property=["']og:title["'][^>]*>/i,
          `<meta property="og:title" content="${escapeAttr(meta.title)}" />`
        );
      }
      if (/<meta[^>]*property=["']og:description["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*property=["']og:description["'][^>]*>/i,
          `<meta property="og:description" content="${escapeAttr(meta.description)}" />`
        );
      }
      if (/<meta[^>]*property=["']og:url["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*property=["']og:url["'][^>]*>/i,
          `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`
        );
      }
      if (/<meta[^>]*property=["']og:image["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*property=["']og:image["'][^>]*>/i,
          `<meta property="og:image" content="${escapeAttr(meta.imageUrl)}" />`
        );
      }
      if (/<meta[^>]*name=["']twitter:card["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*name=["']twitter:card["'][^>]*>/i,
          `<meta name="twitter:card" content="summary_large_image" />`
        );
      }
      if (/<meta[^>]*name=["']twitter:title["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*name=["']twitter:title["'][^>]*>/i,
          `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`
        );
      }
      if (/<meta[^>]*name=["']twitter:description["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*name=["']twitter:description["'][^>]*>/i,
          `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`
        );
      }
      if (/<meta[^>]*name=["']twitter:image["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta[^>]*name=["']twitter:image["'][^>]*>/i,
          `<meta name="twitter:image" content="${escapeAttr(meta.imageUrl)}" />`
        );
      }
      // The picture size tags describe the default share image only
      if (meta.imageUrl !== DEFAULT_IMAGE) {
        html = html.replace(/\s*<meta[^>]*property=["']og:image:(?:width|height)["'][^>]*>/gi, '');
      }
    } else {
      const canonicalUrl = target === '/' 
        ? 'https://egurukulamforias.com/' 
        : `https://egurukulamforias.com${target}`;

      // 1. Authoritative single canonical tag injection
      if (/<link[^>]*rel=["']canonical["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<link[^>]*rel=["']canonical["'][^>]*>/i,
          `<link rel="canonical" href="${canonicalUrl}" />`
        );
      } else {
        html = html.replace(
          '</head>',
          `  <link rel="canonical" href="${canonicalUrl}" />\n  </head>`
        );
      }

      // 2. Synchronize OpenGraph URL tag
      if (/<meta[^>]*property=["']og:url["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta\s+[^>]*property=["']og:url["'][^>]*\/?>/i,
          `<meta property="og:url" content="${canonicalUrl}" />`
        );
      }
    }

    // Crawler-readable content: put this page's heading, text, links and breadcrumbs inside the
    // root element. React replaces it when the app starts. Other routes get the block cleared.
    const homeMeta = (routeMetadata && routeMetadata.__home__) || null;
    const seoBody = (meta && meta.body) || (target === '/' && homeMeta ? homeMeta.body : '') || '';
    html = html.replace(
      /<div id="root">(?:<!--seo:start-->[\s\S]*?<!--seo:end-->)?<\/div>/,
      () => `<div id="root"><!--seo:start-->${seoBody}<!--seo:end--></div>`
    );
    if (meta && meta.ld) {
      html = html.replace('</head>', () => `  ${meta.ld}\n  </head>`);
    }

    const isKnown = !!meta || KNOWN_PATHS.has(cleanPath) || KNOWN_PATHS.has(target) ||
      (!HAS_FULL_LIST && DETAIL_PREFIXES.some((pre) => cleanPath.startsWith(pre)));
    if (!isKnown) {
      html = html.replace(/\s*<meta[^>]*name=["']robots["'][^>]*>/gi, '');
      html = html.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>');
    }

    return new Response(html, {
      status: isKnown ? 200 : 404,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, must-revalidate',
        'x-canonical-source': 'edge-injected'
      }
    });
  } catch (err) {
    // Fail-safe: return unmodified indexHtml if any edge processing error occurs
    return new Response(indexHtml, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8'
      }
    });
  }
}
