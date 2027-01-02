import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Play, ExternalLink, Compass, PenLine, Map as MapIcon, Search, ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import Link from '../components/Link';
import XFactorCover from '../components/XFactorCover';
import { SERIES, CHANNEL_URL, useXFactorRows } from '../utils/xfactor';

// XFactor main page. Every video opens its own page: /xfactor/<slug>
// Data: Google Sheet tab "XFactor" (Section, Title, Description, Content, YouTube_Link, Date, Active).

const ICONS = { beyond: Compass, daap: PenLine, vijaya: MapIcon };

// Each series gets its own "stage" colours
const STAGES = {
  beyond: { bg: '#F1E9DC', ink: '#2A1E18', sub: '#5C4028', accent: '#8C3A27', card: '#FEFAF0', shadow: '#2A1E18', num: '#E8A33D', numLine: '#2A1E18', foot: '#D0AF8F', mark: '#E8A33D', markInk: '#2A1E18', badge: '#8C3A27', badgeInk: '#FEFAF0', tag: '#FEFAF0', tagInk: '#2A1E18' },
  daap: { bg: '#8C3A27', ink: '#FEFAF0', sub: '#F3D9C9', accent: '#FEFAF0', card: '#FEFAF0', shadow: '#2A1E18', num: '#E8A33D', numLine: '#2A1E18', mark: '#2A1E18', markInk: '#E8A33D', badge: '#E8A33D', badgeInk: '#2A1E18', tag: '#FEFAF0', tagInk: '#2A1E18' },
  vijaya: { bg: '#2A1E18', ink: '#FEFAF0', sub: '#D9C7B0', accent: '#E8A33D', card: '#FEFAF0', shadow: '#8C3A27', num: '#FEFAF0', numLine: '#8C3A27', mark: '#8C3A27', markInk: '#FEFAF0', badge: '#E8A33D', badgeInk: '#2A1E18', tag: '#3B2B22', tagInk: '#FEFAF0' },
};

// Small topic tags under each series title (words from the series tagline)
const TOPICS = {
  beyond: ['Mindset', 'Courage', 'Life skills'],
  daap: ['Write', 'Compare', 'Improve'],
  vijaya: ['Plans', 'Priorities', 'PYQs'],
};

// Illustrated background of each series
function Scene({ k }) {
  const base = { className: 'absolute inset-0 w-full h-full pointer-events-none', viewBox: '0 0 1440 560', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': true };
  if (k === 'beyond') {
    // sunrise over mountains
    return (
      <svg {...base}>
        <g className="xf-sun" style={{ transformOrigin: '330px 430px' }}>
          {Array.from({ length: 24 }).map((_, i) => <path key={i} d="M330 430 L322 -260 L338 -260 Z" fill="#E8A33D" opacity=".16" transform={`rotate(${i * 15} 330 430)`} />)}
        </g>
        <circle cx="330" cy="430" r="120" fill="#E8A33D" opacity=".28" />
        <path d="M0 470 L150 380 L260 450 L420 340 L600 470 L760 400 L930 480 L1110 370 L1270 460 L1440 390 V560 H0Z" fill="#D9BFA0" opacity=".65" />
        <path d="M0 520 L200 450 L380 515 L560 440 L780 525 L980 455 L1180 520 L1440 450 V560 H0Z" fill="#D0AF8F" />
      </svg>
    );
  }
  if (k === 'daap') {
    // answer sheet: ruled lines, margin and writing
    return (
      <svg {...base}>
        {Array.from({ length: 13 }).map((_, i) => <path key={i} d={`M0 ${40 + i * 42} H1440`} stroke="#FEFAF0" strokeWidth="1.5" opacity=".14" />)}
        <path d="M96 0 V560" stroke="#E8A33D" strokeWidth="3" opacity=".4" />
        <g fill="none" stroke="#FEFAF0" strokeWidth="4" strokeLinecap="round" opacity=".2">
          <path className="xf-pen" pathLength="1" d="M140 500 q14 -26 28 0 t28 0 t28 0 t28 0 q30 0 40 -20 q10 30 34 18 t28 0 t28 0 t28 0 t28 0 h40" />
          <path className="xf-pen" pathLength="1" style={{ animationDelay: '1.4s' }} d="M140 542 q14 -26 28 0 t28 0 t28 0 t28 0 t28 0 h30 q14 -26 28 0 t28 0 t28 0" />
        </g>
        <g className="xf-nib" transform="translate(528 468) rotate(38)" opacity=".5">
          <rect x="-13" y="-120" width="26" height="110" rx="4" fill="#E8A33D" /><path d="M-13 -10 H13 L0 26Z" fill="#FEFAF0" /><path d="M-4 15 H4 L0 26Z" fill="#2A1E18" /><rect x="-13" y="-134" width="26" height="18" rx="4" fill="#FEFAF0" />
        </g>
      </svg>
    );
  }
  // vijaya: night path climbing to the flag
  return (
    <svg {...base}>
      {[[60, 70], [190, 150], [310, 50], [470, 120], [640, 60], [800, 150], [980, 70], [1130, 170], [1290, 90], [1390, 210], [120, 260], [560, 220]].map(([x, y], i) => <circle key={i} className="xf-twinkle" cx={x} cy={y} r="3" fill="#E8A33D" style={{ animationDelay: `${i * 0.35}s` }} />)}
      <path d="M0 480 Q200 400 420 450 T820 410 T1180 380 L1330 270 L1440 340 V560 H0Z" fill="#3B2B22" />
      <path d="M0 530 Q260 460 520 510 T1000 480 T1440 440 V560 H0Z" fill="#4A372C" />
      <path className="xf-walk" d="M20 540 C220 480 300 540 480 505 S760 470 900 480 S1120 440 1200 400 S1300 320 1330 272" fill="none" stroke="#E8A33D" strokeWidth="5" strokeLinecap="round" strokeDasharray="3 16" />
      <path d="M1330 272 V190" stroke="#FEFAF0" strokeWidth="5" strokeLinecap="round" />
      <path className="xf-flag" d="M1332 192 L1392 210 L1332 230Z" fill="#8C3A27" stroke="#FEFAF0" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

// Adds the class "xf-in" when an element scrolls into view
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const items = root.querySelectorAll('.xf-rev');
    if (!('IntersectionObserver' in window)) { items.forEach((n) => n.classList.add('xf-in')); return undefined; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('xf-in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    items.forEach((n) => io.observe(n));
    return () => io.disconnect();
  });
  return ref;
}

// Sets --p (-1..1, how far an element is from the middle of the screen) on every [data-par] element while scrolling
function useParallax(ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const run = () => {
      raf = 0;
      const h = window.innerHeight || 800;
      root.querySelectorAll('[data-par]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > h + 200) return;
        el.style.setProperty('--p', (((r.top + r.height / 2) - h / 2) / h).toFixed(3));
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, [ref]);
}

// 3D tilt towards the mouse (sets --rx, --ry, --gx, --gy on the element)
const tiltMove = (e) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--rx', `${((0.5 - y) * 10).toFixed(2)}deg`);
  el.style.setProperty('--ry', `${((x - 0.5) * 12).toFixed(2)}deg`);
  el.style.setProperty('--gx', `${(x * 100).toFixed(0)}%`);
  el.style.setProperty('--gy', `${(y * 100).toFixed(0)}%`);
};
const tiltLeave = (e) => {
  const el = e.currentTarget;
  ['--rx', '--ry'].forEach((k) => el.style.setProperty(k, '0deg'));
};

function Count({ to, suffix = '' }) {
  const [n, setN] = React.useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return undefined; }
    let raf; const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1400); setN(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}{suffix}</>;
}

// Short intro on the first visit of a session (add ?intro=1 to the address to replay it).
// "What makes SUCCESS?" -> its letters flow into the centre and become the X -> "The" and "Factor" unfold from it -> fades into the page.
function introWanted() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (new URLSearchParams(window.location.search).has('intro')) return true;
    return !sessionStorage.getItem('xf-intro');
  } catch (e) { return false; }
}

function Intro({ initial }) {
  const [show, setShow] = React.useState(initial);
  const [leaving, setLeaving] = React.useState(false);
  const close = React.useCallback(() => {
    setLeaving(true);
    try { sessionStorage.setItem('xf-intro', '1'); } catch (e) { /* ignore */ }
    setTimeout(() => setShow(false), 1200);
  }, []);
  useEffect(() => {
    if (!show) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    const t = setTimeout(close, 4500);
    return () => { clearTimeout(t); document.body.style.overflow = prev; };
  }, [show, close]);
  if (!show) return null;
  const hand = { fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 };
  return createPortal(
    <div className={`xi-wrap fixed inset-0 z-[9999] overflow-hidden flex items-center justify-center ${leaving ? 'xi-leave' : ''}`} role="presentation">
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#FEFAF0 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="xi-stage absolute inset-0">
        {/* part 1: the question */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative whitespace-nowrap" style={{ ...hand, color: '#FEFAF0', fontSize: 'clamp(3.2rem, 14vw, 10rem)', lineHeight: 1 }}>
            <span className="xi-s1 absolute left-0 right-0 bottom-full mb-3 text-center text-sm sm:text-lg font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: '#E8A33D' }}>WHAT MAKES</span>
            {'SUCCESS?'.split('').map((c, k) => (
              <span key={k} className="xi-l" style={{ '--gx': `${(3.5 - k) * 0.52}em`, '--gr': `${(k - 3.5) * 24}deg`, color: c === '?' ? '#E8A33D' : undefined, animationDelay: `${0.2 + k * 0.07}s, ${1.65 + (3.5 - Math.abs(k - 3.5)) * 0.06}s` }}>{c}</span>
            ))}
          </div>
        </div>
        {/* sparks when the letters meet */}
        <div aria-hidden="true" className="absolute left-1/2 top-1/2">
          {Array.from({ length: 18 }).map((_, k) => {
            const ang = (k / 18) * Math.PI * 2;
            const d = 120 + (k % 3) * 55;
            return <span key={k} className="xi-bit" style={{ '--tx': `${Math.cos(ang) * d}px`, '--ty': `${Math.sin(ang) * d}px`, background: k % 3 ? '#E8A33D' : '#FEFAF0', width: 5 + (k % 3) * 2, height: 5 + (k % 3) * 2 }} />;
          })}
        </div>
        {/* part 2: the answer */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative" style={{ ...hand, color: '#FEFAF0', fontSize: 'clamp(2.6rem, 11.5vw, 9rem)', lineHeight: 1 }}>
            <div className="flex items-center justify-center whitespace-nowrap" aria-label="The X Factor">
              <span className="xi-word">The</span>
              <span className="xi-x">X</span>
              <span className="xi-word" style={{ color: '#E8A33D' }}>Factor</span>
            </div>
            <p className="absolute left-1/2 top-full -translate-x-1/2 mt-5 whitespace-nowrap font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: '#FEFAF0', fontSize: 'clamp(.7rem, 2.6vw, 1.25rem)', letterSpacing: '.25em' }} aria-label="The extra edge of success">
              {'THE EXTRA EDGE OF SUCCESS'.split('').map((c, k) => <span key={k} className="xi-tl" style={{ animationDelay: `${3.15 + k * 0.022}s` }}>{c === ' ' ? '\u00A0' : c}</span>)}
            </p>
          </div>
        </div>
      </div>
      <style>{`
        .xi-wrap{background:transparent;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);opacity:1;transition:opacity 1.1s ease, backdrop-filter 1.1s ease, -webkit-backdrop-filter 1.1s ease}
        .xi-stage{text-shadow:0 2px 28px rgba(0,0,0,.65);transition:transform 1.1s ease, opacity .9s ease}
        .xi-leave{opacity:0;-webkit-backdrop-filter:blur(0);backdrop-filter:blur(0)}
        .xi-leave .xi-stage{transform:scale(1.08);opacity:0}
        .xi-s1{opacity:0;letter-spacing:.1em;animation:xiSpace 1.2s .05s ease forwards, xiOut .4s 1.55s ease forwards}
        .xi-l{display:inline-block;opacity:0;transform:translateY(40px) rotate(-6deg);animation-name:xiRise,xiGather;animation-duration:.6s,.65s;animation-timing-function:cubic-bezier(.2,.9,.3,1.2),cubic-bezier(.6,0,.8,.4);animation-fill-mode:forwards,forwards}
        .xi-x{display:inline-block;flex:none;background:#8C3A27;color:#FEFAF0;padding:.08em .2em;border-radius:.12em;box-shadow:.06em .06em 0 #E8A33D;opacity:0;transform:scale(.1) rotate(-120deg);animation:xiBloom .75s 2.2s cubic-bezier(.2,1.25,.35,1) forwards}
        .xi-word{display:inline-block;overflow:hidden;max-width:0;padding:.2em 0;opacity:0;animation:xiUnfold .9s 2.75s cubic-bezier(.25,.8,.3,1) forwards}
        .xi-tl{display:inline-block;opacity:0;transform:translateY(10px);animation:xiRise .4s ease forwards}
        .xi-bit{position:absolute;left:0;top:0;border-radius:9999px;opacity:0;animation:xiBit .95s 2.25s cubic-bezier(.1,.7,.3,1) forwards}
        @keyframes xiSpace{to{opacity:1;letter-spacing:.4em}}
        @keyframes xiRise{to{opacity:1;transform:none}}
        @keyframes xiGather{60%{opacity:1}to{opacity:0;transform:translateX(var(--gx)) rotate(var(--gr)) scale(.15)}}
        @keyframes xiBloom{to{opacity:1;transform:rotate(-4deg)}}
        @keyframes xiUnfold{to{max-width:3.6em;padding:.2em .18em;opacity:1}}
        @keyframes xiBit{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(var(--tx),var(--ty)) scale(.3)}}
        @keyframes xiOut{to{opacity:0}}
      `}</style>
    </div>,
    document.body
  );
}

// Right side of the hero: the X at the centre, the three series orbiting it.
function HeroArt() {
  const chips = [[Compass, 'Beyond Your\nPreparation', 0], [PenLine, 'DAAP', 120], [MapIcon, 'Vijayapatham', 240]];
  const dots = [[4, 12], [16, 80], [34, 4], [92, 14], [96, 70], [8, 46], [80, 94], [60, 2], [24, 94], [88, 44]];
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {dots.map(([x, y], k) => <span key={k} aria-hidden="true" className="xf-twinkle absolute w-1.5 h-1.5 rounded-full bg-[#FEFAF0]" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${k * 0.37}s` }} />)}
      <div className="relative w-full aspect-square max-h-full">
        <div aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-dashed border-[#FEFAF0]/25 xf-rot-slow" />
        <div aria-hidden="true" className="absolute inset-[23%] rounded-full border border-[#FEFAF0]/10" />
        {/* One shared angle (--xfa) drives every label, so they always stay level */}
        <div className="xf-orbit absolute inset-[10%] rounded-full border-2 border-[#E8A33D]/60" style={{ containerType: 'inline-size' }}>
          {chips.map(([Icon, label, deg]) => (
            <span key={label} className="xf-chipo absolute left-1/2 top-1/2 z-10 flex items-center gap-1.5 rounded-full bg-[#FEFAF0] border-2 border-[#2A1E18] px-3 py-1.5 text-xs font-extrabold whitespace-nowrap" style={{ '--at': `${deg}deg`, color: '#2A1E18', boxShadow: '4px 4px 0 #8C3A27' }}>
              <Icon className="w-4 h-4 shrink-0 text-[#8C3A27]" /> <span className="whitespace-pre leading-tight">{label}</span>
            </span>
          ))}
        </div>
        {/* rings that ripple out of the X */}
        {[0, 1, 2].map((k) => <span key={k} aria-hidden="true" className="xf-ripple absolute inset-[34%] rounded-full border-2 border-[#E8A33D]" style={{ animationDelay: `${k * 1.2}s` }} />)}
        <div className="xf-core absolute inset-[34%] rounded-full bg-[#8C3A27] border-4 border-[#FEFAF0] flex items-center justify-center" style={{ boxShadow: '8px 8px 0 #E8A33D' }}>
          <span className="font-serif-header leading-none" style={{ color: '#FEFAF0', fontSize: 'clamp(3rem,7vw,6rem)', textShadow: '4px 4px 0 #2A1E18' }}>X</span>
        </div>
      </div>
    </div>
  );
}

function Wave({ fill }) {
  return (
    <svg aria-hidden="true" className="absolute left-0 top-0 w-full h-8 md:h-14 -translate-y-px pointer-events-none" viewBox="0 0 1440 60" preserveAspectRatio="none">
      <path d="M0 0H1440V22C1230 72 990 -12 720 28S250 62 0 20Z" fill={fill} />
    </svg>
  );
}

function Rail({ children, label, action }) {
  const ref = useRef(null);
  const by = (d) => ref.current && ref.current.scrollBy({ left: d * Math.min(ref.current.clientWidth * 0.8, 520), behavior: 'smooth' });
  return (
    <div className="relative">
      <div ref={ref} className="xf-rail flex items-start gap-6 overflow-x-auto overflow-y-hidden snap-x snap-mandatory px-2 pt-5 pb-8 -mx-2" aria-label={label}>
        {children}
      </div>
      <div className="flex items-center justify-between gap-3">
        {action || <span />}
        <span className="hidden md:flex gap-3">
        <button type="button" aria-label="Scroll left" onClick={() => by(-1)} className="xf-arrow"><ChevronLeft className="w-5 h-5" /></button>
        <button type="button" aria-label="Scroll right" onClick={() => by(1)} className="xf-arrow"><ChevronRight className="w-5 h-5" /></button>
        </span>
      </div>
    </div>
  );
}

function VideoCard({ v, i, stage, navigate }) {
  const tilt = [-2.2, 1.6, -1.2, 2.2, -1.8][i % 5];
  return (
    <div className={`xf-rev snap-start shrink-0 ${v.video && v.video.short ? 'w-[60vw] sm:w-[250px]' : 'w-[78vw] sm:w-[340px]'}`} style={{ transitionDelay: `${Math.min(i, 6) * 90}ms`, perspective: 900 }}>
    <Link
      to={`/xfactor/${v.slug}`}
      navigate={navigate}
      onMouseMove={tiltMove}
      onMouseLeave={tiltLeave}
      className="xf-polaroid flex flex-col rounded-2xl border-2 border-[#2A1E18] p-3 pb-4 no-underline text-[#2A1E18] relative overflow-hidden"
      style={{ '--tilt': `${tilt}deg`, background: stage.card, boxShadow: `7px 7px 0 ${stage.shadow}` }}
    >
      <span aria-hidden="true" className="xf-shine" />
      <span className={`relative block ${v.video && v.video.short ? 'aspect-[4/5]' : 'aspect-video'} overflow-hidden rounded-lg border border-[#2A1E18]/30 bg-black/10`}>
        <XFactorCover item={v} wide={!(v.video && v.video.short)} />
        {v.video && <span className="xf-play absolute left-1/2 top-1/2 w-14 h-14 rounded-full bg-[#8C3A27] border-2 border-[#FEFAF0] flex items-center justify-center">
          <Play size={22} fill="#FEFAF0" color="#FEFAF0" className="ml-0.5" />
        </span>}
      </span>
      <span className="flex flex-col gap-1.5 pt-3 px-1">
        {v.date && <span className="text-[11px] font-bold tracking-wider text-[#8C3A27]">{v.date}</span>}
        <span className="text-[1.65rem] leading-[1.15] text-[#140C08] line-clamp-3" style={{ fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 }}>{v.title}</span>
        {!(v.video && v.video.short) && (v.description || v.excerpt) && <span className="text-sm text-[#5C4028] leading-snug line-clamp-2">{v.description || v.excerpt}</span>}
        <span className="pt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#8C3A27]">{v.video ? 'Watch and read' : 'Read now'} <ArrowRight className="xf-arrow-go w-4 h-4" aria-hidden="true" /></span>
      </span>
    </Link>
    </div>
  );
}

export default function XFactorPage({ navigate }) {
  const { rows, loading } = useXFactorRows();
  const rootRef = useReveal();
  const [introOn] = React.useState(introWanted);
  useParallax(rootRef);

  const latest = rows.length ? [...rows].sort((a, b) => b.ts - a.ts || a.i - b.i)[0] : null;
  const latestSeries = latest ? SERIES.find((s) => s.key === latest.section) : null;
  const marquee = [...SERIES.map((s) => s.label), 'WATCH', 'LEARN', 'RISE'];

  const jump = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={rootRef} className="xf-root overflow-x-clip" style={{ '--xi': introOn ? '4.4s' : '0s' }}>
      <Intro initial={introOn} />
      {/* HERO */}
      <section className="relative bg-[#2A1E18] text-[#FEFAF0] px-4 sm:px-6 lg:px-8 pt-10 pb-20 md:pt-14 md:pb-24 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#FEFAF0 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="hidden md:block absolute right-4 lg:right-14 top-6 bottom-6 w-[34%] lg:w-[38%] max-w-[480px] pointer-events-none"><HeroArt /></div>
        <svg aria-hidden="true" className="xf-float absolute left-6 top-10 w-10 h-10 text-[#E8A33D]" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 4l4 11 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1z" /></svg>
        <svg aria-hidden="true" className="xf-float xf-d2 absolute right-[8%] bottom-14 w-12 h-12 text-[#FEFAF0] opacity-60" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M20 6v28M6 20h28" /></svg>

        <div className="relative max-w-6xl mx-auto">
          <span className="inline-block rotate-[-3deg] bg-[#E8A33D] text-[#2A1E18] font-bold text-xs tracking-[0.25em] px-4 py-1.5 border-2 border-[#FEFAF0]">WATCH · LEARN · RISE</span>
          <h1 className="xf-title mt-6 font-serif-header leading-[0.85] tracking-tight" style={{ color: '#FEFAF0', fontSize: 'clamp(5.5rem, 19vw, 11rem)' }}>
            <span className="xf-up" style={{ '--d': '.1s' }}>The</span><br />
            <span className="xf-up" style={{ '--d': '.28s' }}><span className="xf-hl">X</span></span><span className="xf-up" style={{ '--d': '.42s', color: '#E8A33D' }}>Factor</span>
          </h1>
          <p className="mt-6 max-w-xl text-base sm:text-xl text-[#D9C7B0] leading-relaxed font-medium">
            The extra edge that decides who clears the exam. Mindset beyond the syllabus, daily answer analysis, and the Prelims 2027 path, from Akella Raghavendra Sir.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {SERIES.map((s) => {
              const Icon = ICONS[s.key];
              return (
                <a key={s.key} href={`#xf-${s.key}`} onClick={(e) => jump(e, `xf-${s.key}`)} className="xf-chip inline-flex items-center gap-2 rounded-full border-2 border-[#FEFAF0] px-5 py-2.5 text-sm font-bold text-[#FEFAF0] no-underline min-h-[44px]">
                  <Icon className="w-4 h-4" aria-hidden="true" /> {s.label}
                </a>
              );
            })}
            {rows.length > 0 && (
              <Link to="/xfactor/all" navigate={navigate} className="xf-all inline-flex items-center gap-2 rounded-full border-2 border-[#FEFAF0] bg-[#E8A33D] px-5 py-2.5 text-sm font-bold text-[#2A1E18] no-underline min-h-[44px]">
                <Search className="w-4 h-4" aria-hidden="true" /> Find any episode
              </Link>
            )}
          </div>
          <div className="xf-up mt-8 flex flex-wrap gap-x-10 gap-y-3" style={{ '--d': '.9s' }}>
            {[[rows.length, '', rows.length === 1 ? 'episode live' : 'episodes live'], [SERIES.length, '', 'series']].filter(([n]) => n > 0).map(([n, sfx, label]) => (
              <div key={label} className="flex items-baseline gap-2">
                <span className="font-serif-header text-5xl tabular-nums" style={{ color: '#E8A33D', textShadow: '3px 3px 0 #8C3A27' }}><Count to={n} suffix={sfx} /></span>
                <span className="text-sm font-bold tracking-wider text-[#D9C7B0] uppercase">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* mobile version of the hero art */}
      <div className="md:hidden relative bg-[#2A1E18] px-6 pb-20 -mt-10">
        <div className="relative mx-auto max-w-[320px] h-[320px]"><HeroArt /></div>
      </div>

      {/* TICKER BAND */}
      <div aria-hidden="true" style={{ width: '104%', marginLeft: '-2%' }} className="relative -mt-10 md:-mt-14 z-10 rotate-[-1.6deg] bg-[#8C3A27] border-y-4 border-[#2A1E18] py-3 overflow-hidden">
        <div className="xf-marquee flex whitespace-nowrap w-max">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0">
              {[...marquee, ...marquee].map((t, i) => (
                <span key={`${k}-${i}`} className="text-3xl md:text-4xl px-6 inline-flex items-center gap-6" style={{ fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700, color: '#FEFAF0' }}>
                  {t.toUpperCase()} <span className="text-[#E8A33D]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* LATEST DROP */}
      <section className="relative overflow-hidden bg-[#FEFAF0] px-4 sm:px-6 lg:px-8 pt-24 pb-12" style={{ marginTop: -36 /* sits under the tilted strip */ }}>
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'radial-gradient(#8C3A27 1.4px, transparent 1.4px)', backgroundSize: '24px 24px' }} />
        <span aria-hidden="true" className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#E8A33D]/25" />
        <span aria-hidden="true" className="absolute -left-28 bottom-0 w-72 h-72 rounded-full bg-[#8C3A27]/10" />
        <div className="relative max-w-6xl mx-auto">
          <h2 className="xf-rev font-serif-header text-[#140C08] mb-8" style={{ fontSize: 'clamp(2.8rem, 7vw, 4.5rem)' }}>
            Latest <span className="xf-hl2">drop</span>
            <svg aria-hidden="true" className="inline-block ml-4 w-20 h-14 md:w-28 md:h-20 text-[#8C3A27] align-middle" viewBox="0 0 110 80" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
              <path className="xf-pen" pathLength="1" d="M8 18 C50 4 92 14 84 62" /><path className="xf-pen" pathLength="1" style={{ animationDelay: '1s' }} d="M66 48 L84 66 L100 46" />
            </svg>
          </h2>
          {loading ? (
            <div className="aspect-[16/7] rounded-3xl bg-[#D5C3B0]/30 animate-pulse" />
          ) : latest ? (
            <Link
              to={`/xfactor/${latest.slug}`}
              navigate={navigate}
              onMouseMove={tiltMove}
              onMouseLeave={tiltLeave}
              className="xf-rev xf-feature group grid md:grid-cols-5 rounded-3xl border-[3px] border-[#2A1E18] bg-[#FEFAF0] overflow-hidden no-underline text-[#2A1E18] relative"
              style={{ boxShadow: '12px 12px 0 #8C3A27' }}
            >
              <span aria-hidden="true" className="xf-shine" />
              <span className={`relative md:col-span-3 block overflow-hidden bg-black md:aspect-auto ${latest.video && latest.video.short ? 'aspect-square md:min-h-[480px]' : 'aspect-video md:min-h-[340px]'}`}>
                <XFactorCover item={latest} large className="transition-transform duration-700 group-hover:scale-105" />
                {latest.video && <span className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />}
                {latest.video && <span className="xf-play xf-play-lg absolute left-1/2 top-1/2 w-24 h-24 rounded-full bg-[#8C3A27] border-[3px] border-[#FEFAF0] flex items-center justify-center">
                  <Play size={38} fill="#FEFAF0" color="#FEFAF0" className="ml-1" />
                </span>}
              </span>
              <span className="md:col-span-2 flex flex-col justify-center gap-4 p-6 sm:p-8">
                <span className="inline-flex self-start rotate-[-2deg] bg-[#2A1E18] text-[#FEFAF0] text-xs font-bold tracking-widest px-3 py-1">{latestSeries.label.toUpperCase()}</span>
                {latest.date && <span className="text-xs font-bold tracking-wider text-[#8C3A27]">{latest.date}</span>}
                <span className="leading-[1.12] text-[#140C08]" style={{ fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700, fontSize: 'clamp(2rem, 3.6vw, 2.9rem)' }}>{latest.title}</span>
                {(latest.description || latest.excerpt) && <span className="text-[#5C4028] leading-relaxed line-clamp-3">{latest.description || latest.excerpt}</span>}
                <span className="btn-terracotta-pill self-start inline-flex items-center gap-2">{latest.video ? 'Watch now' : 'Read now'} <ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
              </span>
            </Link>
          ) : (
            <div className="rounded-3xl border-[3px] border-dashed border-[#2A1E18] p-10 text-center">
              <Sparkles className="w-8 h-8 mx-auto text-[#8C3A27]" aria-hidden="true" />
              <p className="font-serif-header text-2xl mt-2">Coming soon</p>
            </div>
          )}
        </div>
      </section>

      {/* THREE STAGES */}
      {SERIES.map((s, idx) => {
        const st = STAGES[s.key];
        const list = rows.filter((r) => r.section === s.key);
        const Icon = ICONS[s.key];
        return (
          <section key={s.key} id={`xf-${s.key}`} className="relative px-4 sm:px-6 lg:px-8 pt-20 pb-10 md:pt-24 md:pb-14 scroll-mt-24 overflow-hidden" style={{ background: st.bg, color: st.ink }}>
            <Scene k={s.key} />
            {/* the wave takes the colour at the bottom of the section above, so the two join without a line */}
            <Wave fill={idx > 0 ? STAGES[SERIES[idx - 1].key].foot || STAGES[SERIES[idx - 1].key].bg : '#FEFAF0'} />
            <span aria-hidden="true" data-par className="xf-par absolute right-3 md:right-10 top-3 font-serif-header leading-none select-none pointer-events-none text-[3.75rem] sm:text-[6rem] md:text-[9rem]" style={{ '--f': '-40px', color: st.num, WebkitTextStroke: `3px ${st.numLine}`, paintOrder: 'stroke fill', textShadow: `6px 6px 0 ${st.numLine}` }}>
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div className="relative max-w-6xl mx-auto grid lg:grid-cols-5 gap-x-10 gap-y-4 items-center">
              <div className="xf-rev lg:col-span-2">
                <div className="flex items-center gap-4">
                  <span className="xf-badge shrink-0 w-14 h-14 md:w-16 md:h-16 rounded-2xl border-2 border-[#2A1E18] flex items-center justify-center" style={{ background: st.badge, color: st.badgeInk, boxShadow: `5px 5px 0 ${st.shadow}` }}>
                    <Icon className="w-7 h-7 md:w-8 md:h-8" aria-hidden="true" />
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.18em]">
                    <span style={{ color: st.accent }}>SERIES {String(idx + 1).padStart(2, '0')}</span>
                    <span className="rounded-full px-3 py-1 tracking-wider" style={{ background: st.mark, color: st.markInk }}>{list.length ? `${list.length} ${list.length === 1 ? 'EPISODE' : 'EPISODES'}` : 'COMING SOON'}</span>
                  </span>
                </div>
                <h2 className="font-serif-header leading-[1.08] mt-5" style={{ color: st.ink, fontSize: 'clamp(2.8rem, 5.2vw, 4.6rem)' }}>
                  {s.label.split(' ').slice(0, -1).join(' ')}{' '}
                  <span className="xf-mark" style={{ '--mark': st.mark, color: st.markInk }}>{s.label.split(' ').pop()}</span>
                </h2>
                <p className="mt-5 text-lg leading-relaxed font-medium" style={{ color: st.sub }}>{s.tagline}</p>
                <ul className="mt-5 flex flex-wrap gap-2.5 list-none p-0">
                  {TOPICS[s.key].map((t, k) => (
                    <li key={t} className="xf-tag rounded-full border-2 px-4 py-1.5 text-sm font-bold" style={{ background: st.tag, color: st.tagInk, borderColor: s.key === 'vijaya' ? '#E8A33D' : '#2A1E18', transform: `rotate(${[-2, 1.5, -1][k]}deg)`, transitionDelay: `${0.35 + k * 0.12}s` }}>{t}</li>
                  ))}
                </ul>
              </div>

              {list.length ? (
                <div className="lg:col-span-3 min-w-0">
                <Rail label={`${s.label} episodes`} action={(
                  <Link to={`/xfactor/all?series=${s.key}`} navigate={navigate} className="xf-all inline-flex items-center gap-2 rounded-full border-2 px-5 min-h-[44px] text-sm font-bold no-underline" style={{ background: st.badge, color: st.badgeInk, borderColor: '#2A1E18', boxShadow: `4px 4px 0 ${st.shadow}` }}>
                    View all {list.length > 1 ? `${list.length} episodes` : 'episodes'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}>
                  {list.slice(0, 8).map((v, i) => <VideoCard key={v.slug} v={v} i={i} stage={st} navigate={navigate} />)}
                  {list.length < 2 && (
                    <div className="xf-rev snap-start shrink-0 self-stretch hidden sm:flex w-[260px] rounded-2xl border-2 border-dashed items-center justify-center text-center p-6 text-sm font-bold" style={{ borderColor: st.accent, color: st.ink, background: `${st.bg}CC` }}>
                      <span className="flex flex-col items-center gap-3">
                        <span className="xf-hop w-16 h-16 rounded-full border-2 border-[#2A1E18] flex items-center justify-center" style={{ background: st.badge, color: st.badgeInk, boxShadow: `4px 4px 0 ${st.shadow}` }}><Sparkles className="w-7 h-7" aria-hidden="true" /></span>
                        <span className="text-2xl leading-tight" style={{ fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 }}>Next episode<br />coming soon</span>
                      </span>
                    </div>
                  )}
                </Rail>
                </div>
              ) : (
                <div className="lg:col-span-3 rounded-2xl border-2 border-dashed p-10 text-center xf-rev flex flex-col items-center gap-4" style={{ borderColor: st.accent, color: st.ink, background: `${st.bg}CC` }}>
                  <span className="xf-hop w-16 h-16 rounded-full border-2 border-[#2A1E18] flex items-center justify-center" style={{ background: st.badge, color: st.badgeInk, boxShadow: `4px 4px 0 ${st.shadow}` }}><Sparkles className="w-7 h-7" aria-hidden="true" /></span>
                  <span className="text-4xl leading-tight" style={{ fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 }}>{loading ? 'Loading…' : s.empty}</span>
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* CTA */}
      <section className="relative overflow-hidden bg-[#E8A33D] px-4 pt-20 pb-14 text-center">
        <Wave fill="#4A372C" />
        {[['8%', '30%', 0], ['88%', '40%', -1.5], ['20%', '75%', -3], ['78%', '78%', -2]].map(([l, t, dl], i) => (
          <svg key={i} aria-hidden="true" className="xf-float absolute w-9 h-9 text-[#2A1E18]/70" style={{ left: l, top: t, animationDelay: `${dl}s` }} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 4l4 11 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1z" /></svg>
        ))}
        <h2 className="xf-rev font-serif-header text-[#2A1E18]" style={{ fontSize: 'clamp(2.6rem, 7vw, 4.5rem)' }}>Never miss an episode.</h2>
        <p className="mt-3 text-[#2A1E18] font-medium">New XFactor episodes land here and on YouTube.</p>
        <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="xf-pulse btn-terracotta-pill mt-6 inline-flex items-center gap-2 no-underline relative">
          <span>Subscribe on YouTube</span><ExternalLink className="w-4 h-4" />
        </a>
      </section>

      <style>{`
        .xf-rail::-webkit-scrollbar{display:none}
        .xf-all{transition:transform .2s ease}
        .xf-all:hover{transform:translateY(-3px) rotate(-1.5deg)}
        .xf-mark{position:relative;display:inline-block;padding:0 .16em;z-index:0;transform:rotate(-1.5deg)}
        .xf-mark::before{content:'';position:absolute;inset:.06em 0;background:var(--mark);border-radius:.08em .2em .06em .16em;z-index:-1;transform:scaleX(0);transform-origin:left;transition:transform .7s .25s cubic-bezier(.6,0,.2,1)}
        .xf-in .xf-mark::before{transform:scaleX(1)}
        .xf-badge{transform:rotate(-6deg);transition:transform .35s cubic-bezier(.2,1.6,.4,1)}
        .xf-rev:hover .xf-badge{transform:rotate(6deg) scale(1.08)}
        .xf-tag{opacity:0;transition:opacity .4s ease}
        .xf-in .xf-tag{opacity:1}
        .xf-sun{animation:xfSpin 120s linear infinite}
        .xf-pen{stroke-dasharray:1;stroke-dashoffset:1;animation:xfPen 7s ease-in-out infinite}
        @keyframes xfPen{0%{stroke-dashoffset:1}35%,85%{stroke-dashoffset:0}100%{stroke-dashoffset:0;opacity:0}}
        .xf-walk{animation:xfWalk 1.6s linear infinite}
        @keyframes xfWalk{to{stroke-dashoffset:-19}}
        .xf-flag{transform-box:fill-box;transform-origin:left center;animation:xfFlag 2.4s ease-in-out infinite}
        @keyframes xfFlag{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.8) skewY(5deg)}}
        .xf-hop{animation:xfHop 2.6s ease-in-out infinite}
        @keyframes xfHop{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-8px) rotate(5deg)}}
        @property --xfa{syntax:'<angle>';inherits:true;initial-value:0deg}
        .xf-orbit{animation:xfOrbit 30s linear infinite}
        @keyframes xfOrbit{to{--xfa:360deg}}
        .xf-chipo{transform:translate(-50%,-50%) rotate(calc(var(--xfa) + var(--at))) translateY(-50cqw) rotate(calc(-1 * (var(--xfa) + var(--at))))}
        .xf-rot-slow{animation:xfSpin 60s linear infinite reverse}
        .xf-core{animation:xfBeat 3s ease-in-out infinite}
        .xf-ripple{opacity:0;animation:xfRipple 3.6s ease-out infinite}
        @keyframes xfRipple{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(2.4)}}
        .xf-grow{transform-origin:bottom;animation:xfGrow .9s cubic-bezier(.2,.9,.25,1.1) both}
        .xf-scribble{transform-origin:left;animation:xfWrite .9s ease both;transform:scaleX(0)}
        .xf-stamp{animation:xfStamp .5s 2.9s cubic-bezier(.2,1.6,.4,1) both}
        .xf-twinkle{animation:xfTw 3s ease-in-out infinite}
        .xf-line{stroke-dashoffset:0;animation:xfFade 1.4s .6s both}
        @keyframes xfBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
        @keyframes xfGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
        @keyframes xfWrite{to{transform:scaleX(1)}}
        @keyframes xfStamp{from{opacity:0;transform:scale(2.4) rotate(-12deg)}to{opacity:1;transform:scale(1) rotate(-12deg)}}
        @keyframes xfTw{0%,100%{opacity:.2}50%{opacity:1}}
        @keyframes xfFade{from{opacity:0}to{opacity:1}}
        .xf-title{text-shadow:6px 6px 0 #8C3A27}
        .xf-up{display:inline-block;opacity:0;transform:translateY(60px) rotate(3deg);animation:xfUp .8s calc(var(--d,0s) + var(--xi,0s)) cubic-bezier(.2,.9,.25,1.15) forwards}
        div.xf-up{display:flex}
        .xf-par{transform:translateY(calc(var(--p,0) * var(--f,0px)));will-change:transform}
        .xf-shine{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.38),transparent 60%);mix-blend-mode:soft-light}
        .xf-polaroid:hover .xf-shine,.xf-feature:hover .xf-shine{opacity:1}
        .xf-arrow-go{transition:transform .25s ease}
        .xf-polaroid:hover .xf-arrow-go{transform:translateX(6px)}
        .xf-pulse::after{content:'';position:absolute;inset:-4px;border-radius:9999px;border:2px solid #2A1E18;opacity:0;animation:xfPulse 2.2s ease-out infinite}
        @keyframes xfUp{to{opacity:1;transform:none}}
        @keyframes xfPulse{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
        .xf-hl{display:inline-block;color:#FEFAF0;background:#8C3A27;padding:0 .12em;transform:rotate(-4deg);margin-right:.05em}
        .xf-hl2{display:inline-block;background:#E8A33D;padding:0 .2em;transform:rotate(-2deg);border:3px solid #2A1E18}
        .xf-draw{stroke-dasharray:260;stroke-dashoffset:260;animation:xfDraw 1.2s .3s ease forwards}
        .xf-draw2{animation-delay:.9s}
        .xf-float{animation:xfFloat 5s ease-in-out infinite}
        .xf-bob{position:relative;transform:rotate(var(--rot,0deg));animation:xfBob 6s ease-in-out infinite}
        .xf-spin{animation:xfSpin 18s linear infinite}
        @keyframes xfBob{0%,100%{transform:rotate(var(--rot,0deg)) translateY(0)}50%{transform:rotate(calc(var(--rot,0deg) + 1.5deg)) translateY(-12px)}}
        @keyframes xfSpin{to{transform:rotate(360deg)}}
        .xf-d2{animation-delay:-2s}
        .xf-marquee{animation:xfMarq 28s linear infinite}
        .xf-chip{transition:transform .2s ease, background .2s ease, color .2s ease}
        .xf-chip:hover{background:#FEFAF0;color:#2A1E18;transform:translateY(-3px) rotate(-2deg)}
        .xf-rev{opacity:0;transform:translateY(28px);transition:opacity .7s ease, transform .7s ease}
        .xf-rev.xf-in{opacity:1;transform:none}
        .xf-rail{scrollbar-width:none;scroll-padding-left:8px}
        .xf-polaroid{transform:rotate(var(--tilt)) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .25s ease;transform-style:preserve-3d}
        .xf-polaroid:hover{transform:rotate(0deg) translateY(-8px) scale(1.03) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))}
        .xf-play{transform:translate(-50%,-50%) scale(.9);transition:transform .25s ease}
        .xf-polaroid:hover .xf-play,.xf-feature:hover .xf-play{transform:translate(-50%,-50%) scale(1.15)}
        .xf-arrow{width:44px;height:44px;border-radius:9999px;border:2px solid currentColor;display:flex;align-items:center;justify-content:center;background:transparent;color:inherit;cursor:pointer;transition:transform .2s ease}
        .xf-arrow:hover{transform:scale(1.12)}
        .xf-feature{transition:transform .25s ease;transform-style:preserve-3d}
        .xf-feature:hover{transform:translate(-3px,-5px) perspective(1200px) rotateX(calc(var(--rx,0deg) * .4)) rotateY(calc(var(--ry,0deg) * .4))}
        @keyframes xfDraw{to{stroke-dashoffset:0}}
        @keyframes xfFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-10px) rotate(8deg)}}
        @keyframes xfMarq{to{transform:translateX(-50%)}}
        @media (prefers-reduced-motion: reduce){
          .xf-float,.xf-marquee,.xf-pulse::after,.xf-bob,.xf-spin,.xf-orbit,.xf-rot-slow,.xf-core,.xf-twinkle,.xf-ripple,.xf-sun,.xf-walk,.xf-flag,.xf-hop{animation:none}
          .xf-pen{animation:none;stroke-dashoffset:0}
          .xf-mark::before{transform:none;transition:none}
          .xf-tag{opacity:1}
          .xf-scribble{transform:none;animation:none}
          .xf-grow,.xf-stamp,.xf-line{animation:none}
          .xf-up{opacity:1;transform:none;animation:none}
          .xf-par{transform:none}
          .xf-draw{animation:none;stroke-dashoffset:0}
          .xf-rev{opacity:1;transform:none;transition:none}
          .xf-polaroid,.xf-feature,.xf-chip{transition:none}
        }
      `}</style>
    </div>
  );
}
