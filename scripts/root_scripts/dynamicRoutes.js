import { Router } from 'express';
import { DynamicService } from './dynamicService.js';
export const dynamicRouter = Router();
// POST /api/v1/dynamic/action
dynamicRouter.post('/action', async (req, res) => {
    try {
        const { actionName, module, payload } = req.body;
        if (!actionName || !module) {
            return res.status(400).json({ success: false, message: 'actionName and module are required' });
        }
        const result = await DynamicService.dispatchAction(actionName, module, payload);
        res.status(200).json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message || 'Internal server error' });
    }
});
