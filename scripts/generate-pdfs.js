// scripts/generate-pdfs.js
// Automated Professional PDF Generator for e-Gurukulam for IAS Current Affairs
// Generates clean, branded, printable study briefings with genuine clickable links.

import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
let sharp = null;
try { sharp = (await import('sharp')).default; } catch (e) { /* PDFs still build without image optimisation */ }
import { fileURLToPath } from 'url';
import { parseDocument } from 'htmlparser2';
import { cleanDocHtml } from '../src/utils/cleanDocHtml.js';
import { getDirectImageUrl } from '../src/utils/urlUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_PDF_DIR = path.resolve(__dirname, '../public/pdfs/current-affairs');
const MANIFEST_PATH = path.resolve(__dirname, '.pdf-manifest.json');
const IMG_CACHE_DIR = path.resolve(__dirname, '.pdf-img-cache');
const PUBLIC_DATA_DIR = path.resolve(__dirname, '../public/data');
const ARTICLES_DIR = path.resolve(__dirname, '../public/data/articles');

// Layout Geometry (A4 Standard in Points)
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_LEFT = 45;
const MARGIN_RIGHT = 45;
const MARGIN_TOP = 45;
const MARGIN_BOTTOM = 55;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 505.28

// All-Page Decorative Double Border Frame Geometry
const FRAME_LEFT = 24;
const FRAME_TOP = 14;
const FRAME_WIDTH = PAGE_WIDTH - 48; // 547.28
const FRAME_HEIGHT = PAGE_HEIGHT - 28; // 813.89

// Generator engine version - bumping invalidates prior cached PDFs
const ENGINE_VERSION = 'v9-cover';

function calculateArticleHash(art) {
  const payload = JSON.stringify({
    version: ENGINE_VERSION,
    title: art.Title || art.title || '',
    date: art.Date || art.date || '',
    category: art.Category || art.category || '',
    summary: art.Short_Summary || art.short_summary || '',
    banner: art.Banner_Image || art.banner_image || art.Banner || art.banner || art.Image || art.image || '',
    content: art.Full_Content || art.full_content || art.Article_HTML || '',
    slug: art.Slug || art.slug || ''
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function loadManifest() {
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    } catch (e) {
      return {};
    }
  }
  return {};
}

function saveManifest(manifest) {
  try {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  } catch (e) {
    console.warn('[generate-pdfs] Could not save manifest:', e.message);
  }
}

// Fetch image buffer with timeout and disk caching
async function getCachedImageBuffer(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) return null;

  if (!fs.existsSync(IMG_CACHE_DIR)) {
    fs.mkdirSync(IMG_CACHE_DIR, { recursive: true });
  }

  const hash = crypto.createHash('md5').update(url).digest('hex');
  const cachePath = path.join(IMG_CACHE_DIR, `${hash}.bin`);

  if (fs.existsSync(cachePath)) {
    try {
      return fs.readFileSync(cachePath);
    } catch (e) {}
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' }, redirect: 'follow' });
    clearTimeout(timeout);

    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      const rawBuf = Buffer.from(arrayBuf);
      const optimizedBuf = sharp
        ? await sharp(rawBuf).resize({ width: 1100, withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer()
        : rawBuf;
      fs.writeFileSync(cachePath, optimizedBuf);
      return optimizedBuf;
    }
  } catch (e) {
    // Gracefully handle image fetch issues
  }
  return null;
}

/**
 * Generate a single Current Affairs article PDF - "magazine" layout
 * (paper background, masthead, subject chips, big title, framed banner,
 *  pull-quote brief, serif body, sketch-style rules, running header/footer)
 */

// ---- Magazine palette (matches the website's scribble style) ----
const INK = '#2A1E18';
const ACCENT = '#8C3A27';
const DEEP = '#6C1D18';
const PAPER = '#FEFAF0';
const PAPER_DEEP = '#F6EAD0';
const MUTED = '#7A6B5D';
const RULE = '#D8C7A8';

// Layout for the magazine pages
const M_LEFT = 58;
const M_RIGHT = 58;
const M_TOP = 74;
const M_BOTTOM = 66;
const M_WIDTH = PAGE_WIDTH - M_LEFT - M_RIGHT; // ~479

// Standard PDF fonts only understand Western characters. Convert what we can, drop the rest
// (so a stray symbol never shows up as garbage).
const WINANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'.split(''));
function pdfSafe(text) {
  return String(text || '')
    .replace(/शिल्पी/g, 'Shilpi')
    .replace(/₹/g, 'Rs. ')
    .replace(/[→⇒➜➡]/g, '->')
    .replace(/[←]/g, '<-')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≈/g, '~')
    .replace(/[✓✔]/g, 'Yes')
    .replace(/[     ]/g, ' ')
    .replace(/[​-‍﻿]/g, '')
    .replace(/\r/g, '')
    .replace(/[\n\t]+/g, ' ')
    .split('')
    .filter((ch) => ch.charCodeAt(0) <= 0xFF || WINANSI_EXTRA.has(ch))
    .join('');
}

function normForCompare(s) {
  return pdfSafe(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export async function generateSingleArticlePdf(art, outputPath, brandingAssets) {
  const { logoBuf, portraitBuf } = brandingAssets;

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: M_TOP, bottom: M_BOTTOM, left: M_LEFT, right: M_RIGHT },
    bufferPages: true,
    autoFirstPage: false,
    info: {
      Title: pdfSafe(art.Title || art.title || 'Current Affairs'),
      Author: 'e-Gurukulam for IAS',
      Subject: 'Daily UPSC Current Affairs Analysis'
    }
  });

  const tempPath = `${outputPath}.tmp.${Date.now()}`;
  const writeStream = fs.createWriteStream(tempPath);
  doc.pipe(writeStream);

  // Paper background on every page
  doc.on('pageAdded', () => {
    doc.save();
    doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill(PAPER);
    doc.restore();
  });
  doc.addPage();

  const bottomLimit = () => PAGE_HEIGHT - M_BOTTOM;
  function newPage() {
    doc.addPage();
    doc.x = M_LEFT;
    doc.y = M_TOP;
  }
  function ensureSpace(h) {
    if (doc.y + h > bottomLimit()) newPage();
  }

  function dashed(x1, y, x2, color = RULE, w = 0.8) {
    doc.save().moveTo(x1, y).lineTo(x2, y).lineWidth(w).dash(3, { space: 3 }).strokeColor(color).stroke().undash().restore();
  }
  function wavy(x, y, width, color = ACCENT, amp = 1.8, step = 9) {
    doc.save().lineWidth(1.4).strokeColor(color).lineCap('round');
    doc.moveTo(x, y);
    let cx = x;
    let up = true;
    while (cx < x + width) {
      const nx = Math.min(cx + step, x + width);
      doc.bezierCurveTo(cx + step / 3, y + (up ? -amp : amp), nx - step / 3, y + (up ? -amp : amp), nx, y);
      cx = nx;
      up = !up;
    }
    doc.stroke().restore();
  }
  function sketchBox(x, y, w, h, { fill = null, shadow = true, radius = 6, lineW = 1.1 } = {}) {
    doc.save();
    if (shadow) doc.roundedRect(x + 3, y + 3, w, h, radius).fill(INK);
    doc.roundedRect(x, y, w, h, radius);
    if (fill) doc.fillAndStroke(fill, INK); else doc.lineWidth(lineW).stroke(INK);
    doc.lineWidth(lineW);
    doc.restore();
    if (fill) {
      doc.save().roundedRect(x, y, w, h, radius).lineWidth(lineW).strokeColor(INK).stroke().restore();
    }
  }

  // ==========================================
  // PAGE 1: FULL-PHOTO COVER (Sir's portrait)
  // ==========================================
  const rawTitle = art.Title || art.title || 'Current Affairs Editorial';
  const title = pdfSafe(rawTitle).trim();
  const date = pdfSafe(art.Date || art.date || '').trim();
  const rawBanner = art.Banner_Image || art.banner_image || art.Banner || art.banner || art.Image || art.image;
  const directBannerUrl = getDirectImageUrl(rawBanner);
  const bannerBuf = directBannerUrl ? await getCachedImageBuffer(directBannerUrl) : null;

  const GOLD = '#E8B25A';
  const CREAM = '#F0DDB8';
  const coverPhoto = brandingAssets.coverBuf || portraitBuf;

  // Subject chips from the GS syllabus lines
  const catLines = pdfSafe((art.Category || art.category || '').replace(/\r/g, '').split(/\n+/).join('\u0001'))
    .split('\u0001').map((x) => x.trim()).filter(Boolean);
  const chipLabels = [];
  for (const c of (catLines.length ? catLines : ['General Studies'])) {
    let t = c.split(':')[0].replace(/\s+/g, ' ').toUpperCase();
    if (t.length > 34) t = t.slice(0, 32).trim() + '...';
    if (!chipLabels.includes(t)) chipLabels.push(t);
    if (chipLabels.length === 3) break;
  }

  const coverBottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 0; // stop text near the page edge from spilling onto a new page
  if (coverPhoto) {
    try {
      doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill('#1a120e');
      doc.save().rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).clip();
      doc.image(coverPhoto, 0, 0, { cover: [PAGE_WIDTH, PAGE_HEIGHT], align: 'center', valign: 'top' });
      doc.restore();
    } catch (e) {}
  }
  const gTop = doc.linearGradient(0, 0, 0, 210);
  gTop.stop(0, '#1a120e', 0.95).stop(0.6, '#1a120e', 0.55).stop(1, '#1a120e', 0);
  doc.rect(0, 0, PAGE_WIDTH, 210).fill(gTop);
  const gBot = doc.linearGradient(0, PAGE_HEIGHT * 0.5, 0, PAGE_HEIGHT);
  gBot.stop(0, '#1a120e', 0).stop(0.45, '#1a120e', 0.82).stop(1, '#1a120e', 0.97);
  doc.rect(0, PAGE_HEIGHT * 0.5, PAGE_WIDTH, PAGE_HEIGHT * 0.5).fill(gBot);

  // Masthead
  doc.font('Times-Bold').fontSize(46);
  const mA = 'e-Gurukulam ';
  const wA = doc.widthOfString(mA);
  doc.font('Times-BoldItalic').fontSize(38);
  const wB = doc.widthOfString('for IAS');
  const mx = (PAGE_WIDTH - wA - wB) / 2;
  doc.font('Times-Bold').fontSize(46).fillColor(PAPER).text(mA, mx, 40, { lineBreak: false });
  doc.font('Times-BoldItalic').fontSize(38).fillColor(GOLD).text('for IAS', mx + wA, 48, { lineBreak: false });
  wavy((PAGE_WIDTH - 150) / 2, 98, 150, GOLD, 2.2);
  doc.font('Helvetica-Bold').fontSize(8).fillColor(CREAM)
     .text(`DAILY CURRENT AFFAIRS${date ? '   •   ' + date : ''}`, 0, 110, { width: PAGE_WIDTH, align: 'center', characterSpacing: 2.2, lineBreak: false });

  // Frame (terracotta + dashed cream inner)
  doc.save().roundedRect(14, 14, PAGE_WIDTH - 28, PAGE_HEIGHT - 28, 12).lineWidth(2.6).strokeColor(ACCENT).stroke().restore();
  doc.save().roundedRect(21, 21, PAGE_WIDTH - 42, PAGE_HEIGHT - 42, 9).lineWidth(0.8).dash(2, { space: 3 }).strokeColor(CREAM).stroke().undash().restore();

  // Tilted taped card with the article banner
  if (bannerBuf) {
    try {
      const ix = PAGE_WIDTH - 232, iy = 470, iw = 170, ih = 108;
      doc.save();
      doc.rotate(-3, { origin: [PAGE_WIDTH - 120, 560] });
      doc.roundedRect(ix + 4, iy + 4, iw + 16, ih + 28, 5).fill('#000000');
      doc.roundedRect(ix, iy, iw + 16, ih + 28, 5).fill('#FFFDF5');
      doc.save().rect(ix + 8, iy + 8, iw, ih).clip();
      doc.image(bannerBuf, ix + 8, iy + 8, { cover: [iw, ih], align: 'center', valign: 'center' });
      doc.restore();
      doc.roundedRect(ix, iy, iw + 16, ih + 28, 5).lineWidth(1.2).strokeColor(INK).stroke();
      doc.font('Times-Italic').fontSize(9.5).fillColor(INK).text('Today’s article', ix, iy + ih + 14, { width: iw + 16, align: 'center', lineBreak: false });
      doc.save().rect(ix + iw / 2 - 18, iy - 9, 52, 18).fill(CREAM).restore();
      doc.restore();
    } catch (e) {}
  }

  // Title block anchored to the bottom (shrinks for long titles)
  let tSize = 35;
  let tH = 0;
  for (; tSize >= 22; tSize -= 1.5) {
    doc.font('Times-Bold').fontSize(tSize);
    tH = doc.heightOfString(title, { width: PAGE_WIDTH - 88, lineGap: 2 });
    if (tH <= tSize * 1.2 * 3) break;
  }
  const tY = 768 - tH;
  const chipY = tY - 30;

  doc.font('Times-BoldItalic').fontSize(21).fillColor(GOLD).text('Akella Raghavendra Sir', 44, Math.min(chipY - 100, 596), { lineBreak: false });
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(CREAM)
     .text('FOUNDER & CHIEF MENTOR', 44, Math.min(chipY - 100, 596) + 28, { characterSpacing: 1.4, lineBreak: false });
  wavy(44, Math.min(chipY - 100, 596) + 54, 60, GOLD, 2);

  doc.font('Helvetica-Bold').fontSize(8);
  let chx = 44;
  for (const label of chipLabels) {
    const w = doc.widthOfString(label, { characterSpacing: 0.6 }) + 20;
    if (chx + w > PAGE_WIDTH - 44) break;
    doc.save().roundedRect(chx, chipY, w, 18, 9).fillAndStroke(PAPER_DEEP, ACCENT).restore();
    doc.font('Helvetica-Bold').fontSize(8).fillColor(DEEP).text(label, chx + 10, chipY + 5.5, { characterSpacing: 0.6, lineBreak: false });
    chx += w + 6;
  }
  doc.font('Times-Bold').fontSize(tSize).fillColor('#FFFFFF').text(title, 44, tY, { width: PAGE_WIDTH - 88, lineGap: 2 });
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(CREAM)
     .text("AKELLA RAGHAVENDRA'S e-GURUKULAM FOR IAS   •   egurukulamforias.com", 0, PAGE_HEIGHT - 40, { width: PAGE_WIDTH, align: 'center', characterSpacing: 0.9, lineBreak: false, link: 'https://egurukulamforias.com/' });

  doc.page.margins.bottom = coverBottomMargin;

  // ==========================================
  // PAGE 2: ARTICLE OPENING (title + brief)
  // ==========================================
  newPage();
  let y = M_TOP + 6;
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(ACCENT)
     .text(`TODAY'S ANALYSIS${date ? '   •   ' + date : ''}`, M_LEFT, y, { characterSpacing: 1.6, lineBreak: false });
  y += 16;
  doc.font('Times-Bold').fontSize(24).fillColor(INK);
  const t2H = doc.heightOfString(title, { width: M_WIDTH, lineGap: 2 });
  doc.text(title, M_LEFT, y, { width: M_WIDTH, lineGap: 2 });
  y += t2H + 8;
  wavy(M_LEFT, y, 110, ACCENT);
  y += 20;

  const summary = pdfSafe(art.Short_Summary || art.short_summary || '').trim();
  if (summary) {
    doc.font('Times-Italic').fontSize(12.5);
    const sh = doc.heightOfString(summary, { width: M_WIDTH - 34, lineGap: 3.5 });
    const boxH = sh + 46;
    doc.rect(M_LEFT, y, M_WIDTH, boxH).fill(PAPER_DEEP);
    doc.save().moveTo(M_LEFT + 1, y).lineTo(M_LEFT + 1, y + boxH).lineWidth(3).strokeColor(ACCENT).stroke().restore();
    doc.font('Times-Bold').fontSize(46).fillColor(ACCENT).text('“', M_LEFT + 12, y - 4, { lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(7).fillColor(ACCENT)
       .text('THE BRIEF', M_LEFT + 48, y + 12, { characterSpacing: 1.6, lineBreak: false });
    doc.font('Times-Italic').fontSize(12.5).fillColor(INK)
       .text(summary, M_LEFT + 22, y + 30, { width: M_WIDTH - 34, lineGap: 3.5 });
    y += boxH + 22;
  }
  doc.x = M_LEFT;
  doc.y = y;

  // ==========================================
  // ARTICLE BODY
  // ==========================================
  const rawHtml = art.Full_Content || art.full_content || art.Article_HTML || '';
  const processedHtml = cleanDocHtml(rawHtml);
  const parsedDom = parseDocument(processedHtml);
  const titleNorm = normForCompare(title);

  function extractInlineTokens(node, inherited = {}) {
    let tokens = [];
    if (node.type === 'text') {
      const text = pdfSafe(node.data);
      if (text) tokens.push({ text, ...inherited });
      return tokens;
    }
    if (node.type === 'tag') {
      const name = node.name.toLowerCase();
      const style = { ...inherited };
      const inline = (node.attribs && node.attribs.style) || '';
      if (name === 'strong' || name === 'b' || /font-weight\s*:\s*(bold|[6-9]00)/i.test(inline)) style.bold = true;
      if (name === 'em' || name === 'i' || /font-style\s*:\s*italic/i.test(inline)) style.italic = true;
      if (name === 'br') { tokens.push({ text: ' ', ...inherited }); return tokens; }
      if (name === 'a') {
        let href = (node.attribs && node.attribs.href) || '';
        if (href.startsWith('/')) href = 'https://egurukulamforias.com' + href;
        if (/^https?:|^mailto:|^tel:/i.test(href)) { style.link = href; style.underline = true; }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) tokens = tokens.concat(extractInlineTokens(child, style));
      }
    }
    return tokens;
  }

  // FIX: the source HTML wraps whole paragraphs in <strong>. If every word is bold, nothing
  // is really being emphasised, so show normal weight and keep emphasis for real highlights.
  function normaliseWeight(tokens) {
    const real = tokens.filter((t) => t.text.trim());
    if (real.length && real.every((t) => t.bold)) {
      return tokens.map((t) => ({ ...t, bold: false }));
    }
    return tokens;
  }

  function tidy(tokens) {
    // merge, trim edges, drop empty
    const out = [];
    for (const t of tokens) {
      if (!t.text) continue;
      out.push({ ...t });
    }
    if (out.length) out[0].text = out[0].text.replace(/^\s+/, '');
    if (out.length) out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '');
    return out.filter((t) => t.text);
  }

  function plainText(tokens) { return tokens.map((t) => t.text).join('').trim(); }

  function renderInlineTokens(tokens, o = {}) {
    const valid = tokens.filter((t) => t.text);
    if (!valid.length) return;
    const font = o.font || 'Times-Roman';
    const boldFont = o.boldFont || 'Times-Bold';
    const italicFont = o.italicFont || 'Times-Italic';
    const boldItalicFont = o.boldItalicFont || 'Times-BoldItalic';
    const size = o.fontSize || 10.8;
    const lineGap = o.lineGap !== undefined ? o.lineGap : 3.2;
    const width = o.width || M_WIDTH;
    const x = o.x !== undefined ? o.x : M_LEFT;
    doc.fontSize(size);
    doc.x = x;
    for (let i = 0; i < valid.length; i++) {
      const t = valid[i];
      const last = i === valid.length - 1;
      let f = font;
      if (t.bold && t.italic) f = boldItalicFont; else if (t.bold) f = boldFont; else if (t.italic) f = italicFont;
      doc.font(f).fillColor(t.link ? ACCENT : (t.color || o.color || INK));
      const opts = { continued: !last, link: t.link || undefined, underline: Boolean(t.underline), lineGap, width, align: o.align || 'left' };
      if (i === 0) doc.text(t.text, x, doc.y, opts); else doc.text(t.text, opts);
    }
    doc.x = M_LEFT;
    doc.moveDown(o.moveDown !== undefined ? o.moveDown : 0.55);
    doc.x = M_LEFT;
  }

  function estimateHeight(tokens, size, width, lineGap, font = 'Times-Roman') {
    doc.font(font).fontSize(size);
    return doc.heightOfString(plainText(tokens), { width, lineGap });
  }

  let firstParagraph = true;
  let sectionNo = 0;
  let skippedTitle = false;

  function isHeadingLike(tokens) {
    const t = plainText(tokens);
    if (!t) return false;
    if (t.length > 95) return false;
    if (/[:;,]$/.test(t)) return false;      // lead-in sentence, not a heading
    if (/\.$/.test(t) && t.split(' ').length > 8) return false;
    return true;
  }

  function renderHeading(tokens, level) {
    const text = plainText(tokens);
    if (!text) return;
    // FIX: article title repeated as a heading at the top of the body
    if (!skippedTitle && level <= 2) {
      const n = normForCompare(text);
      if (n && (n === titleNorm || titleNorm.startsWith(n) || n.startsWith(titleNorm))) { skippedTitle = true; return; }
    }
    skippedTitle = true;
    const plain = tokens.map((t) => ({ ...t, bold: false, italic: false, color: undefined }));
    if (level <= 2) {
      sectionNo += 1;
      doc.font('Times-Bold').fontSize(17);
      const h = doc.heightOfString(text, { width: M_WIDTH, lineGap: 2 });
      ensureSpace(h + 70);
      doc.moveDown(0.7);
      const y0 = doc.y;
      doc.rect(M_LEFT, y0, 26, 3).fill(ACCENT);
      doc.y = y0 + 9;
      renderInlineTokens(plain, { x: M_LEFT, fontSize: 17, font: 'Times-Bold', boldFont: 'Times-Bold', color: INK, lineGap: 2, moveDown: 0.15 });
      wavy(M_LEFT, doc.y + 2, Math.min(90, M_WIDTH), RULE, 1.3, 8);
      doc.y += 10;
      doc.x = M_LEFT;
    } else {
      doc.font('Times-BoldItalic').fontSize(13);
      const h = doc.heightOfString(text, { width: M_WIDTH, lineGap: 2 });
      ensureSpace(h + 55);
      doc.moveDown(0.45);
      renderInlineTokens(plain, { x: M_LEFT, fontSize: 13, font: 'Times-BoldItalic', boldFont: 'Times-BoldItalic', color: ACCENT, lineGap: 2, moveDown: 0.3 });
    }
  }

  function renderParagraph(node) {
    const cls = (node.attribs && node.attribs.class) || '';
    let tokens = tidy(normaliseWeight(extractInlineTokens(node)));
    if (!tokens.length) return;
    const text = plainText(tokens);

    // GS paper tag lines -> small terracotta label
    if (cls.includes('gs-paper-line')) {
      ensureSpace(18);
      renderInlineTokens(tokens.map((t) => ({ ...t, bold: true })), { fontSize: 8, font: 'Helvetica-Bold', boldFont: 'Helvetica-Bold', color: ACCENT, lineGap: 1.5, moveDown: 0.4 });
      return;
    }

    // Short bold-only line that looks like a heading
    const allBoldOrig = tidy(extractInlineTokens(node)).every((t) => t.bold);
    if (allBoldOrig && isHeadingLike(tokens) && text.length < 70 && !/[.?!]$/.test(text)) {
      renderHeading(tokens, 3);
      return;
    }

    const h = estimateHeight(tokens, 10.8, M_WIDTH, 3.2);
    ensureSpace(Math.min(h, 60) + 6);

    if (firstParagraph) {
      firstParagraph = false;
      // magazine opening: first few words in terracotta small-caps style
      const words = text.split(' ');
      const leadN = Math.min(3, words.length);
      const lead = words.slice(0, leadN).join(' ');
      if (tokens[0] && tokens[0].text.startsWith(lead)) {
        const rest = tokens[0].text.slice(lead.length);
        tokens = [{ ...tokens[0], text: lead.toUpperCase(), bold: true, color: ACCENT }, { ...tokens[0], text: rest }, ...tokens.slice(1)];
      }
    }
    renderInlineTokens(tokens, { fontSize: 10.8, lineGap: 3.2, moveDown: 0.6 });
  }

  function renderListItem(tokens, prefix) {
    tokens = tidy(normaliseWeight(tokens));
    if (!tokens.length) return;
    const h = estimateHeight(tokens, 10.6, M_WIDTH - 22, 3);
    ensureSpace(Math.min(h, 40) + 4);
    const startY = doc.y;
    if (prefix === '•') {
      doc.save().circle(M_LEFT + 7, startY + 5.4, 2).fill(ACCENT).restore();
    } else {
      doc.font('Times-Bold').fontSize(10.6).fillColor(ACCENT).text(prefix, M_LEFT, startY, { width: 18, lineBreak: false });
    }
    doc.y = startY;
    renderInlineTokens(tokens, { x: M_LEFT + 22, fontSize: 10.6, lineGap: 3, moveDown: 0.3, width: M_WIDTH - 22 });
  }

  function renderBlockquote(node) {
    const tokens = tidy(normaliseWeight(extractInlineTokens(node)));
    if (!tokens.length) return;
    const text = plainText(tokens);
    doc.font('Times-Italic').fontSize(12.5);
    const h = doc.heightOfString(text, { width: M_WIDTH - 40, lineGap: 3.5 });
    ensureSpace(h + 40);
    doc.moveDown(0.3);
    const y0 = doc.y;
    doc.save().moveTo(M_LEFT + 4, y0).lineTo(M_LEFT + 4, y0 + h + 6).lineWidth(2.4).strokeColor(ACCENT).stroke().restore();
    doc.y = y0 + 2;
    renderInlineTokens(tokens.map((t) => ({ ...t, italic: true })), { x: M_LEFT + 22, fontSize: 12.5, font: 'Times-Italic', color: DEEP, lineGap: 3.5, moveDown: 0.9, width: M_WIDTH - 40 });
  }

  function renderTable(tableNode) {
    const rows = [];
    (function find(n) {
      if (!n) return;
      if (n.type === 'tag' && n.name === 'tr') {
        const cells = [];
        for (const c of n.children || []) {
          if (c.type === 'tag' && (c.name === 'td' || c.name === 'th')) {
            cells.push({ isHeader: c.name === 'th', tokens: tidy(normaliseWeight(extractInlineTokens(c))) });
          }
        }
        if (cells.length) rows.push(cells);
        return;
      }
      (n.children || []).forEach(find);
    })(tableNode);
    if (!rows.length) return;

    const colCount = Math.max(...rows.map((r) => r.length));
    const headerRow = rows[0].some((c) => c.isHeader) ? rows[0] : null;
    const lens = new Array(colCount).fill(0);
    for (const r of rows) r.forEach((c, i) => { lens[i] = Math.max(lens[i], plainText(c.tokens).length); });
    let widths = lens.map((l) => Math.max(10, Math.sqrt(Math.max(1, l))));
    const tw = widths.reduce((a, b) => a + b, 0);
    widths = widths.map((w) => (w / tw) * M_WIDTH);
    const minW = Math.min(60, M_WIDTH / colCount);
    widths = widths.map((w) => Math.max(minW, w));
    const nt = widths.reduce((a, b) => a + b, 0);
    widths = widths.map((w) => (w / nt) * M_WIDTH);

    const FS = 8.6;
    const rowHeight = (row, isHeader) => {
      let mh = 18;
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(FS);
      row.forEach((c, i) => {
        const h = doc.heightOfString(plainText(c.tokens), { width: widths[i] - 12, lineGap: 1.8 });
        mh = Math.max(mh, h + 12);
      });
      return mh;
    };
    const drawRow = (row, isHeader, idx) => {
      const rh = rowHeight(row, isHeader);
      const y0 = doc.y;
      doc.rect(M_LEFT, y0, M_WIDTH, rh).fill(isHeader ? INK : (idx % 2 ? '#FBF3E0' : '#FFFDF5'));
      doc.save().rect(M_LEFT, y0, M_WIDTH, rh).lineWidth(0.5).strokeColor(RULE).stroke().restore();
      let xx = M_LEFT;
      row.forEach((c, i) => {
        if (i > 0) doc.save().moveTo(xx, y0).lineTo(xx, y0 + rh).lineWidth(0.5).strokeColor(RULE).stroke().restore();
        doc.y = y0 + 6;
        renderInlineTokens(c.tokens.map((t) => (isHeader ? { ...t, color: PAPER } : t)), {
          x: xx + 6, fontSize: FS, font: isHeader ? 'Helvetica-Bold' : 'Helvetica', boldFont: 'Helvetica-Bold',
          italicFont: 'Helvetica-Oblique', color: INK, width: widths[i] - 12, lineGap: 1.8, moveDown: 0
        });
        xx += widths[i];
      });
      doc.y = y0 + rh;
      doc.x = M_LEFT;
    };

    doc.moveDown(0.4);
    rows.forEach((row, idx) => {
      const isHeader = idx === 0 && Boolean(headerRow);
      const rh = rowHeight(row, isHeader);
      if (doc.y + rh > bottomLimit()) {
        newPage();
        if (headerRow && idx > 0) drawRow(headerRow, true, 0);
      }
      drawRow(row, isHeader, idx);
    });
    doc.moveDown(0.8);
    doc.x = M_LEFT;
  }

  async function renderImage(node) {
    const src = node.attribs && node.attribs.src;
    if (!src) return;
    const buf = await getCachedImageBuffer(getDirectImageUrl(src) || src);
    if (!buf) return;
    try {
      const img = doc.openImage(buf);
      const aspect = img.width / img.height;
      let w = Math.min(M_WIDTH - 20, 440);
      let h = w / aspect;
      const maxH = 250;
      if (h > maxH) { h = maxH; w = h * aspect; }
      let remaining = bottomLimit() - doc.y - 14;
      if (h > remaining) {
        if (remaining >= 150) { h = remaining; w = h * aspect; }   // shrink to fit instead of leaving a blank gap
        else { newPage(); remaining = bottomLimit() - doc.y; }
      }
      doc.moveDown(0.3);
      const x0 = M_LEFT + (M_WIDTH - w) / 2;
      const y0 = doc.y;
      doc.save().roundedRect(x0 + 3, y0 + 3, w, h, 5).fill(INK).restore();
      doc.save().roundedRect(x0, y0, w, h, 5).clip();
      doc.image(buf, x0, y0, { width: w, height: h });
      doc.restore();
      doc.save().roundedRect(x0, y0, w, h, 5).lineWidth(1).strokeColor(INK).stroke().restore();
      doc.y = y0 + h + 16;
      doc.x = M_LEFT;
    } catch (e) {}
  }

  async function processNode(node) {
    if (!node || node.type !== 'tag') return;
    const name = node.name.toLowerCase();

    if (name === 'h1' || name === 'h2' || name === 'h3' || name === 'h4' || name === 'h5' || name === 'h6') {
      const tokens = tidy(extractInlineTokens(node));
      if (!tokens.length) return;
      const level = name === 'h1' ? 1 : name === 'h2' ? 2 : 3;
      // FIX: a long sentence / lead-in ending with ':' is not a heading - show it as body text
      if (!isHeadingLike(tokens)) {
        skippedTitle = true;
        ensureSpace(30);
        renderInlineTokens(normaliseWeight(tokens).map((t) => ({ ...t, bold: false })), { fontSize: 10.8, lineGap: 3.2, moveDown: 0.5 });
        return;
      }
      renderHeading(tokens, level);
      return;
    }
    if (name === 'p') { renderParagraph(node); return; }
    if (name === 'li') { renderListItem(extractInlineTokens(node), '•'); return; }
    if (name === 'ul' || name === 'ol') {
      let n = 1;
      for (const item of node.children || []) {
        if (item.type === 'tag' && item.name === 'li') renderListItem(extractInlineTokens(item), name === 'ol' ? `${n++}.` : '•');
        else await processNode(item);
      }
      doc.moveDown(0.3);
      doc.x = M_LEFT;
      return;
    }
    if (name === 'table') { renderTable(node); return; }
    if (name === 'blockquote') { renderBlockquote(node); return; }
    if (name === 'hr') {
      ensureSpace(20);
      doc.moveDown(0.4);
      dashed(M_LEFT, doc.y, M_LEFT + M_WIDTH);
      doc.moveDown(0.6);
      doc.x = M_LEFT;
      return;
    }
    if (name === 'img') { await renderImage(node); return; }
    for (const child of node.children || []) await processNode(child);
  }

  for (const top of parsedDom.children || []) await processNode(top);

  // Closing card
  ensureSpace(96);
  doc.moveDown(0.8);
  {
    const y0 = doc.y;
    const h = 72;
    sketchBox(M_LEFT, y0, M_WIDTH - 3, h, { fill: PAPER_DEEP, radius: 8 });
    let tx = M_LEFT + 18;
    if (portraitBuf) {
      try {
        doc.save().circle(M_LEFT + 40, y0 + h / 2, 22).clip();
        doc.image(portraitBuf, M_LEFT + 18, y0 + h / 2 - 22, { width: 44, height: 44 });
        doc.restore();
        doc.save().circle(M_LEFT + 40, y0 + h / 2, 22).lineWidth(1).strokeColor(INK).stroke().restore();
        tx = M_LEFT + 74;
      } catch (e) {}
    }
    doc.font('Times-BoldItalic').fontSize(15).fillColor(DEEP).text('Keep learning with e-Gurukulam', tx, y0 + 14, { width: M_WIDTH - (tx - M_LEFT) - 18, lineBreak: false });
    doc.font('Times-Italic').fontSize(10).fillColor(INK)
       .text('Mentorship by Akella Raghavendra Sir for Civil Services aspirants.', tx, y0 + 34, { width: M_WIDTH - (tx - M_LEFT) - 18, lineBreak: false });
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(ACCENT)
       .text('egurukulamforias.com', tx, y0 + 50, { link: 'https://egurukulamforias.com/', underline: false, lineBreak: false });
    doc.y = y0 + h + 6;
  }

  // ==========================================
  // RUNNING HEADER, FOOTER, FRAME (all pages)
  // ==========================================
  const range = doc.bufferedPageRange();
  const totalPages = range.count;
  for (let i = range.start; i < range.start + totalPages; i++) {
    doc.switchToPage(i);
    if (i === range.start) continue; // cover page has its own design
    const ob = doc.page.margins.bottom;
    const ot = doc.page.margins.top;
    doc.page.margins.bottom = 0;
    doc.page.margins.top = 0;

    // page frame (hand-drawn feel: ink line + soft inner dashed)
    doc.save().roundedRect(18, 16, PAGE_WIDTH - 36, PAGE_HEIGHT - 32, 10).lineWidth(1.1).strokeColor(INK).stroke().restore();
    doc.save().roundedRect(22, 20, PAGE_WIDTH - 44, PAGE_HEIGHT - 40, 8).lineWidth(0.6).dash(2, { space: 3 }).strokeColor(RULE).stroke().undash().restore();

    if (i > range.start) {
      doc.font('Times-BoldItalic').fontSize(10).fillColor(ACCENT)
         .text('e-Gurukulam for IAS', M_LEFT, 36, { lineBreak: false });
      let ht = date ? `${date}  •  ${title}` : title;
      doc.font('Times-Italic').fontSize(9);
      while (ht.length > 8 && doc.widthOfString(ht) > M_WIDTH - 150) ht = ht.slice(0, -2);
      if (ht !== (date ? `${date}  •  ${title}` : title)) ht = ht.trim() + '...';
      doc.fillColor(MUTED).text(ht, M_LEFT, 38, { width: M_WIDTH, align: 'right', lineBreak: false });
      dashed(M_LEFT, 54, M_LEFT + M_WIDTH);
    }

    // footer
    dashed(M_LEFT, 780, M_LEFT + M_WIDTH);
    doc.font('Helvetica-Bold').fontSize(7).fillColor(ACCENT).text('Contact: ', M_LEFT, 788, { continued: true, lineBreak: false });
    doc.font('Helvetica').fillColor(INK).text('+91 88978 26108', { continued: true, link: 'tel:+918897826108', underline: false });
    doc.text(', ', { continued: true });
    doc.text('+91 99122 11109', { continued: true, link: 'tel:+919912211109', underline: false });
    doc.text('   |   ', { continued: true });
    doc.font('Helvetica-Bold').fillColor(ACCENT).text('egurukulamforias.com', { link: 'https://egurukulamforias.com/', underline: false, continued: false });

    const label = `Page ${i + 1} of ${totalPages}`;
    doc.font('Helvetica-Bold').fontSize(7);
    const lw = doc.widthOfString(label) + 16;
    const lx = M_LEFT + M_WIDTH - lw;
    doc.save().roundedRect(lx, 784, lw, 14, 7).lineWidth(0.8).strokeColor(INK).stroke().restore();
    doc.fillColor(INK).text(label, lx, 788, { width: lw, align: 'center', lineBreak: false });

    doc.font('Helvetica-Bold').fontSize(6.5).fillColor(ACCENT).text('YouTube: ', M_LEFT, 802, { continued: true, lineBreak: false });
    doc.font('Helvetica').fillColor(INK).text('@IASForAll', { continued: true, link: 'https://www.youtube.com/@IASForAll', underline: false });
    doc.text('   |   ', { continued: true });
    doc.font('Helvetica-Bold').fillColor(ACCENT).text('Telegram: ', { continued: true });
    doc.font('Helvetica').fillColor(INK).text('@egurukulamforias', { continued: true, link: 'https://t.me/egurukulamforias', underline: false });
    doc.text('   |   ', { continued: true });
    doc.font('Helvetica-Bold').fillColor(ACCENT).text('Instagram: ', { continued: true });
    doc.font('Helvetica').fillColor(INK).text('@egurukulamforias', { link: 'https://www.instagram.com/egurukulamforias/', underline: false, continued: false });

    doc.page.margins.bottom = ob;
    doc.page.margins.top = ot;
  }

  doc.end();

  return new Promise((resolve, reject) => {
    writeStream.on('finish', () => {
      try {
        if (!fs.existsSync(tempPath)) {
          throw new Error('Temporary PDF file was not created');
        }
        const stat = fs.statSync(tempPath);
        if (stat.size < 1024) {
          throw new Error(`Generated PDF file is suspiciously small (${stat.size} bytes)`);
        }
        // Basic PDF validation: verify standard %PDF- header magic bytes
        const fd = fs.openSync(tempPath, 'r');
        const headerBuf = Buffer.alloc(5);
        fs.readSync(fd, headerBuf, 0, 5, 0);
        fs.closeSync(fd);
        if (headerBuf.toString('ascii') !== '%PDF-') {
          throw new Error('Generated file lacks valid %PDF- magic header');
        }

        // Atomic replacement: remove previous file and rename temp file into place
        if (fs.existsSync(outputPath)) {
          try { fs.unlinkSync(outputPath); } catch (e) {}
        }
        fs.renameSync(tempPath, outputPath);
        resolve(fs.statSync(outputPath));
      } catch (valErr) {
        if (fs.existsSync(tempPath)) {
          try { fs.unlinkSync(tempPath); } catch (e) {}
        }
        reject(valErr);
      }
    });

    writeStream.on('error', (err) => {
      if (fs.existsSync(tempPath)) {
        try { fs.unlinkSync(tempPath); } catch (e) {}
      }
      reject(err);
    });

    doc.on('error', (err) => {
      if (fs.existsSync(tempPath)) {
        try { fs.unlinkSync(tempPath); } catch (e) {}
      }
      reject(err);
    });
  });
}

/**
 * Main batch generator for Current Affairs articles
 */
export async function generateCurrentAffairsPdfs(articles) {
  console.log('\n=== Automated Current Affairs PDF Generation Engine ===');

  if (!fs.existsSync(PUBLIC_PDF_DIR)) {
    fs.mkdirSync(PUBLIC_PDF_DIR, { recursive: true });
  }

  // Pre-optimize branding assets once
  let logoBuf = null;
  let portraitBuf = null;
  const logoPath = path.resolve(__dirname, '../public/images/Logo.png');
  const portraitPath = path.resolve(__dirname, '../public/images/akella_raghavendra.png');

  if (fs.existsSync(logoPath)) {
    logoBuf = !sharp ? fs.readFileSync(logoPath) : await sharp(logoPath).resize({ width: 350 }).png({ compressionLevel: 9 }).toBuffer();
  }
  if (fs.existsSync(portraitPath)) {
    portraitBuf = !sharp ? fs.readFileSync(portraitPath) : await sharp(portraitPath).resize({ width: 300 }).png({ compressionLevel: 9 }).toBuffer();
  }

  let coverBuf = null;
  if (fs.existsSync(portraitPath)) {
    coverBuf = !sharp ? fs.readFileSync(portraitPath) : await sharp(portraitPath).resize({ width: 1100 }).png({ compressionLevel: 9 }).toBuffer();
  }
  const brandingAssets = { logoBuf, portraitBuf, coverBuf };
  const manifest = loadManifest();

  const validSlugs = new Set();
  const failedSlugs = [];

  let generatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const art of articles) {
    const slug = art?.slug || art?.Slug;
    if (!slug) continue;

    const outPath = path.join(PUBLIC_PDF_DIR, `${slug}.pdf`);

    try {
      const currentHash = calculateArticleHash(art);

      // Skip if unchanged, file exists, and passes minimal size validation
      if (manifest[slug] && manifest[slug].hash === currentHash && fs.existsSync(outPath) && fs.statSync(outPath).size >= 1024) {
        skippedCount++;
        validSlugs.add(slug);
        continue;
      }

      const stat = await generateSingleArticlePdf(art, outPath, brandingAssets);
      manifest[slug] = {
        hash: currentHash,
        updatedAt: new Date().toISOString(),
        sizeBytes: stat.size
      };
      generatedCount++;
      validSlugs.add(slug);
      process.stdout.write(`\r[PDF Engine] Processed: ${generatedCount} generated, ${skippedCount} skipped`);
    } catch (err) {
      failedCount++;
      let artTitle = slug;
      try { artTitle = art?.Title || art?.title || slug; } catch (e) {}
      failedSlugs.push({ slug, title: artTitle, error: err.message });
      console.error(`\n[PDF Engine] ⚠️ Error generating PDF for "${slug}": ${err.message}`);

      // Ensure stale or corrupted PDF is removed so visitors never receive outdated content
      if (fs.existsSync(outPath)) {
        try {
          fs.unlinkSync(outPath);
          console.warn(`[PDF Engine] Removed stale PDF for "${slug}"`);
        } catch (e) {}
      }
      delete manifest[slug];
    }
  }

  saveManifest(manifest);

  // Mark PDF availability in articles/*.json detail files and ca-meta.json
  for (const art of articles) {
    const slug = art.slug || art.Slug;
    if (!slug) continue;
    const isReady = validSlugs.has(slug);
    art.hasPdf = isReady;

    const artFile = path.join(ARTICLES_DIR, `${slug}.json`);
    if (fs.existsSync(artFile)) {
      try {
        const artContent = JSON.parse(fs.readFileSync(artFile, 'utf8'));
        artContent.hasPdf = isReady;
        fs.writeFileSync(artFile, JSON.stringify(artContent, null, 2), 'utf8');
      } catch (e) {}
    }
  }

  const caMetaPath = path.join(PUBLIC_DATA_DIR, 'ca-meta.json');
  if (fs.existsSync(caMetaPath)) {
    try {
      const caMetaContent = JSON.parse(fs.readFileSync(caMetaPath, 'utf8'));
      for (const item of caMetaContent) {
        const s = item.slug || item.Slug;
        if (s) {
          item.hasPdf = validSlugs.has(s);
        }
      }
      fs.writeFileSync(caMetaPath, JSON.stringify(caMetaContent, null, 2), 'utf8');
    } catch (e) {}
  }

  // Final Validation Step: Identify active articles with missing or invalid PDFs
  const missingOrInvalidList = [];
  for (const art of articles) {
    const slug = art.slug || art.Slug;
    if (!slug) continue;
    const targetPdf = path.join(PUBLIC_PDF_DIR, `${slug}.pdf`);
    const fileExists = fs.existsSync(targetPdf);
    const validSize = fileExists && fs.statSync(targetPdf).size >= 1024;
    if (!validSize) {
      if (!failedSlugs.some(f => f.slug === slug)) {
        missingOrInvalidList.push({
          slug,
          error: fileExists ? 'Corrupt or incomplete file (<1024 bytes)' : 'PDF file missing'
        });
      }
    }
  }

  const allFailures = [...failedSlugs, ...missingOrInvalidList];

  console.log('\n=========================================================');
  console.log('              [PDF Engine Validation Report]             ');
  console.log('=========================================================');
  console.log(`Total Active Articles : ${articles.length}`);
  console.log(`Valid PDFs Ready      : ${validSlugs.size}`);
  console.log(`Failed / Missing PDFs : ${allFailures.length}`);
  if (allFailures.length > 0) {
    console.log('---------------------------------------------------------');
    console.log('⚠️ The following active article(s) do not have a valid PDF:');
    for (const f of allFailures) {
      console.log(`   • ${f.slug}: ${f.error}`);
    }
    console.log('Notice: These articles remain active on the site, but their PDF download links are disabled.');
  }
  console.log('=========================================================\n');

  return {
    total: articles.length,
    valid: validSlugs.size,
    generated: generatedCount,
    skipped: skippedCount,
    failed: allFailures.length,
    failures: allFailures
  };
}

// Support running directly from CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  async function run() {
    let articles = [];
    if (fs.existsSync(ARTICLES_DIR)) {
      const files = fs.readdirSync(ARTICLES_DIR).filter(f => f.endsWith('.json'));
      articles = files.map(f => JSON.parse(fs.readFileSync(path.join(ARTICLES_DIR, f), 'utf8')));
    }
    await generateCurrentAffairsPdfs(articles);
  }
  run().catch(err => {
    console.error('[generate-pdfs] Fatal error:', err);
    process.exit(1);
  });
}
