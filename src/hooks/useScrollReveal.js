import { useEffect } from 'react';

// Gentle "scribble-in" reveal for headings and cards as they scroll into view.
// Safe by design: skips if the browser lacks IntersectionObserver or the visitor
// prefers reduced motion, and a timer reveals everything even if something fails.
const SELECTOR = 'main h2, main .card-parchment-3d, main .pillar-card, main .pedagogical-card, main .philosophy-card, main .reveal';

export function useScrollReveal(path) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const seen = new WeakSet();
    const pending = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('reveal-in');
          pending.delete(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        const top = el.getBoundingClientRect().top;
        if (top < window.innerHeight * 0.92) return; // already on screen: leave alone
        el.classList.add('reveal-ready');
        pending.add(el);
        io.observe(el);
      });
    };

    const timers = [setTimeout(scan, 350), setTimeout(scan, 1500), setTimeout(scan, 3500)];
    // Safety net: never leave anything hidden
    const safety = setTimeout(() => pending.forEach((el) => el.classList.add('reveal-in')), 9000);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(safety);
      io.disconnect();
      document.querySelectorAll('.reveal-ready').forEach((el) => el.classList.remove('reveal-ready', 'reveal-in'));
    };
  }, [path]);
}
