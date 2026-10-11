import { SmtpEmailProvider } from './SmtpEmailProvider.js';
class MissingEmailProvider {
    async sendEmail(options) {
        console.warn('[EMAIL] Provider not configured. Email to ' + options.to + ' was not sent.');
        return { success: false, code: 'EMAIL_NOT_CONFIGURED', error: 'Email provider not configured.' };
    }
    async verifyConnection() {
        return false;
    }
    async getProviderStatus() {
        return 'NOT_CONFIGURED';
    }
    async healthCheck() {
        return { status: 'UNHEALTHY', message: 'Email provider not configured' };
    }
}
export class EmailService {
    static provider;
    static {
        try {
            if (process.env.SMTP_HOST) {
                this.provider = new SmtpEmailProvider();
                console.log('[EMAIL] SMTP Provider initialized.');
            }
            else {
                this.provider = new MissingEmailProvider();
            }
        }
        catch (err) {
            console.error('[EMAIL] Failed to initialize provider:', err.message);
            this.provider = new MissingEmailProvider();
        }
    }
    static async send(options) {
        return this.provider.sendEmail(options);
    }
    static async verifyConnection() {
        return this.provider.verifyConnection();
    }
    static async getProviderStatus() {
        return this.provider.getProviderStatus();
    }
    static async healthCheck() {
        return this.provider.healthCheck();
    }
}
