/**
 * Comprehensive standardized form validation utility for ARSP CRM.
 * Enforces strict typing, required fields, email, phone, numeric, date, length, and custom format validation.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export type ValidatorFn<T = any> = (value: T, allValues?: Record<string, any>) => ValidationResult;

/**
 * Validates that a value is present and non-empty.
 */
export function validateRequired(value: unknown, fieldName = 'This field'): ValidationResult {
  if (value === null || value === undefined) {
    return { isValid: false, error: `${fieldName} is required.` };
  }
  if (typeof value === 'string' && value.trim().length === 0) {
    return { isValid: false, error: `${fieldName} is required.` };
  }
  if (Array.isArray(value) && value.length === 0) {
    return { isValid: false, error: `${fieldName} requires at least one selection.` };
  }
  return { isValid: true };
}

/**
 * Validates an email address according to RFC 5322 standard with domain extension.
 */
export function validateEmail(email: string, options?: { required?: boolean; fieldName?: string }): ValidationResult {
  const { required = true, fieldName = 'Email address' } = options || {};
  const trimmed = (email || '').trim();

  if (!trimmed) {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      isValid: false,
      error: `Please enter a valid ${fieldName.toLowerCase()} with a valid domain (e.g. name@company.com).`
    };
  }

  return { isValid: true };
}

/**
 * Validates a phone number. Must contain 7-15 digits with optional country code (+), spaces, dashes, or parentheses.
 */
export function validatePhone(phone: string, options?: { required?: boolean; fieldName?: string }): ValidationResult {
  const { required = true, fieldName = 'Phone number' } = options || {};
  const trimmed = (phone || '').trim();

  if (!trimmed) {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return { isValid: false, error: `${fieldName} must contain digits only (no alphabetic characters).` };
  }

  const digitCount = (trimmed.match(/\d/g) || []).length;
  if (digitCount < 7 || digitCount > 15) {
    return { isValid: false, error: `${fieldName} must contain between 7 and 15 digits.` };
  }

  const phoneRegex = /^\+?[0-9\s\-()]{7,20}$/;
  if (!phoneRegex.test(trimmed)) {
    return { isValid: false, error: `Please enter a valid ${fieldName.toLowerCase()} (e.g. +1 555 0192).` };
  }

  return { isValid: true };
}

/**
 * Sanitizes phone input in real-time, removing letters or invalid characters.
 */
export function sanitizePhoneInput(input: string): string {
  return (input || '').replace(/[^0-9+\s\-()]/g, '');
}

/**
 * Validates numeric values including minimum, maximum, and integer constraints.
 */
export function validateNumeric(
  value: unknown,
  options?: {
    min?: number;
    max?: number;
    integerOnly?: boolean;
    required?: boolean;
    fieldName?: string;
  }
): ValidationResult {
  const { min, max, integerOnly = false, required = true, fieldName = 'Value' } = options || {};

  if (value === null || value === undefined || value === '') {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  const num = Number(value);
  if (isNaN(num)) {
    return { isValid: false, error: `${fieldName} must be a valid number.` };
  }

  if (integerOnly && !Number.isInteger(num)) {
    return { isValid: false, error: `${fieldName} must be a whole number (no decimals).` };
  }

  if (min !== undefined && num < min) {
    return { isValid: false, error: `${fieldName} cannot be less than ${min.toLocaleString()}.` };
  }

  if (max !== undefined && num > max) {
    return { isValid: false, error: `${fieldName} cannot exceed ${max.toLocaleString()}.` };
  }

  return { isValid: true };
}

/**
 * Validates date strings or date objects with optional min, max, past, or future checks.
 */
export function validateDate(
  dateValue: string | Date,
  options?: {
    required?: boolean;
    futureOnly?: boolean;
    pastOnly?: boolean;
    minDate?: Date | string;
    maxDate?: Date | string;
    fieldName?: string;
  }
): ValidationResult {
  const {
    required = true,
    futureOnly = false,
    pastOnly = false,
    minDate,
    maxDate,
    fieldName = 'Date'
  } = options || {};

  if (!dateValue) {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  const parsed = new Date(dateValue);
  if (isNaN(parsed.getTime())) {
    return { isValid: false, error: `Please enter a valid date for ${fieldName}.` };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const checkDate = new Date(parsed);
  checkDate.setHours(0, 0, 0, 0);

  if (futureOnly && checkDate.getTime() < today.getTime()) {
    return { isValid: false, error: `${fieldName} must be today or a future date.` };
  }

  if (pastOnly && checkDate.getTime() > today.getTime()) {
    return { isValid: false, error: `${fieldName} cannot be a future date.` };
  }

  if (minDate) {
    const min = new Date(minDate);
    min.setHours(0, 0, 0, 0);
    if (checkDate.getTime() < min.getTime()) {
      return { isValid: false, error: `${fieldName} cannot be earlier than ${min.toLocaleDateString()}.` };
    }
  }

  if (maxDate) {
    const max = new Date(maxDate);
    max.setHours(0, 0, 0, 0);
    if (checkDate.getTime() > max.getTime()) {
      return { isValid: false, error: `${fieldName} cannot be later than ${max.toLocaleDateString()}.` };
    }
  }

  return { isValid: true };
}

/**
 * Validates string length bounds.
 */
export function validateLength(
  value: string,
  options: {
    min?: number;
    max?: number;
    required?: boolean;
    fieldName?: string;
  }
): ValidationResult {
  const { min, max, required = true, fieldName = 'Field' } = options;
  const trimmed = (value || '').trim();

  if (!trimmed) {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  if (min !== undefined && trimmed.length < min) {
    return { isValid: false, error: `${fieldName} must be at least ${min} characters long.` };
  }

  if (max !== undefined && trimmed.length > max) {
    return { isValid: false, error: `${fieldName} cannot exceed ${max} characters.` };
  }

  return { isValid: true };
}

/**
 * Validates a custom regular expression format.
 */
export function validateFormat(value: string, regex: RegExp, errorMessage: string): ValidationResult {
  const trimmed = (value || '').trim();
  if (!trimmed) return { isValid: true };
  if (!regex.test(trimmed)) {
    return { isValid: false, error: errorMessage };
  }
  return { isValid: true };
}

/**
 * Validates a website or portfolio URL.
 */
export function validateUrl(url: string, options?: { required?: boolean; fieldName?: string }): ValidationResult {
  const { required = false, fieldName = 'URL' } = options || {};
  const trimmed = (url || '').trim();

  if (!trimmed) {
    return required
      ? { isValid: false, error: `${fieldName} is required.` }
      : { isValid: true };
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { isValid: false, error: `${fieldName} must use HTTP or HTTPS protocol.` };
    }
    return { isValid: true };
  } catch {
    return { isValid: false, error: `Please enter a valid website address for ${fieldName}.` };
  }
}

/**
 * Validates an activity subject or title.
 */
export function validateSubject(subject: string, fieldName = 'Subject'): ValidationResult {
  const trimmed = (subject || '').trim();
  if (!trimmed) {
    return { isValid: false, error: `${fieldName} is required.` };
  }
  if (trimmed.length < 3) {
    return { isValid: false, error: `${fieldName} must be at least 3 characters long.` };
  }
  if (/^\d+$/.test(trimmed)) {
    return { isValid: false, error: `${fieldName} cannot consist solely of numbers. Please provide a descriptive title.` };
  }
  return { isValid: true };
}

/**
 * Validates a person or entity name (First Name, Last Name, Company Name).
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

/**
 * Validates an entire form object using an array of validator functions per field.
 * Returns an errors dictionary and a boolean flag indicating if all fields passed.
 */
export function validateForm<T extends Record<string, any>>(
  values: T,
  rules: Partial<Record<keyof T, ValidatorFn[]>>
): { isValid: boolean; errors: Partial<Record<keyof T, string>> } {
  const errors: Partial<Record<keyof T, string>> = {};
  let isValid = true;

  for (const field in rules) {
    const validators = rules[field];
    if (!validators || validators.length === 0) continue;

    const val = values[field];
    for (const validator of validators) {
      const result = validator(val, values);
      if (!result.isValid && result.error) {
        errors[field] = result.error;
        isValid = false;
        break; // Stop at first failing rule for this field
      }
    }
  }

  return { isValid, errors };
}
