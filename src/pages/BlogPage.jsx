import React, { useMemo, useState, useEffect } from 'react';
import { 
  ExternalLink, 
  BookOpen, 
  Calendar, 
  Tag, 
  Loader2,
  Search,
  X
} from 'lucide-react';
import { useCMSData } from '../hooks/useCMSData';
import { createSlug, getDirectImageUrl } from './CurrentAffairsReader';
import { sortCurrentAffairsByDate, formatDisplayDate, parseDateToTimestamp } from '../utils/dateUtils';
import RisingDawnLoader from '../components/RisingDawnLoader';
import { SectionDivider } from '../components/Artworks';
import Link from '../components/Link';


const PAGE_SIZE = 12;

// Subject keywords, matched against the Category text written in the Google Sheet.
const SUBJECTS = [
  ['Polity & Governance', /governance|polity|constitution|parliament|federal|e-governance|regulatory/i],
  ['Economy', /econom|finance|budget|banking|trade|infrastructure/i],
  ['International Relations', /international|foreign|diplomac|geopolit|bilateral/i],
  ['Environment', /environment|climate|biodiversity|ecolog|disaster|wildlife/i],
  ['Science & Tech', /science|technolog|cyber|space|artificial intelligence/i],
  ['Society & Social Justice', /society|social|health|education|women|gender/i],
  ['Geography', /geograph/i],
  ['History & Culture', /heritage|culture|history/i],
  ['Internal Security', /internal security|cyber ?security|defen[cs]e|terror/i],
  ['Agriculture', /agricultur|farm/i],
  ['Ethics', /ethic/i],
];
const PAPERS = ['GS I', 'GS II', 'GS III', 'GS IV', 'Essay'];

function describeArticle(item) {
  const cat = String(item?.Category || item?.category || '');
  const papers = [];
  const re = /GS\s*(?:Paper\s*)?(IV|III|II|I)\b/gi;
  let m;
  while ((m = re.exec(cat)) !== null) {
    const label = 'GS ' + m[1].toUpperCase();
    if (!papers.includes(label)) papers.push(label);
  }
  if (/\bessay\b/i.test(cat)) papers.push('Essay');
  papers.sort((a, b) => PAPERS.indexOf(a) - PAPERS.indexOf(b));
  const subjects = SUBJECTS.filter(([, rx]) => rx.test(cat)).map(([name]) => name);
  const ts = parseDateToTimestamp(item?.Date || item?.date);
  const d = ts ? new Date(ts) : null;
  const mkey = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : 'undated';
  const mlabel = d ? d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }) : 'Earlier';
  return { item, papers, subjects, mkey, mlabel };
}

export default function BlogPage({ navigate }) {
  const CURRENT_AFFAIRS_URL = "https://www.iasmentoring.com/current_affairs.html";
  const { data, loading } = useCMSData();

  // Support both data?.articles and data?.currentAffairs with safe nullish fallback
  const rawArticles = Array.isArray(data?.articles)
    ? data.articles
    : Array.isArray(data?.currentAffairs)
      ? data.currentAffairs
      : [];

  // Ensure current affairs dispatches are strictly ordered by date descending (latest first)
  const sortedCurrentAffairs = useMemo(() => {
    return sortCurrentAffairsByDate(rawArticles.filter(item => item && typeof item === 'object'));
  }, [rawArticles]);

  const [paper, setPaper] = useState('All');
  const [subject, setSubject] = useState('All');
  const [month, setMonth] = useState('All');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => { setVisible(PAGE_SIZE); }, [paper, subject, month, query]);

  const described = useMemo(() => sortedCurrentAffairs.map(describeArticle), [sortedCurrentAffairs]);

  const paperCounts = useMemo(() => {
    const c = {};
    described.forEach(a => a.papers.forEach(p => { c[p] = (c[p] || 0) + 1; }));
    return c;
  }, [described]);

  const subjectCounts = useMemo(() => {
    const c = {};
    described.forEach(a => a.subjects.forEach(x => { c[x] = (c[x] || 0) + 1; }));
    return c;
  }, [described]);

  const months = useMemo(() => {
    const seen = new Map();
    described.forEach(a => { if (!seen.has(a.mkey)) seen.set(a.mkey, { key: a.mkey, label: a.mlabel, count: 0 }); seen.get(a.mkey).count++; });
    return Array.from(seen.values());
  }, [described]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return described.filter(a => {
      if (paper !== 'All' && !a.papers.includes(paper)) return false;
      if (subject !== 'All' && !a.subjects.includes(subject)) return false;
      if (month !== 'All' && a.mkey !== month) return false;
      if (q) {
        const it = a.item;
        const hay = `${it?.Title || it?.title || ''} ${it?.Short_Summary || it?.short_summary || ''} ${it?.Category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [described, paper, subject, month, query]);

  const shown = filtered.slice(0, visible);
  const groups = useMemo(() => {
    const g = [];
    shown.forEach(a => {
      const last = g[g.length - 1];
      if (last && last.key === a.mkey) last.list.push(a);
      else g.push({ key: a.mkey, label: a.mlabel, list: [a] });
    });
    return g;
  }, [shown]);

  const hasFilter = paper !== 'All' || subject !== 'All' || month !== 'All' || query.trim() !== '';
  const clearFilters = () => { setPaper('All'); setSubject('All'); setMonth('All'); setQuery(''); };

  const handleOpenArticle = (item) => {
    if (!item || typeof item !== 'object') return;
    const title = item?.Title || item?.title || 'Current Affairs';
    const rawSlug = item?.Slug || item?.slug || createSlug(title);
    let slug = rawSlug;
    try {
      slug = decodeURIComponent(rawSlug);
    } catch (e) {
      slug = rawSlug;
    }
    navigate(`/current-affairs/${encodeURIComponent(slug || createSlug(title))}`);
  };

  // If initial load is in progress and no cached items exist yet, display branded rising dawn loader
  if (loading && sortedCurrentAffairs.length === 0) {
    return (
      <RisingDawnLoader
        isReady={false}
        label="Hydrating Daily Dispatches..."
        sublabel="e-Gurukulam for IAS • The Dawn of Knowledge"
        fullScreen={true}
      />
    );
  }

  return (
    <div className="space-y-0 relative min-h-screen bg-[#FFFDF8]">
      
      {/* 1. HERO SECTION */}
      <section className="section-mottled-parchment py-16 md:py-20 text-center px-4 sm:px-6 lg:px-8 border-b border-[#D5C3B0]/40">
        <div className="max-w-4xl mx-auto space-y-3">
          
          <h1 className="font-serif-header text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#221814] leading-tight">
            Daily Current Affairs &amp; Analysis
          </h1>

          <p className="font-serif italic text-base sm:text-lg text-[#3D3028] font-semibold max-w-2xl mx-auto leading-relaxed">
            “Understand What Is Happening Around You.”
          </p>

        </div>
      </section>

      {/* GLOWING GHEE LAMP / FLAME DIVIDER */}
      <SectionDivider />

      {/* 2. DYNAMIC GOOGLE SHEET CMS CURRENT AFFAIRS SECTION */}
      <section className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 bg-[#FAF6EE] border-b border-[#D5C3B0]/40">
        <div className="max-w-7xl mx-auto space-y-8">

          {/* LOADING STATE */}
          {loading && (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#8C3A27] animate-spin mx-auto" />
              <p className="text-xs font-serif italic text-[#7A6B5D] font-bold">
                Fetching latest current affairs dispatches...
              </p>
            </div>
          )}

          {/* FILTERS */}
          {!loading && sortedCurrentAffairs.length > 0 && (
            <div className="ca-filters">
              <label className="ca-search">
                <Search className="w-4 h-4" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search current affairs…"
                  aria-label="Search current affairs"
                />
              </label>

              <label className="ca-select">
                <span>GS Paper</span>
                <select value={paper} onChange={(e) => setPaper(e.target.value)} aria-label="Filter by GS paper">
                  <option value="All">All papers</option>
                  {PAPERS.filter(p => paperCounts[p]).map(p => (
                    <option key={p} value={p}>{p} ({paperCounts[p]})</option>
                  ))}
                </select>
              </label>

              <label className="ca-select">
                <span>Subject</span>
                <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Filter by subject">
                  <option value="All">All subjects</option>
                  {SUBJECTS.map(([name]) => name).filter(n => subjectCounts[n]).map(n => (
                    <option key={n} value={n}>{n} ({subjectCounts[n]})</option>
                  ))}
                </select>
              </label>

              <label className="ca-select">
                <span>Month</span>
                <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Filter by month">
                  <option value="All">All months</option>
                  {months.map(mo => (
                    <option key={mo.key} value={mo.key}>{mo.label} ({mo.count})</option>
                  ))}
                </select>
              </label>

              <p className="ca-result-count" aria-live="polite">
                {Math.min(visible, filtered.length)} of {filtered.length} articles
                {hasFilter && (
                  <button type="button" className="ca-clear" onClick={clearFilters}>
                    <X className="w-3.5 h-3.5" /> Clear
                  </button>
                )}
              </p>
            </div>
          )}

          {/* CONTENT, GROUPED BY MONTH (LATEST FIRST) */}
          {!loading && filtered.length > 0 ? (
            <div className="space-y-10">
              {groups.map(g => (
                <div key={g.key} className="space-y-5">
                  <h2 className="ca-month-heading">{g.label}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {g.list.map(({ item, papers, subjects }) => {
                      if (!item || typeof item !== 'object') return null;
                      const idx = 0;
                      const title = item?.Title || item?.title || 'Current Affairs';
                      const date = formatDisplayDate(item?.Date || item?.date) || '';
                      const shortSummary = item?.Short_Summary || item?.short_summary || item?.Summary || item?.summary || item?.Description || item?.description || item?.content || '';
                      const rawBanner = item?.Banner_Image || item?.banner_image || item?.Banner || item?.banner || item?.Image || item?.image;
                      const bannerImage = getDirectImageUrl(rawBanner);
                      const rawSlug = item?.Slug || item?.slug || createSlug(title);
                      let slug = rawSlug;
                      try { slug = decodeURIComponent(rawSlug); } catch (e) { slug = rawSlug; }
                      const articleUrl = `/current-affairs/${encodeURIComponent(slug || createSlug(title))}`;

                      return (
                          <Link 
                            key={item?.slug || item?.Slug || title + idx} 
                            to={articleUrl}
                            navigate={navigate}
                            state={{ article: item }}
                            className="card-parchment-3d rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0] overflow-hidden flex flex-col justify-between hover:border-[#8C3A27] transition-all shadow-sm group text-left cursor-pointer no-underline block"
                          >
                            {/* Banner Image */}
                            {bannerImage && (
                              <div className="w-full h-48 overflow-hidden bg-black/5 relative">
                                <img 
                                  src={bannerImage} 
                                  alt={title} 
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.style.display = 'none';
                                  }}
                                />
                              </div>
                            )}

                            <div className="p-6 space-y-3 flex-1">
                              {/* Date & Category Badge */}
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="flex flex-wrap items-center gap-1.5">
                                  {(papers.length ? papers : ['General Studies']).map(pp => (
                                    <span key={pp} className="inline-flex items-center gap-1 font-mono text-[#8C3A27] font-bold bg-[#8C3A27]/10 px-2.5 py-1 rounded-md border border-[#8C3A27]/20">
                                      <Tag className="w-3 h-3" />
                                      <span>{pp}</span>
                                    </span>
                                  ))}
                                </span>
                                <span className="inline-flex items-center gap-1 font-serif text-[#7A6B5D] italic font-semibold">
                                  <Calendar className="w-3 h-3" />
                                  <span>{date}</span>
                                </span>
                              </div>

                              {/* Title */}
                              <h3 className="font-serif-header text-lg font-bold text-[#221814] leading-snug group-hover:text-[#8C3A27] transition-colors">
                                {title}
                              </h3>

                              {subjects.length > 0 && (
                                <p className="ca-subject-line">{subjects.slice(0, 3).join(' · ')}</p>
                              )}

                              {/* Short Summary */}
                              {shortSummary && (
                                <p className="text-xs sm:text-sm text-[#3D3028] font-sans font-medium leading-relaxed line-clamp-3">
                                  {shortSummary}
                                </p>
                              )}
                            </div>

                            {/* Action Button (Styled visual pill inside anchor) */}
                            <div className="p-6 pt-0">
                              <span
                                className="w-full inline-flex items-center justify-center gap-2 btn-terracotta-outline-pill text-xs py-2.5 px-4 font-serif font-bold transition-all cursor-pointer group/btn group-hover:bg-[#8C3A27] group-hover:text-white"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>READ FULL ANALYSIS →</span>
                              </span>
                            </div>
                          </Link>

                      );
                    })}
                  </div>
                </div>
              ))}

              {filtered.length > visible && (
                <div className="text-center pt-2">
                  <button type="button" className="btn-terracotta-pill font-serif" onClick={() => setVisible(v => v + PAGE_SIZE)}>
                    Load more articles ({filtered.length - visible} left)
                  </button>
                </div>
              )}
            </div>
          ) : !loading && sortedCurrentAffairs.length > 0 ? (
            <div className="card-parchment-3d p-8 text-center max-w-xl mx-auto space-y-3 bg-[#FFFDF8] border border-[#D5C3B0] rounded-2xl">
              <h4 className="font-serif-header text-lg font-bold text-[#221814]">No articles match these filters</h4>
              <button type="button" className="btn-terracotta-pill font-serif" onClick={clearFilters}>Clear filters</button>
            </div>
          ) : !loading ? (
            /* EMPTY STATE FALLBACK */
            <div className="card-parchment-3d p-8 text-center max-w-xl mx-auto space-y-3 bg-[#FFFDF8] border border-[#D5C3B0] rounded-2xl">
              <BookOpen className="w-10 h-10 text-[#8C3A27] mx-auto opacity-80" />
              <h4 className="font-serif-header text-lg font-bold text-[#221814]">
                No Current Affairs published yet
              </h4>
              <p className="text-xs sm:text-sm font-serif italic text-[#5C4028] font-bold leading-relaxed">
                Daily current affairs cards are updated every morning from our Content CMS. Click below to explore the complete current affairs portal.
              </p>
              <div className="pt-2">
                <a
                  href={CURRENT_AFFAIRS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-terracotta-pill text-xs py-2.5 px-6 inline-flex items-center gap-2 font-serif font-bold"
                >
                  <span>Open Full Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : null}

        </div>
      </section>

    </div>
  );
}