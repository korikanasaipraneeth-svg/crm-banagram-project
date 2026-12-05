export interface FieldValidationError {
  field: string;
  message: string;
}

export class ValidationError extends Error {
  public statusCode: number = 400;
  public status: number = 400;
  public code: string = 'VALIDATION_ERROR';
  public errors: Record<string, string>;

  constructor(message: string, errors: Record<string, string> = {}) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  const normalized = phone
    .replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ')
    .replace(/^'+/, '')
    .trim();
  const digits = normalized.replace(/[^0-9]/g, '');
  if (digits.length < 7 || digits.length > 15) return false;
  const phoneRegex = /^[+]?[0-9\s().-]{7,30}$/;
  return phoneRegex.test(normalized);
}

export interface SanitizeOptions {
  maxLength?: number;
  escapeHtml?: boolean;
}

export function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeString(val: any, options: SanitizeOptions = {}): string {
  if (val === null || val === undefined) return '';
  let str = String(val).trim();

  // Strip null bytes and non-printable ASCII control characters (preserving tab, newline, carriage return)
  str = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Unicode canonical decomposition & composition normalization (NFC)
  try {
    str = str.normalize('NFC');
  } catch (_) {}

  // Enforce maximum length limit (default 4000 characters)
  const maxLength = options.maxLength || 4000;
  if (str.length > maxLength) {
    str = str.slice(0, maxLength);
  }

  // Neutralize dangerous script and iframe tags to prevent XSS injection
  str = str.replace(/<\s*script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script\s*>/gi, '');
  str = str.replace(/<\s*iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe\s*>/gi, '');

  // If explicit HTML escaping is requested, apply context-specific encoding
  if (options.escapeHtml) {
    str = escapeHtml(str);
  }

  return str;
}
