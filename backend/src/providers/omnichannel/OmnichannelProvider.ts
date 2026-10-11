export interface OutboundMessageOptions {
  to: string;
  message?: string;
  channel: 'sms' | 'whatsapp';
  tenantId?: string;
  contactId?: string;
  template?: {
    name: string;
    language: string;
    variables: Record<string, string>;
  };
  mediaUrl?: string;
}

export interface MessageResponse {
  success: boolean;
  providerMessageId?: string;
  status?: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';
  error?: string;
  code?: string;
}

export interface OmnichannelProvider {
  sendMessage(options: OutboundMessageOptions): Promise<MessageResponse>;
  healthCheck(): Promise<{ status: string; message: string }>;
}