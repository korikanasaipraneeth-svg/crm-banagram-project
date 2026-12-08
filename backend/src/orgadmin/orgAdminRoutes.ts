import { Router, Request, Response } from 'express';
import { OrgAdminService, orgAdminEventEmitter } from './orgAdminService.js';

export const orgAdminRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

import { pool } from '../db/client.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
orgAdminRouter.use(authenticateToken);
orgAdminRouter.use((req: Request, res: Response, next) => {
  const cleanPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const isReadDirectory = req.method === 'GET' && (cleanPath === '/users' || cleanPath === '/departments');
  const allowed = isReadDirectory
    ? ['Organization Admin', 'Platform Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead']
    : ['Organization Admin', 'Platform Admin'];
  return requireRoles(...allowed)(req, res, next);
});
orgAdminRouter.use(requireTenantIsolation);

// Mutating Admin Action Audit Logger (records POST, PUT, PATCH, DELETE to platform_audit_logs)
orgAdminRouter.use((req: any, res: Response, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      try {
        const user = req.user || {};
        const actorId = user.id || 'system';
        const actorName = user.name || user.email || 'Org Admin';
        const actorRole = user.role || 'Org Admin';
        const orgId = user.tenantId || req.tenantId || 'tenant-acme';
        const action = `${req.method} ${req.baseUrl || ''}${req.path || ''}`;
        const resource = (req.path || '').split('/').filter(Boolean)[0] || 'orgadmin';
        const resourceId = req.params?.id || req.body?.id || '';
        const ip = req.ip || req.socket?.remoteAddress || '127.0.0.1';
        const result = res.statusCode < 400 ? 'SUCCESS' : 'FAILED';
        const details = JSON.stringify({
          path: req.path,
          method: req.method,
          statusCode: res.statusCode,
          actor: actorName,
        });

        pool.query(
          `INSERT INTO platform_audit_logs (id, actor_id, actor_name, actor_role, organization_id, action, resource, resource_id, result, ip_address, details, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())`,
          [`audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, actorId, actorName, actorRole, orgId, action, resource, resourceId, result, ip, details]
        ).catch(() => {});
      } catch (_) {}
      return originalJson(body);
    };
  }
  next();
});

// Attach legacy properties expected by services
orgAdminRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId || (req.headers['x-tenant-id'] as string) || 'tenant-acme';
  req.department = req.authorizationContext?.department || req.user?.department;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
orgAdminRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId;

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
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (_) {}
  };

  orgAdminEventEmitter.on('orgadmin-update', eventListener);

  req.on('close', () => {
    clearInterval(heartbeat);
    orgAdminEventEmitter.off('orgadmin-update', eventListener);
  });
});

// ==============================================================================
// 2. Dashboard Overview Aggregator
// ==============================================================================
orgAdminRouter.get(['/', '/dashboard/overview', '/dashboard', '/overview'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const overview = await OrgAdminService.getDashboardOverview(tenantId);
    res.json(overview);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 3. Organization Profile Management
// ==============================================================================
orgAdminRouter.get('/profile', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const profile = await OrgAdminService.getOrganizationProfile(tenantId);
    res.json({ success: true, data: profile });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/profile', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateOrganizationProfile(tenantId, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 4. User Directory & Management (Scoped to tenantId)
// ==============================================================================
orgAdminRouter.get('/users', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const { search, role, status } = req.query;
    const users = await OrgAdminService.getUsers(tenantId, {
      search: search as string,
      role: role as string,
      status: status as string,
    });
    res.json({ success: true, count: users.length, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/users', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const newUser = await OrgAdminService.createUser(tenantId, req.body, actor);
    res.status(201).json({ success: true, data: newUser });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/users/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateUser(tenantId, req.params.id as string, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/users/:id/lock', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateUser(tenantId, req.params.id as string, { status: 'Locked' }, actor);
    res.json({ success: true, message: 'User locked.', data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/users/:id/unlock', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateUser(tenantId, req.params.id as string, { status: 'Active' }, actor);
    res.json({ success: true, message: 'User unlocked and activated.', data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 5. Department Management
// ==============================================================================
orgAdminRouter.get('/departments', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const depts = await OrgAdminService.getDepartments(tenantId);
    res.json({ success: true, count: depts.length, data: depts });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/departments', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const created = await OrgAdminService.createDepartment(tenantId, req.body, actor);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/departments/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateDepartment(tenantId, req.params.id as string, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.delete('/departments/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const result = await OrgAdminService.deleteDepartment(tenantId, req.params.id as string, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 6. Roles & Permissions (RBAC/ABAC Matrix)
// ==============================================================================
orgAdminRouter.get('/roles', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const matrix = await OrgAdminService.getRolesAndPermissions(tenantId);
    res.json({ success: true, data: matrix });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/roles', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const roleName = req.body.roleName || req.body.name || req.body.role || ('Role ' + Date.now().toString(36));
    const { initialPermissions } = req.body;
    const result = await OrgAdminService.createRole(tenantId, roleName, initialPermissions, actor);
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.put('/roles', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const { matrix } = req.body;
    if (matrix) {
      for (const [rName, perms] of Object.entries(matrix)) {
        await OrgAdminService.updateRolePermissions(tenantId, rName, perms as any, actor);
      }
    }
    const current = await OrgAdminService.getRolesAndPermissions(tenantId);
    res.json({ success: true, data: current });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/roles/:roleName', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateRolePermissions(tenantId, req.params.roleName as string, req.body.permissions, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 7. CRM & Pipeline Configuration
// ==============================================================================
orgAdminRouter.get('/crm-config', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const config = await OrgAdminService.getCRMConfiguration(tenantId);
    res.json({ success: true, data: config });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/crm-config', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateCRMConfiguration(tenantId, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 8. Sales & Analytics Scoped Data
// ==============================================================================
orgAdminRouter.get('/sales-analytics', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const metrics = await OrgAdminService.getSalesMetrics(tenantId);
    res.json({ success: true, data: metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 9. Security & Access
// ==============================================================================
orgAdminRouter.get('/security', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const sec = await OrgAdminService.getSecurityOverview(tenantId);
    res.json({ success: true, data: sec });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/security/policy', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateSecurityPolicy(tenantId, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 10. Audit Logs
// ==============================================================================
orgAdminRouter.get(['/audit', '/audit-logs'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const { action, search, limit } = req.query;
    const logs = await OrgAdminService.getAuditLogs(tenantId, {
      action: action as string,
      search: search as string,
      limit: limit ? Number(limit) : undefined,
    });
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 11. Integrations
// ==============================================================================
orgAdminRouter.get('/integrations', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const list = await OrgAdminService.getIntegrations(tenantId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/integrations/:key', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.updateIntegration(tenantId, req.params.key as string, req.body, actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 12. Workflow & Automation Management
// ==============================================================================
orgAdminRouter.get('/workflows', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const list = await OrgAdminService.getWorkflows(tenantId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/workflows/:id/toggle', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const updated = await OrgAdminService.toggleWorkflow(tenantId, req.params.id as string, Boolean(req.body.isActive), actor);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/workflows', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const created = await OrgAdminService.createWorkflow(tenantId, req.body, actor);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 13. Data Governance & Hygiene
// ==============================================================================
orgAdminRouter.get('/governance', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const gov = await OrgAdminService.getDataGovernance(tenantId);
    res.json({ success: true, data: gov });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/governance/deduplicate', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const result = await OrgAdminService.runDeduplication(tenantId, actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 14 & 15. Support & Administrative Escalation Tickets
// ==============================================================================
orgAdminRouter.get(['/support', '/support-tickets', '/support/tickets'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const support = await OrgAdminService.getSupportOverview(tenantId);
    res.json({ success: true, data: support });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.post('/support/tickets', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const created = await OrgAdminService.createSupportTicket(tenantId, req.body, actor);
    res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 16. Workforce & Employee 360°
// ==============================================================================
orgAdminRouter.get('/workforce', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getWorkforceOverview(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 17. Customers & 360° Management
// ==============================================================================
orgAdminRouter.post('/customers', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).user.tenantId || req.header('x-tenant-id');
    const result = await OrgAdminService.createCustomer(tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

orgAdminRouter.get('/customers', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const { search, status } = req.query;
    const result = await OrgAdminService.getCustomers(tenantId, {
      search: search as string,
      status: status as string,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/customers/:id/status', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const { status } = req.body;
    const custId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await OrgAdminService.updateCustomerStatus(tenantId, custId, status, actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 18. Leads & Sales Pipeline
// ==============================================================================
orgAdminRouter.post('/leads', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).user.tenantId || req.header('x-tenant-id');
    const result = await OrgAdminService.createLead(tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

orgAdminRouter.get(['/leads-sales', '/leads'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getLeadsAndSales(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch(['/deals/:id', '/deals/:id/stage'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const dealId = String(req.params.id);
    const result = await OrgAdminService.updateDeal(tenantId, dealId, req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 19. Tasks & Workflows
// ==============================================================================
orgAdminRouter.get('/tasks', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getTasksAndWorkflows(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.patch('/tasks/:id/status', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const actor = (req as any).user;
    const { status } = req.body;
    const taskId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await OrgAdminService.updateTaskStatus(tenantId, taskId, status, actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 20. Products & Categories
// ==============================================================================
orgAdminRouter.get('/products', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getProductsAndCategories(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 21. Orders & Purchases
// ==============================================================================
orgAdminRouter.get(['/orders', '/orders-and-purchases', '/purchases'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getOrdersAndPurchases(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 22. Billing & Finance
// ==============================================================================
orgAdminRouter.get(['/finance', '/billing', '/billing-and-finance', '/invoices'], async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getBillingAndFinance(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 23. Profit & Commission
// ==============================================================================
orgAdminRouter.post('/payroll/run', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).user.tenantId || req.header('x-tenant-id');
    const result = await OrgAdminService.runPayroll(tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

orgAdminRouter.get('/profit-commission', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getProfitAndCommission(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 24. Reports & Analytics Scoped
// ==============================================================================
orgAdminRouter.post('/reports/generate', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).user?.tenantId || (req as any).tenantId || req.header('x-tenant-id');
    const result = await OrgAdminService.generateReport(tenantId, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

orgAdminRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const { period, startDate, endDate, format } = req.query;
    const result = await OrgAdminService.getOrgReports(
      tenantId,
      period as string,
      startDate as string,
      endDate as string
    );
    
    if ((format as string || '').toLowerCase() === 'csv') {
      const csv = OrgAdminService.formatReportsCsv(result);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="org_reports_${period || '30d'}.csv"`);
      return res.send(csv);
    }
    
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

orgAdminRouter.get('/reports/export', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const { period, startDate, endDate } = req.query;
    const result = await OrgAdminService.getOrgReports(
      tenantId,
      period as string,
      startDate as string,
      endDate as string
    );
    const csv = OrgAdminService.formatReportsCsv(result);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="org_reports_${period || '30d'}.csv"`);
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 25. Real-Time Activity Scoped
// ==============================================================================
orgAdminRouter.get('/realtime', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getOrgRealtimeActivity(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 26. Data & Documents
// ==============================================================================
orgAdminRouter.get('/documents', async (req: Request, res: Response) => {
  try {
    const tenantId = (req as any).tenantId;
    const result = await OrgAdminService.getOrgDocuments(tenantId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

