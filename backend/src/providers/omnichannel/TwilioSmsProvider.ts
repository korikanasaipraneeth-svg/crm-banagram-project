import twilio from 'twilio';
import { OmnichannelProvider, OutboundMessageOptions, MessageResponse } from './OmnichannelProvider.js';

export class TwilioSmsProvider implements OmnichannelProvider {
  private client: twilio.Twilio;
  private fromNumber: string;

  constructor() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';

    if (!accountSid || !authToken || !this.fromNumber) {
      throw new Error('SMS_NOT_CONFIGURED: Missing Twilio configuration');
    }

    this.client = twilio(accountSid, authToken);
  }

  async sendMessage(options: OutboundMessageOptions): Promise<MessageResponse> {
    if (options.channel !== 'sms') {
      return { success: false, error: 'Invalid channel for SMS Provider', code: 'INVALID_CHANNEL' };
    }

    if (!options.message) {
      return { success: false, error: 'Message body is required for SMS', code: 'INVALID_PAYLOAD' };
    }

    try {
      const message = await this.client.messages.create({
        body: options.message,
        from: this.fromNumber,
        to: options.to
      });

      return { success: true, providerMessageId: message.sid, status: 'QUEUED' };
    } catch (err: any) {
      console.error('[TWILIO_SMS] Failed to send SMS:', err.message);
      return { success: false, error: err.message, code: 'SMS_SEND_FAILED' };
    }
  }

  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      // Basic check: can we fetch our own account?
      await this.client.api.v2010.accounts(process.env.TWILIO_ACCOUNT_SID!).fetch();
      return { status: 'HEALTHY', message: 'Twilio SMS provider connected' };
    } catch (err: any) {
      return { status: 'UNHEALTHY', message: err.message || 'Twilio connection failed' };
    }
  }
}
