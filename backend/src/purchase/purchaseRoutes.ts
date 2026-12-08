import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { PurchaseService } from './purchaseService.js';

export const purchaseRouter = Router();

purchaseRouter.get('/vendors', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const activeOnly = String(req.query.activeOnly || '').toLowerCase() === 'true';
    const data = await PurchaseService.listVendors(user, { activeOnly });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

purchaseRouter.post('/vendors', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await PurchaseService.createVendor(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

purchaseRouter.get('/orders', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await PurchaseService.listPurchaseOrders(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

purchaseRouter.post('/orders', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await PurchaseService.createPurchaseOrder(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

purchaseRouter.patch('/orders/:id/status', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  const status = String(req.body?.status || '').toUpperCase();
  if (!['CONFIRMED', 'RECEIVED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ success: false, code: 'VALIDATION_ERROR', message: 'Invalid status.' });
  }
  try {
    const data = await PurchaseService.updatePurchaseOrderStatus(
      user,
      String(req.params.id),
      status as 'CONFIRMED' | 'RECEIVED' | 'CANCELLED'
    );
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
