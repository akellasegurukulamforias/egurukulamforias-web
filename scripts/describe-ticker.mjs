// scripts/describe-ticker.mjs
// Runs after sync-cms.js during the build. For every live-ticker item that has a poster image,
// it asks Claude to read the poster and write a short plain explanation, then saves the result in
// public/data/ticker-details.json. The Programs page shows it automatically.
//
// Safe by design: it never fails the build. No key, no network, or an unreadable poster just means
// that item has no explanation. Each poster is read only once (results are cached in the output file).
//
// FREE option: set GEMINI_API_KEY (free key from Google AI Studio, no card needed).
// Optional paid option: ANTHROPIC_API_KEY. If both are set, the free Gemini key is used first.
// Set the key in Vercel (Environment Variables), or in .env for local builds.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GLOBAL_PATH = path.resolve(__dirname, '../public/data/global.json');
const OUT_PATH = path.resolve(__dirname, '../public/data/ticker-details.json');
const MODEL = 'claude-sonnet-5-5';
const log = (m) => console.log(`[describe-ticker] ${m}`);

function loadDotEnv() {
  try {
    const p = path.resolve(__dirname, '../.env');
    if (!fs.existsSync(p)) return;
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  } catch { /* ignore */ }
}

export function tickerKey(item) {
  const link = String(item?.Poster_Image_Link || '');
  const m = link.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : String(item?.Headline || '').trim();
}

async function readPoster(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`poster download failed (${res.status})`);
  const type = (res.headers.get('content-type') || 'image/jpeg').split(';')[0];
  if (!/^image\/(jpeg|png|gif|webp)$/.test(type)) throw new Error(`not an image (${type})`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { type, data: buf.toString('base64') };
}

function promptFor(headline) {
  return `This is a poster announcement from e-Gurukulam for IAS (headline: "${headline}").
Write a short plain-English explanation for website visitors: 1 or 2 sentences, at most 45 words.
Use ONLY facts that are visible on the poster (what it is, who it is for, number of classes, validity, price or discount only if shown). Do not invent anything. If the poster is in Telugu, still answer in English.
If the poster shows an end date or deadline, give it as YYYY-MM-DD, otherwise null.
Reply with JSON only: {"summary": "...", "valid_until": "YYYY-MM-DD" or null}`;
}

function parseReply(text) {
  const m = String(text || '').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('no JSON in reply');
  const out = JSON.parse(m[0]);
  if (!out.summary || typeof out.summary !== 'string') throw new Error('empty summary');
  return { summary: out.summary.trim(), validUntil: out.valid_until || null };
}

// FREE: Google Gemini (key from Google AI Studio)
async function describeGemini(headline, img, apiKey) {
  const models = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : ['gemini-2.5-flash', 'gemini-2.5-flash-lite']);
  let lastErr;
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ inline_data: { mime_type: img.type, data: img.data } }, { text: promptFor(headline) }] }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 400 },
        }),
      });
      if (!res.ok) throw new Error(`Gemini ${model} error ${res.status}`);
      const json = await res.json();
      const text = (json.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      return parseReply(text);
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function describe(headline, img, apiKey) {
  const body = {
    model: MODEL,
    max_tokens: 400,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: img.type, data: img.data } },
        { type: 'text', text: promptFor(headline) },
      ],
    }],
  };
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const json = await res.json();
  return parseReply((json.content || []).map((c) => c.text || '').join(''));
}

async function main() {
  loadDotEnv();
  if (!fs.existsSync(GLOBAL_PATH)) { log('global.json not found, skipping.'); return; }
  const geminiKey = process.env.GEMINI_API_KEY;
  const claudeKey = process.env.ANTHROPIC_API_KEY;
  if (!geminiKey && !claudeKey) { log('No GEMINI_API_KEY (free) or ANTHROPIC_API_KEY set, skipping (the page works without explanations).'); return; }
  const run = (headline, img) => (geminiKey ? describeGemini(headline, img, geminiKey) : describe(headline, img, claudeKey));

  const items = (JSON.parse(fs.readFileSync(GLOBAL_PATH, 'utf8')).liveTicker || [])
    .filter((t) => t && t.Headline && t.Poster_Image_Link && t.Active !== false);
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8')); } catch { /* first run */ }

  const next = {};
  for (const item of items) {
    const key = tickerKey(item);
    if (cache[key]) { next[key] = cache[key]; continue; }
    try {
      const img = await readPoster(item.Poster_Image_Link);
      const d = await run(item.Headline, img);
      next[key] = { ...d, generatedAt: new Date().toISOString() };
      log(`described: ${item.Headline}`);
    } catch (e) {
      log(`skipped "${item.Headline}": ${e.message}`);
    }
  }
  fs.writeFileSync(OUT_PATH, JSON.stringify(next, null, 2), 'utf8');
  log(`done, ${Object.keys(next).length} item(s) saved.`);
}

main().catch((e) => log(`failed softly: ${e.message}`)).finally(() => process.exit(0));
