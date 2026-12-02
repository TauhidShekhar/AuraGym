export const DEFAULT_FLOATING_ACTIONS = {
  enabled: true,
  showOnPublic: true,
  desktopVisible: true,
  mobileVisible: true,
  scrollThreshold: 300,
  backToTopEnabled: true,
  backToTopStyle: 'dark',
  whatsappEnabled: true,
  whatsappNumber: '',
  whatsappMessage:
    'Hello Aura Gym! I would like to know more about your membership plans and training programs.',
  callEnabled: true,
  callNumber: '',
  position: 'right',
  bottomOffset: 20,
  buttonSize: 48,
  buttonGap: 12,
};

/**
 * Extracts clean international digits from a raw phone string or wa.me URL.
 * Returns null if the resulting number does not contain 8..15 digits.
 */
export function extractWhatsAppDigits(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const phoneParam = parsed.searchParams.get('phone');
      candidate = phoneParam || parsed.pathname.replace(/^\/+/, '');
    } catch {
      return null;
    }
  } else if (!/^[+\d\s().-]+$/.test(trimmed)) {
    return null;
  }

  let digits = candidate.replace(/\D/g, '');
  if (digits.startsWith('00') && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

/**
 * Validates an admin-entered phone / WhatsApp number (empty is allowed when falling back).
 */
export function validatePhoneNumberInput(raw) {
  if (raw === undefined || raw === null) return { valid: true, normalized: '' };
  const trimmed = String(raw).trim();
  if (!trimmed) return { valid: true, normalized: '' };

  if (!/^[+\d\s().-]+$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Use only digits, spaces, parentheses, hyphens, or leading + (e.g. +91 98000 00000).',
    };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    return {
      valid: false,
      error: 'Phone number must contain between 8 and 15 digits including country code.',
    };
  }
  const normalized = `${trimmed.startsWith('+') ? '+' : ''}${digits}`;
  return { valid: true, normalized, digits };
}

/**
 * Builds a properly encoded https://wa.me/<digits>?text=... URL or returns null if invalid/unconfigured.
 */
export function buildWhatsAppUrl(rawNumber, message = '') {
  const digits = extractWhatsAppDigits(rawNumber);
  if (!digits) return null;
  const msg = typeof message === 'string' ? message.trim() : '';
  return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
}

/**
 * Builds a clean tel: URI with spaces/hyphens/brackets stripped, or returns null if invalid/unconfigured.
 */
export function buildTelUrl(rawNumber) {
  if (!rawNumber || typeof rawNumber !== 'string') return null;
  const trimmed = rawNumber.trim();
  if (!trimmed || !/^[+\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

/**
 * Formats a clean human-readable display phone string from a raw value.
 */
export function formatDisplayPhone(rawNumber) {
  if (!rawNumber || typeof rawNumber !== 'string') return '';
  return rawNumber.trim();
}
