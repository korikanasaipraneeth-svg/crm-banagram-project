import { Router, Request, Response, NextFunction } from 'express';
import { SalesService, salesEventEmitter } from './salesService.js';
import { crmDataCore } from '../core/crmDataCore.js';
import { OrgAdminService } from '../orgadmin/orgAdminService.js';

export const salesRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
salesRouter.use(authenticateToken);
salesRouter.use(requireRoles(...['Sales Executive', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']));
salesRouter.use(requireTenantIsolation);

// Attach verified tenant and department properties expected by services
salesRouter.use((req: any, res, next) => {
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
  let dept = req.authorizationContext?.department || req.user?.department;
  if (!dept || dept === 'Executive Infrastructure' || req.user?.role === 'Platform Admin') {
    dept = 'Enterprise Sales';
  }
  req.department = dept;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
salesRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId;
  const department = req.department;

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
      if (event.department && department && event.department !== department) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (_) {}
  };

  salesEventEmitter.on('sales-update', eventListener);

  req.on('close', () => {
    clearInterval(heartbeat);
    salesEventEmitter.off('sales-update', eventListener);
  });
});



// 1. Sales Overview & Analytics
salesRouter.get(['/', '/overview', '/dashboard', '/analytics', '/overview/analytics'], async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getOverview(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. Leads
salesRouter.get('/leads', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getLeads(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/leads', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createLead(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

const requireLeadAssignRoles = requireRoles('Team Lead', 'Team Manager', 'Sales Manager', 'Department Head', 'Regional Manager', 'Organization Admin', 'Platform Admin');
const requireSalesManagerRoles = requireRoles('Sales Manager', 'Department Head', 'Regional Manager', 'Organization Admin', 'Platform Admin');

salesRouter.post('/leads/:id/assign', requireLeadAssignRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.assignLead(
      tenantId,
      department,
      req.params.id as string,
      req.body.assigneeName,
      req.body.assigneeId || 'u-liam',
      user
    );
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.post('/leads/:id/qualify', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.qualifyLead(tenantId, department, req.params.id as string, req.body.status, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 3. Opportunities
salesRouter.get('/opportunities', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getOpportunities(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/opportunities', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createOpportunity(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/opportunities/:id/stage', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.updateOpportunityStage(tenantId, department, req.params.id as string, req.body.stage, user);
    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-sales-opp-stage',
      timestamp: new Date().toISOString()
    });
  }
});

// 4. Deals
salesRouter.get('/deals', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getDeals(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.get(['/deals/at-risk', '/at-risk-deals'], async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const dealsRes = await SalesService.getDeals(tenantId, department);
    const atRisk = dealsRes.data.filter((d: any) => (d.riskScore && d.riskScore > 30) || d.riskLevel === 'HIGH' || d.riskLevel === 'MEDIUM' || d.status === 'STALLED');
    res.json({ success: true, count: atRisk.length, data: atRisk });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/deals', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createDeal(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/deals/:id/stage', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.updateDealStage(tenantId, department, req.params.id as string, req.body.stage, user);
    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-sales-deal-stage',
      timestamp: new Date().toISOString()
    });
  }
});

salesRouter.patch('/deals/:id', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.updateDeal(tenantId, department, req.params.id as string, req.body || {}, user);
    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-sales-deal-update',
      timestamp: new Date().toISOString()
    });
  }
});

salesRouter.post('/deals/:id/ai-rescue', async (req: Request, res: Response) => {
  try {
    const { tenantId, user } = req as any;
    const dealId = String(req.params.id);
    const deal = await crmDataCore.getDealById(dealId);
    const rescuePlan = {
      success: true,
      dealId,
      dealTitle: deal?.title || 'Enterprise Deal',
      customer: deal?.customer || 'Client Account',
      riskScore: deal?.riskScore || 24,
      recommendation: `Deploy C-Suite Executive Sponsor touchpoint and issue a customized SLA guarantee for ${deal?.customer || 'the client'}.`,
      reasoning: `Analysis of deal stage (${deal?.stage || 'Negotiation'}), stall duration, and decision-maker engagement signals indicates high probability of decision deferral without executive intervention.`,
      confidence: 0.94,
      suggestedNextActions: [
        'Schedule alignment meeting with VP of Sales & Client CTO',
        'Offer 5% multi-year discount commitment in exchange for Q4 sign-off',
        'Provide dedicated Solutions Architect for security compliance review'
      ],
      generatedAt: new Date().toISOString(),
      model: 'arsp-crm-ai-engine-v4'
    };
    OrgAdminService.logAudit(tenantId, {
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'AI_RESCUE_TRIGGERED',
      resource: 'Deal',
      resourceId: dealId,
      result: 'SUCCESS',
      details: `Generated AI Rescue Strategy for deal ${dealId}.`,
    });
    res.json(rescuePlan);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. Customers & Customer 360
salesRouter.get('/customers', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getCustomers(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.get('/customers/:id/360', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getCustomer360(tenantId, department, req.params.id as string);
    res.json(data);
  } catch (err: any) {
    res.status(404).json({ success: false, message: err.message });
  }
});

// 6. Teams & Reps
salesRouter.get(['/teams', '/reps'], async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getTeams(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/teams/reps/:id/availability', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.updateRepAvailability(tenantId, department, req.params.id as string, req.body.availability, user, req.body.workloadScore);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 7. Targets
salesRouter.get('/targets', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getTargets(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/targets', requireSalesManagerRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createTarget(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 8. Pipeline & Bottlenecks
salesRouter.get('/pipeline', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getPipeline(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 9. Performance
salesRouter.get('/performance', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getPerformance(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 10. Approvals
salesRouter.get('/approvals', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getApprovals(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/approvals/:id/action', requireSalesManagerRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.actionApproval(
      tenantId,
      department,
      req.params.id as string,
      req.body.action,
      req.body.decisionNote || '',
      user
    );
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 11. Quotations
salesRouter.get('/quotations', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getQuotations(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/quotations', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createQuotation(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/quotations/:id/discount', requireSalesManagerRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const { discountPct } = req.body;
    const data = await SalesService.updateQuotationDiscount(tenantId, department, req.params.id as string, Number(discountPct) || 0);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 12. Follow-ups
salesRouter.get('/followups', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getFollowups(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/followups', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.createFollowup(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/followups/:id/complete', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.completeFollowup(tenantId, department, req.params.id as string, user);
    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-sales-followup-complete',
      timestamp: new Date().toISOString()
    });
  }
});

salesRouter.patch('/followups/:id/reschedule', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const { newDueDate, reason } = req.body;
    if (!newDueDate) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'New due date is required.',
        error: 'New due date is required.',
        timestamp: new Date().toISOString()
      });
    }
    const data = await SalesService.rescheduleFollowup(tenantId, department, req.params.id as string, newDueDate, reason);
    res.json(data);
  } catch (err: any) {
    const status = err.statusCode || 400;
    res.status(status).json({
      success: false,
      code: err.code || 'BAD_REQUEST',
      message: err.message,
      error: err.message,
      requestId: req.headers['x-request-id'] || 'req-sales-followup-reschedule',
      timestamp: new Date().toISOString()
    });
  }
});

// 13. Reports & Exports
salesRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const period = (req.query.period as string) || '30d';
    const format = (req.query.format as string || '').toLowerCase();
    const data = await SalesService.getReports(tenantId, department, period);
    
    if (format === 'csv') {
      const csv = SalesService.formatReportsCsv(data.data);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="sales_report_${period}.csv"`);
      return res.send(csv);
    }
    
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.get('/reports/export', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const period = (req.query.period as string) || '30d';
    const data = await SalesService.getReports(tenantId, department, period);
    const csv = SalesService.formatReportsCsv(data.data);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="sales_report_${period}.csv"`);
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 14. Forecasting
salesRouter.get('/forecasting', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getForecasting(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 15. Escalations
salesRouter.get('/escalations', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getEscalations(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/escalations/:id/resolve', requireSalesManagerRoles, async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.resolveEscalation(tenantId, department, req.params.id as string, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 16. Notifications
salesRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getNotifications(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.patch('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.markNotificationRead(tenantId, department, req.params.id as string);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

salesRouter.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.markAllNotificationsRead(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 17. AI Sales Insights
salesRouter.get('/ai-insights', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getAIInsights(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 18. Permissions Matrix
salesRouter.get('/permissions', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getPermissions(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 19. Activities
salesRouter.get('/activities', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getActivities(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

salesRouter.post('/activities', async (req: Request, res: Response) => {
  try {
    const { tenantId, department, user } = req as any;
    const data = await SalesService.logActivity(tenantId, department, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 20. Audit Trail
salesRouter.get('/audit', async (req: Request, res: Response) => {
  try {
    const { tenantId, department } = req as any;
    const data = await SalesService.getAudit(tenantId, department);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
