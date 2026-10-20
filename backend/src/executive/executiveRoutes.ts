import { Router, Request, Response, NextFunction } from 'express';
import { ExecutiveService, executiveEventEmitter } from './executiveService.js';

export const executiveRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createLeadSchema, updateLeadSchema, convertLeadSchema, updateDealStageSchema, createTaskSchema, updateTaskStatusSchema, aiQuerySchema, createQuotationSchema, logActivitySchema } from '../middleware/schemas.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
executiveRouter.use(authenticateToken);
executiveRouter.use(requireRoles('Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin'));
executiveRouter.use(requireTenantIsolation);

// Attach legacy properties expected by services
executiveRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
  req.department = req.authorizationContext?.department || req.user?.department;
  if (!req.user && req.authorizationContext) {
    req.user = {
      id: req.authorizationContext.userId,
      tenantId: req.authorizationContext.tenantId,
      department: req.authorizationContext.departmentId,
      role: req.authorizationContext.roleName,
      name: req.authorizationContext.userName,
    };
  }
  next();
});


// ==============================================================================
// 0. Real-Time SSE Stream (Secured)
// ==============================================================================
executiveRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId || req.user?.tenantId;
  const user = req.user;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\n\n`);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch (_) {}
  }, 25000);

  const eventListener = (event: any) => {
    try {
      if (!event || ((event.organizationId || event.tenantId) && (event.organizationId || event.tenantId) !== tenantId)) return;
      if (user?.id && event.userId && event.userId !== user.id) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (_) {}
  };

  executiveEventEmitter.on('executive-update', eventListener);

  req.on('close', () => {
    clearInterval(heartbeat);
    executiveEventEmitter.off('executive-update', eventListener);
  });
});

/**
 * 1. My Sales Overview
 */
executiveRouter.get(['/', '/overview', '/dashboard'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const overview = await ExecutiveService.getOverview(user.id, user.tenantId);
    res.json({ success: true, data: overview });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 2. My Leads
 */
executiveRouter.get(['/leads', '/my-leads'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const leads = await ExecutiveService.getLeads(user.id, user.tenantId);
    res.json({ success: true, data: leads });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/leads', validate(createLeadSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const lead = await ExecutiveService.createLead(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: lead });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.patch('/leads/:id', validate(updateLeadSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const lead = await ExecutiveService.updateLead(req.params.id as string, req.body, user.id, user.tenantId);
    res.json({ success: true, data: lead });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/leads/:id/convert', validate(convertLeadSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.convertLead(req.params.id as string, req.body, user.id, user.tenantId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 3. My Opportunities & Deals
 */
executiveRouter.get(['/opportunities', '/my-deals'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const opps = await ExecutiveService.getOpportunities(user.id, user.tenantId);
    res.json({ success: true, data: opps });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/deals', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const deals = await ExecutiveService.getDeals(user.id, user.tenantId);
    res.json({ success: true, data: deals });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/deals', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const deal = await ExecutiveService.createDeal(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: deal });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.patch(['/deals/:id/stage', '/deals/:id'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const dealId = String(req.params.id);
    const stage = req.body.stage;
    const value = req.body.value !== undefined ? Number(req.body.value) : undefined;
    const deal = await ExecutiveService.updateDealStage(dealId, stage, user?.id, user?.tenantId, value);
    res.json({ success: true, data: deal });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 4. My Customers & Customer 360
 */
executiveRouter.get('/customers', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const customers = await ExecutiveService.getCustomers(user.id, user.tenantId);
    res.json({ success: true, data: customers });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/customers/:id/360', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const c360 = await ExecutiveService.getCustomer360(req.params.id as string, user.id, user.tenantId);
    res.json({ success: true, data: c360 });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/customers/:id/task', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const task = await ExecutiveService.logCustomerInteraction(req.params.id as string, 'task', req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: task });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/customers/:id/call', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const call = await ExecutiveService.logCustomerInteraction(req.params.id as string, 'call', req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: call });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/customers/:id/email', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const email = await ExecutiveService.logCustomerInteraction(req.params.id as string, 'email', req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: email });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 5. My Follow-ups & Tasks
 */
executiveRouter.get('/tasks', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const tasks = await ExecutiveService.getTasks(user.id, user.tenantId);
    res.json({ success: true, data: tasks });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/tasks', validate(createTaskSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const task = await ExecutiveService.createTask(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: task });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.patch('/tasks/:id/status', validate(updateTaskStatusSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const task = await ExecutiveService.updateTaskStatus(req.params.id as string, req.body.status, user.id, user.tenantId);
    res.json({ success: true, data: task });
  } catch (error: any) {
    const status = error.statusCode || 400;
    res.status(status).json({
      success: false,
      code: error.code || 'BAD_REQUEST',
      message: error.message,
      error: error.message,
      requestId: req.headers['x-request-id'] || 'req-exec-task-status',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * 6. Tickets & Support
 */
executiveRouter.get('/tickets', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const tickets = await ExecutiveService.getTickets(user.id, user.tenantId);
    res.json({ success: true, data: tickets });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/tickets', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const ticket = await ExecutiveService.createTicket(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: ticket });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 7. Reports
 */
executiveRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const timeRange = (req.query.timeRange as string) || 'month';
    const format = (req.query.format as string || '').toLowerCase();
    const reports = await ExecutiveService.getReports(user.id, user.tenantId, timeRange);
    
    if (format === 'csv') {
      const csv = ExecutiveService.formatReportsCsv(reports);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="executive_report_${timeRange}.csv"`);
      return res.send(csv);
    }
    
    res.json({ success: true, data: reports });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/reports/export', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const timeRange = (req.query.timeRange as string) || 'month';
    const reports = await ExecutiveService.getReports(user.id, user.tenantId, timeRange);
    const csv = ExecutiveService.formatReportsCsv(reports);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="executive_report_${timeRange}.csv"`);
    res.send(csv);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/reports/generate', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const report = await ExecutiveService.generateReport(req.body.filterCriteria || req.body, user.id, user.tenantId);
    res.json({ success: true, data: report });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 8. AI Assistant
 */
executiveRouter.post('/ai/query', validate(aiQuerySchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { prompt } = req.body;
    const answer = await ExecutiveService.queryAIAssistant(prompt || '', user.id, user.tenantId);
    res.json({ success: true, data: answer });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.get(['/ai/status', '/ai/query', '/ai-assistant'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const answer = await ExecutiveService.queryAIAssistant('Status check', user.id, user.tenantId);
    res.json({ success: true, data: answer });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 9. Notifications
 */
executiveRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const notifs = await ExecutiveService.getNotifications(user.id, user.tenantId);
    res.json({ success: true, data: notifs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.patch('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const notif = await ExecutiveService.markNotificationRead(req.params.id as string);
    res.json({ success: true, data: notif });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user || { id: 'u-liam', tenantId: 'tenant-acme' };
    const result = await ExecutiveService.markAllNotificationsRead(user.id, user.tenantId);
    res.json({ success: true, message: 'All notifications marked as read', data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 10. My Calendar & Schedule
 */
executiveRouter.get('/calendar', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const events = await ExecutiveService.getCalendar(user.id, user.tenantId);
    res.json({ success: true, data: events });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/calendar', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const event = await ExecutiveService.scheduleCalendarEvent(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: event });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 11. My Sales Pipeline
 */
executiveRouter.get('/pipeline', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const pipeline = await ExecutiveService.getPipeline(user.id, user.tenantId);
    res.json({ success: true, data: pipeline });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 12. Contact Management
 */
executiveRouter.get('/contacts', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const contacts = await ExecutiveService.getContacts(user.id, user.tenantId);
    res.json({ success: true, data: contacts });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/contacts', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const contact = await ExecutiveService.createContact(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: contact });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 13. Quotation / Proposal
 */
executiveRouter.get('/quotations', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const quotations = await ExecutiveService.getQuotations(user.id, user.tenantId);
    res.json({ success: true, data: quotations });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/quotations', validate(createQuotationSchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const quotation = await ExecutiveService.createQuotation(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: quotation });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 14. Sales Activities
 */
executiveRouter.get('/activities', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const activities = await ExecutiveService.getActivities(user.id, user.tenantId);
    res.json({ success: true, data: activities });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/activities/:id', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const activity = await ExecutiveService.getActivityDetails(req.params.id as string, user.id, user.tenantId);
    res.json({ success: true, data: activity });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
});

executiveRouter.put('/activities/:id', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const activity = await ExecutiveService.updateActivity(req.params.id as string, req.body, user.id, user.tenantId);
    res.json({ success: true, data: activity });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/activities', validate(logActivitySchema), async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const activity = await ExecutiveService.logActivity(req.body, user.id, user.tenantId);
    res.status(201).json({ success: true, data: activity });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 15. Communication
 */
executiveRouter.get(['/communications', '/communication'], async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const comms = await ExecutiveService.getCommunications(user.id, user.tenantId);
    res.json({ success: true, data: comms });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/communications/:id/reply', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const reply = await ExecutiveService.replyCommunication(req.params.id as string, req.body.replyText || req.body.text || req.body.message || '', user.id, user.tenantId);
    res.json({ success: true, data: reply });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/communications/:id/forward', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.forwardCommunication(req.params.id as string, req.body.forwardToEmail || req.body.to || '', req.body.notes || req.body.note || '', user.id, user.tenantId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

/**
 * 16. Documents & Attachments
 */
executiveRouter.get('/documents', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const docs = await ExecutiveService.getDocuments(user.id, user.tenantId);
    res.json({ success: true, data: docs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

executiveRouter.post('/documents', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const doc = await ExecutiveService.uploadDocument(user.id, user.tenantId, req.body);
    res.status(201).json({ success: true, data: doc });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 17. My Performance & Analytics
 */
executiveRouter.post('/quota', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.setQuota(user.id, user.tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/performance', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const perf = await ExecutiveService.getPerformance(user.id, user.tenantId);
    res.json({ success: true, data: perf });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 18. Activity History
 */
executiveRouter.get('/history', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const history = await ExecutiveService.getActivityHistory(user.id, user.tenantId);
    res.json({ success: true, data: history });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 19. Profile & Availability
 */
executiveRouter.put('/profile', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.updateProfile(user.id, user.tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.put('/profile/password', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.changePassword(user.id, user.tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/profile', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const profile = await ExecutiveService.getProfile(user.id);
    res.json({ success: true, data: profile });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * 20. Permission Access
 */
executiveRouter.post('/permissions/request', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const result = await ExecutiveService.requestPermission(user.id, user.tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

executiveRouter.get('/permissions', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const perms = await ExecutiveService.getPermissions(user.id);
    res.json({ success: true, data: perms });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});
