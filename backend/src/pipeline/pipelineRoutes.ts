import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { PipelineService } from './pipelineService.js';

export const pipelineRouter = Router();

pipelineRouter.get('/stages', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const stages = await PipelineService.getStages(user);
    res.json({ success: true, data: stages });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

pipelineRouter.put('/stages', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const stage = await PipelineService.upsertStage(user, req.body);
    res.json({ success: true, data: stage });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

pipelineRouter.get('/lost-reasons', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const reasons = await PipelineService.getLostReasons(user);
    res.json({ success: true, data: reasons });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

pipelineRouter.get('/kanban', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const board = await PipelineService.getKanbanBoard(user, {
      ownerId: req.query.ownerId ? String(req.query.ownerId) : undefined,
      priority: req.query.priority ? String(req.query.priority) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
    });
    res.json({ success: true, data: board });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

pipelineRouter.patch('/deals/:id/move', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const moved = await PipelineService.moveDealStage(user, String(req.params.id), req.body);
    res.json({ success: true, data: moved });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
