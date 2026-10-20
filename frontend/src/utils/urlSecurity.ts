/**
 * ARSP CRM — Frontend URL & Protocol Security Utilities
 * Protects against cross-site scripting (XSS) via unsafe URL schemes (e.g., javascript:, data:, vbscript:).
 */

export function sanitizeMeetingUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  // Reject URLs containing whitespace or ASCII control characters
  if (/[\x00-\x1F\x7F\s]/.test(trimmed)) {
    return null;
  }

  // Reject dangerous schemes explicitly
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('blob:')
  ) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    // Allow strictly standard web protocols for meeting destinations
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch (_) {
    return null;
  }
}
