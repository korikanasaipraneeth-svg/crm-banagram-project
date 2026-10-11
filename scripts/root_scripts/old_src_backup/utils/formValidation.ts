/**
 * Utility functions for strict form validation across ARSP CRM modals and forms.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates a phone number. Must contain digits, optional leading '+', spaces, dashes, or parentheses.
 * Must have at least 7 digits and no letters.
 */
export function validatePhone(phone: string): ValidationResult {
  const trimmed = (phone || '').trim();
  if (!trimmed) {
    return { isValid: false, error: 'Phone number is required.' };
  }

  // Check if contains letters
  if (/[a-zA-Z]/.test(trimmed)) {
    return { isValid: false, error: 'Phone number must contain digits only (no letters allowed).' };
  }

  // Count actual numeric digits
  const digitCount = (trimmed.match(/\d/g) || []).length;
  if (digitCount < 7 || digitCount > 15) {
    return { isValid: false, error: 'Phone number must be between 7 and 15 digits.' };
  }

  // Standard phone format regex
  const phoneRegex = /^\+?[0-9\s\-()]{7,20}$/;
  if (!phoneRegex.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid phone number (e.g. +1 555 0192).' };
  }

  return { isValid: true };
}

/**
 * Sanitizes phone input in real-time, removing any letters or invalid symbols.
 */
export function sanitizePhoneInput(input: string): string {
  // Allow leading +, digits, spaces, dashes, and parentheses
  return input.replace(/[^0-9+\s\-()]/g, '');
}

/**
 * Validates an email address. Requires valid user, domain, and TLD (.com, .org, .io, etc.).
 */
export function validateEmail(email: string): ValidationResult {
  const trimmed = (email || '').trim();
  if (!trimmed) {
    return { isValid: false, error: 'Email address is required.' };
  }

  // Strict email regex requiring domain extension (TLD)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid email address with domain extension (e.g. name@company.com).' };
  }

  return { isValid: true };
}

/**
 * Validates an activity subject or title.
 * Must be at least 3 characters long and cannot be just digits or meaningless numbers like '99'.
 */
export function validateSubject(subject: string, fieldName = 'Subject'): ValidationResult {
  const trimmed = (subject || '').trim();
  if (!trimmed) {
    return { isValid: false, error: `${fieldName} is required.` };
  }

  if (trimmed.length < 3) {
    return { isValid: false, error: `${fieldName} must be at least 3 characters long.` };
  }

  // Check if subject is just digits (e.g. "99")
  if (/^\d+$/.test(trimmed)) {
    return { isValid: false, error: `${fieldName} cannot be only numbers (e.g., '99'). Please describe the activity.` };
  }

  return { isValid: true };
}

/**
 * Validates a name or company field (First Name, Last Name, Company Name).
 */
export function validateName(name: string, fieldName = 'Name'): ValidationResult {
  const trimmed = (name || '').trim();
  if (!trimmed) {
    return { isValid: false, error: `${fieldName} is required.` };
  }

  if (trimmed.length < 2) {
    return { isValid: false, error: `${fieldName} must be at least 2 characters long.` };
  }

  return { isValid: true };
}
