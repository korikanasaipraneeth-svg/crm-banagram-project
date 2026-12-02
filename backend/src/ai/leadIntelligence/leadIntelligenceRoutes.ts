import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../../security/authorizationPolicy.js';
import { LeadIntelligenceService } from './leadIntelligenceService.js';

export const leadIntelligenceRouter = Router();

function sendErr(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'LEAD_INTELLIGENCE_ERROR',
    message: err?.message || 'Unexpected AI lead intelligence error.',
  });
}

leadIntelligenceRouter.get('/leads/:leadId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.getDashboard(user, String(req.params.leadId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.post('/leads/:leadId/summary', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.generateSummary(user, String(req.params.leadId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.post('/leads/:leadId/qualification', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.generateQualification(user, String(req.params.leadId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.post('/leads/:leadId/next-best-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.generateNextBestActions(user, String(req.params.leadId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.post('/leads/:leadId/next-best-actions/:actionId/act', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  const decision = String(req.body?.decision || '').toUpperCase();
  if (!['ACCEPT', 'DISMISS', 'COMPLETE'].includes(decision)) {
    return res.status(400).json({ success: false, code: 'INVALID_DECISION', message: 'decision must be ACCEPT, DISMISS, or COMPLETE.' });
  }
  try {
    const data = await LeadIntelligenceService.actOnNextBestAction(
      user,
      String(req.params.leadId),
      String(req.params.actionId),
      decision as any
    );
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.post('/leads/:leadId/feedback', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.submitFeedback(user, String(req.params.leadId), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

leadIntelligenceRouter.get('/leads/:leadId/history', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await LeadIntelligenceService.getExecutionHistory(user, String(req.params.leadId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});
