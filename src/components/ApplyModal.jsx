import React, { useState, useRef } from 'react';
import { Send, CheckCircle, X } from 'lucide-react';
import { sanitizePayload, isSpamBot, isRateLimited, isValidPhone, isValidEmail } from '../utils/sanitize';
import { trackEvent } from '../utils/analytics';

export function ApplyModal({ isOpen, onClose }) {
  const formMountedAt = useRef(Date.now());
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    program: 'Mentorship programs',
    prepStage: 'Beginner (Starting Fresh)',
    education: 'Graduation Complete (B.Tech / B.A / B.Sc / B.Com)',
    statement: '',
    hp_trap: '', // Hidden honeypot trap field
    user_organization_code: ''
  });
  const [honeypot, setHoneypot] = useState('');
  const [validationError, setValidationError] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'

  // GOOGLE APPS SCRIPT WEB APP URL (Using VITE env var with fallback)
  const GOOGLE_SCRIPT_URL = 
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_APPLY_SCRIPT_URL) ||
    "https://script.google.com/macros/s/AKfycbzCzYSOuJNf83JN__A1JeG8FXgZW-j3izLZNi3Eb32DilTqrscdyawKaLyLfB3edVtD/exec";

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1. Strict 10-Digit Mobile Regex Validation
    const contactNumber = (formData.phone || '').trim();
    if (!/^[6-9]\d{9}$/.test(contactNumber)) {
      alert("Please enter a valid 10-digit Indian mobile number.");
      setValidationError("⚠️ Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!isValidEmail(formData.email)) {
      setValidationError("⚠️ Please enter a valid email address.");
      return;
    }
    setValidationError('');

    // 2. Anti-Spam Honeypot Verification
    if (
      (formData.user_organization_code && formData.user_organization_code.trim() !== '') ||
      (honeypot && honeypot.trim() !== '') ||
      isSpamBot(formData.hp_trap)
    ) {
      setStatus('success');
      return;
    }

    // 3. 3-Second Fill Timer Defense
    const elapsed_ms = Date.now() - formMountedAt.current;
    if (elapsed_ms < 3000) {
      alert("Please take a moment to review your details before submitting.");
      setValidationError("⚠️ Please take a moment to review your details before submitting.");
      return;
    }

    // 4. Client-Side Rate Limiting (3-Second Cooldown between submits)
    if (isRateLimited('ApplyModalForm', 3000)) {
      return;
    }

    setStatus('loading');

    // 5. Input Sanitization
    const sanitizedPayload = sanitizePayload({
      fullName: formData.fullName,
      email: formData.email,
      phone: contactNumber,
      city: formData.city,
      program: formData.program,
      prepStage: formData.prepStage,
      education: formData.education,
      statement: formData.statement,
      user_organization_code: formData.user_organization_code || '',
      elapsed_ms: elapsed_ms,
      hp_website_check: honeypot
    });

    try {
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sanitizedPayload),
      });

      trackEvent('generate_lead', { form_name: 'apply_form' });
      setStatus('success');
      setHoneypot('');
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        city: '',
        program: 'Mentorship programs',
        prepStage: 'Beginner (Starting Fresh)',
        education: 'Graduation Complete (B.Tech / B.A / B.Sc / B.Com)',
        statement: '',
        hp_trap: '',
        user_organization_code: ''
      });
    } catch (err) {
      console.error("Application Submission Error:", err);
      setStatus('error');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="modal-content application-modal relative w-full max-w-2xl bg-gradient-to-b from-[#FFFDF8] to-[#F7F0E3] border-2 border-[#8C3A27] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 my-8 text-left max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          className="modal-close absolute top-4 right-4 text-[#8C3A27] hover:text-[#140C08] text-xl font-bold p-2 transition-colors cursor-pointer" 
          onClick={onClose} 
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="modal-header text-center border-b border-[#C5A059]/40 pb-4 pr-6">
          <span className="text-xs uppercase tracking-widest font-serif font-bold text-[#8C3A27] block">
            CANDIDATE REGISTRATION
          </span>
          <h2 className="font-serif-header text-2xl sm:text-3xl font-extrabold text-[#140C08] mt-1">
            e-GURUKULAM APPLICATION
          </h2>
          <p className="text-xs sm:text-sm text-[#2A1E18] font-sans font-medium mt-1">
            Complete your candidate details to apply for mentorship and structured online tracks.
          </p>
        </div>

        <form className="apply-form space-y-6" onSubmit={handleSubmit}>
          
          {/* Lightweight Zero-Dependency Bot Defense Honeypot Field */}
          <input
            type="text"
            name="user_organization_code"
            value={formData.user_organization_code || ''}
            onChange={(e) => setFormData(prev => ({ ...prev, user_organization_code: e.target.value }))}
            tabIndex={-1}
            autoComplete="off"
            style={{ position: 'absolute', opacity: 0, zIndex: -1, pointerEvents: 'none', left: '-9999px' }}
          />

          {/* Honeypot field - hidden from humans, traps automated bots */}
          <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <input
              type="text"
              name="hp_website_check"
              tabIndex="-1"
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* SECTION 1: Personal Details */}
          <div className="form-section space-y-4">
            <h3 className="font-serif-header text-lg font-bold text-[#8C3A27] border-b border-[#D5C3B0] pb-1">
              1. Personal Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group space-y-1">
                <label htmlFor="fullName" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Full Candidate Name *
                </label>
                <input 
                  type="text" 
                  id="fullName" 
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter your full name" 
                  required 
                  className="manuscript-input w-full"
                />
              </div>

              <div className="form-group space-y-1">
                <label htmlFor="email" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Email Address *
                </label>
                <input 
                  type="email" 
                  id="email" 
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Enter your email address" 
                  required 
                  className="manuscript-input w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group space-y-1">
                <label htmlFor="phone" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Phone Number *
                </label>
                <input 
                  type="tel" 
                  id="phone" 
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 XXXXX XXXXX" 
                  pattern="[0-9+ ]{10,14}" 
                  required 
                  className="manuscript-input w-full"
                />
              </div>

              <div className="form-group space-y-1">
                <label htmlFor="city" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Current City / Residence *
                </label>
                <input 
                  type="text" 
                  id="city" 
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g. Hyderabad, Delhi, Bangalore" 
                  required 
                  className="manuscript-input w-full"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Program & Background */}
          <div className="form-section space-y-4">
            <h3 className="font-serif-header text-lg font-bold text-[#8C3A27] border-b border-[#D5C3B0] pb-1">
              2. Program &amp; Background
            </h3>

            <div className="form-group space-y-1">
              <label htmlFor="program" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                Program Interested In *
              </label>
              <select 
                id="program" 
                value={formData.program}
                onChange={(e) => setFormData({ ...formData, program: e.target.value })}
                required
                className="manuscript-input w-full cursor-pointer font-semibold"
              >
                <option value="Mentorship programs">Mentorship programs</option>
                <option value="APPSC / TGPSC Orientation">APPSC / TGPSC Orientation</option>
                <option value="IAS Workshops">IAS Workshops</option>
                <option value="Specialist & Perspective Programs">Specialist &amp; Perspective Programs</option>
                <option value="Subject-specific courses">Subject-specific courses</option>
                <option value="Other recorded courses">Other recorded courses</option>
                <option value="Books/Materials">Books/Materials</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group space-y-1">
                <label htmlFor="prepStage" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Current Preparation Stage *
                </label>
                <select 
                  id="prepStage" 
                  value={formData.prepStage}
                  onChange={(e) => setFormData({ ...formData, prepStage: e.target.value })}
                  required
                  className="manuscript-input w-full cursor-pointer font-semibold"
                >
                  <option value="Beginner (Starting Fresh)">Beginner (Starting Fresh)</option>
                  <option value="Attempted Prelims Previously">Attempted Prelims Previously</option>
                  <option value="Attempted Mains Previously">Attempted Mains Previously</option>
                  <option value="Interview Appeared Candidate">Interview Appeared Candidate</option>
                </select>
              </div>

              <div className="form-group space-y-1">
                <label htmlFor="education" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                  Educational Background *
                </label>
                <select 
                  id="education" 
                  value={formData.education}
                  onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                  required
                  className="manuscript-input w-full cursor-pointer font-semibold"
                >
                  <option value="Graduation Complete (B.Tech / B.A / B.Sc / B.Com)">Graduation Complete (B.Tech / B.A / B.Sc / B.Com)</option>
                  <option value="Post Graduation Complete (M.A / M.Tech / M.Sc)">Post Graduation Complete (M.A / M.Tech / M.Sc)</option>
                  <option value="Final Year Undergraduate Student">Final Year Undergraduate Student</option>
                  <option value="Professional Degree (MBBS / Law / CA)">Professional Degree (MBBS / Law / CA)</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 3: Personal Statement */}
          <div className="form-section space-y-4">
            <h3 className="font-serif-header text-lg font-bold text-[#8C3A27] border-b border-[#D5C3B0] pb-1">
              3. Personal Statement
            </h3>

            <div className="form-group space-y-1">
              <label htmlFor="statement" className="block text-xs font-serif font-bold uppercase tracking-wider text-[#8C3A27]">
                Why Do You Wish To Join e-Gurukulam *
              </label>
              <textarea 
                id="statement" 
                rows={4} 
                value={formData.statement}
                onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
                placeholder="Share your goals, expectations, or specific mentorship needs..." 
                required
                className="manuscript-input w-full resize-none"
              ></textarea>
            </div>
          </div>

          {/* On-Screen Validation Alert Popup / Banner */}
          {validationError && (
            <div 
              role="alert" 
              className="p-4 border-2 border-amber-600 bg-amber-50 rounded-xl text-amber-950 font-bold text-xs flex items-center justify-between shadow-md animate-fade-in"
            >
              <div className="flex items-center gap-2">
                <span className="text-base shrink-0">⚠️</span>
                <span>{validationError.replace('⚠️ ', '')}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setValidationError('')} 
                className="text-amber-900 hover:text-black font-extrabold px-2 py-1 cursor-pointer text-sm shrink-0"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <div className="pt-2 text-center">
            <button 
              type="submit" 
              className="submit-btn btn-terracotta-pill text-xs py-3.5 px-10 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
              disabled={status === 'loading'}
            >
              <span className="btn-label">
                {status === 'loading' ? 'SUBMITTING APPLICATION...' : 'SUBMIT APPLICATION →'}
              </span>
              {status !== 'loading' && <Send className="w-4 h-4 ml-1" />}
            </button>
          </div>

          {status === 'success' && (
            <div className="status-box success p-5 border-2 border-emerald-600 bg-emerald-50/90 rounded-xl text-left space-y-1 animate-fade-in mt-4">
              <p className="text-emerald-800 font-bold text-sm flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>✓ Application Submitted Successfully!</span>
              </p>
              <span className="text-xs text-emerald-700 font-sans font-medium block pl-7">
                Our academic team will review your profile and reach out via phone/email shortly.
              </span>
            </div>
          )}

          {status === 'error' && (
            <div className="status-box error p-4 border-2 border-red-600 bg-red-50/90 rounded-xl text-left animate-fade-in mt-4">
              <p className="text-red-800 font-bold text-xs">
                ⚠️ Submission failed. Please check your network and try again.
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default ApplyModal;
