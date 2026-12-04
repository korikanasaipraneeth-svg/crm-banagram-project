import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { AppManagerService } from './appManagerService.js';

export const appManagerRouter = Router();

appManagerRouter.get('/', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await AppManagerService.listAppsState(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

appManagerRouter.put('/:appId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await AppManagerService.setAppEnabled(
      user,
      String(req.params.appId),
      Boolean(req.body?.enabled)
    );
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
