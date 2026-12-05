import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { OperationsService } from './operationsService.js';

export const operationsRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return null;
  }
  return user;
}

operationsRouter.get('/doc-signs', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.listDocSigns(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.post('/doc-signs', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.createDocSign(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.post('/doc-signs/:id/sign', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.signDocument(user, String(req.params.id), String(req.body?.signatureText || ''));
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.get('/planning', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.listPlanning(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.post('/planning', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.createPlanningSlot(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.patch('/planning/:id', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.updatePlanningStatus(user, String(req.params.id), String(req.body?.status || 'IN_PROGRESS'));
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

operationsRouter.get('/analytics', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await OperationsService.getUnifiedAnalytics(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
