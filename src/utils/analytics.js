// Small helper to send GA4 events. It does nothing if Google Analytics is not loaded
// (for example on localhost, where analytics is switched off on purpose).
export function trackEvent(name, params = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    window.gtag('event', name, {
      page_path: window.location.pathname,
      ...params,
    });
  } catch (e) {
    // Tracking must never break the page
  }
}

// Works out which key action (if any) a click on a link or button stands for.
// Returns { name, params } or null. Used by one global click listener in App.jsx.
export function classifyClick(el) {
  if (!el) return null;
  const href = (el.getAttribute && el.getAttribute('href')) || '';
  // Play buttons of the videos on the site
  const label = (el.getAttribute && el.getAttribute('aria-label')) || '';
  if (!href && /^play /i.test(label)) return { name: 'play_video', params: { video_title: label.replace(/^play (video: )?/i, '').slice(0, 100) } };
  const text = ((el.innerText || el.textContent || '') + '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const lower = href.toLowerCase();
  const params = { link_url: href.slice(0, 120), link_text: text };

  // Downloads: links with a download attribute, direct files, and Google Drive download links
  const dlAttr = el.hasAttribute && el.hasAttribute('download');
  if (dlAttr || /\.(pdf|docx?|xlsx?|pptx?|zip)(\?|#|$)/.test(lower) || (lower.includes('drive.google.com') && /export=download|\/uc\?/.test(lower))) {
    const attrName = el.getAttribute('download') || '';
    const fileName = (attrName || decodeURIComponent(lower.split('?')[0].split('/').pop() || '')).slice(0, 100);
    const kind = lower.includes('/pdfs/current-affairs/') ? 'current_affairs_pdf'
      : lower.includes('drive.google.com') ? 'resource_or_pyq_pdf' : 'file';
    return { name: 'download_pdf', params: { link_url: href.slice(0, 120), file_name: fileName, download_type: kind } };
  }

  if (lower.startsWith('tel:')) return { name: 'click_call', params };
  if (lower.includes('whatsapp.com/channel')) return { name: 'click_whatsapp_channel', params };
  // Article share buttons (WhatsApp share with prefilled text) are not enquiries
  if (/whatsapp\.com\/send\?text=|wa\.me\/\?text=/.test(lower)) return { name: 'share_article', params: { method: 'whatsapp', page_path: window.location.pathname } };
  if (lower.includes('wa.me') || lower.includes('api.whatsapp.com') || lower.includes('web.whatsapp.com')) {
    return { name: 'click_whatsapp', params };
  }
  if (lower.includes('t.me/') || lower.includes('telegram.me/')) return { name: 'click_telegram', params };
  if (lower.startsWith('mailto:')) return { name: 'click_email', params };
  const social = /(youtube|youtu\.be|instagram|facebook|linkedin|twitter|play\.google)/.exec(lower) || (/^https?:\/\/(www\.)?x\.com\//.test(lower) ? [0, 'x'] : null);
  if (social) return { name: 'click_social', params: { ...params, platform: social[1].replace('youtu.be', 'youtube').replace('twitter', 'x').replace('play.google', 'play_store') } };
  // The form's own submit button is counted as generate_lead once the form is really sent
  if (el.getAttribute && el.getAttribute('type') === 'submit') return null;
  if (/appointment/i.test(text)) return { name: 'click_book_appointment', params };
  if (/\bapply\b|begin your journey/i.test(text)) return { name: 'click_apply', params };
  return null;
}
