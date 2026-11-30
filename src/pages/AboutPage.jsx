import React from 'react';
import { Phone, ArrowRight, Eye, Target } from 'lucide-react';
import { SectionDivider } from '../components/Artworks';
import YouTubeLite from '../components/YouTubeLite';
import { PHONE_DISPLAY, PHONE_TEL } from '../content/landingPages';

const PILLARS = [
  { title: 'Purpose', desc: 'Understanding why you learn, what you seek, and where your preparation is leading.' },
  { title: 'Discipline', desc: 'Building consistency, commitment, and the habit of doing what preparation demands.' },
  { title: 'Wisdom', desc: 'Developing the understanding, judgement, and perspective needed to serve society.' },
];

const FACTS = [
  ['10,000+', 'UPSC aspirants mentored over two decades'],
  ['1,000+', 'serving officers in IAS, IPS, IRS and State Group-1 services'],
  ['3 stages', 'Prelims, Mains and the Personality Test'],
];

const PARTNERS = [
  ['The Mentor', ['Guides with wisdom: clarity, direction and strategy rooted in experience.', 'Challenges with purpose: builds depth, rigour and perspective.', 'Nurtures growth: supports with empathy and belief until the mentee is ready to lead.']],
  ['The Mentee', ['Learns with humility: open to listen, learn and unlearn.', 'Acts with discipline: shows up consistently and puts in the effort.', 'Grows through guidance: takes feedback and takes responsibility for progress.']],
];

export default function AboutPage({ navigate }) {
  const [portraitError, setPortraitError] = React.useState(false);
  const go = (to) => (e) => { e.preventDefault(); navigate(to); };

  return (
    <div className="space-y-0">
      {/* 1. WHO WE ARE */}
      <section className="section-mottled-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <span className="eyebrow-badge">ABOUT E-GURUKULAM</span>
            <h1 className="about-top-heading-single-line">Learn with Purpose. Prepare with Discipline. Lead with Wisdom.</h1>
            <p className="max-w-3xl mx-auto text-base sm:text-lg text-[#2A1E18] leading-relaxed font-medium">
              e-Gurukulam for IAS is a mentoring-first program rooted in the Guru–Shishya tradition and prepared for the world of today.
            </p>
          </div>
          <div className="max-w-3xl mx-auto space-y-3">
            <YouTubeLite id="RO-gktcnAuA" title="What is e-Gurukulam for IAS and what we offer" />
            <p className="text-sm text-[#5C4028] font-sans">Watch: Know e-Gurukulam for IAS and everything we offer</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {PILLARS.map((p) => (
              <div key={p.title} className="card-parchment-3d p-5 space-y-1 h-full">
                <h3 className="text-2xl text-[#140C08]">{p.title}</h3>
                <p className="text-[#2A1E18] font-sans leading-relaxed text-sm sm:text-base">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* 2. THE MENTOR */}
      <section id="founder-section" className="section-clean-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="editorial-portrait-frame max-w-xs sm:max-w-sm">
              {!portraitError ? (
                <img
                  src="/images/akella-900.webp"
                  alt="Akella Raghavendra Sir"
                  loading="lazy"
                  decoding="async"
                  className="editorial-portrait-img aspect-[4/5]"
                  onError={() => setPortraitError(true)}
                />
              ) : (
                <div className="w-64 h-80 flex items-center justify-center text-center p-6 bg-[#F9F5EB] text-xl text-[#140C08]">Akella Raghavendra Sir</div>
              )}
              <div className="pt-3 pb-1 text-center border-t border-[#C5A059]/40 mt-2">
                <span className="text-lg tracking-wider text-[#140C08] block">Akella Raghavendra Sir</span>
                <span className="text-xs tracking-widest text-[#8C3A27] font-bold uppercase">Founder &amp; Mentor</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <h2 className="section-title text-3xl sm:text-4xl text-[#140C08] text-left">Meet your mentor</h2>
            <p className="font-serif italic text-lg text-[#5C4028] border-l-4 border-[#8C3A27] pl-4">“Every obstacle in preparation is simply an undiscovered strategy.”</p>
            <p className="text-[#2A1E18] font-sans leading-relaxed">
              Akella Raghavendra is a Civil Services mentor and author dedicated to shaping the next generation of India’s administrative leaders. His approach comes from personal experience: after years of rigorous preparation for the UPSC Examination, he narrowly missed final selection by just 12 marks. He turned that setback into a strategic roadmap that helps candidates avoid the pitfalls he met.
            </p>
            <p className="text-[#2A1E18] font-sans leading-relaxed">
              He provides specialised guidance in optional subjects, particularly Anthropology and Telugu Literature. His mentorship also stresses strategic answer writing, exam-day temperament and the mental resilience needed to clear India’s most competitive examination.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {FACTS.map(([n, t]) => (
                <div key={n} className="card-parchment-3d p-4 text-center h-full flex flex-col justify-center">
                  <div className="stat-number font-serif-header about-stat">{n}</div>
                  <p className="text-xs sm:text-sm text-[#2A1E18] font-sans leading-snug">{t}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. VISION AND MISSION */}
      <section className="section-mottled-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card-parchment-3d p-6 sm:p-8 space-y-3 h-full">
            <div className="flex items-center gap-3"><Eye className="w-6 h-6 text-[#8C3A27]" /><h2 className="text-3xl text-[#140C08]">Our Vision</h2></div>
            <p className="text-[#2A1E18] font-sans leading-relaxed">
              To enable every individual, regardless of where they begin, to rise beyond their circumstances and become capable of shaping their own destiny and, through knowledge, judgement and integrity, contributing to the governance of society and the nation.
            </p>
          </div>
          <div className="card-parchment-3d p-6 sm:p-8 space-y-3 h-full">
            <div className="flex items-center gap-3"><Target className="w-6 h-6 text-[#8C3A27]" /><h2 className="text-3xl text-[#140C08]">Our Mission</h2></div>
            <p className="text-[#2A1E18] font-sans leading-relaxed">
              To make that transformation possible through education and mentorship that develops an aspirant from the inside out: knowledge before information, understanding before memorisation, judgement before answers, and discipline before achievement, so that a determined individual can grow into a capable and responsible Civil Servant.
            </p>
          </div>
        </div>
      </section>

      {/* 4. PARTNERSHIP */}
      <section className="section-clean-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <h2 className="section-title text-3xl sm:text-4xl text-[#140C08]">A two-way partnership</h2>
            <p className="max-w-2xl mx-auto text-[#2A1E18] font-sans">Our strength lies in the bond between mentor and mentee. Great mentorship is a commitment from both sides.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PARTNERS.map(([who, items]) => (
              <div key={who} className="card-parchment-3d p-6 space-y-3 h-full">
                <h3 className="text-2xl text-[#8C3A27]">{who}</h3>
                <ul className="space-y-2 text-[#2A1E18] font-sans list-disc pl-5">
                  {items.map((i) => <li key={i}>{i}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-center font-serif italic text-lg sm:text-xl text-[#140C08]">
            “When the mentor gives direction and the mentee gives commitment, preparation becomes transformation.”
          </p>
        </div>
      </section>

      {/* 5. CALL TO ACTION */}
      <section className="section-mottled-parchment py-12 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="section-title text-3xl sm:text-4xl text-[#140C08]">Begin your journey with us</h2>
          <p className="text-[#2A1E18] font-sans">Talk to the mentor about your background, your time and a plan that fits you.</p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <a href={`tel:${PHONE_TEL}`} className="btn-terracotta-pill inline-flex items-center gap-2 no-underline"><Phone className="w-4 h-4" /><span>Call {PHONE_DISPLAY}</span></a>
            <a href="/contact" onClick={go('/contact')} className="btn-terracotta-outline-pill inline-flex items-center gap-2 no-underline"><span>Book an appointment</span><ArrowRight className="w-4 h-4" /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
