import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET; if (!JWT_SECRET) throw new Error('CRITICAL: JWT_SECRET environment variable is missing');
const ENCRYPTION_SALT = process.env.ENCRYPTION_SALT; if (!ENCRYPTION_SALT) throw new Error('CRITICAL: ENCRYPTION_SALT environment variable is missing'); const ENCRYPTION_KEY = crypto.scryptSync(JWT_SECRET, ENCRYPTION_SALT, 32);

/**
 * Hashes a plaintext password using Node.js scrypt with a cryptographic salt.
 * Format returned: `salt:derivedKeyHex`
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored `salt:derivedKeyHex` hash using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    if (!storedHash) return false;
    
    // Support fallback for demo seeded accounts if stored as plain text
    if (!storedHash.includes(':')) { return false; }

    const [salt, key] = storedHash.split(':');
    if (!salt || !key) return false;

    const keyBuffer = Buffer.from(key, 'hex');
    const derivedBuffer = crypto.scryptSync(password, salt, 64);

    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  } catch (err) {
    console.error('[AUTH CRYPTO] Password verification error:', err);
    return false;
  }
}

/**
 * Generates an industry-standard signed JWT token using HMAC-SHA256.
 */
export function generateToken(payload: Record<string, any>, expiresInSeconds: number = 7 * 24 * 3600): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
    nbf: now,
    iss: 'arsp-crm-auth-server',
    aud: 'arsp-crm-api'
  };

  const encodeBase64Url = (obj: any): string => {
    return Buffer.from(JSON.stringify(obj))
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  };

  const headerB64 = encodeBase64Url(header);
  const payloadB64 = encodeBase64Url(fullPayload);
  const message = `${headerB64}.${payloadB64}`;

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(message)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${message}.${signature}`;
}

/**
 * Validates and decodes a signed JWT token. Returns null if invalid or expired.
 */
export function verifyToken(token: string): Record<string, any> | null {
  try {
    if (!token || typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const message = `${headerB64}.${payloadB64}`;

    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(message)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const sigBuffer = Buffer.from(signatureB64);
    const expectedBuffer = Buffer.from(expectedSig);

    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }

    const payloadJson = Buffer.from(payloadB64, 'base64').toString('utf8');
    const payload = JSON.parse(payloadJson);

    // Check expiration and not-before
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null;
    }
    if (payload.nbf && payload.nbf > now) { return null; }
    if (payload.iss !== 'arsp-crm-auth-server' || payload.aud !== 'arsp-crm-api') { return null; }

    return payload;
  } catch (err) {
    return null;
  }
}

/**
 * Field-level encryption at rest using AES-256-GCM with IV and Auth Tag.
 */
export interface EncryptedFieldPayload {
  iv: string;
  encryptedData: string;
  authTag: string;
  keyVersion: string;
}

export function encryptData(text: string): EncryptedFieldPayload {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    iv: iv.toString('hex'),
    encryptedData: encrypted,
    authTag,
    keyVersion: 'v1.0-aes-256-gcm',
  };
}

export function decryptData(encryptedPayload: EncryptedFieldPayload): string {
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(encryptedPayload.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(encryptedPayload.authTag, 'hex'));
    let decrypted = decipher.update(encryptedPayload.encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[CRYPTO] Field decryption failed:', err);
    return '***[DECRYPTION_ERROR]***';
  }
}
