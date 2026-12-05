import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { ChatterService } from './chatterService.js';
import { parseMultipartFormData } from '../storage/multipartParser.js';
import { getMaxAttachmentBytes, sanitizeFileName } from '../storage/storageProvider.js';

export const chatterRouter = Router();

chatterRouter.post('/:entityType/:entityId/attachments', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const { files } = await parseMultipartFormData(req, getMaxAttachmentBytes());
    const uploaded = await ChatterService.uploadAttachments(
      user,
      String(req.params.entityType),
      String(req.params.entityId),
      files
    );
    res.status(201).json({ success: true, data: uploaded });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.get('/attachments/:attachmentId/download', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const file = await ChatterService.downloadAttachment(user, String(req.params.attachmentId));
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizeFileName(file.fileName)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(file.buffer);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.delete('/attachments/:attachmentId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const result = await ChatterService.deleteAttachment(user, String(req.params.attachmentId));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.get('/:entityType/:entityId/messages', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const result = await ChatterService.listMessages(
      user,
      String(req.params.entityType) as any,
      String(req.params.entityId),
      {
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        offset: req.query.offset ? Number(req.query.offset) : undefined,
        messageType: req.query.messageType ? String(req.query.messageType) : undefined,
      }
    );
    res.json({ success: true, data: result.items, pagination: { total: result.total, limit: result.limit, offset: result.offset } });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.post('/:entityType/:entityId/messages', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const created = await ChatterService.createMessage(user, {
      entityType: String(req.params.entityType) as any,
      entityId: String(req.params.entityId),
      messageType: req.body?.messageType,
      visibility: req.body?.visibility,
      body: req.body?.body,
      mentions: req.body?.mentions,
      attachments: req.body?.attachments,
      attachmentIds: req.body?.attachmentIds,
      metadata: req.body?.metadata,
    });
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.patch('/messages/:messageId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const updated = await ChatterService.editMessage(user, String(req.params.messageId), req.body?.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.delete('/messages/:messageId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const result = await ChatterService.deleteMessage(user, String(req.params.messageId));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.get('/:entityType/:entityId/followers', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const followers = await ChatterService.getFollowers(user, String(req.params.entityType) as any, String(req.params.entityId));
    res.json({ success: true, data: followers });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.post('/:entityType/:entityId/follow', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const follower = await ChatterService.followRecord(user, String(req.params.entityType) as any, String(req.params.entityId));
    res.status(201).json({ success: true, data: follower });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

chatterRouter.delete('/:entityType/:entityId/follow', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const result = await ChatterService.unfollowRecord(user, String(req.params.entityType) as any, String(req.params.entityId));
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
