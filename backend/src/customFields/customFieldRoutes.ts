import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { CustomFieldService } from './customFieldService.js';
import { EntityType } from './customFieldTypes.js';

export const customFieldRouter = Router();

function sendError(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'CUSTOM_FIELDS_ERROR',
    message: err?.message || 'Unexpected custom fields error.',
  });
}

customFieldRouter.get('/definitions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const entityType = req.query.entityType ? String(req.query.entityType) : undefined;
    const includeArchived = req.query.includeArchived === 'true';
    const data = await CustomFieldService.listDefinitions(user, entityType, includeArchived);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.post('/definitions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.createDefinition(user, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.patch('/definitions/:id', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.updateDefinition(user, String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.post('/definitions/:id/archive', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.archiveOrDeleteDefinition(user, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.delete('/definitions/:id', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.archiveOrDeleteDefinition(user, String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.get('/permissions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const entityType = req.query.entityType ? String(req.query.entityType) : undefined;
    const data = await CustomFieldService.getPermissions(user, entityType);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.put('/permissions/:fieldId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.updateFieldPermissions(user, String(req.params.fieldId), req.body?.permissions);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.get('/layouts/:entityType', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.getFormLayout(user, String(req.params.entityType));
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.put('/layouts/:entityType', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.saveFormLayout(user, String(req.params.entityType), req.body);
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.get('/values/:entityType/:entityId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.getRecordCustomFields(
      user,
      String(req.params.entityType) as EntityType,
      String(req.params.entityId)
    );
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.put('/values/:entityType/:entityId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const values = req.body?.customFields ?? req.body?.values ?? {};
    const data = await CustomFieldService.upsertRecordCustomFields(
      user,
      String(req.params.entityType) as EntityType,
      String(req.params.entityId),
      values,
      { isCreate: Boolean(req.body?.isCreate) }
    );
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});

customFieldRouter.get('/audit', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomFieldService.getAuditLogs(user, {
      entityType: req.query.entityType ? String(req.query.entityType) : undefined,
      recordId: req.query.recordId ? String(req.query.recordId) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    sendError(res, err);
  }
});
