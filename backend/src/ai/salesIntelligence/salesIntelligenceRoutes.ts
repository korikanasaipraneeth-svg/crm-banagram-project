import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../../security/authorizationPolicy.js';
import { SalesIntelligenceService } from './salesIntelligenceService.js';

export const salesIntelligenceRouter = Router();

function sendErr(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'SALES_INTELLIGENCE_ERROR',
    message: err?.message || 'Unexpected sales intelligence error.',
  });
}

salesIntelligenceRouter.post('/deals/:dealId/risk', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.assessDealRisk(user, String(req.params.dealId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.post('/deals/:dealId/win-probability', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.assessWinProbability(user, String(req.params.dealId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.post('/deals/:dealId/actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.generateDealActions(user, String(req.params.dealId));
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.post('/actions/:actionId/act', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  const decision = String(req.body?.decision || '').toUpperCase();
  if (!['ACCEPT', 'DISMISS'].includes(decision)) {
    return res.status(400).json({ success: false, code: 'INVALID_DECISION', message: 'decision must be ACCEPT or DISMISS.' });
  }
  try {
    const data = await SalesIntelligenceService.actOnSalesAction(user, String(req.params.actionId), decision as any);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.get('/pipeline', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.getPipelineIntelligence(user);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.get('/forecast-explanation', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.getForecastExplanation(user);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.get('/performance', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const salespersonId = req.query.salespersonId ? String(req.query.salespersonId) : undefined;
    const data = await SalesIntelligenceService.getSalesPerformance(user, salespersonId);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.post('/insights/:insightId/feedback', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.submitFeedback(user, String(req.params.insightId), req.body?.rating, req.body?.notes);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});

salesIntelligenceRouter.get('/history', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SalesIntelligenceService.getHistory(user);
    res.json({ success: true, data });
  } catch (err) {
    sendErr(res, err);
  }
});
