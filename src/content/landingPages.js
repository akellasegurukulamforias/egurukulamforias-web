// Landing page text for search (SEO). Plain text only - edit here, no other file needs to change.
// Text here is written from what the website already says. The batch date and the mentoring languages are confirmed by the owner.
// This file is NOT part of the Google Sheet content pipeline. Articles, resources, ticker and
// popups still come from the Sheet exactly as before.

export const PHONE_DISPLAY = '88978 26108';
export const PHONE_TEL = '+918897826108';
export const BATCH_START = ''; // Batch date removed on request. Put a date here (e.g. '10 December 2026') to show it again everywhere.

const batchLine = BATCH_START ? `The next batch starts on ${BATCH_START}. ` : '';

export const LANDING_PAGES = {
  '/ias-online-coaching': {
    eyebrow: 'IAS ONLINE COACHING',
    metaTitle: 'IAS Online Coaching with Personal Mentoring | e-Gurukulam',
    metaDescription: 'Online IAS General Studies coaching with personal mentoring, daily current affairs and regular tests by Akella Raghavendra Sir. Call 88978 26108.',
    h1: 'IAS Online Coaching with Personal Mentoring',
    intro: [
      'e-Gurukulam for IAS is a mentoring-first online program for Civil Services aspirants, founded and guided by Akella Raghavendra Sir. You do not study alone: a mentor looks at where you are, plans the route with you and checks your progress as you go.',
      `${batchLine}Admissions are open. You can attend from any city, because classes and mentoring are online.`,
    ],
    sections: [
      {
        h2: 'What you get: online coaching, personal mentoring, regular tests',
        paras: ['The IAS General Studies program brings the parts of preparation together in one place, so you spend your time studying and not searching for material.'],
        bullets: [
          'Online General Studies coaching for the UPSC Civil Services Examination',
          'Mentoring and guidance for APPSC Group 1 and TGPSC Group 1 aspirants (we mentor and guide; we do not run classes for these exams)',
          'Personal mentoring: a clear study plan that fits your background and time',
          'Regular tests and answer-writing practice with feedback',
          'Daily current affairs, free on this website',
          'Free resources: syllabus breakdowns and previous year questions',
        ],
      },
      {
        h2: 'The 5-step journey: Guidance, Strategy, Awareness, Practice, Personality',
        paras: [
          'Every aspirant follows the same honest path. First comes guidance: understanding the exam and yourself. Then strategy: what to read, in what order, and what to leave out. Awareness means understanding what is happening around you, which is the heart of current affairs. Practice turns knowledge into answers. Personality prepares you for the responsibility that comes after the exam, including the interview.',
          'You can see this path on the home page under "The Aspirant\'s Journey".',
        ],
      },
      {
        h2: 'Who this is for',
        paras: ['Graduates and working professionals in Hyderabad, Telangana, Andhra Pradesh and across India who are preparing for the UPSC Civil Services Examination, APPSC Group 1 or TGPSC Group 1, and who want a mentor and not just lectures.'],
      },
      {
        h2: 'Meet the mentor',
        paras: ['Akella Raghavendra Sir believes that every obstacle in preparation is an undiscovered strategy. His approach is a two-way partnership: the mentor gives direction, the mentee gives commitment.'],
        link: { to: '/about', label: 'Read more about the mentor' },
      },
      {
        h2: 'Start here, free',
        paras: ['You can judge our teaching before you join.'],
        links: [
          { to: '/current-affairs', label: 'Read the daily current affairs' },
          { to: '/resources', label: 'Browse free resources and previous year questions' },
          { to: '/test-series', label: 'Try the test series' },
        ],
      },
    ],
    faqs: [
      { q: 'What is the structure of the UPSC Civil Services Examination?', a: 'The Civil Services Examination has three stages: the Preliminary Examination, the Main Examination and the Interview (Personality Test). Please check the latest official UPSC notification for dates and eligibility.' },
      { q: 'What does the e-Gurukulam IAS General Studies program include?', a: 'The program includes online coaching, personal mentoring and regular tests, supported by daily current affairs and answer-writing practice.' },
      { q: 'When does the new batch start?', a: BATCH_START ? `The new IAS General Studies batch starts on ${BATCH_START}. Admissions are open. Call ${PHONE_DISPLAY} to book an appointment.` : `Admissions are open. Call ${PHONE_DISPLAY} to ask about the next batch.` },
      { q: 'Can I attend from my city?', a: 'Yes. Classes are online, so you can attend from anywhere. Call us to discuss timings that suit you.' },
      { q: 'How do I talk to the mentor before joining?', a: `Call ${PHONE_DISPLAY} or message us on WhatsApp to book an appointment and discuss your preparation plan.` },
    ],
    course: true,
  },

  '/appsc-tgpsc-group-1-mentoring': {
    eyebrow: 'APPSC & TGPSC GROUP 1',
    metaTitle: 'APPSC & TGPSC Group 1 Mentoring and Guidance | e-Gurukulam',
    metaDescription: 'Personal mentoring and guidance for APPSC and TGPSC Group 1: daily answer analysis, current affairs and a clear plan. Call 88978 26108.',
    h1: 'APPSC and TGPSC Group 1 Mentoring and Guidance',
    intro: [
      'Preparing for APPSC or TGPSC Group 1? The two exams follow the same path, and so does our help. We do not run classes for them. e-Gurukulam for IAS gives you personal mentoring and guidance: a clear plan, daily answer practice, honest feedback and current affairs that connect to what the exam asks. Mentoring is available in both Telugu and English.',
    ],
    sections: [
      {
        h2: 'Why mentoring matters for Group 1',
        paras: ['The syllabus is wide and the competition is serious. Most aspirants do not fail for lack of effort. They lose months on the wrong books, no feedback and no plan. A mentor shortens that road: what to read first, what to skip, how to revise, and when to start writing answers.'],
      },
      {
        h2: 'Daily Answer Analysis Program (DAAP): a 100-day Mains answer-writing program',
        paras: ['DAAP is our 100-day program of daily answer analysis for Group 1 Mains. You write, you receive feedback on structure and content, and you improve a little every day. Small daily practice builds the speed and clarity that a long paper demands.'],
        bullets: ['One focused question set each day', 'Feedback on introduction, body and conclusion', 'Model points to compare with your own answer', 'A steady routine instead of last-minute rushing'],
      },
      {
        h2: 'Current affairs for Group 1',
        paras: ['We publish daily current affairs with exam relevance on our website, Telegram channel and WhatsApp Channel, each linked to the syllabus area it belongs to.'],
        link: { to: '/current-affairs', label: 'Read today\'s current affairs' },
      },
      {
        h2: 'Guidance on subjects, papers and state-specific topics',
        paras: ['We guide you on how to approach the Group 1 Mains papers, including Telangana and Andhra Pradesh topics: what to read first, what to skip and how to revise. Please check the latest official APPSC and TGPSC notifications for the exact papers, syllabus and dates, and ask us at your appointment how our guidance maps to your exam.'],
      },
      {
        h2: 'Mentoring and tests',
        paras: ['Personal mentoring helps you plan your weeks, and regular tests show you where you stand. You can also try free tests before you decide.'],
        links: [{ to: '/test-series', label: 'See the test series' }, { to: '/programs', label: 'See our programs' }],
      },
    ],
    faqs: [
      { q: 'What are the stages of the APPSC and TGPSC Group 1 exams?', a: 'Group 1 recruitment has a Preliminary exam, a Main exam and an interview. Please check the latest official APPSC and TGPSC notifications for the exact pattern, syllabus and dates.' },
      { q: 'Do you run classes for APPSC or TGPSC?', a: 'No. For these exams we offer mentoring and guidance, not classes.' },
      { q: 'What is the Daily Answer Analysis Program (DAAP)?', a: 'DAAP is our 100-day program of daily answer analysis for Group 1 Mains. You practise questions and receive feedback on structure and content.' },
      { q: 'Does e-Gurukulam provide current affairs for Group 1?', a: 'Yes. We publish daily current affairs with exam relevance on our website, Telegram channel and WhatsApp Channel.' },
      { q: 'How can I get a study plan or join?', a: `Call ${PHONE_DISPLAY} or visit the contact page to book an appointment with the mentor. We will discuss your background, your time and a plan that fits you.` },
      { q: 'Is the mentoring in Telugu or English?', a: 'Both. Mentoring and guidance are available in Telugu and in English, so you can choose the language you are most comfortable in.' },
    ],
  },
};

export const LANDING_PATHS = Object.keys(LANDING_PAGES);
