import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Play, BookOpen, Smartphone, Dices, ArrowLeft, ArrowRight } from 'lucide-react';
import Link from '../components/Link';
import XFactorCover from '../components/XFactorCover';
import { SERIES, useXFactorRows } from '../utils/xfactor';

// The XFactor Vault: every episode in one place, with search, filters, months and a surprise pick.
// The chosen filters stay in the address, so Back returns to the same list and the list can be shared.
const HAND = { fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 };
const PAGE = 24;
const TYPES = [
  { key: '', label: 'Everything' },
  { key: 'video', label: 'Videos', Icon: Play },
  { key: 'short', label: 'Shorts', Icon: Smartphone },
  { key: 'read', label: 'Reads', Icon: BookOpen },
];
const COLOR = { beyond: ['#E8A33D', '#2A1E18'], daap: ['#8C3A27', '#FEFAF0'], vijaya: ['#2A1E18', '#FEFAF0'] };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const typeOf = (r) => (r.video ? (r.video.short ? 'short' : 'video') : 'read');
const norm = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘'"“”]/g, '');
const monthOf = (r) => { if (!r.ts) return 'More episodes'; const d = new Date(r.ts); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

function start() {
  try {
    const q = new URLSearchParams(window.location.search);
    return {
      series: SERIES.some((s) => s.key === q.get('series')) ? q.get('series') : '',
      type: TYPES.some((t) => t.key === q.get('type')) ? q.get('type') : '',
      sort: q.get('sort') === 'old' ? 'old' : 'new',
      q: q.get('q') || '',
    };
  } catch (e) { return { series: '', type: '', sort: 'new', q: '' }; }
}

export default function XFactorAllPage({ navigate }) {
  const { rows, loading } = useXFactorRows();
  const [f, setF] = useState(start);
  const [shown, setShown] = useState(PAGE);
  const [lit, setLit] = useState('');
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const set = (patch) => { setF((o) => ({ ...o, ...patch })); setShown(PAGE); };
  useEffect(() => {
    try {
      const q = new URLSearchParams();
      if (f.series) q.set('series', f.series);
      if (f.type) q.set('type', f.type);
      if (f.sort === 'old') q.set('sort', 'old');
      if (f.q.trim()) q.set('q', f.q.trim());
      const s = q.toString();
      window.history.replaceState(window.history.state, '', `/xfactor/all${s ? `?${s}` : ''}`);
    } catch (e) { /* ignore */ }
  }, [f]);

  // search + type (used for the series counts), then series
  const found = useMemo(() => {
    const words = norm(f.q).split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (f.type && typeOf(r) !== f.type) return false;
      if (!words.length) return true;
      const hay = norm(`${r.title} ${r.description} ${r.excerpt} ${SERIES.find((s) => s.key === r.section).label} ${r.date}`);
      return words.every((w) => hay.includes(w));
    });
  }, [rows, f.q, f.type]);
  const list = useMemo(() => {
    const l = f.series ? found.filter((r) => r.section === f.series) : [...found];
    if (f.sort === 'old') l.sort((a, b) => (a.ts || Infinity) - (b.ts || Infinity) || a.num - b.num);
    return l;
  }, [found, f.series, f.sort]);
  const groups = useMemo(() => {
    const out = [];
    list.slice(0, shown).forEach((r) => {
      const m = monthOf(r);
      if (!out.length || out[out.length - 1].m !== m) out.push({ m, items: [] });
      out[out.length - 1].items.push(r);
    });
    return out;
  }, [list, shown]);

  // Surprise me: a light runs over the cards, slows down and opens the one it stops on
  const surprise = () => {
    const pool = list.slice(0, shown);
    if (!pool.length || lit) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const go = () => navigate(`/xfactor/${pick.slug}`);
    if (pool.length === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { go(); return; }
    document.getElementById(`v-${pool[0].slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    let at = 0;
    for (let i = 0; i < 12; i++) {
      at += 60 + i * i * 2.2;
      const r = i === 11 ? pick : pool[Math.floor(Math.random() * Math.min(pool.length, 7))];
      timers.current.push(setTimeout(() => {
        setLit(r.slug);
        if (i === 11) document.getElementById(`v-${r.slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, at));
    }
    timers.current.push(setTimeout(go, at + 1100));
  };

  const filtered = f.series || f.type || f.q.trim();

  return (
    <main className="xv min-h-screen bg-[#F1E9DC] text-[#2A1E18]">
      <section className="relative overflow-hidden bg-[#2A1E18] text-[#FEFAF0] px-4 sm:px-6 lg:px-8 pt-8 pb-20">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#FEFAF0 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <span aria-hidden="true" className="xv-bigx absolute -right-6 -top-16 leading-none select-none" style={{ ...HAND, fontSize: 'clamp(16rem, 34vw, 30rem)', color: '#8C3A27' }}>X</span>
        <div className="relative max-w-6xl mx-auto">
          <Link to="/xfactor" navigate={navigate} className="inline-flex items-center gap-2 text-sm font-bold text-[#E8A33D] no-underline hover:underline underline-offset-4"><ArrowLeft className="w-4 h-4" /> Back to XFactor</Link>
          <h1 className="mt-4 leading-none" style={{ ...HAND, color: '#FEFAF0', fontSize: 'clamp(3rem, 8vw, 6rem)', textShadow: '5px 5px 0 #8C3A27' }}>The <span style={{ color: '#E8A33D' }}>Vault</span></h1>
          <p className="mt-4 text-lg text-[#D9C7B0] font-medium max-w-xl">Every XFactor episode in one place. Search it, filter it, or let the dice choose for you.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl">
            <label className="flex-1 flex items-center gap-3 rounded-2xl bg-[#FEFAF0] border-2 border-[#E8A33D] px-4 min-h-[54px]" style={{ boxShadow: '5px 5px 0 #8C3A27' }}>
              <Search className="w-5 h-5 text-[#8C3A27] shrink-0" aria-hidden="true" />
              <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search a topic, for example Ancient India" aria-label="Search episodes" className="xv-input w-full bg-transparent outline-none text-[#2A1E18] text-base font-medium" />
              {f.q && <button type="button" onClick={() => set({ q: '' })} aria-label="Clear search" className="cursor-pointer p-1"><X className="w-4 h-4" /></button>}
            </label>
            <button type="button" onClick={surprise} disabled={!list.length} className="xv-dice shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#E8A33D] text-[#2A1E18] border-2 border-[#FEFAF0] px-6 min-h-[54px] text-xl cursor-pointer disabled:opacity-50" style={{ ...HAND, boxShadow: '5px 5px 0 #8C3A27' }}>
              <Dices className="w-6 h-6" aria-hidden="true" /> Surprise me
            </button>
          </div>
        </div>
      </section>

      <section className="relative -mt-10 px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-3xl border-2 border-[#2A1E18] bg-[#FEFAF0] p-4 sm:p-5 space-y-3" style={{ boxShadow: '6px 6px 0 #2A1E18' }}>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Series">
              {[{ key: '', label: 'All series' }, ...SERIES].map((s) => {
                const on = f.series === s.key;
                const c = s.key ? COLOR[s.key] : ['#2A1E18', '#FEFAF0'];
                const n = s.key ? found.filter((r) => r.section === s.key).length : found.length;
                return (
                  <button key={s.key} type="button" aria-pressed={on} onClick={() => set({ series: s.key })} className="rounded-full border-2 border-[#2A1E18] px-4 min-h-[42px] text-sm font-bold cursor-pointer transition-transform hover:-translate-y-0.5" style={on ? { background: c[0], color: c[1], boxShadow: '3px 3px 0 #D5C3B0' } : { background: 'transparent', color: '#2A1E18' }}>
                    {s.label} <span className="opacity-70">{n}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {TYPES.map(({ key, label, Icon }) => (
                <button key={key} type="button" aria-pressed={f.type === key} onClick={() => set({ type: key })} className={`inline-flex items-center gap-1.5 rounded-lg px-3 min-h-[38px] text-sm font-bold cursor-pointer ${f.type === key ? 'bg-[#8C3A27] text-[#FEFAF0]' : 'text-[#5C4028] hover:bg-[#F1E9DC]'}`}>
                  {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}{label}
                </button>
              ))}
              <button type="button" onClick={() => set({ sort: f.sort === 'new' ? 'old' : 'new' })} className="sm:ml-auto text-sm font-bold text-[#8C3A27] underline underline-offset-4 cursor-pointer min-h-[38px] px-2">{f.sort === 'new' ? 'Newest first' : 'Oldest first'}</button>
            </div>
          </div>

          <p className="mt-6 text-sm font-bold text-[#5C4028]" aria-live="polite">
            {loading ? 'Opening the vault…' : `${list.length} ${list.length === 1 ? 'episode' : 'episodes'}${filtered ? ' found' : ''}`}
          </p>

          {!loading && !list.length && (
            <div className="mt-6 rounded-3xl border-2 border-dashed border-[#8C3A27] p-12 text-center">
              <p className="text-4xl" style={HAND}>{filtered ? 'Nothing here yet' : 'Coming soon'}</p>
              {filtered && <button type="button" onClick={() => set({ series: '', type: '', q: '' })} className="btn-terracotta-pill mt-5 inline-flex cursor-pointer">Show all episodes</button>}
            </div>
          )}

          {groups.map((g) => (
            <section key={g.m + g.items[0].slug} className="mt-8">
              <div className="flex items-center gap-4">
                <h2 className="shrink-0 leading-none" style={{ ...HAND, fontSize: '2rem', color: '#8C3A27' }}>{g.m}</h2>
                <span aria-hidden="true" className="flex-1 border-t-2 border-dashed border-[#8C3A27]/40" />
              </div>
              <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((v) => {
                  const t = TYPES.find((x) => x.key === typeOf(v));
                  const s = SERIES.find((x) => x.key === v.section);
                  return (
                    <Link key={v.slug} id={`v-${v.slug}`} to={`/xfactor/${v.slug}`} navigate={navigate} className={`xv-card flex flex-col rounded-2xl border-2 border-[#2A1E18] bg-[#FEFAF0] overflow-hidden no-underline text-[#2A1E18] ${lit === v.slug ? 'xv-lit' : ''}`}>
                      <span className="relative block aspect-video overflow-hidden bg-[#2A1E18] border-b-2 border-[#2A1E18]">
                        <XFactorCover item={v} />
                        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#FEFAF0] border border-[#2A1E18] px-2.5 py-1 text-[11px] font-bold"><t.Icon className="w-3 h-3" aria-hidden="true" />{t.label.replace(/s$/, '')}</span>
                      </span>
                      <span className="flex flex-col flex-1 gap-2 p-4">
                        <span className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="rounded px-2 py-0.5" style={{ background: COLOR[v.section][0], color: COLOR[v.section][1] }}>{s.label}</span>
                          {v.date && <span className="text-[#8C3A27]">{v.date}</span>}
                        </span>
                        <span className="text-[1.5rem] leading-[1.15] line-clamp-3" style={HAND}>{v.title}</span>
                        {(v.description || v.excerpt) && <span className="text-sm leading-snug text-[#5C4028] line-clamp-2">{v.description || v.excerpt}</span>}
                        <span className="mt-auto pt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#8C3A27]">{v.video ? 'Watch and read' : 'Read now'} <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

          {list.length > shown && (
            <div className="mt-10 text-center">
              <button type="button" onClick={() => setShown(shown + PAGE)} className="btn-terracotta-pill inline-flex cursor-pointer">Show more ({list.length - shown} left)</button>
            </div>
          )}
        </div>
      </section>
      <style>{`
        .xv-input::-webkit-search-cancel-button{display:none}
        .xv-bigx{transform:rotate(10deg);opacity:.55;animation:xvSway 9s ease-in-out infinite}
        .xv-dice svg{transition:transform .5s cubic-bezier(.2,1.6,.4,1)}
        .xv-dice:hover svg{transform:rotate(200deg) scale(1.15)}
        .xv-card{box-shadow:5px 5px 0 #2A1E18;transition:transform .25s ease,box-shadow .25s ease}
        .xv-card:hover{transform:translate(-2px,-5px) rotate(-.6deg);box-shadow:9px 10px 0 #8C3A27}
        .xv-lit{transform:scale(1.05) rotate(-1.5deg);box-shadow:0 0 0 6px #E8A33D,10px 12px 0 4px #8C3A27!important;z-index:5}
        @keyframes xvSway{0%,100%{transform:rotate(10deg)}50%{transform:rotate(4deg) translateY(10px)}}
        @media (prefers-reduced-motion: reduce){.xv-bigx{animation:none}.xv-card,.xv-dice svg{transition:none}}
      `}</style>
    </main>
  );
}
