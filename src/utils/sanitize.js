/**
 * Frontend Input Sanitization & Anti-Spam Security Utility
 * e-Gurukulam for IAS Production Security Suite
 */

/**
 * Sanitizes input string by stripping raw HTML tags, script vectors, and zero-width characters.
 * @param {string|any} input 
 * @returns {string} Sanitized string
 */
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  let sanitized = input
    // Remove raw HTML tags
    .replace(/<[^>]*>?/gm, '')
    // Escape quotes and dangerous script vectors
    .replace(/javascript:/gi, '')
    .replace(/data:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/onload=/gi, '')
    .replace(/onerror=/gi, '')
    .replace(/\0/g, '')
    .trim();

  // Spreadsheet formula injection defense:
  // If string starts with =, +, -, @, \t, or \r, prefix with a single quote '
  if (/^[=\+\-@\t\r]/.test(sanitized)) {
    sanitized = "'" + sanitized;
  }

  return sanitized;
}

/**
 * Recursively sanitizes all string properties in a payload object.
 * @param {Object} payload 
 * @returns {Object} Payload with all string fields sanitized
 */
export function sanitizePayload(payload) {
  if (!payload || typeof payload !== 'object') return payload;

  const sanitized = {};
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map(item => typeof item === 'string' ? sanitizeInput(item) : item);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizePayload(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Checks if honeypot trap field was filled by a spam bot.
 * @param {string} honeypotValue 
 * @returns {boolean} True if spam detected
 */
export function isSpamBot(honeypotValue) {
  return typeof honeypotValue === 'string' && honeypotValue.trim().length > 0;
}

/**
 * Simple client-side submission timestamp rate limiter (3 second minimum delay between submissions)
 */
const submissionTimestamps = new Map();

export function isRateLimited(formId = 'default', cooldownMs = 3000) {
  const now = Date.now();
  const lastSubmit = submissionTimestamps.get(formId) || 0;
  
  if (now - lastSubmit < cooldownMs) {
    return true; // Rate limited!
  }
  
  submissionTimestamps.set(formId, now);
  return false; // Clear to submit
}

/**
 * Strict Indian 10-digit mobile number validation:
 * Must be exactly 10 digits and start with 6, 7, 8, or 9.
 */
export function isValidPhone(phone) {
  if (!phone) return false;
  let digits = String(phone).replace(/\D/g, '');
  // Normalize optional +91 (12 digits) or 0 (11 digits) to standard 10-digit number
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits);
}

/**
 * Strict email validation:
 * Valid format and rejects dot-stuffed spam addresses (< 4 dots before @).
 */
export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.startsWith('.') || trimmed.endsWith('.')) return false;
  const parts = trimmed.split('@');
  if (parts.length !== 2) return false;
  const [user, domain] = parts;
  if (!user || !domain) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || !domain.includes('.')) return false;
  
  const formatValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed);
  const dotCount = (user.match(/\./g) || []).length;
  return formatValid && dotCount < 4;
}

/**
 * True when a typing box holds leftover form text instead of a real answer, such as "Select City",
 * "-- Choose State --", "City" or "N/A". A visitor's browser can fill these in by itself.
 */
const FIELD_WORDS = '(?:city|town|village|state|district|location|address|place|country|area|name|option|source|status|value|one|here|n\\/?a|nil|none|null|undefined|test)';
const LEFTOVER = new RegExp(`^(?:please )?(?:(?:select|choose|enter|type|pick)(?: (?:a|an|any|the|your|current|full|home))*(?: ${FIELD_WORDS})*|${FIELD_WORDS})$`);
export function isLeftoverText(text) {
  return String(text || '').toLowerCase().split(/[,;|]+/)
    .map((t) => t.replace(/[^\p{L}\p{N}\/ ]+/gu, ' ').replace(/\s+/g, ' ').trim())
    .some((t) => LEFTOVER.test(t));
}

/** A real name or place has at least 3 characters and some letters in it (any language). */
export function isRealText(text) {
  const t = String(text || '').trim();
  return t.length >= 3 && (t.match(/\p{L}/gu) || []).length >= 2 && !isLeftoverText(t);
}
