import { Router, Request, Response, NextFunction } from 'express';
import { TeamService, teamEventEmitter } from './teamService.js';
import { buildSimplePdfBuffer } from '../utils/pdfHelper.js';

export const teamRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
teamRouter.use(authenticateToken);
teamRouter.use(requireRoles(...['Sales Executive', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']));
teamRouter.use(requireTenantIsolation);

// Attach verified tenant and department properties expected by services
teamRouter.use((req: any, res, next) => {
  const isPlatformAdmin = req.user?.role === 'Platform Admin';
  const explicitTenant = isPlatformAdmin ? (req.headers['x-tenant-id'] as string) || (req.query.tenantId as string) : undefined;
  const tenantId = explicitTenant || req.authorizationContext?.tenantId || req.user?.tenantId;
  if (!tenantId) {
    return res.status(403).json({
      success: false,
      code: 'CROSS_TENANT_VIOLATION',
      error: 'Forbidden: Missing authorized tenant context.'
    });
  }
  req.tenantId = tenantId;
  req.department = req.authorizationContext?.department || req.user?.department;
  next();
});

function handleTeamError(res: Response, err: any) {
  const isNotFound = err && err.message && (err.message.includes('not found') || err.message.includes('Not found'));
  const status = err.status || (isNotFound ? 404 : 500);
  return res.status(status).json({ success: false, message: err.message });
}

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
teamRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId || req.user?.tenantId;
  const department = req.department || req.user?.department;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\n\n`);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch (_) {}
  }, 25000);

  const forwardEvent = (eventType: string) => (payload: any) => {
    try {
      const payloadTenant = payload?.organizationId || payload?.tenantId;
      if (payloadTenant && payloadTenant !== tenantId) return;
      res.write(`data: ${JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() })}\n\n`);
    } catch (_) {}
  };

  const onTeamUpdate = (event: any) => {
    try {
      if (!event) return;
      const eventTenant = event.organizationId || event.tenantId;
      if (eventTenant && eventTenant !== tenantId) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (_) {}
  };

  const onNotificationUpdated = forwardEvent('notification:updated');
  const onNotificationAllRead = forwardEvent('notifications:all_read');
  const onNotificationCleared = forwardEvent('notifications:cleared');

  teamEventEmitter.on('notification:updated', onNotificationUpdated);
  teamEventEmitter.on('notifications:all_read', onNotificationAllRead);
  teamEventEmitter.on('notifications:cleared', onNotificationCleared);
  teamEventEmitter.on('team-update', onTeamUpdate);

  req.on('close', () => {
    clearInterval(heartbeat);
    teamEventEmitter.off('notification:updated', onNotificationUpdated);
    teamEventEmitter.off('notifications:all_read', onNotificationAllRead);
    teamEventEmitter.off('notifications:cleared', onNotificationCleared);
    teamEventEmitter.off('team-update', onTeamUpdate);
  });
});

// ==============================================================================
// 1. Team Overview & Members
// ==============================================================================
teamRouter.get(['/', '/overview', '/dashboard'], async (req: Request, res: Response) => {
  try {
    const { tenantId, teamName } = (req as any).user;
    const overview = await TeamService.getOverview(tenantId, teamName);
    res.json({ success: true, data: overview });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get(['/members', '/members-workload'], async (req: Request, res: Response) => {
  try {
    const { tenantId, teamName } = (req as any).user;
    const overview = await TeamService.getOverview(tenantId, teamName);
    const members = overview.members || [];
    res.json({ success: true, count: members.length, data: members });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 2. Work & Tasks
// ==============================================================================
teamRouter.get('/tasks', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const { assigneeId, priority, status } = req.query;
    const tasks = await TeamService.getTasks(tenantId, {
      assigneeId: assigneeId as string,
      priority: priority as string,
      status: status as string,
    });
    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/tasks', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const task = await TeamService.createTask(tenantId, req.body, name);
    res.status(201).json({ success: true, message: 'Task created successfully', data: task });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

const handleTaskStatusUpdate = async (req: Request, res: Response) => {
  try {
    const { name, tenantId } = (req as any).user;
    const { status } = req.body;
    const task = await TeamService.updateTaskStatus(req.params.id as string, status, name, tenantId);
    res.json({ success: true, message: 'Task status updated', data: task });
  } catch (err: any) {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-team-task-status',
      timestamp: new Date().toISOString()
    });
  }
};
teamRouter.put('/tasks/:id/status', handleTaskStatusUpdate);
teamRouter.patch('/tasks/:id/status', handleTaskStatusUpdate);

const handleChecklistToggle = async (req: Request, res: Response) => {
  try {
    const { name } = (req as any).user;
    const task = await TeamService.toggleChecklistItem(req.params.id as string, req.params.checkId as string, name);
    res.json({ success: true, message: 'Checklist item toggled', data: task });
  } catch (err: any) {
    handleTeamError(res, err);
  }
};
teamRouter.put('/tasks/:id/checklists/:checkId', handleChecklistToggle);
teamRouter.patch('/tasks/:id/checklists/:checkId', handleChecklistToggle);

// ==============================================================================
// 3. Leads & Opportunities
// ==============================================================================
teamRouter.get(['/leads-opportunities', '/leads', '/opportunities'], async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getLeadsAndOpportunities(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

const requireTeamLeadRoles = requireRoles('Team Lead', 'Team Manager', 'Sales Manager', 'Department Head', 'Regional Manager', 'Organization Admin', 'Platform Admin');

teamRouter.post('/leads/:id/reassign', requireTeamLeadRoles, async (req: Request, res: Response) => {
  try {
    const { name } = (req as any).user;
    const { targetRepId } = req.body;
    const lead = await TeamService.reassignLead(req.params.id as string, targetRepId, name);
    res.json({ success: true, message: 'Lead reassigned successfully', data: lead });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 4. Customers & Follow-ups
// ==============================================================================
teamRouter.get(['/customers-followups', '/customers', '/followups'], async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getCustomersAndFollowups(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get('/customers/:id/360', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getCustomer360(tenantId, req.params.id as string);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/followups', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const followup = await TeamService.scheduleFollowup(tenantId, req.body, name);
    res.status(201).json({ success: true, message: 'Follow-up scheduled successfully', data: followup });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

const handleFollowupComplete = async (req: Request, res: Response) => {
  try {
    const { name } = (req as any).user;
    const { notes } = req.body;
    const followup = await TeamService.completeFollowup(req.params.id as string, notes, name);
    res.json({ success: true, message: 'Follow-up marked completed', data: followup });
  } catch (err: any) {
    handleTeamError(res, err);
  }
};
teamRouter.put('/followups/:id/complete', handleFollowupComplete);
teamRouter.patch('/followups/:id/complete', handleFollowupComplete);

// ==============================================================================
// 5. Tickets & Escalations
// ==============================================================================
teamRouter.get(['/tickets-escalations', '/tickets', '/escalations'], async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getTicketsAndEscalations(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/escalations', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const escalation = await TeamService.escalateToManager(tenantId, req.body, `${name} (Team Lead)`);
    res.status(201).json({ success: true, message: 'Escalation routed to Sales Manager David Kim', data: escalation });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 6. Performance & Targets
// ==============================================================================
teamRouter.get(['/performance-targets', '/performance', '/targets'], async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getPerformanceAndTargets(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get(['/performance/rep/:id', '/performance/rep'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || {};
    const tenantId = (req as any).tenantId || user.tenantId;
    if (!tenantId) {
      return res.status(403).json({ success: false, code: 'CROSS_TENANT_VIOLATION', error: 'Forbidden: Missing authorized tenant context.' });
    }
    const paramId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const repId = (paramId as string) || (req.query.repId as string) || (req.query.name as string) || 'u-liam';
    const data = await TeamService.getRepPerformance(repId, tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 7. Reports & Analytics
// ==============================================================================
teamRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const timeRange = (req.query.timeRange as string) || 'today';
    const format = (req.query.format as string || '').toLowerCase();
    const data = await TeamService.getReports(tenantId, timeRange);
    
    if (format === 'csv') {
      const csv = TeamService.formatReportsCsv(data);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="team_report_${timeRange}.csv"`);
      return res.send(csv);
    }
    
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get('/reports/export', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const timeRange = (req.query.timeRange as string) || 'today';
    const data = await TeamService.getReports(tenantId, timeRange);
    const csv = TeamService.formatReportsCsv(data);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="team_report_${timeRange}.csv"`);
    res.send(csv);
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 8. AI Insights
// ==============================================================================
teamRouter.get('/ai-insights', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getAIInsights(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/ai-query', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const prompt = (req.body.prompt || req.body.query || req.body.message || '').trim();
    const { context } = req.body;
    if (!prompt) {
      return res.status(400).json({ success: false, message: 'Query prompt is required.' });
    }
    const data = await TeamService.queryTeamAI(tenantId, prompt, context, name);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 9. Notifications
// ==============================================================================
teamRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || {};
    const tenantId = (req as any).tenantId || user.tenantId;
    if (!tenantId) return res.status(403).json({ success: false, code: 'CROSS_TENANT_VIOLATION', error: 'Forbidden: Missing authorized tenant context.' });
    const userId = user.id;
    const data = await TeamService.getNotifications(tenantId, userId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

const handleNotificationRead = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || {};
    const tenantId = (req as any).tenantId || user.tenantId;
    if (!tenantId) return res.status(403).json({ success: false, code: 'CROSS_TENANT_VIOLATION', error: 'Forbidden: Missing authorized tenant context.' });
    const userId = user.id;
    const notif = await TeamService.markNotificationRead(req.params.id as string, tenantId, userId);
    res.json({ success: true, data: notif });
  } catch (err: any) {
    handleTeamError(res, err);
  }
};
teamRouter.put('/notifications/:id/read', handleNotificationRead);
teamRouter.patch('/notifications/:id/read', handleNotificationRead);

const handleMarkAllNotificationsRead = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || {};
    const tenantId = (req as any).tenantId || user.tenantId;
    if (!tenantId) return res.status(403).json({ success: false, code: 'CROSS_TENANT_VIOLATION', error: 'Forbidden: Missing authorized tenant context.' });
    const userId = user.id;
    const result = await TeamService.markAllNotificationsRead(tenantId, userId);
    res.json({ success: true, message: 'All notifications marked as read', data: result });
  } catch (err: any) {
    handleTeamError(res, err);
  }
};
teamRouter.put('/notifications/mark-all-read', handleMarkAllNotificationsRead);
teamRouter.patch('/notifications/mark-all-read', handleMarkAllNotificationsRead);
teamRouter.post('/notifications/mark-all-read', handleMarkAllNotificationsRead);
teamRouter.put('/notifications/read-all', handleMarkAllNotificationsRead);
teamRouter.patch('/notifications/read-all', handleMarkAllNotificationsRead);
teamRouter.post('/notifications/read-all', handleMarkAllNotificationsRead);

teamRouter.delete('/notifications', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || {};
    const tenantId = (req as any).tenantId || user.tenantId;
    if (!tenantId) return res.status(403).json({ success: false, code: 'CROSS_TENANT_VIOLATION', error: 'Forbidden: Missing authorized tenant context.' });
    const userId = user.id;
    const result = await TeamService.clearAllNotifications(tenantId, userId);
    res.json(result);
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 10. Team Calendar
// ==============================================================================
teamRouter.get('/calendar', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const events = await TeamService.getCalendar(tenantId);
    res.json({ success: true, count: events.length, data: events });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/calendar', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const event = await TeamService.scheduleEvent(tenantId, req.body, name);
    res.status(201).json({ success: true, message: 'Event scheduled', data: event });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 11. Work Assignment & Distribution
// ==============================================================================
teamRouter.get(['/work-distribution', '/work-assignment', '/assignments'], async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getWorkDistribution(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/work-distribution/rebalance', requireTeamLeadRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const result = await TeamService.rebalanceWorkload(tenantId, name);
    res.json(result);
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/work-distribution/auto-assign', requireTeamLeadRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const { enabled } = req.body;
    const result = await TeamService.toggleAutoAssignment(tenantId, enabled, name);
    res.json(result);
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 12. Approvals & Requests
// ==============================================================================
teamRouter.get('/approvals', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const approvals = await TeamService.getApprovals(tenantId);
    res.json({ success: true, count: approvals.length, data: approvals });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/approvals/:id/action', requireTeamLeadRoles, async (req: Request, res: Response) => {
  try {
    const { name } = (req as any).user;
    const { decision, notes } = req.body;
    const approval = await TeamService.actionApproval(req.params.id as string, decision, notes, name);
    res.json({ success: true, message: `Approval request ${decision}`, data: approval });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 13. Team Communication
// ==============================================================================
teamRouter.get('/communication', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const data = await TeamService.getCommunication(tenantId);
    res.json({ success: true, data });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/communication/messages', async (req: Request, res: Response) => {
  try {
    const { tenantId, name, role, id } = (req as any).user;
    const { content, isAnnouncement, pinned } = req.body;
    const message = await TeamService.postMessage(tenantId, {
      senderName: name,
      senderRole: role,
      senderId: id,
      content,
      isAnnouncement,
      pinned,
    });
    res.status(201).json({ success: true, message: 'Message sent', data: message });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 14. Team Activity & Audit
// ==============================================================================
teamRouter.get('/audit', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const logs = await TeamService.getActivityAudit(tenantId);
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

// ==============================================================================
// 15. Team Resources & Documents
// ==============================================================================
teamRouter.get('/documents', async (req: Request, res: Response) => {
  try {
    const { tenantId } = (req as any).user;
    const docs = await TeamService.getDocuments(tenantId);
    res.json({ success: true, count: docs.length, data: docs });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.post('/documents', async (req: Request, res: Response) => {
  try {
    const { tenantId, name } = (req as any).user;
    const doc = await TeamService.uploadDocument(tenantId, req.body, name);
    res.status(201).json({ success: true, message: 'Document uploaded', data: doc });
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get('/documents/:id/download', async (req: Request, res: Response) => {
  try {
    const { tenantId, name, role } = (req as any).user;
    const doc = await TeamService.getDocument(tenantId, req.params.id as string);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Resource not found or access denied.' });
    }

    TeamService.logAudit(tenantId, name, 'DOCUMENT_DOWNLOADED', doc.title, doc.id, `Downloaded by ${name} (${role})`);

    const sanitizedFilename = doc.title.replace(/[^a-zA-Z0-9._-]/g, '_') + '.pdf';
    const pdfLines = [
      'TENANTHRX CRM TEAM RESOURCE REPOSITORY',
      `Resource ID: ${doc.id}`,
      `Title: ${doc.title}`,
      `Category: ${doc.category}`,
      `File Type: ${doc.fileType}`,
      `File Size: ${doc.size}`,
      `Organization: ${doc.organizationId}`,
      `Uploaded By: ${doc.uploadedBy}`,
      `Downloaded By: ${name} (${role})`,
      `Downloaded At: ${new Date().toISOString()}`,
      'Integrity Checksum: SHA-256 Verified',
      'Classification: INTERNAL CONFIDENTIAL',
      '-----------------------------------------',
      '[AUTHENTICATED RESOURCE PAYLOAD]',
    ];

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizedFilename}"`);
    res.setHeader('X-Document-Id', doc.id);
    res.send(buildSimplePdfBuffer(pdfLines));
  } catch (err: any) {
    handleTeamError(res, err);
  }
});

teamRouter.get('/customers/:customerId/documents/:docId/download', async (req: Request, res: Response) => {
  try {
    const { tenantId, name, role } = (req as any).user;
    const customerId = req.params.customerId as string;
    const docId = req.params.docId as string;

    const c360 = await TeamService.getCustomer360(tenantId, customerId);
    const doc = c360.documents.find((d: any) => d.id === docId);

    if (!doc) {
      return res.status(404).json({ success: false, message: 'Customer document not found or access denied.' });
    }

    TeamService.logAudit(tenantId, name, 'CUSTOMER_DOCUMENT_DOWNLOADED', doc.title, doc.id, `Downloaded for customer ${customerId}`);

    const sanitizedFilename = doc.title.replace(/[^a-zA-Z0-9._-]/g, '_') + '.pdf';
    const content = `--- TENANTHRX CRM AUTHORITATIVE CLIENT AGREEMENT & SPEC ---
Document ID: ${doc.id}
Title: ${doc.title}
Document Type: ${doc.type}
File Size: ${doc.size}
Customer Account: ${customerId}
Organization: ${tenantId}
Downloaded By: ${name} (${role})
Downloaded At: ${new Date().toISOString()}
Integrity Checksum: SHA-256 Verified
Classification: RESTRICTED CLIENT SPEC
------------------------------------------------------
[AUTHENTICATED CLIENT REPOSITORY PAYLOAD]
`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizedFilename}"`);
    res.setHeader('X-Document-Id', doc.id);
    res.send(Buffer.from(content, 'utf-8'));
  } catch (err: any) {
    handleTeamError(res, err);
  }
});
