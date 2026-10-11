/**
 * ARSP CRM — ENTERPRISE SENSITIVE DATA REDACTOR (ISS-30)
 * Deep recursive redaction for passwords, API keys, tokens, session secrets, and PII.
 */

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'hash',
  'salt',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'jwt',
  'apikey',
  'api_key',
  'privatekey',
  'private_key',
  'authorization',
  'auth',
  'cookie',
  'set-cookie',
  'creditcard',
  'credit_card',
  'cardnumber',
  'card_number',
  'cvv',
  'cvc',
  'pan',
  'ssn',
  'bankaccount',
  'bank_account',
  'accountnumber',
  'account_number',
]);

const REDACTED_MARKER = '[REDACTED]';

/**
 * Checks if a key name matches any known sensitive property.
 */
export function isSensitiveKey(key: string): boolean {
  if (!key) return false;
  const normalized = key.toLowerCase().replace(/[-_]/g, '');
  if (SENSITIVE_KEYS.has(normalized)) return true;

  // Partial matches for common patterns
  if (normalized.includes('password') || normalized.includes('secret') || normalized.includes('token')) {
    return true;
  }
  return false;
}

/**
 * Sanitizes a string value if it looks like an authorization header or JWT token.
 */
export function redactStringValue(val: string): string {
  if (typeof val !== 'string') return val;

  // Bearer token redaction: "Bearer eyJhbGciOi..."
  if (/^Bearer\s+.+$/i.test(val)) {
    return 'Bearer ' + REDACTED_MARKER;
  }

  // Basic auth redaction: "Basic dXNlcjpwYXNz"
  if (/^Basic\s+.+$/i.test(val)) {
    return 'Basic ' + REDACTED_MARKER;
  }

  // Raw JWT token format: xxx.yyy.zzz
  if (/^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/.test(val) && val.length > 50) {
    return REDACTED_MARKER;
  }

  return val;
}

/**
 * Deeply and recursively sanitizes an object, array, or primitive.
 * Clones data so the original object is never mutated.
 */
export function redactSensitiveData<T = any>(data: T, depth = 0): T {
  if (data === null || data === undefined) {
    return data;
  }

  // Prevent infinite loops on deeply nested structures or circular references
  if (depth > 12) {
    return data;
  }

  if (typeof data === 'string') {
    return redactStringValue(data) as unknown as T;
  }

  if (typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item, depth + 1)) as unknown as T;
  }

  if (data instanceof Date || data instanceof RegExp || data instanceof Error) {
    return data;
  }

  const cleaned: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    if (isSensitiveKey(key)) {
      cleaned[key] = REDACTED_MARKER;
    } else if (typeof value === 'object' && value !== null) {
      cleaned[key] = redactSensitiveData(value, depth + 1);
    } else if (typeof value === 'string') {
      cleaned[key] = redactStringValue(value);
    } else {
      cleaned[key] = value;
    }
  }

  return cleaned as T;
}

/**
 * Helper to safely serialize objects into JSON with automatic redaction.
 */
export function safeJsonStringify(data: any, space?: number): string {
  try {
    const redacted = redactSensitiveData(data);
    return JSON.stringify(redacted, null, space);
  } catch (err: any) {
    return `{"error":"Serialization failed: ${err.message}"}`;
  }
}
