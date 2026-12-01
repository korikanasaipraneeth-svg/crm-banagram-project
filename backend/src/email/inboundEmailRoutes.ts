import { Router, Request, Response } from 'express';
import { authenticateToken, requireTenantIsolation, extractSecurityContext } from '../security/authorizationPolicy.js';
import { InboundEmailService } from './inboundEmailService.js';

export const inboundEmailRouter = Router();

// Public provider webhook endpoint — secured via tenant-scoped RLS + HMAC-SHA256 signature verification
inboundEmailRouter.post('/inbound/webhook/:tenantId/:accountId', async (req: Request, res: Response) => {
  try {
    const signature = (req.headers['x-arsp-signature'] || req.headers['x-hub-signature-256'] || '') as string;
    const rawBody = (req as any).rawBody || JSON.stringify(req.body || {});
    const data = await InboundEmailService.ingestWebhookEmail(
      String(req.params.tenantId),
      String(req.params.accountId),
      signature,
      rawBody,
      req.body || {}
    );
    return res.status(data.duplicate ? 200 : 201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({
      error: err.message || 'Inbound email webhook error',
      code: err.code || 'INTERNAL_ERROR',
      ...(err.failureId ? { failureId: err.failureId } : {}),
    });
  }
});

// All management & inbox routes require JWT authentication and tenant isolation
inboundEmailRouter.use(authenticateToken, requireTenantIsolation);

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

inboundEmailRouter.get('/accounts', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.listAccounts(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.post('/accounts', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.createAccount(user, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.patch('/accounts/:id', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.updateAccount(user, String(req.params.id), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.get('/messages', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.listEmails(user, {
      entityType: req.query.entityType ? String(req.query.entityType) : undefined,
      entityId: req.query.entityId ? String(req.query.entityId) : undefined,
      threadId: req.query.threadId ? String(req.query.threadId) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.get('/failures', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.listFailures(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.post('/failures/:id/retry', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.retryFailure(user, String(req.params.id), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

inboundEmailRouter.patch('/failures/:id/ignore', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await InboundEmailService.ignoreFailure(user, String(req.params.id));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});
