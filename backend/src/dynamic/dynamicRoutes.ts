import { Router, Request, Response } from 'express';
import { DynamicService } from './dynamicService.js';
import { requireRoles, requirePolicy, UserRole } from '../security/authorizationPolicy.js';

export const dynamicRouter = Router();

// POST /api/v1/dynamic/action — Restricted to Team Lead and above with PBAC MANAGE policy
dynamicRouter.post('/action', requireRoles(UserRole.TEAM_LEAD), requirePolicy('workflows', 'MANAGE'), async (req: Request, res: Response) => {
  try {
    const { actionName, module, payload } = req.body;
    if (!actionName || !module || typeof actionName !== 'string' || typeof module !== 'string') {
      return res.status(400).json({ success: false, message: 'actionName and module are required' });
    }
    const ctx = (req as any).authorizationContext;
    const enrichedPayload = {
      ...(payload && typeof payload === 'object' ? payload : {}),
      _organizationId: ctx?.organizationId,
      _actorId: ctx?.userId,
      _actorRole: ctx?.roleName,
    };
    const result = await DynamicService.dispatchAction(actionName, module, enrichedPayload);
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 500;
    res.status(status).json({ success: false, message: err.message || 'Internal server error' });
  }
});
