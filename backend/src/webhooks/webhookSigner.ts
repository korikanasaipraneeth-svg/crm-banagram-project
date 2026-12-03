import crypto from 'crypto';

export const WEBHOOK_SIGNATURE_HEADER = 'X-ARSP-Signature';
export const WEBHOOK_TIMESTAMP_HEADER = 'X-ARSP-Timestamp';
export const DEFAULT_REPLAY_TOLERANCE_SECONDS = 300;

export interface SignedWebhookHeaders {
  timestamp: string;
  signature: string;
}

export function signWebhookPayload(
  rawBody: Buffer | string,
  secret: string,
  timestampSeconds: number = Math.floor(Date.now() / 1000)
): SignedWebhookHeaders {
  if (!secret || typeof secret !== 'string') {
    throw new Error('Webhook signing secret must be a non-empty string');
  }
  if (!Number.isInteger(timestampSeconds) || timestampSeconds <= 0) {
    throw new Error('Webhook timestamp must be a positive integer epoch in seconds');
  }

  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const prefix = Buffer.from(`${timestampSeconds}.`, 'utf8');
  const signedInput = Buffer.concat([prefix, bodyBuf]);
  const digestHex = crypto.createHmac('sha256', secret).update(signedInput).digest('hex');

  return {
    timestamp: String(timestampSeconds),
    signature: `v1=${digestHex}`,
  };
}

export interface VerifyWebhookSignatureParams {
  rawBody: Buffer | string;
  signatureHeader: string;
  timestampHeader: string;
  secret: string;
  previousSecret?: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}

function timingSafeHexMatch(actualHex: string, expectedHex: string): boolean {
  if (actualHex.length !== expectedHex.length) return false;
  const actualBuf = Buffer.from(actualHex, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length || actualBuf.length === 0) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function verifyWebhookSignature(params: VerifyWebhookSignatureParams): {
  valid: boolean;
  reason?: string;
} {
  const {
    rawBody,
    signatureHeader,
    timestampHeader,
    secret,
    previousSecret,
    toleranceSeconds = DEFAULT_REPLAY_TOLERANCE_SECONDS,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = params;

  if (!timestampHeader || !/^\d+$/.test(timestampHeader.trim())) {
    return { valid: false, reason: 'INVALID_TIMESTAMP' };
  }
  const ts = Number(timestampHeader.trim());
  if (Math.abs(nowSeconds - ts) > toleranceSeconds) {
    return { valid: false, reason: 'TIMESTAMP_EXPIRED' };
  }

  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return { valid: false, reason: 'MISSING_SIGNATURE' };
  }
  const match = /^v1=([0-9a-fA-F]{64})$/.exec(signatureHeader.trim());
  if (!match) {
    return { valid: false, reason: 'MALFORMED_SIGNATURE' };
  }
  const providedHex = match[1].toLowerCase();

  const expectedPrimary = signWebhookPayload(rawBody, secret, ts).signature.slice(3);
  if (timingSafeHexMatch(providedHex, expectedPrimary)) {
    return { valid: true };
  }

  if (previousSecret) {
    const expectedPrev = signWebhookPayload(rawBody, previousSecret, ts).signature.slice(3);
    if (timingSafeHexMatch(providedHex, expectedPrev)) {
      return { valid: true };
    }
  }

  return { valid: false, reason: 'SIGNATURE_MISMATCH' };
}
