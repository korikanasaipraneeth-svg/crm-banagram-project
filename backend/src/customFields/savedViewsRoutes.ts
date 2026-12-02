import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { SavedViewsService } from './savedViewsService.js';

export const savedViewsRouter = Router();

function sendError(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'SAVED_VIEWS_ERROR',
    message: err?.message || 'Unexpected saved views error.',
  });
}

savedViewsRouter.get('/', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const entityType = req.query.entityType ? String(req.query.entityType) : undefined;
    const data = await SavedViewsService.listViews(user, entityType);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

savedViewsRouter.post('/', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SavedViewsService.createView(user, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

savedViewsRouter.patch('/:id', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SavedViewsService.updateView(user, String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

savedViewsRouter.delete('/:id', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SavedViewsService.deleteView(user, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

savedViewsRouter.post('/execute', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SavedViewsService.executeView(user, {
      ...req.body,
      page: req.query.page ? Number(req.query.page) : req.body?.page,
      limit: req.query.limit ? Number(req.query.limit) : req.body?.limit,
    });
    res.json({ success: true, ...data });
  } catch (err) {
    sendError(res, err);
  }
});

savedViewsRouter.post('/:id/execute', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await SavedViewsService.executeView(user, {
      viewId: String(req.params.id),
      page: req.query.page ? Number(req.query.page) : req.body?.page,
      limit: req.query.limit ? Number(req.query.limit) : req.body?.limit,
    });
    res.json({ success: true, ...data });
  } catch (err) {
    sendError(res, err);
  }
});
