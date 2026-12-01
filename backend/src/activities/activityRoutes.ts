import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { ActivityService } from './activityService.js';

export const activityRouter = Router();

activityRouter.get('/dashboard', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await ActivityService.getDailyDashboard(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.get('/plans', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const plans = await ActivityService.listActivityPlans(user);
    res.json({ success: true, data: plans });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.post('/plans', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const plan = await ActivityService.createActivityPlan(user, req.body);
    res.status(201).json({ success: true, data: plan });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.post('/plans/:planId/apply', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const act = await ActivityService.applyActivityPlan(
      user,
      String(req.params.planId),
      req.body?.entityType,
      req.body?.entityId
    );
    res.status(201).json({ success: true, data: act });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.get('/', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const items = await ActivityService.listActivities(user, {
      entityType: req.query.entityType ? String(req.query.entityType) : undefined,
      entityId: req.query.entityId ? String(req.query.entityId) : undefined,
      assignedToId: req.query.assignedToId ? String(req.query.assignedToId) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      bucket: req.query.bucket ? String(req.query.bucket) : undefined,
    });
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = hasPagination ? items.slice((page - 1) * limit, page * limit) : items;
    res.json({
      success: true,
      data: paged,
      total,
      totalPages,
      page,
      limit,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.post('/', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const created = await ActivityService.createActivity(user, req.body);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.post('/:id/complete', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const result = await ActivityService.completeActivity(user, String(req.params.id), {
      completionNotes: req.body?.completionNotes,
      triggerNext: req.body?.triggerNext,
    });
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

activityRouter.patch('/:id/reschedule', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const updated = await ActivityService.rescheduleActivity(user, String(req.params.id), req.body?.dueDate, req.body?.notes);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
