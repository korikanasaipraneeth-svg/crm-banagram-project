import { Router, Request, Response } from 'express';
import { DynamicService } from './dynamicService.js';

export const dynamicRouter = Router();

// POST /api/v1/dynamic/action
dynamicRouter.post('/action', async (req: Request, res: Response) => {
  try {
    const { actionName, module, payload } = req.body;
    if (!actionName || !module) {
      return res.status(400).json({ success: false, message: 'actionName and module are required' });
    }
    const result = await DynamicService.dispatchAction(actionName, module, payload);
    res.status(200).json(result);
  } catch (err: any) {
    const status = err.status || 500;
    res.status(status).json({ success: false, message: err.message || 'Internal server error' });
  }
});
