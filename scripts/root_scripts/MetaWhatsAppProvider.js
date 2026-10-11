import axios from 'axios';
export class MetaWhatsAppProvider {
    baseUrl;
    token;
    phoneNumberId;
    constructor() {
        this.baseUrl = process.env.WHATSAPP_API_BASE_URL || 'https://graph.facebook.com/v17.0';
        this.token = process.env.WHATSAPP_ACCESS_TOKEN || '';
        this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
        if (!this.token || !this.phoneNumberId) {
            throw new Error('WHATSAPP_NOT_CONFIGURED: Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID');
        }
    }
    async sendMessage(options) {
        if (options.channel !== 'whatsapp') {
            return { success: false, error: 'Invalid channel for WhatsApp Provider', code: 'INVALID_CHANNEL' };
        }
        const payload = {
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
                        parameters: Object.keys(options.template.variables).map((key) => ({
                            type: 'text',
                            text: options.template.variables[key]
                        }))
                    }
                ]
            };
        }
        else if (options.message) {
            payload.type = 'text';
            payload.text = { preview_url: false, body: options.message };
        }
        else {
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
        }
        catch (err) {
            console.error('[META_WHATSAPP] Failed to send message:', err.response?.data || err.message);
            return { success: false, error: err.response?.data?.error?.message || err.message, code: 'WHATSAPP_SEND_FAILED' };
        }
    }
    async healthCheck() {
        try {
            // Basic check: can we fetch our own phone number info?
            await axios.get(`${this.baseUrl}/${this.phoneNumberId}`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            return { status: 'HEALTHY', message: 'WhatsApp provider connected' };
        }
        catch (err) {
            return { status: 'UNHEALTHY', message: err.message || 'WhatsApp connection failed' };
        }
    }
}
