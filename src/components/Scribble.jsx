import React, { useEffect, useRef, useState } from 'react';

// Counts up to a value the first time it scrolls into view. "10000+" -> 0..10000 then "+".
export function CountUp({ value, duration = 1400 }) {
  const match = String(value).match(/^(\d[\d,]*)(.*)$/);
  const target = match ? parseInt(match[1].replace(/,/g, ''), 10) : 0;
  const suffix = match ? match[2] : '';
  const ref = useRef(null);
  const [n, setN] = useState(null); // null = show final value (no JS / reduced motion)

  useEffect(() => {
    const el = ref.current;
    if (!el || !match || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setN(Math.round(target * eased));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setN(0);
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const shown = n === null ? target : n;
  return <span ref={ref}>{match ? shown.toLocaleString('en-IN').replace(/,/g, '') : value}{suffix}</span>;
}

// Hand-drawn curly arrow (draws itself). Decorative only.
export function DoodleArrow({ className = '' }) {
  return (
    <svg className={`doodle-arrow ${className}`} width="74" height="46" viewBox="0 0 74 46" fill="none" aria-hidden="true">
      <path className="draw" d="M3 8 C 22 2, 44 6, 52 24 C 56 33, 50 40, 43 36 C 36 31, 46 22, 57 30 C 62 34, 66 36, 70 37" stroke="#8C3A27" strokeWidth="2.4" strokeLinecap="round" />
      <path className="draw" d="M61 29 L 70 37 L 59 41" stroke="#8C3A27" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Hand-drawn squiggle underline that draws under its children.
export function ScribbleUnderline({ children, color = '#8C3A27' }) {
  return (
    <span className="scribble-ul">
      {children}
      <svg className="scribble-ul-svg" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
        <path className="draw" d="M2 7 C 30 1, 55 11, 85 6 S 140 2, 198 7" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    </span>
  );
}

// Little floating doodles (star, spiral, plus) for corners of hero areas. Decorative only.
export function Doodles({ className = '' }) {
  return (
    <div className={`pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg className="doodle-float absolute -top-2 left-2" width="34" height="34" viewBox="0 0 34 34" fill="none">
        <path d="M17 3 L20 13 L31 14 L22 20 L25 31 L17 25 L9 31 L12 20 L3 14 L14 13 Z" stroke="#C5A059" strokeWidth="2" strokeLinejoin="round" fill="#FFE9A8" />
      </svg>
      <svg className="doodle-float absolute top-1/3 -right-1" style={{ animationDelay: '-2s' }} width="40" height="40" viewBox="0 0 40 40" fill="none">
        <path d="M20 20 m0 0 c3-3 7 0 5 4 c-3 6-12 4-12-3 c0-9 12-13 18-5" stroke="#8C3A27" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <svg className="doodle-float absolute bottom-4 left-6" style={{ animationDelay: '-3.5s' }} width="26" height="26" viewBox="0 0 26 26" fill="none">
        <path d="M13 3 V23 M3 13 H23" stroke="#8C3A27" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}
