import crypto from 'crypto';

export interface WebhookEncryptedSecret {
  iv: string;
  encryptedData: string;
  authTag: string;
  keyVersion: string;
}

export const WEBHOOK_KEY_VERSION = 'wh-v1-aes-256-gcm';

function resolveWebhookKey(explicitKeyHex?: string): Buffer {
  const raw = explicitKeyHex ?? process.env.WEBHOOK_ENCRYPTION_KEY;
  if (!raw || typeof raw !== 'string' || !/^[0-9a-fA-F]{64}$/.test(raw.trim())) {
    throw new Error('WEBHOOK_ENCRYPTION_KEY is missing or invalid (expected 64-character hex string)');
  }
  return Buffer.from(raw.trim(), 'hex');
}

export function generateWebhookSigningSecret(): string {
  return `whsec_${crypto.randomBytes(32).toString('hex')}`;
}

export function maskWebhookSecretPrefix(secret: string): string {
  if (!secret || secret.length < 10) return 'whsec_***';
  return `${secret.slice(0, 10)}...`;
}

export function encryptWebhookSecret(plaintextSecret: string, explicitKeyHex?: string): WebhookEncryptedSecret {
  if (!plaintextSecret || typeof plaintextSecret !== 'string') {
    throw new Error('Webhook secret must be a non-empty string');
  }
  const key = resolveWebhookKey(explicitKeyHex);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintextSecret, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString('hex'),
    encryptedData: encrypted.toString('hex'),
    authTag: authTag.toString('hex'),
    keyVersion: WEBHOOK_KEY_VERSION,
  };
}

export function decryptWebhookSecret(payload: WebhookEncryptedSecret, explicitKeyHex?: string): string {
  if (
    !payload ||
    typeof payload.iv !== 'string' ||
    typeof payload.encryptedData !== 'string' ||
    typeof payload.authTag !== 'string' ||
    !/^[0-9a-fA-F]{24}$/.test(payload.iv) ||
    !/^[0-9a-fA-F]{32}$/.test(payload.authTag) ||
    !/^[0-9a-fA-F]+$/.test(payload.encryptedData)
  ) {
    throw new Error('Invalid encrypted webhook secret payload');
  }

  const key = resolveWebhookKey(explicitKeyHex);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(payload.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(payload.authTag, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.encryptedData, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
