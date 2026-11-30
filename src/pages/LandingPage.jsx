import React, { useEffect } from 'react';
import { SectionDivider } from '../components/Artworks';
import { Phone, ArrowRight, ChevronDown } from 'lucide-react';
import { LANDING_PAGES, PHONE_DISPLAY, PHONE_TEL } from '../content/landingPages';

const BASE = 'https://egurukulamforias.com';

function useJsonLd(path, page) {
  useEffect(() => {
    const blocks = [];
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
        { '@type': 'ListItem', position: 2, name: page.h1, item: `${BASE}${path}` },
      ],
    });
    if (page.faqs?.length) {
      blocks.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      });
    }
    if (page.course) {
      blocks.push({
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: 'IAS General Studies Online Coaching with Personal Mentoring',
        description: 'Online IAS General Studies coaching with personal mentoring and regular tests for UPSC, APPSC and TGPSC aspirants.',
        provider: { '@type': 'EducationalOrganization', name: 'e-Gurukulam for IAS', sameAs: BASE },
        hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
      });
    }
    const nodes = blocks.map((b) => {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-landing-ld', '1');
      s.text = JSON.stringify(b);
      document.head.appendChild(s);
      return s;
    });
    return () => nodes.forEach((n) => n.remove());
  }, [path, page]);
}

export default function LandingPage({ path, navigate }) {
  const page = LANDING_PAGES[path];
  useJsonLd(path, page);
  if (!page) return null;

  const go = (to) => (e) => { e.preventDefault(); navigate(to); };

  return (
    <div className="space-y-0">
      <section className="section-mottled-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-5">
          <span className="eyebrow-badge">{page.eyebrow}</span>
          <h1 className="font-serif-header text-4xl sm:text-5xl text-[#140C08]">{page.h1}</h1>
          {page.intro.map((t, i) => (
            <p key={i} className="text-base sm:text-lg text-[#2A1E18] leading-relaxed font-medium">{t}</p>
          ))}
          <div className="flex flex-wrap items-center gap-4 pt-2">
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

      <section className="section-clean-parchment py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10">
          {page.sections.map((s) => (
            <div key={s.h2} className="space-y-3">
              <h2 className="section-title text-2xl sm:text-3xl text-[#140C08] text-left">{s.h2}</h2>
              {s.paras?.map((t, i) => (
                <p key={i} className="text-base text-[#2A1E18] leading-relaxed font-sans">{t}</p>
              ))}
              {s.bullets && (
                <ul className="list-disc pl-6 space-y-1.5 text-[#2A1E18] font-sans">
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
              {s.link && (
                <p><a href={s.link.to} onClick={go(s.link.to)} className="text-[#8C3A27] font-bold underline underline-offset-4">{s.link.label} →</a></p>
              )}
              {s.links && (
                <ul className="space-y-1.5">
                  {s.links.map((l) => (
                    <li key={l.to}><a href={l.to} onClick={go(l.to)} className="text-[#8C3A27] font-bold underline underline-offset-4">{l.label} →</a></li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section-mottled-parchment py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <h2 className="section-title text-2xl sm:text-3xl text-[#140C08] text-left">Frequently asked questions</h2>
          <div className="space-y-3">
            {page.faqs.map((f) => (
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

      <section className="section-clean-parchment py-12 px-4 sm:px-6 lg:px-8 text-center">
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
