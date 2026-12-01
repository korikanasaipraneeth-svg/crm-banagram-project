import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { SalesTeamService } from './salesTeamService.js';

export const salesTeamRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

salesTeamRouter.get('/users', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.listAssignableUsers(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.get('/', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.listTeams(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.post('/', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.createTeam(user, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.post('/:teamId/members', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.addMember(user, String(req.params.teamId), req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.patch('/:teamId/members/:userId', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.updateMember(user, String(req.params.teamId), String(req.params.userId), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.get('/rules', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.listRules(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.post('/rules', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.createRule(user, req.body || {});
    return res.status(201).json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.delete('/rules/:ruleId', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.deleteRule(user, String(req.params.ruleId));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.get('/unassigned-leads', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.listUnassignedLeads(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.post('/leads/:leadId/assign', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.assignLead(user, String(req.params.leadId), req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

salesTeamRouter.get('/leads/:leadId/history', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await SalesTeamService.getLeadAssignmentHistory(user, String(req.params.leadId));
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});
