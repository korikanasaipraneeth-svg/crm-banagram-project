import * as nodemailer from 'nodemailer';
export class SmtpEmailProvider {
    transporter;
    fromAddress;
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
            auth: {
                user,
                pass
            }
        });
    }
    async sendEmail(options) {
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
        }
        catch (err) {
            console.error('[SMTP_PROVIDER] Failed to send email:', err.message);
            return { success: false, error: err.message, code: 'EMAIL_PROVIDER_ERROR' };
        }
    }
    async verifyConnection() {
        try {
            return await this.transporter.verify();
        }
        catch (err) {
            console.error('[SMTP_PROVIDER] Verification failed:', err.message);
            return false;
        }
    }
    async getProviderStatus() {
        const ok = await this.verifyConnection();
        return ok ? 'CONNECTED' : 'CONNECTION_FAILED';
    }
    async healthCheck() {
        try {
            await this.transporter.verify();
            return { status: 'HEALTHY', message: 'SMTP connection verified' };
        }
        catch (err) {
            return { status: 'UNHEALTHY', message: err.message || 'SMTP verification failed' };
        }
    }
}
