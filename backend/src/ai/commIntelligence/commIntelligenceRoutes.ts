import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../../security/authorizationPolicy.js';
import { CommIntelligenceService } from './commIntelligenceService.js';

export const commIntelligenceRouter = Router();

function sendErr(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'COMM_INTELLIGENCE_ERROR',
    message: err?.message || 'Unexpected communication intelligence error.',
  });
}

commIntelligenceRouter.get('/channels/status', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.getChannelStatuses(user);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.post('/summarize', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.summarizeConversation(user, req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.patch('/insights/:id/classification', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.correctClassification(user, String(req.params.id), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.get('/drafts', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.listDrafts(user, req.query.channel ? String(req.query.channel) : undefined);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.post('/drafts', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.generateReplyDraft(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.patch('/drafts/:id', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.updateDraft(user, String(req.params.id), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.post('/drafts/:id/deliver', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const idempotencyKey = (req.headers['idempotency-key'] as string) || req.body?.idempotencyKey;
    const data = await CommIntelligenceService.deliverDraft(user, String(req.params.id), idempotencyKey);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.post('/follow-ups', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.generateFollowUps(user, req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.post('/follow-ups/:id/act', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  const decision = String(req.body?.decision || '').toUpperCase();
  if (!['ACCEPT', 'DISMISS'].includes(decision)) {
    return res.status(400).json({ success: false, code: 'INVALID_DECISION', message: 'decision must be ACCEPT or DISMISS.' });
  }
  try {
    const data = await CommIntelligenceService.actOnFollowUp(user, String(req.params.id), decision as any);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

commIntelligenceRouter.get('/audit', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CommIntelligenceService.getAuditLogs(user);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});
