import { MetaWhatsAppProvider } from './MetaWhatsAppProvider.js';
import { TwilioSmsProvider } from './TwilioSmsProvider.js';
class MissingOmnichannelProvider {
    async sendMessage(options) {
        console.warn(`[OMNICHANNEL] Provider not configured. Message to ${options.to} via ${options.channel} was not sent.`);
        return { success: false, code: `${options.channel.toUpperCase()}_NOT_CONFIGURED`, error: `${options.channel} provider not configured.` };
    }
    async healthCheck() {
        return { status: 'UNHEALTHY', message: 'Provider not configured' };
    }
}
export class OmnichannelService {
    static whatsappProvider;
    static smsProvider;
    static {
        try {
            if (process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
                this.whatsappProvider = new MetaWhatsAppProvider();
                console.log('[OMNICHANNEL] WhatsApp Provider (Meta) initialized.');
            }
            else {
                this.whatsappProvider = new MissingOmnichannelProvider();
            }
        }
        catch (err) {
            console.error('[OMNICHANNEL] Failed to initialize WhatsApp provider:', err.message);
            this.whatsappProvider = new MissingOmnichannelProvider();
        }
        try {
            if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
                this.smsProvider = new TwilioSmsProvider();
                console.log('[OMNICHANNEL] SMS Provider (Twilio) initialized.');
            }
            else {
                this.smsProvider = new MissingOmnichannelProvider();
            }
        }
        catch (err) {
            console.error('[OMNICHANNEL] Failed to initialize SMS provider:', err.message);
            this.smsProvider = new MissingOmnichannelProvider();
        }
    }
    static async sendMessage(options) {
        if (options.channel === 'whatsapp') {
            return this.whatsappProvider.sendMessage(options);
        }
        else if (options.channel === 'sms') {
            return this.smsProvider.sendMessage(options);
        }
        return { success: false, error: 'Invalid channel', code: 'INVALID_CHANNEL' };
    }
    static async checkWhatsAppHealth() {
        return this.whatsappProvider.healthCheck();
    }
    static async checkSmsHealth() {
        return this.smsProvider.healthCheck();
    }
}
