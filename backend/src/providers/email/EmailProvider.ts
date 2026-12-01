export interface EmailOptions {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  subject: string;
  textBody?: string;
  htmlBody?: string;
  attachments?: Array<{
    filename: string;
    content?: string | Buffer;
    path?: string;
    cid?: string;
    contentType?: string;
  }>;
  correlationId?: string;
  tenantId?: string;
}

export interface EmailProvider {
  sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string; code?: string }>;
  verifyConnection(): Promise<boolean>;
  getProviderStatus(): Promise<string>;
  healthCheck(): Promise<{ status: string; message: string }>;
}