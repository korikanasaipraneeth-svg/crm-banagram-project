import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import { extractSecurityContext, normalizeRole, UserRole } from '../security/authorizationPolicy.js';
import { MarketingService } from './marketingService.js';

export const marketingRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return null;
  }
  return user;
}

marketingRouter.get('/whatsapp/config', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.getWhatsAppConfig(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/whatsapp/config', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.saveWhatsAppConfig(user, req.body || {});
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.delete('/whatsapp/config', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.deleteWhatsAppConfig(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/whatsapp/broadcast', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.broadcastWhatsAppTemplate(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.get('/whatsapp', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.listWhatsAppMessages(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/whatsapp', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.sendWhatsAppMessage(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/whatsapp/inbound', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  if (normalizeRole(user.role) === UserRole.CUSTOMER) {
    return res.status(403).json({ success: false, code: 'FORBIDDEN', message: 'Customer role cannot access WhatsApp console.' });
  }
  try {
    const data = await MarketingService.recordInboundWhatsApp(user.tenantId, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.patch('/whatsapp/:id/status', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  if (normalizeRole(user.role) === UserRole.CUSTOMER) {
    return res.status(403).json({ success: false, code: 'FORBIDDEN', message: 'Customer role cannot update WhatsApp status.' });
  }
  try {
    const data = await MarketingService.updateWhatsAppStatus(user.tenantId, String(req.params.id), req.body?.status);
    if (!data) return res.status(404).json({ success: false, message: 'Message not found' });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.get('/campaigns', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.listCampaigns(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/campaigns', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.createCampaign(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

marketingRouter.post('/campaigns/:id/send', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await MarketingService.sendCampaign(user, String(req.params.id));
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

export const whatsappWebhookRouter = Router();

whatsappWebhookRouter.get('/', async (req: Request, res: Response) => {
  const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : undefined;
  const token = typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : undefined;
  const challenge = typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : undefined;
  const verified = await MarketingService.verifyMetaWebhookChallenge(mode, token, challenge);
  if (verified) {
    return res.status(200).send(verified);
  }
  return res.status(403).json({ success: false, message: 'Webhook verification failed' });
});

whatsappWebhookRouter.post('/', async (req: Request, res: Response) => {
  try {
    const appSecret = process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET;
    const signatureHeader = req.headers['x-hub-signature-256'];
    const isProd = process.env.NODE_ENV === 'production';

    if (appSecret || isProd) {
      if (!appSecret || typeof signatureHeader !== 'string' || !signatureHeader.startsWith('sha256=')) {
        return res.status(401).json({
          success: false,
          code: 'WEBHOOK_SIGNATURE_INVALID',
          message: 'Missing or invalid webhook signature',
        });
      }
      const rawPayload = (req as any).rawBody || JSON.stringify(req.body || {});
      const expectedHex = crypto.createHmac('sha256', appSecret).update(rawPayload).digest('hex');
      const providedHex = signatureHeader.slice('sha256='.length);
      const expectedBuf = Buffer.from(expectedHex, 'utf8');
      const providedBuf = Buffer.from(providedHex, 'utf8');
      if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
        return res.status(401).json({
          success: false,
          code: 'WEBHOOK_SIGNATURE_INVALID',
          message: 'Webhook signature verification failed',
        });
      }
    }

    await MarketingService.processMetaWebhookPayload(req.body || {});
    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Webhook processing error' });
  }
});
