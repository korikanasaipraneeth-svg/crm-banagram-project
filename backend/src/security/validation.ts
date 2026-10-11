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
  const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,15}$/;
  return phoneRegex.test(phone.trim());
}

export function sanitizeString(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}
