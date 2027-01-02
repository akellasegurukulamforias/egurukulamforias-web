import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Award, Compass, Route, Newspaper, PenLine, Users } from 'lucide-react';

const STEPS = [
  { num: '1', title: 'Guidance', tag: 'Know What to Study', Icon: Compass, bg: '#FFF4D6',
    text: 'Understand the exam and understand yourself, before you read a single page.' },
  { num: '2', title: 'Strategy', tag: 'Know How to Prepare', Icon: Route, bg: '#EAF2E4',
    text: 'What to read, in what order, and what to leave out.' },
  { num: '3', title: 'Awareness', tag: 'Understand What Is Happening Around You', Icon: Newspaper, bg: '#E6EFF3',
    text: 'Know what is happening around you. This is the heart of current affairs.' },
  { num: '4', title: 'Practice', tag: 'Transform Knowledge into Answers', Icon: PenLine, bg: '#FBEBE2',
    text: 'Knowledge becomes marks only when it is written, checked and written again.' },
  { num: '5', title: 'Personality', tag: 'Prepare for the Responsibility Beyond the Exam', Icon: Users, bg: '#EFE8F1',
    text: 'Prepare for the responsibility that comes after the exam, including the interview.' },
];

const CSS = `
.aj{color:#2A1E18;padding:40px 0 0;transition:background-color 1s}
.aj{position:relative;overflow:clip}
.aj-bgicon{position:absolute;right:-60px;top:50%;transform:translateY(-50%);opacity:.14;color:#2A1E18;pointer-events:none;transition:opacity .6s}
.aj-wrap{position:relative}
.aj-intro{padding:4vh 0 0;display:block}
.aj-intro h2,.aj-intro p,.aj-intro span,.aj-intro a{font-size:1.9rem !important;line-height:1.65 !important;margin:0 0 .6rem !important}
.aj-intro h2{font-size:2.4rem !important}
.aj-intro .mentors-note-heading-line2{font-size:1.9rem !important}
.aj-eyebrow{font-family:'Plus Jakarta Sans',sans-serif;letter-spacing:.3em;color:#8C3A27;font-weight:700;font-size:13px;line-height:1;margin:0 0 10px}
.aj-head{text-align:left;padding:0 0 18px;margin:0 0 18px;border-bottom:2px dashed rgba(42,30,24,.25)}
.aj-head h2{font-family:Caveat,cursive;font-size:52px;line-height:1;margin:0 0 8px;font-weight:700}
.aj-head p{font-family:Kalam,cursive;font-size:20px;line-height:1.6;color:#5C4028;margin:0;max-width:560px}
.aj::before,.aj::after{content:'';position:absolute;left:0;right:0;height:200px;pointer-events:none;z-index:0}
.aj::before{top:0;background:linear-gradient(to bottom,#F3EBD9 0%,rgba(243,235,217,0) 100%)}
.aj::after{bottom:0;background:linear-gradient(to top,#F3EBD9 0%,rgba(243,235,217,0) 100%)}
.aj-wrap{position:relative;z-index:1;max-width:1400px;margin:0 auto;padding:0 48px;display:grid;grid-template-columns:1fr 1fr;gap:64px}
.aj-side{position:sticky;top:100px;height:calc(100vh - 100px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}
.aj-pic{width:min(480px,96%,calc((100vh - 320px) * 0.8));border:3px solid #2A1E18;border-radius:6px 20px 8px 22px;background:#F6EAD0;padding:8px;box-shadow:6px 6px 0 #8C3A27}
.aj-pic img{width:100%;display:block;border-radius:4px}
.aj-name{font-family:Caveat,cursive;font-size:38px;text-align:center;line-height:1}
.aj-name span{display:block;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;letter-spacing:.25em;color:#8C3A27;font-weight:700;margin-top:4px}
.aj-bar{width:min(480px,96%);height:12px;border:2px solid #2A1E18;border-radius:8px;background:#fff;overflow:hidden}
.aj-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2F5D3A,#C8793A);transition:width .5s}
.aj-lab{font-family:Kalam,cursive;font-size:18px;color:#2F5D3A;text-align:center;min-height:28px}
.aj-steps{padding:2vh 0 2vh}
.aj-step{min-height:36vh;display:flex;flex-direction:column;justify-content:center;gap:14px;opacity:.35;transform:scale(.97);transition:.5s}
.aj-step.on{opacity:1;transform:none}
/* one step at a time */
.aj-track{height:calc(100vh - 100px + 360vh)}
.aj-final{width:100%;text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;animation:aj-pop .7s cubic-bezier(.3,1.6,.5,1) both}
@keyframes aj-pop{from{opacity:0;transform:scale(.55)}to{opacity:1;transform:scale(1)}}
.aj-stage{position:sticky;top:100px;height:calc(100vh - 100px);display:flex;flex-direction:column;justify-content:center}
.aj-card{position:relative;width:100%;padding:0;animation:aj-in .6s ease both}
@keyframes aj-in{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.aj-card::after{content:'';display:block;width:190px;height:10px;margin-top:18px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='190' height='10'%3E%3Cpath d='M2 5 Q20 1 40 5 T80 5 T120 5 T188 5' fill='none' stroke='%238C3A27' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat}
.aj-ico{position:absolute;right:4px;top:0;opacity:.16;color:#2A1E18}
.aj-card h3{font-family:Caveat,cursive;font-size:60px;line-height:1;margin:0 0 4px;font-weight:700}
.aj-tag{font-family:Kalam,cursive;font-size:22px;line-height:1.4;color:#2F5D3A;margin:0 0 12px}
.aj-card p{font-family:'Plus Jakarta Sans',sans-serif;line-height:1.7;margin:0;font-size:18px;max-width:560px}
.aj-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.aj-row div{background:#FEFAF0;border:1.5px dashed #2A1E18;border-radius:8px;padding:12px;font-size:14px;line-height:1.5}
.aj-row b{display:block;font-family:Caveat,cursive;font-size:22px;color:#8C3A27}
.aj-cap{font-family:Caveat,cursive;font-size:clamp(26px,3vw,36px);color:#8C3A27;line-height:1.1}
.aj-glow{position:absolute;left:50%;top:50%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,80,.75) 0,rgba(255,196,80,.25) 40%,transparent 70%);transition:transform 1s,opacity 1s;pointer-events:none}
.aj-side>*{position:relative}
.aj-side>.aj-glow{position:absolute}
.aj-final img{width:100px}
.aj-final h3{font-family:Caveat,cursive;font-size:clamp(32px,4.5vw,50px);font-weight:700}
.aj-final p{font-family:Kalam,cursive;font-size:20px;color:#5C4028}
.aj-final .tl{font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;letter-spacing:.06em;color:#2F5D3A;font-size:13px}
.aj-cta{display:inline-flex;align-items:center;gap:8px;margin-top:10px;background:#8C3A27;color:#fff;border:2px solid #2A1E18;border-radius:999px;padding:12px 26px;font-weight:700;cursor:pointer;box-shadow:4px 4px 0 #2A1E18}
.aj-end{height:0}
.aj-steps{min-width:0}
.aj-final>*{max-width:100%}
.aj-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%;padding:6px 18px 0 0}
.aj-stat{background:#fff;border:2.5px solid #2A1E18;border-radius:8px 18px 8px 20px;box-shadow:5px 5px 0 #2A1E18;padding:30px 6px 24px;min-width:0}
.aj-stat-n{font-family:Caveat,cursive;font-weight:700;font-size:2.6rem;line-height:1.05;color:#8C3A27}
.aj-stat-n *{font:inherit;color:inherit}
.aj-stat-l{margin:12px auto 0;display:inline-block;border:1.5px solid #8C3A27;border-radius:8px;padding:5px 10px;font-family:Kalam,cursive;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#2A1E18}
@media(max-width:800px){.aj-bgicon{display:none}.aj-wrap{grid-template-columns:1fr;gap:0}.aj-side{height:auto;padding:12px 0;background:#F3EBD9;z-index:5;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:12px}.aj-pic{width:80px;padding:4px;box-shadow:3px 3px 0 #8C3A27}.aj-name{display:none}.aj-bar{width:50%}.aj-lab{width:100%;min-height:0;font-size:16px}.aj-step{min-height:50vh}.aj-row{grid-template-columns:1fr}}
`;

export default function AspirantJourney({ navigate, intro, outro, portraitError, setPortraitError }) {
  const [active, setActive] = useState(0);
  const [done, setDone] = useState(false);
  const refs = useRef([]);

  const trackRef = useRef(null);
  const finalRef = useRef(null);

  useEffect(() => {
    // One step is shown at a time. Scroll distance through the track decides which one.
    const onScroll = () => {
      const vh = window.innerHeight;
      const t = trackRef.current && trackRef.current.getBoundingClientRect();
      if (!t) return;
      if (t.top > vh * 0.5) { setActive(0); setDone(false); return; }
      const span = vh * 0.6;
      const idx = Math.max(0, Math.min(5, Math.floor((100 - t.top) / span)));
      if (idx === 5) { setActive(5); setDone(true); } else { setActive(idx + 1); setDone(false); }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  const label = done ? 'Journey complete' : active ? `Step ${active} of 5: ${STEPS[active - 1].title}` : 'Begin here';

  return (
    <div className="aj" style={{ backgroundColor: (active >= 1 && !done) ? STEPS[active - 1].bg : 'transparent' }}>
      <style>{CSS}</style>
      {active >= 1 && !done && (() => { const I = STEPS[active - 1].Icon; return <I className="aj-bgicon" size={460} strokeWidth={0.8} />; })()}
      <div className="aj-wrap">
        <aside className="aj-side">
          <div className="aj-glow" style={{ transform: `scale(${0.5 + (done ? 5 : active) * 0.22})`, opacity: 0.25 + (done ? 5 : active) * 0.15 }} />
          <div className="aj-pic">
            {!portraitError ? (
              <img src="/images/akella-900.webp" srcSet="/images/akella-480.webp 480w, /images/akella-900.webp 900w" sizes="(min-width: 768px) 380px, 80vw" alt="Akella Raghavendra Sir" width="900" height="1145" loading="lazy" decoding="async" onError={() => setPortraitError && setPortraitError(true)} />
            ) : (
              <div style={{ padding: 24, textAlign: 'center' }}><Award size={44} color="#8C3A27" /></div>
            )}
          </div>
          <div className="aj-name">Akella Raghavendra Sir<span>FOUNDER &amp; MENTOR</span></div>
          <div className="aj-bar"><i style={{ width: `${active * 20}%` }} /></div>
          <div className="aj-lab">{label}</div>
        </aside>
        <div className="aj-steps">
          <section className="aj-intro">{intro}</section>
          <div className="aj-track" ref={trackRef}>
            <div className="aj-stage">
              {done ? (
                <div className="aj-final" key="impact">
                  {outro}
                  <button className="aj-cta" onClick={() => (navigate ? navigate('/apply') : (window.location.href = '/apply'))}>
                    Begin Your Journey <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="aj-head">
                    <div className="aj-eyebrow">PATHWAY TO GOVERNANCE</div>
                    <h2>The Aspirant's Journey</h2>
                    <p>Five steps. One mentor beside you. Every obstacle in preparation is simply an undiscovered strategy.</p>
                  </div>
                  {(() => {
                    const st = STEPS[Math.max(active, 1) - 1];
                    return (
                      <div className="aj-card" key={st.title}>
                        <st.Icon className="aj-ico" size={110} strokeWidth={1.2} />
                        <div className="aj-eyebrow">STEP {st.num} OF 5</div>
                        <h3>{st.title}</h3>
                        <div className="aj-tag">{st.tag}</div>
                        <p>{st.text}</p>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          </div>
          <div className="aj-end" />
        </div>
      </div>
    </div>
  );
}
