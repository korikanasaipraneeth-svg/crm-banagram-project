import * as nodemailer from 'nodemailer';
import { EmailProvider, EmailOptions } from './EmailProvider.js';

export class SmtpEmailProvider implements EmailProvider {
  private transporter: nodemailer.Transporter;
  private fromAddress: string;

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true';
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASSWORD;
    const fromEmail = process.env.SMTP_FROM_EMAIL;
    const fromName = process.env.SMTP_FROM_NAME;

    if (!host || !user || !pass || !fromEmail) {
      throw new Error('EMAIL_NOT_CONFIGURED: Missing required SMTP environment variables.');
    }

    this.fromAddress = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user,
        pass
      }
    });
  }

  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string; code?: string }> {
    try {
      const info = await this.transporter.sendMail({
        from: this.fromAddress,
        to: options.to,
        cc: options.cc,
        bcc: options.bcc,
        replyTo: options.replyTo,
        subject: options.subject,
        text: options.textBody,
        html: options.htmlBody,
        attachments: options.attachments
      });
      return { success: true, messageId: info.messageId };
    } catch (err: any) {
      console.error('[SMTP_PROVIDER] Failed to send email:', err.message);
      return { success: false, error: err.message, code: 'EMAIL_PROVIDER_ERROR' };
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      return await this.transporter.verify();
    } catch (err: any) {
      console.error('[SMTP_PROVIDER] Verification failed:', err.message);
      return false;
    }
  }

  async getProviderStatus(): Promise<string> {
    const ok = await this.verifyConnection();
    return ok ? 'CONNECTED' : 'CONNECTION_FAILED';
  }

  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      await this.transporter.verify();
      return { status: 'HEALTHY', message: 'SMTP connection verified' };
    } catch (err: any) {
      return { status: 'UNHEALTHY', message: err.message || 'SMTP verification failed' };
    }
  }
}
