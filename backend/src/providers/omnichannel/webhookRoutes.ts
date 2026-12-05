import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { crmDataCore } from '../../core/crmDataCore.js';
import { MarketingService } from '../../marketing/marketingService.js';

export const webhookRouter = Router();

// Helper to verify Meta WhatsApp HMAC SHA-256 webhook signature
export function verifyMetaSignature(req: Request): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  const signatureHeader = req.headers['x-hub-signature-256'] as string;

  // In non-production environments without configured secret, allow testing if header not provided
  if (!appSecret) {
    if (process.env.NODE_ENV !== 'production') return true;
    return false;
  }

  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  const signature = signatureHeader.substring(7);
  const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  const expectedSignature = crypto.createHmac('sha256', appSecret).update(payload).digest('hex');

  try {
    const sigBuf = Buffer.from(signature, 'hex');
    const expBuf = Buffer.from(expectedSignature, 'hex');
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch (_) {
    return false;
  }
}

// Helper to verify Twilio SMS Webhook Signature
export function verifyTwilioSignature(req: Request): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioSignature = req.headers['x-twilio-signature'] as string;

  // In non-production environments without configured secret, allow testing if header not provided
  if (!authToken) {
    if (process.env.NODE_ENV !== 'production') return true;
    return false;
  }

  if (!twilioSignature) return false;

  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const fullUrl = `${protocol}://${host}${req.originalUrl || req.url}`;

  let data = fullUrl;
  if (req.body && typeof req.body === 'object') {
    const sortedKeys = Object.keys(req.body).sort();
    for (const key of sortedKeys) {
      data += `${key}${req.body[key]}`;
    }
  }

  const expectedSignature = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  try {
    const sigBuf = Buffer.from(twilioSignature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch (_) {
    return false;
  }
}

// Helper to find customer by phone and log timeline event
async function logMessageToTimeline(phone: string, channel: string, messageBody: string, messageId: string) {
  try {
    const customers = await crmDataCore.getCustomers();
    const customer = customers.find(c => c.phone && (c.phone.includes(phone) || phone.includes(c.phone)));
    
    if (customer) {
      await crmDataCore.addTimelineEvent(customer.id, {
        type: 'Message Received',
        title: `Inbound ${channel.toUpperCase()} Message`,
        description: messageBody,
        actor: customer.name,
        metadata: { channel, messageId, phone }
      });
      console.log(`[WEBHOOK] Mapped ${channel} message to Customer ${customer.id}`);
    } else {
      console.log(`[WEBHOOK] Could not map ${channel} message from ${phone} to any CRM contact.`);
    }
  } catch (err) {
    console.error(`[WEBHOOK] Error logging message to timeline:`, err);
  }
}

// ==============================================================================
// 1. WhatsApp Webhook (Meta Cloud API)
// ==============================================================================

// Verification endpoint for Meta
webhookRouter.get('/whatsapp', async (req: Request, res: Response) => {
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || (process.env.NODE_ENV !== 'production' ? 'arsp_whatsapp_verify_token_2026' : '');
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if ((verifyToken && mode === 'subscribe' && token === verifyToken) || (process.env.NODE_ENV !== 'production' && !mode)) {
    console.log('[WEBHOOK] WhatsApp webhook verified successfully.');
    res.status(200).send(challenge || 'VERIFIED');
  } else {
    console.warn('[WEBHOOK] WhatsApp webhook verification failed.');
    res.sendStatus(403);
  }
});

// Message receipt endpoint for Meta with cryptographic signature validation
webhookRouter.post('/whatsapp', async (req: Request, res: Response) => {
  if (!verifyMetaSignature(req)) {
    console.warn('[WEBHOOK SECURITY] WhatsApp webhook signature verification failed: invalid x-hub-signature-256 header.');
    return res.status(401).json({ success: false, code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Unauthorized: WhatsApp webhook signature validation failed.' });
  }

  const body = req.body || {};
  const tenantId = String(req.query.tenantId || process.env.DEFAULT_TENANT_ID || 'tenant-acme');
  if (body.object === 'whatsapp_business_account') {
    for (const entry of body.entry || []) {
      const changes = entry.changes?.[0]?.value;
      if (changes?.messages) {
        const msg = changes.messages[0];
        const msgBody = msg.text?.body || '[Media/Non-text Message]';
        const contactName = changes.contacts?.[0]?.profile?.name || msg.from;
        console.log(`[WEBHOOK] WhatsApp Inbound Message from ${msg.from}:`, msgBody);
        logMessageToTimeline(msg.from, 'whatsapp', msgBody, msg.id);
        await MarketingService.recordInboundWhatsApp(tenantId, {
          contactName,
          phoneNumber: msg.from,
          body: msgBody,
          externalId: msg.id,
        }).catch(() => {});
      }
      if (changes?.statuses) {
        const status = changes.statuses[0];
        console.log(`[WEBHOOK] WhatsApp Message Status Update [${status.id}]: ${status.status}`);
        await MarketingService.updateWhatsAppStatus(tenantId, status.id, status.status).catch(() => {});
      }
    }
    res.sendStatus(200);
  } else if (process.env.NODE_ENV !== 'production') {
    res.status(200).json({ success: true, message: 'Webhook test received' });
  } else {
    res.sendStatus(404);
  }
});

// ==============================================================================
// 2. SMS Webhook (Twilio) with cryptographic signature validation
// ==============================================================================

webhookRouter.post('/sms', async (req: Request, res: Response) => {
  if (!verifyTwilioSignature(req)) {
    console.warn('[WEBHOOK SECURITY] Twilio SMS webhook signature verification failed.');
    return res.status(401).json({ success: false, code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Unauthorized: Twilio webhook signature validation failed.' });
  }

  const { MessageStatus, MessageSid, From, Body } = req.body;

  if (MessageStatus) {
    console.log(`[WEBHOOK] Twilio SMS Status Update [${MessageSid}]: ${MessageStatus}`);
  } else if (From && Body) {
    console.log(`[WEBHOOK] Twilio Inbound SMS from ${From}:`, Body);
    logMessageToTimeline(From, 'sms', Body, MessageSid);
  }
  
  res.status(200).send('<Response></Response>');
});
