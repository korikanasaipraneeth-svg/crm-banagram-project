import crypto from 'crypto';
import axios from 'axios';
import { OmnichannelProvider, OutboundMessageOptions, MessageResponse } from './OmnichannelProvider.js';

export class MetaWhatsAppProvider implements OmnichannelProvider {
  private baseUrl: string;
  private token: string;
  private phoneNumberId: string;
  private appSecret: string;
  private verifyToken: string;

  constructor() {
    this.baseUrl = process.env.WHATSAPP_API_BASE_URL || 'https://graph.facebook.com/v17.0';
    this.token = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    this.appSecret = process.env.WHATSAPP_APP_SECRET || process.env.META_APP_SECRET || '';
    this.verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '';

    if (!this.token || !this.phoneNumberId) {
      throw new Error('WHATSAPP_NOT_CONFIGURED: Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID');
    }
  }

  /**
   * Cryptographically verifies incoming Meta WhatsApp webhook signatures (D-03).
   * Validates the X-Hub-Signature-256 header using HMAC-SHA256 and constant-time comparison.
   */
  verifyWebhookSignature(
    rawPayload: string | Buffer,
    signatureHeader?: string,
    appSecret?: string
  ): boolean {
    const secret = appSecret || this.appSecret;
    if (!secret || !signatureHeader || !rawPayload) {
      return false;
    }

    if (!signatureHeader.startsWith('sha256=')) {
      return false;
    }

    const providedHash = signatureHeader.substring(7).trim();
    if (providedHash.length !== 64) {
      return false;
    }

    try {
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(rawPayload);
      const computedHash = hmac.digest('hex');

      const computedBuf = Buffer.from(computedHash, 'utf8');
      const providedBuf = Buffer.from(providedHash, 'utf8');

      if (computedBuf.length !== providedBuf.length) {
        return false;
      }

      return crypto.timingSafeEqual(computedBuf, providedBuf);
    } catch (_) {
      return false;
    }
  }

  /**
   * Validates Meta Webhook handshake challenge during subscription registration.
   */
  verifyWebhookSubscription(
    mode?: string,
    token?: string,
    challenge?: string,
    expectedVerifyToken?: string
  ): string | null {
    const expected = expectedVerifyToken || this.verifyToken;
    if (mode === 'subscribe' && token && expected && challenge) {
      const tokenBuf = Buffer.from(token);
      const expectedBuf = Buffer.from(expected);
      if (tokenBuf.length === expectedBuf.length && crypto.timingSafeEqual(tokenBuf, expectedBuf)) {
        return challenge;
      }
    }
    return null;
  }

  async sendMessage(options: OutboundMessageOptions): Promise<MessageResponse> {
    if (options.channel !== 'whatsapp') {
      return { success: false, error: 'Invalid channel for WhatsApp Provider', code: 'INVALID_CHANNEL' };
    }

    const payload: any = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: options.to,
    };

    if (options.template) {
      payload.type = 'template';
      payload.template = {
        name: options.template.name,
        language: { code: options.template.language },
        components: [
          {
            type: 'body',
            parameters: Object.keys(options.template.variables || {}).map((key) => ({
              type: 'text',
              text: (options.template?.variables as any)?.[key] || ''
            }))
          }
        ]
      };
    } else if (options.message) {
      payload.type = 'text';
      payload.text = { preview_url: false, body: options.message };
    } else {
      return { success: false, error: 'Either template or message must be provided', code: 'INVALID_PAYLOAD' };
    }

    try {
      const response = await axios.post(`${this.baseUrl}/${this.phoneNumberId}/messages`, payload, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        }
      });

      const messageId = response.data?.messages?.[0]?.id;
      return { success: true, providerMessageId: messageId, status: 'QUEUED' };
    } catch (err: any) {
      console.error('[META_WHATSAPP] Failed to send message:', err.response?.data || err.message);
      return { success: false, error: err.response?.data?.error?.message || err.message, code: 'WHATSAPP_SEND_FAILED' };
    }
  }

  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      // Basic check: can we fetch our own phone number info?
      await axios.get(`${this.baseUrl}/${this.phoneNumberId}`, {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      return { status: 'HEALTHY', message: 'WhatsApp provider connected' };
    } catch (err: any) {
      return { status: 'UNHEALTHY', message: err.message || 'WhatsApp connection failed' };
    }
  }
}

