import React, { useState } from 'react';
import HeroImage from '../components/HeroImage';
import AspirantJourney from '../components/AspirantJourney';
import YouTubeLite from '../components/YouTubeLite';
import { SectionDivider } from '../components/Artworks';
import { CountUp, DoodleArrow, Doodles } from '../components/Scribble';
import { ArrowUpRight, ArrowRight, Feather, Award } from 'lucide-react';

export default function HomePage({ navigate }) {
  const [portraitError, setPortraitError] = useState(false);

  const stats = [
    { number: "10000+", label: "Students Trained" },
    { number: "1000+", label: "Officers Produced" },
    { number: "15+", label: "Books Authored" },
    { number: "25+", label: "Years of Service" }
  ];

  return (
    <div className="space-y-0">
      
      {/* 1. HERO SECTION (STRICT: MOTTLED GRADIENT PARCHMENT BACKGROUND) */}
      <section className="section-mottled-parchment py-12 md:py-16 px-4 sm:px-6 lg:px-8 border-b border-[#D5C3B0]/40 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column Text Content */}
            <div className="lg:col-span-6 xl:col-span-5 space-y-5 text-left">
              <div>
                <span className="eyebrow-badge">
                  <Feather className="w-3.5 h-3.5 text-[#8C3A27]" />
                  <span>THE GURUKULAM WAY</span>
                </span>
              </div>

              <h1 className="font-serif-header text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#140C08] leading-[1.15]">
                “The Art of <br />
                <span className="text-[#8C3A27] italic font-serif">Becoming a Civil Servant”</span>
              </h1>

              <p className="font-serif italic text-lg sm:text-xl text-[#2A1E18] leading-relaxed max-w-2xl font-semibold">
                “Learn with Purpose. Prepare with Discipline. Lead with Wisdom.”
              </p>

              <p className="text-sm sm:text-base text-[#2A1E18] leading-relaxed max-w-xl font-sans font-medium">
                Transforming civil service preparation into a journey of purposeful growth. Blending timeless mentorship wisdom with contemporary exam strategy to shape thoughtful, capable, and exemplary civil servants.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-3">
                <button
                  onClick={() => navigate('/apply')}
                  className="btn-terracotta-pill"
                >
                  <span className="btn-label">Begin Your Journey</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => navigate('/programs')}
                  className="manuscript-link text-xs font-serif uppercase tracking-widest text-[#140C08] flex items-center gap-1 font-bold py-2"
                >
                  <span>Explore Programs</span>
                  <ArrowUpRight className="w-4 h-4 text-[#8C3A27]" />
                </button>

                {/* Hand-drawn scribble callout doodle */}
                <span className="enroll-note hidden sm:inline-flex select-none">
                  <DoodleArrow />
                  <span>Enroll for 2026-27!</span>
                </span>
              </div>
            </div>

            {/* Right Column: Hero Image Component */}
            <div className="lg:col-span-6 xl:col-span-7 flex justify-center items-center overflow-visible hero-doodles">
              <HeroImage />
              <Doodles className="doodles-layer hidden sm:block" />
            </div>

          </div>
        </div>
      </section>

      {/* GLOWING GHEE LAMP / FLAME DIVIDER */}
      <SectionDivider />

      {/* 2. MENTOR + ASPIRANT'S JOURNEY (portrait stays while the story scrolls) */}
      <AspirantJourney
        navigate={navigate}
        portraitError={portraitError}
        setPortraitError={setPortraitError}
        outro={(
          <div className="space-y-4 text-center w-full">
            <span className="eyebrow-badge">HERITAGE &amp; EXCELLENCE</span>
            <h2 className="font-serif-header text-3xl sm:text-4xl font-extrabold text-[#140C08] tracking-tight">Our Impact at a Glance</h2>
            <p className="text-xs sm:text-sm text-[#2A1E18] font-sans font-medium leading-relaxed max-w-md mx-auto">
              Over Two Decades of Dedicated Mentorship, Empowering Aspirants to Excel in Governance
            </p>
            <div className="aj-stats">
              {stats.map((st, idx) => (
                <div key={idx} className="aj-stat">
                  <div className="aj-stat-n"><CountUp value={st.number} /></div>
                  <div className="aj-stat-l">{st.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        intro={(
          <div className="space-y-3 text-left flex flex-col justify-center">
            <div className="lg:col-span-7 space-y-3 text-left my-auto flex flex-col justify-center">
              <h2 className="mentors-note-heading-line1 font-extrabold">
                ఓ యువతా!
              </h2>

              <p className="mentors-note-text">
                "తన తలరాతను తనే రాయగల అవకాశాన్నే వదులుకొని<br />
                తనలో భీతిని తన అజ్ఞ్యానాన్ని  తన ప్రతినిధులుగ ఎన్నుకొని<br />
                అదే విద్య అని తలచే జాతిని ప్రశ్నించడమే మానుకొని<br />
                కళ్ళు వున్న ఈ కబోది జాతిని నడిపిస్తుందట ఆత్మన్యూనత <br />
                ఆ హక్కేదో తనకే ఉందని శాసిస్తుందట సమాజం"
              </p>

              <p className="mentors-note-heading-line2 pt-2">
                "ర్యాంకుల చీకటినే <span className="text-[#990000] font-extrabold">'వెలుగు'</span> అని భ్రమిద్దామా?"
              </p>

              <p className="mentors-note-tagline">
                తన జీవితాన్ని తనే నిర్మించుకునే స్థాయి నుంచి… దేశాన్ని నిర్మించే స్థాయి వరకు
                <span className="mentors-note-tagline-highlight">
                  <a 
                    href="/contact" 
                    onClick={(e) => { e.preventDefault(); navigate('/contact'); }}
                    className="inline-link font-semibold underline decoration-[#8C3A27] underline-offset-4 text-[#8C3A27] hover:text-[#732D1B] cursor-pointer transition-colors"
                  >
                    e-Gurukulam
                  </a> మీ కోసం!
                </span>
              </p>
            </div>

          </div>
        )}
      />

      {/* GLOWING GHEE LAMP / FLAME DIVIDER */}
      <SectionDivider />

      {/* 2b. WHAT WE OFFER (plain-language text for visitors and search engines) */}
      <section className="section-clean-parchment py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div className="space-y-4">
          <h2 className="section-title text-left text-3xl sm:text-4xl text-[#140C08]">Online IAS Coaching for UPSC, and Mentoring for APPSC and TGPSC Group 1</h2>
          <p className="text-base text-[#2A1E18] leading-relaxed font-sans">
            e-Gurukulam for IAS, founded by Akella Raghavendra Sir, helps Civil Services aspirants prepare with a clear plan: guidance on what to study, a strategy for how to prepare, daily current affairs, answer-writing practice and regular tests.
          </p>
          <p className="text-base text-[#2A1E18] leading-relaxed font-sans">
            Graduates and working professionals in Hyderabad, Telangana, Andhra Pradesh and across India use our{' '}
            <a href="/ias-online-coaching" onClick={(e) => { e.preventDefault(); navigate('/ias-online-coaching'); }} className="text-[#8C3A27] font-bold underline underline-offset-4">IAS online coaching</a>,{' '}
            <a href="/appsc-tgpsc-group-1-mentoring" onClick={(e) => { e.preventDefault(); navigate('/appsc-tgpsc-group-1-mentoring'); }} className="text-[#8C3A27] font-bold underline underline-offset-4">APPSC and TGPSC Group 1 mentoring</a>.
          </p>
            </div>
            <div className="space-y-3">
              <YouTubeLite id="RO-gktcnAuA" title="What is e-Gurukulam for IAS and what we offer" />
              <p className="text-center text-sm text-[#5C4028] font-sans">Watch: Know e-Gurukulam for IAS and everything we offer</p>
            </div>
          </div>
          <div className="space-y-4">
          <h3 className="text-xl text-[#140C08]">What you can do today</h3>
          <ul className="list-disc pl-6 space-y-1 text-[#2A1E18] font-sans">
            <li><a href="/current-affairs" onClick={(e) => { e.preventDefault(); navigate('/current-affairs'); }} className="underline underline-offset-4">Read the daily current affairs</a></li>
            <li><a href="/resources" onClick={(e) => { e.preventDefault(); navigate('/resources'); }} className="underline underline-offset-4">Download free resources and previous year questions</a></li>
            <li>Join the free <a href="https://whatsapp.com/channel/0029VbB3qcSE50UaECuWi52o" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp Channel</a> and <a href="https://t.me/egurukulamforias" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Telegram</a> for daily quizzes</li>
            <li>Book an appointment with the mentor: call <a href="tel:+918897826108" className="underline underline-offset-4">88978 26108</a></li>
          </ul>
          </div>
        </div>
      </section>


    </div>
  );
}