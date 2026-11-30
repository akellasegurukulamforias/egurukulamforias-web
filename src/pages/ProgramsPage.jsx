import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Phone, ArrowRight, ChevronDown, Check, Megaphone, PlayCircle } from 'lucide-react';
import { useCMSData } from '../hooks/useCMSData';
import { parseDateToTimestamp, formatDisplayDate } from '../utils/dateUtils';
import { SectionDivider } from '../components/Artworks';
import PhoneVideoPlayer from '../components/PhoneVideoPlayer';
import { LANDING_PAGES, PHONE_DISPLAY, PHONE_TEL, BATCH_START } from '../content/landingPages';

// Programs page = overview of the three program pages. All text comes from
// src/content/landingPages.js, so one edit there updates both this page and the detail pages.

const PROGRAM_ORDER = ['/ias-online-coaching', '/appsc-tgpsc-group-1-mentoring'];

const JOURNEY = [
  ['Guidance', 'Know what to study'],
  ['Strategy', 'Know how to prepare'],
  ['Awareness', 'Understand what is happening around you'],
  ['Practice', 'Turn knowledge into answers'],
  ['Personality', 'Prepare for the responsibility beyond the exam'],
];

// Highlights shown on each card (taken from the page's own sections)
function highlights(page) {
  const withBullets = page.sections.find((s) => s.bullets);
  if (withBullets) return withBullets.bullets.slice(0, 4);
  // pages without a bullet list: show their section headings instead
  return page.sections.slice(0, 4).map((s) => s.h2);
}

// Accepts watch, youtu.be, shorts, live and embed links (or a bare 11-character video ID)
function parseYouTube(raw) {
  const v = String(raw || '').trim();
  if (!v) return null;
  const m = v.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || v.match(/^([\w-]{11})$/);
  return m ? { id: m[1], portrait: /\/shorts\//.test(v) } : null;
}

export default function ProgramsPage({ navigate }) {
  const go = (to) => (e) => { e.preventDefault(); navigate(to); };

  // Latest updates: pulled automatically from the live ticker (Google Sheet), newest first. Text only.
  // The explanation under each headline is written automatically from the poster at build time
  // (scripts/describe-ticker.mjs -> public/data/ticker-details.json). Shown only while Active is TRUE in the sheet.
  const { data } = useCMSData();
  const [details, setDetails] = useState({});
  const [activeVideo, setActiveVideo] = useState(null);
  const playerRef = useRef(null);
  const watch = (video) => {
    setActiveVideo({ id: video.id, n: Date.now() });
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  useEffect(() => {
    let alive = true;
    fetch('/data/ticker-details.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((j) => { if (alive && j && typeof j === 'object') setDetails(j); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const updates = useMemo(() => {
    const list = Array.isArray(data?.liveTicker) ? data.liveTicker : [];
    return list
      .filter((t) => t && (t.Headline || t.headline || t.Title || t.title))
      .filter((t) => !(t.Active === false || String(t.Active).toLowerCase() === 'false'))
      .map((t) => {
        const headline = String(t.Headline || t.headline || t.Title || t.title);
        const idMatch = String(t.Poster_Image_Link || '').match(/[?&]id=([\w-]+)/);
        const d = details[idMatch ? idMatch[1] : headline.trim()] || null;
        return {
          text: headline.replace(/^[^\p{L}\p{N}]+/u, '').trim(),
          link: String(t.Link || t.link || '').trim(),
          ts: parseDateToTimestamp(t.Date || t.date),
          date: formatDisplayDate(t.Date || t.date) || '',
          summary: String(t.Details || t.details || '').trim() || d?.summary || '',
          video: parseYouTube(t.YouTube_Link || t.Youtube_Link || t.youtube_link || t.YouTube || t.Video_Link || t.video_link || t.Video || t.video),
        };
      })
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 6);
  }, [data, details]);
  // Videos added in the sheet's YouTube_Link column, shown in the tablet player (nothing renders when there are none)
  const updateVideos = useMemo(() => {
    const seen = new Set();
    return updates
      .filter((u) => u.video && !seen.has(u.video.id) && seen.add(u.video.id))
      .map((u) => ({ id: u.video.id, title: u.text, short: u.video.portrait }));
  }, [updates]);
  const faqs = [
    LANDING_PAGES['/ias-online-coaching'].faqs[1],
    LANDING_PAGES['/ias-online-coaching'].faqs[2],
    LANDING_PAGES['/ias-online-coaching'].faqs[3],
    LANDING_PAGES['/appsc-tgpsc-group-1-mentoring'].faqs[1],
    LANDING_PAGES['/appsc-tgpsc-group-1-mentoring'].faqs[2],
    LANDING_PAGES['/ias-online-coaching'].faqs[4],
  ];

  return (
    <div className="space-y-0">
      {/* HERO */}
      <section className="section-mottled-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <span className="eyebrow-badge">OUR PROGRAMS</span>
          <h1 className="font-serif-header text-4xl sm:text-5xl text-[#140C08]">
            Programs at e-Gurukulam for <span className="italic">IAS</span>
          </h1>
          <p className="text-base sm:text-lg text-[#2A1E18] leading-relaxed font-medium">
            Online IAS coaching for UPSC, and personal mentoring and guidance for APPSC and TGPSC Group 1 aspirants (no classes for Group 1). You do not study alone: a mentor plans the route with you and checks your progress.
          </p>
          {BATCH_START && (
            <p className="enroll-note inline-block">The next IAS General Studies batch starts on {BATCH_START}. Admissions are open.</p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a href={`tel:${PHONE_TEL}`} className="btn-terracotta-pill inline-flex items-center gap-2 no-underline">
              <Phone className="w-4 h-4" /><span>Call {PHONE_DISPLAY}</span>
            </a>
            <a href="/contact" onClick={go('/contact')} className="btn-terracotta-outline-pill inline-flex items-center gap-2 no-underline">
              <span>Book an appointment</span><ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* LATEST UPDATES (auto from live ticker) */}
      {updates.length > 0 && (
        <section className="section-clean-parchment py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto space-y-4">
            <h2 className="section-title text-2xl sm:text-3xl text-[#140C08] flex items-center gap-2 justify-center">
              <Megaphone className="w-6 h-6 text-[#8C3A27]" aria-hidden="true" />
              <span>Latest updates</span>
            </h2>
            <ul className="card-parchment-3d p-4 sm:p-6 space-y-3 list-none m-0">
              {updates.map((u, i) => {
                const internal = u.link.startsWith('/');
                const inner = (
                  <>
                    <span className="programs-update-text">{u.text}</span>
                    {u.date && <span className="programs-update-date">{u.date}</span>}
                    {u.link && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    {u.summary && <p className="programs-update-summary">{u.summary}</p>}
                  </>
                );
                return (
                  <li key={u.text + i} className="programs-update">
                    {u.link ? (
                      <a
                        href={u.link}
                        onClick={internal ? go(u.link) : undefined}
                        target={internal ? undefined : '_blank'}
                        rel={internal ? undefined : 'noopener noreferrer'}
                        className="programs-update-row no-underline"
                      >{inner}</a>
                    ) : (
                      <div className="programs-update-row">{inner}</div>
                    )}
                    {u.video && (
                      <button type="button" onClick={() => watch(u.video)}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8C3A27] text-[#FEFAF0] text-xs font-bold cursor-pointer min-h-[36px]">
                        <PlayCircle className="w-4 h-4" aria-hidden="true" /> Watch the video
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {updateVideos.length > 0 && (
              <div ref={playerRef} className="pt-4 space-y-3">
                <p className="text-center font-['Kalam'] text-lg text-[#5C4028]">Watch the video that explains these updates</p>
                <PhoneVideoPlayer
                  key={updateVideos.map((v) => v.id).join(',')}
                  items={updateVideos}
                  embedded
                  activeKey={activeVideo}
                />
              </div>
            )}
          </div>
        </section>
      )}


      {/* THREE PROGRAMS */}
      <section className="section-clean-parchment py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <h2 className="section-title text-3xl sm:text-4xl text-[#140C08] text-center">Choose your program</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {PROGRAM_ORDER.map((path) => {
              const p = LANDING_PAGES[path];
              return (
                <article key={path} className="card-parchment-3d p-6 flex flex-col gap-4">
                  <span className="eyebrow-badge self-start">{p.eyebrow}</span>
                  <h3 className="text-2xl text-[#140C08] font-serif-header">{p.h1}</h3>
                  <p className="text-[#2A1E18] leading-relaxed font-sans text-sm sm:text-base">{p.intro[0]}</p>
                  {highlights(p).length > 0 && (
                    <ul className="space-y-2 text-sm text-[#2A1E18] font-sans">
                      {highlights(p).map((b) => (
                        <li key={b} className="flex gap-2"><Check className="w-4 h-4 mt-0.5 shrink-0 text-[#8C3A27]" /><span>{b}</span></li>
                      ))}
                    </ul>
                  )}
                  <a href={path} onClick={go(path)} className="mt-auto btn-terracotta-outline-pill inline-flex items-center justify-center gap-2 no-underline">
                    <span>See full details</span><ArrowRight className="w-4 h-4" />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW MENTORING WORKS */}
      <section className="section-mottled-parchment py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8 text-center">
          <h2 className="section-title text-3xl sm:text-4xl text-[#140C08]">The 5-step journey every aspirant follows</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-left">
            {JOURNEY.map(([name, line], i) => (
              <li key={name} className="card-parchment-3d p-4">
                <span className="font-serif-header text-3xl text-[#8C3A27]">{i + 1}</span>
                <h3 className="text-xl text-[#140C08] font-serif-header">{name}</h3>
                <p className="text-sm text-[#2A1E18] font-sans">{line}</p>
              </li>
            ))}
          </ol>
          <p className="text-[#2A1E18] font-sans max-w-3xl mx-auto">
            The mentor gives direction, the mentee gives commitment. Try before you join: daily current affairs, free resources and free tests are open to everyone.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href="/current-affairs" onClick={go('/current-affairs')} className="btn-terracotta-outline-pill no-underline">Current affairs</a>
            <a href="/resources" onClick={go('/resources')} className="btn-terracotta-outline-pill no-underline">Free resources</a>
            <a href="/test-series" onClick={go('/test-series')} className="btn-terracotta-outline-pill no-underline">Test series</a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-clean-parchment py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <h2 className="section-title text-2xl sm:text-3xl text-[#140C08] text-left">Frequently asked questions</h2>
          <div className="space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="card-parchment-3d p-4 group">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-bold text-[#140C08]">
                  <span>{f.q}</span>
                  <ChevronDown className="w-4 h-4 shrink-0 text-[#8C3A27] group-open:rotate-180 transition-transform" />
                </summary>
                <p className="pt-3 text-[#2A1E18] leading-relaxed font-sans">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-mottled-parchment py-12 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="section-title text-2xl sm:text-3xl text-[#140C08]">Book an appointment</h2>
          <p className="text-[#2A1E18] font-sans">Talk to the mentor about your background, your time and a plan that fits you.</p>
          <a href={`tel:${PHONE_TEL}`} className="btn-terracotta-pill inline-flex items-center gap-2 no-underline">
            <Phone className="w-4 h-4" /><span>Call {PHONE_DISPLAY}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
