import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { LeadScoringService } from './leadScoringService.js';

export const leadScoringRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

leadScoringRouter.get('/config', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.getConfigAndRules(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.put('/config', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.updateConfig(user, req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.post('/rules', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.createRule(user, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.patch('/rules/:ruleId', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.toggleRule(user, String(req.params.ruleId), Boolean(req.body?.isActive));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.get('/leads/:leadId', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.getLeadScoreDetail(user, String(req.params.leadId));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.post('/leads/:leadId/calculate', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.calculateLeadScore(user, String(req.params.leadId));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.post('/leads/:leadId/override', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.overrideLeadScore(
      user,
      String(req.params.leadId),
      Number(req.body?.score),
      String(req.body?.reason || '')
    );
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

leadScoringRouter.get('/leads/:leadId/predictive', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await LeadScoringService.getPredictiveLeadScore(user, String(req.params.leadId));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});
