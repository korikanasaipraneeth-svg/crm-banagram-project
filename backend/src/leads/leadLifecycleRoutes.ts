import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { LeadLifecycleService } from './leadLifecycleService.js';
import { BulkImportService } from './bulkImportService.js';

export const leadLifecycleRouter = Router();

leadLifecycleRouter.get('/duplicates', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const dups = await LeadLifecycleService.findDuplicates(user, {
      email: req.query.email ? String(req.query.email) : undefined,
      phone: req.query.phone ? String(req.query.phone) : undefined,
      company: req.query.company ? String(req.query.company) : undefined,
      excludeLeadId: req.query.excludeLeadId ? String(req.query.excludeLeadId) : undefined,
    });
    res.json({ success: true, data: dups });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

leadLifecycleRouter.post('/merge', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const result = await LeadLifecycleService.mergeLeads(user, req.body?.primaryLeadId, req.body?.duplicateLeadIds);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

leadLifecycleRouter.post('/:id/convert-transactional', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const result = await LeadLifecycleService.convertLeadTransactional(user, String(req.params.id), req.body || {});
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

leadLifecycleRouter.post('/import/preview', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const result = await BulkImportService.previewLeadImport(user, req.body?.csvText, req.body?.mapping);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

leadLifecycleRouter.post('/import/execute', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const result = await BulkImportService.executeLeadImport(user, req.body?.csvText, req.body?.mapping, {
      skipDuplicates: req.body?.skipDuplicates !== false,
    });
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});
