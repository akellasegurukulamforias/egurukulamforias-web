import React, { useEffect, useMemo, useState } from 'react';
import { Play, ArrowLeft, Calendar, Tag, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import Link from '../components/Link';
import XFactorCover from '../components/XFactorCover';
import { cleanDocHtml } from '../utils/cleanDocHtml.js';
import { SERIES, CHANNEL_URL, useXFactorRows, loadXFactorItem, plainText } from '../utils/xfactor';
import { SITE, DEFAULT_IMAGE, xfactorSeo, videoLd, xfactorArticleLd } from '../utils/seo';

// One XFactor video on its own page: /xfactor/<slug>
// The list comes from /data/xfactor-meta.json, the full text of this video from /data/xfactor/<slug>.json.
//
// Layout: video and title fixed on the left, notes scroll on the right.

const BODY_CLASS = "doc-article-content editorial-article-body prose prose-stone max-w-none text-stone-800 text-base md:text-lg leading-relaxed font-sans select-text [&_h1]:text-2xl sm:[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:font-serif [&_h1]:text-[#6C1D18] [&_h1]:mt-8 [&_h1]:mb-4 [&_h1]:border-b [&_h1]:border-[#D5C3B0]/60 [&_h1]:pb-2 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:font-serif [&_h2]:text-[#6C1D18] [&_h2]:mt-7 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:border-[#D5C3B0]/60 [&_h2]:pb-1.5 [&_h2]:text-left [&_h2_*]:text-inherit [&_h2_strong]:text-inherit [&_h2_b]:text-inherit [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-bold [&_h3]:font-serif [&_h3]:text-[#8B261E] [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-5 [&_p]:leading-relaxed [&_p]:text-[#2C221E] [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:mb-5 [&_ul]:text-[#3D3028] [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:mb-5 [&_ol]:text-[#3D3028] [&_li]:leading-relaxed [&_strong]:font-bold [&_strong]:text-[#140C08] [&_b]:font-bold [&_b]:text-[#140C08] [&_blockquote]:border-l-4 [&_blockquote]:border-[#8C3A27] [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-[#5C4028] [&_blockquote]:my-6 [&_blockquote]:bg-[#8C3A27]/5 [&_blockquote]:py-3 [&_blockquote]:pr-4 [&_blockquote]:rounded-r-xl [&_img]:rounded-2xl [&_img]:shadow-lg [&_img]:mx-auto [&_img]:my-6 [&_img]:max-h-[500px] [&_img]:object-contain [&_img]:block [&_img]:border [&_img]:border-[#D5C3B0]/40 [&_table]:w-full [&_table]:border-collapse [&_table]:my-6 [&_table]:rounded-xl [&_table]:overflow-hidden [&_td]:border [&_td]:border-[#D5C3B0] [&_td]:p-3 [&_td]:text-sm [&_th]:border [&_th]:border-[#D5C3B0] [&_th]:p-3 [&_th]:bg-[#FAF6EE] [&_th]:font-bold [&_th]:text-[#6C1D18] [&_th]:text-sm [&_a]:text-[#8C3A27] hover:[&_a]:text-[#6C1D18] [&_a]:underline [&_a]:underline-offset-2";

function ensure(selector, create) {
  let el = document.querySelector(selector);
  if (!el) { el = create(); document.head.appendChild(el); }
  return el;
}

export default function XFactorDetailPage({ slug, navigate }) {
  const { rows, loading } = useXFactorRows();
  const [playing, setPlaying] = useState(false);
  const [body, setBody] = useState(null);
  const [bodyLoading, setBodyLoading] = useState(true);

  const v = useMemo(() => rows.find((r) => r.slug === String(slug).toLowerCase()), [rows, slug]);
  const series = v ? SERIES.find((s) => s.key === v.section) : null;
  const sameSeries = useMemo(() => (v ? rows.filter((r) => r.section === v.section) : []), [rows, v]);
  const idx = v ? sameSeries.findIndex((r) => r.slug === v.slug) : -1;
  const nextVideo = idx > 0 ? sameSeries[idx - 1] : null;
  const prevVideo = idx >= 0 && idx < sameSeries.length - 1 ? sameSeries[idx + 1] : null;

  useEffect(() => {
    if (!v) return undefined;
    let alive = true;
    setBodyLoading(true);
    loadXFactorItem(v.slug).then((item) => {
      if (!alive) return;
      if (item && item.content) {
        let html = item.content;
        if (item.isHtml) { try { html = cleanDocHtml(item.content); } catch (e) { /* keep raw */ } }
        else html = '<p>' + item.content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br/>') + '</p>';
        // Without a video the first picture is already shown as the banner, so do not repeat it in the text
        if (!v.video && v.image && v.imageFromContent) html = html.replace(/<img[^>]*>/i, '').replace(/<(p|figure|div)[^>]*>\s*<\/\1>/i, '');
        setBody({ html, text: plainText(item.content) });
      } else {
        setBody('');
      }
      setBodyLoading(false);
    });
    return () => { alive = false; };
  }, [v]);

  // reading progress + paragraphs fade up as they appear
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(1, window.scrollY / h) : 0);
      setShowTop(window.scrollY > 700);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!body || !body.html || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const kids = Array.from(document.querySelectorAll('.xf-notes > .editorial-article-body > *'));
    kids.forEach((k) => k.classList.add('xf-kid'));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('xf-kid-in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    kids.forEach((k) => io.observe(k));
    return () => io.disconnect();
  }, [body]);

  useEffect(() => {
    if (!v) return undefined;
    const url = `${SITE}/xfactor/${v.slug}`;
    const image = v.video ? `https://i.ytimg.com/vi/${v.video.id}/hqdefault.jpg` : v.image || DEFAULT_IMAGE;
    const seo = xfactorSeo({ title: v.title, description: v.description || v.excerpt, series: series ? series.label : '', hasVideo: Boolean(v.video) });
    document.title = seo.title;
    const setMeta = (attr, key, val) => {
      ensure(`meta[${attr}="${key}"]`, () => { const m = document.createElement('meta'); m.setAttribute(attr, key); return m; }).setAttribute('content', val);
    };
    setMeta('name', 'description', seo.description);
    setMeta('property', 'og:type', v.video ? 'video.other' : 'article');
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:title', seo.title);
    setMeta('name', 'twitter:description', seo.description);
    setMeta('name', 'twitter:image', image);
    ensure('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l; }).setAttribute('href', url);
    document.getElementById('xf-ld')?.remove();
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = 'xf-ld';
    ld.text = JSON.stringify(v.video
      ? videoLd({ title: v.title, description: seo.description, id: v.video.id, date: v.isoDate, url })
      : xfactorArticleLd({ title: v.title, description: seo.description, image: v.image, date: v.isoDate, url }));
    document.head.appendChild(ld);
    return () => {
      document.getElementById('xf-ld')?.remove();
      document.querySelector('meta[property="og:type"]')?.setAttribute('content', 'website');
    };
  }, [v, body, series]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FFFDF8] py-12 px-4">
        <div className="max-w-4xl mx-auto py-8 space-y-4 animate-pulse">
          <div className="h-10 w-3/4 bg-[#D5C3B0]/25 rounded" />
          <div className="aspect-video w-full bg-[#D5C3B0]/20 rounded-3xl" />
        </div>
      </main>
    );
  }

  if (!v) {
    return (
      <main className="min-h-screen bg-[#FFFDF8] text-[#221814] py-16 px-4">
        <div className="max-w-xl mx-auto text-center space-y-4 bg-[#FAF6EE] p-8 rounded-3xl border border-[#D5C3B0]">
          <h1 className="font-serif-header text-2xl font-bold">Page not found</h1>
          <p className="text-sm font-serif italic text-[#5C4028]">This XFactor page may have been moved or is not published yet.</p>
          <Link to="/xfactor" navigate={navigate} className="btn-terracotta-outline-pill text-xs py-2.5 px-6 font-serif font-bold inline-flex no-underline">← All XFactor</Link>
        </div>
      </main>
    );
  }

  // ---------- shared pieces ----------
  // A Short is vertical (9:16): tall player on the left, title and text on the right
  const tall = Boolean(v.video && v.video.short);
  const player = !v.video ? (
    <div className="relative w-full overflow-hidden rounded-3xl border border-[#D5C3B0] shadow-xl" style={{ aspectRatio: '16 / 9' }}>
      <XFactorCover item={v} large />
    </div>
  ) : (
    <div className="w-full overflow-hidden rounded-3xl border border-[#D5C3B0] shadow-xl bg-black" style={tall ? { aspectRatio: '9 / 16', width: 'min(100%, 380px, calc((100vh - var(--site-header-height, 134px) - 48px) * 0.5625))', minWidth: 'min(100%, 250px)', margin: '0 auto' } : { aspectRatio: '16 / 9' }}>
      {playing ? (
        <iframe
          className="w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${v.video.id}?autoplay=1&rel=0&playsinline=1`}
          title={v.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${v.title}`} className="relative w-full h-full group cursor-pointer">
          <XFactorCover item={v} large wide={!tall} />
          <span className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-[#8C3A27] border-2 border-[#FEFAF0] flex items-center justify-center group-hover:scale-110 transition-transform">
            <Play size={32} fill="#FEFAF0" color="#FEFAF0" className="ml-1" />
          </span>
        </button>
      )}
    </div>
  );

  const summary = v.description && (
    <div itemProp="description" className="p-5 sm:p-6 rounded-2xl bg-[#F4ECE1] border-l-4 border-[#8C3A27] text-[#3D3028] font-serif italic text-base sm:text-lg leading-relaxed shadow-2xs whitespace-pre-line">
      {v.description}
    </div>
  );

  const badges = (
    <div className="flex items-center gap-2 text-xs flex-wrap">
      <span className="inline-flex items-center gap-1.5 font-mono text-[#8C3A27] font-bold bg-[#8C3A27]/10 px-3 py-1 rounded-md border border-[#8C3A27]/20">
        <Tag className="w-3.5 h-3.5" /><span>{series.label}</span>
      </span>
      {v.date && (
        <span className="inline-flex items-center gap-1.5 font-serif text-[#7A6B5D] italic font-semibold">
          <Calendar className="w-3.5 h-3.5 text-[#8C3A27]" /><span>{v.date}</span>
        </span>
      )}
    </div>
  );

  const backBtn = (
    <button type="button" onClick={() => navigate('/xfactor')} className="inline-flex items-center gap-2 text-xs sm:text-sm font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] transition-colors cursor-pointer group">
      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /><span>Back to XFactor</span>
    </button>
  );

  const textBlock = body && body.html ? (
    <div itemProp="articleBody" className={BODY_CLASS} dangerouslySetInnerHTML={{ __html: body.html }} />
  ) : bodyLoading ? (
    <div className="py-8 space-y-4 animate-pulse">
      {['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-5/6'].map((w, i) => <div key={i} className={`h-4 ${w} bg-[#D5C3B0]/20 rounded`} />)}
    </div>
  ) : null;

  const bottomNav = (
    <div className="bg-[#FAF6EE] p-5 sm:p-6 rounded-3xl border border-[#D5C3B0] shadow-sm flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3 min-w-0 w-full sm:w-auto">
        <Link to="/xfactor/all" navigate={navigate} className="btn-terracotta-outline-pill text-xs py-2.5 px-6 font-serif font-bold cursor-pointer shrink-0 w-full sm:w-auto inline-flex items-center justify-center no-underline">
          <span>← All episodes</span>
        </Link>
        {prevVideo && (
          <Link to={`/xfactor/${prevVideo.slug}`} navigate={navigate} title={prevVideo.title} className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer text-xs font-serif font-bold text-[#221814] no-underline">
            <ChevronLeft className="w-4 h-4 text-[#8C3A27] group-hover:-translate-x-0.5 transition-transform shrink-0" /><span>Previous</span>
          </Link>
        )}
        <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="hidden md:inline-flex items-center gap-1.5 text-xs font-serif font-bold text-[#8C3A27] no-underline hover:underline">
          <span>Subscribe on YouTube</span><ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      {nextVideo && (
        <Link to={`/xfactor/${nextVideo.slug}`} navigate={navigate} className="flex items-center justify-end text-right gap-3 p-3 sm:p-3.5 px-5 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer no-underline max-w-full">
          <div className="space-y-0.5 min-w-0 overflow-hidden text-right">
            <span className="text-[10px] font-mono uppercase font-bold text-[#8C3A27] tracking-wider block">READ NEXT</span>
            <p className="text-xs sm:text-sm font-serif font-bold text-[#221814] truncate break-words group-hover:text-[#8C3A27] transition-colors">{nextVideo.title}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#8C3A27] shrink-0 group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
    </div>
  );

  const titleBlock = (
    <>
              <h1 itemProp="name" className="text-[#6C1D18] font-serif font-bold leading-tight" style={{ fontSize: 'clamp(1.6rem, 2.4vw, 2.3rem)' }}>{v.title}</h1>
              {summary}
              <div className="flex flex-wrap gap-2">
                {prevVideo && <Link to={`/xfactor/${prevVideo.slug}`} navigate={navigate} className="btn-terracotta-outline-pill text-xs py-2 px-4 font-serif font-bold no-underline">← Previous</Link>}
                {nextVideo && <Link to={`/xfactor/${nextVideo.slug}`} navigate={navigate} className="btn-terracotta-pill text-xs py-2 px-4 font-serif font-bold no-underline">Read next →</Link>}
              </div>
    </>
  );
  const notes = textBlock && <div className={`xf-d-right xf-notes ${tall ? '' : 'lg:col-span-3'} bg-[#FFFDF8] rounded-3xl border-2 border-[#2A1E18] p-5 sm:p-10`} style={{ boxShadow: '8px 8px 0 #8C3A27' }}>
              <p className="text-xs font-bold tracking-[0.25em] text-[#8C3A27] mb-4 inline-flex items-center gap-2"><span className="inline-block w-8 h-[3px] bg-[#8C3A27]" />{v.video ? 'NOTES FROM THIS VIDEO' : series.label.toUpperCase()}</p>
              {textBlock}
            </div>;

  // ---------- LAYOUT: SPLIT ----------
  {
    return (
      <main className="xf-detail min-h-screen bg-[#F4ECE1] text-[#221814] py-8 px-4 sm:px-6 lg:px-8 select-text">
        <div aria-hidden="true" className="fixed left-0 right-0 z-[55] h-1 bg-transparent pointer-events-none" style={{ top: 'var(--site-header-height, 134px)' }}>
          <div className="h-full bg-[#8C3A27]" style={{ width: `${progress * 100}%`, transition: 'width .1s linear' }} />
        </div>
        <article itemScope itemType={v.video ? 'https://schema.org/VideoObject' : 'https://schema.org/Article'} className="max-w-7xl mx-auto">
          <div className="xf-d-in mb-6 flex items-center justify-between gap-4 flex-wrap">{backBtn}{badges}</div>
          <div className={tall ? 'xf-tall grid gap-8 items-start' : textBlock ? 'grid lg:grid-cols-5 gap-8 items-start' : 'max-w-3xl mx-auto'}>
            <aside className={`xf-d-left space-y-5 ${tall ? 'lg:sticky' : textBlock ? 'lg:col-span-2 lg:sticky' : ''}`} style={{ top: 'calc(var(--site-header-height, 134px) + 16px)' }}>
              <div className="xf-player-wrap">{player}</div>
              {!tall && titleBlock}
            </aside>
            {tall ? <div className="min-w-0 space-y-6"><div className="space-y-5">{titleBlock}</div>{notes}</div> : notes}
          </div>
          <div className="xf-d-in mt-8">{bottomNav}</div>
        </article>
        <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className={`fixed right-5 bottom-5 z-50 w-12 h-12 rounded-full bg-[#8C3A27] text-[#FEFAF0] border-2 border-[#2A1E18] shadow-lg cursor-pointer flex items-center justify-center transition-all duration-300 ${showTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
          <ChevronRight className="w-5 h-5 -rotate-90" />
        </button>
        <style>{`
          @media (min-width:1024px){.xf-tall{grid-template-columns:min(380px, calc((100vh - var(--site-header-height, 134px) - 48px) * 0.5625)) minmax(0,1fr)}}
          .xf-notes .editorial-article-body :is(h1,h2,h3){line-height:1.45!important}
          .xf-d-in{animation:xfdUp .7s .05s ease both}
          .xf-d-left{animation:xfdLeft .8s .1s cubic-bezier(.2,.9,.25,1) both}
          .xf-d-right{animation:xfdUp .9s .25s cubic-bezier(.2,.9,.25,1) both}
          .xf-player-wrap{transition:transform .3s ease}
          .xf-player-wrap:hover{transform:translateY(-4px) rotate(-.6deg)}
          .xf-kid{opacity:0;transform:translateY(22px);transition:opacity .6s ease, transform .6s ease}
          .xf-kid-in{opacity:1;transform:none}
          .xf-notes .editorial-article-body h2::before{content:'';display:block;width:0;height:3px;background:#8C3A27;margin-bottom:12px;transition:width .8s .2s ease}
          .xf-notes .editorial-article-body h2.xf-kid-in::before{width:56px}
          @keyframes xfdUp{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
          @keyframes xfdLeft{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
          @media (prefers-reduced-motion: reduce){.xf-d-in,.xf-d-left,.xf-d-right{animation:none}.xf-kid{opacity:1;transform:none;transition:none}.xf-player-wrap{transition:none}}
        `}</style>
      </main>
    );
  }
}
