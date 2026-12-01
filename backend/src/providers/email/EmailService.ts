import { EmailProvider, EmailOptions } from './EmailProvider.js';
import { SmtpEmailProvider } from './SmtpEmailProvider.js';

class MissingEmailProvider implements EmailProvider {
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string; code?: string }> {
    console.warn('[EMAIL] Provider not configured. Email to ' + options.to + ' was not sent.');
    return { success: false, code: 'EMAIL_NOT_CONFIGURED', error: 'Email provider not configured.' };
  }
  async verifyConnection(): Promise<boolean> {
    return false;
  }
  async getProviderStatus(): Promise<string> {
    return 'NOT_CONFIGURED';
  }
  async healthCheck(): Promise<{ status: string; message: string }> {
    return { status: 'UNHEALTHY', message: 'Email provider not configured' };
  }
}

export class EmailService {
  private static provider: EmailProvider;

  static {
    try {
      if (process.env.SMTP_HOST) {
        this.provider = new SmtpEmailProvider();
        console.log('[EMAIL] SMTP Provider initialized.');
      } else {
        this.provider = new MissingEmailProvider();
      }
    } catch (err: any) {
      console.error('[EMAIL] Failed to initialize provider:', err.message);
      this.provider = new MissingEmailProvider();
    }
  }

  static async send(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string; code?: string }> {
    return this.provider.sendEmail(options);
  }

  static async verifyConnection(): Promise<boolean> {
    return this.provider.verifyConnection();
  }

  static async getProviderStatus(): Promise<string> {
    return this.provider.getProviderStatus();
  }

  static async healthCheck(): Promise<{ status: string; message: string }> {
    return this.provider.healthCheck();
  }

  static setProviderOverride(provider: EmailProvider | null): void {
    if (provider) {
      this.provider = provider;
    } else if (process.env.SMTP_HOST) {
      this.provider = new SmtpEmailProvider();
    } else {
      this.provider = new MissingEmailProvider();
    }
  }
}