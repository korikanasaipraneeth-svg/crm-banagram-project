import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { AutomationService } from './automationService.js';

export const automationRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

automationRouter.get('/rules', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.listRules(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.post('/rules', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.createRule(user, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.patch('/rules/:id', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.updateRule(user, String(req.params.id), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.post('/rules/:id/dry-run', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.dryRunRule(user, String(req.params.id), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.get('/executions', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.listExecutions(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.post('/executions/:id/retry', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.retryExecution(user, String(req.params.id));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.get('/audit', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.listAuditHistory(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

automationRouter.post('/run-scheduled', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await AutomationService.evaluateTimeTriggersForTenant(user.tenantId, { user });
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});
