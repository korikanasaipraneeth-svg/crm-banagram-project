import { Router, Request, Response, NextFunction } from 'express';
import { DepartmentService, departmentEventEmitter } from './departmentService.js';
import { OrgAdminService } from '../orgadmin/orgAdminService.js';

export const departmentRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation, ROLE_HIERARCHY, normalizeRole } from '../security/authorizationPolicy.js';
import { pool, isDbOnline } from '../db/client.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
departmentRouter.use(authenticateToken);
departmentRouter.use(requireRoles(...['Department Head', 'Organization Admin', 'Platform Admin']));
departmentRouter.use(requireTenantIsolation);

// Attach legacy properties expected by services (strict department lock for Department Head)
departmentRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
  const actorRole = normalizeRole(req.user?.role);
  const canSwitchDept = actorRole === 'Platform Admin' || actorRole === 'Organization Admin';
  let dept = req.authorizationContext?.department || req.user?.department;
  if (canSwitchDept) {
    dept = (req.headers['x-department-name'] as string) || dept || 'Enterprise Sales & Revenue';
  } else if (!dept || dept === 'Executive Infrastructure') {
    dept = 'Enterprise Sales & Revenue';
  }
  req.deptName = dept;
  req.department = req.deptName;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
departmentRouter.get('/events', (req: any, res: any) => {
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

  departmentEventEmitter.on('department-update', eventListener);

  req.on('close', () => {
    clearInterval(heartbeat);
    departmentEventEmitter.off('department-update', eventListener);
  });
});



// 2. Department Dashboard Overview
departmentRouter.get(['/', '/overview', '/dashboard'], async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const overview = await DepartmentService.getOverview(tenantId, deptName);
    res.json(overview);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. Employee Management
departmentRouter.get('/employees', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const { search, status } = req.query as { search?: string; status?: string };
    const employees = await DepartmentService.getEmployees(tenantId, deptName, { search, status });
    res.json(employees);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.post('/employees', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const actorRole = normalizeRole(user?.role) || 'Department Head';
    const requestedRole = normalizeRole(req.body?.role) || req.body?.role || 'Sales Executive';
    const actorLevel = ROLE_HIERARCHY[actorRole] || 0;
    const targetLevel = ROLE_HIERARCHY[requestedRole] || 0;

    if (actorRole !== 'Platform Admin' && targetLevel >= actorLevel) {
      return res.status(403).json({
        success: false,
        code: 'PRIVILEGE_ESCALATION_BLOCKED',
        message: `Forbidden: ${actorRole} cannot provision accounts with equal or higher role (${requestedRole}).`,
      });
    }

    const canAssignOtherDept = actorRole === 'Platform Admin' || actorRole === 'Organization Admin';
    const targetDept = canAssignOtherDept ? (req.body.department || deptName) : deptName;

    const newUser = await OrgAdminService.createUser(tenantId, {
      ...req.body,
      role: requestedRole,
      department: targetDept,
    }, user);
    res.status(201).json({ success: true, data: newUser });
  } catch (err: any) {
    res.status(err.status || 400).json({ success: false, message: err.message });
  }
});

// 4. Team Hierarchy
departmentRouter.get('/hierarchy', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const hierarchy = await DepartmentService.getHierarchy(tenantId, deptName);
    res.json(hierarchy);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.put('/hierarchy', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const payload = req.body.assignments || req.body.hierarchy || req.body;
    const hierarchy = await DepartmentService.updateHierarchy(tenantId, deptName, payload, user);
    res.json(hierarchy);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 5. Work Assignment
departmentRouter.get('/assignments', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const assignments = await DepartmentService.getAssignments(tenantId, deptName);
    res.json(assignments);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.post('/assignments', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.assignWork(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 6. Tasks & Activities
departmentRouter.post('/tasks', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.createTask(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/tasks', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const { status } = req.query as { status?: string };
    const tasks = await DepartmentService.getTasks(tenantId, deptName, status);
    res.json(tasks);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.patch('/tasks/:id/status', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.updateTaskStatus(tenantId, deptName, req.params.id as string, req.body.status, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 7. Lead & Sales Management
departmentRouter.post('/leads/assign', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.assignLead(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/leads-sales', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getLeadsAndSales(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 8. Customer Management
departmentRouter.get('/customers', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getCustomers(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.post('/orders', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.createOrder(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

const handleOrdersProducts = async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getOrdersAndProducts(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

departmentRouter.get(['/orders', '/orders-products', '/commerce'], handleOrdersProducts);

// 10. Performance & Targets
departmentRouter.get('/performance', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getPerformance(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 11. Attendance & Workforce
departmentRouter.post('/attendance', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.logAttendance(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/attendance', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getAttendance(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 12. Tickets & Support
departmentRouter.get('/tickets', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getTickets(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.post('/tickets', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const data = await DepartmentService.createTicket(tenantId, deptName, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 13. Reports & Analytics
departmentRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const period = (req.query.period as string) || '30d';
    const data = await DepartmentService.getReports(tenantId, deptName, period);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 14. Department Finance
departmentRouter.get('/finance', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getFinance(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 15. Documents & Data
departmentRouter.post('/documents', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName, user } = req as any;
    const result = await DepartmentService.uploadDocument(tenantId, deptName, req.body, user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/documents', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const data = await DepartmentService.getDocuments(tenantId, deptName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 16. Audit & Activity Logs
departmentRouter.get('/audit', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const limit = parseInt(req.query.limit as string) || 50;
    const data = await DepartmentService.getAuditLogs(tenantId, deptName, limit);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 17. Additional Department Sub-Module Routes
departmentRouter.get('/workforce', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const { search, status } = req.query as { search?: string; status?: string };
    const employees = await DepartmentService.getEmployees(tenantId, deptName, { search, status });
    res.json(employees);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/resource-allocation', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const assignments = await DepartmentService.getAssignments(tenantId, deptName);
    res.json({ success: true, department: deptName, resourceAllocation: assignments });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/sla-performance', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const overview = await DepartmentService.getOverview(tenantId, deptName);
    res.json({ success: true, slaMetrics: overview.kpis });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/approvals', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req as any;
    if (isDbOnline()) {
      const dbRes = await pool.query(
        `SELECT id, type, entity_type AS "entityType", deal_or_entity_id AS "entityId", title, requester_name AS "requestedBy",
                amount_or_value AS "amount", status, created_at AS "createdAt"
         FROM approvals
         WHERE tenant_id = $1
         ORDER BY created_at DESC
         LIMIT 50`,
        [tenantId]
      );
      return res.json({ success: true, count: dbRes.rows.length, data: dbRes.rows });
    }
    res.json({ success: true, count: 0, data: [] });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/budget', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const finance = await DepartmentService.getFinance(tenantId, deptName);
    res.json(finance);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

departmentRouter.get('/operations', async (req: Request, res: Response) => {
  try {
    const { tenantId, deptName } = req as any;
    const overview = await DepartmentService.getOverview(tenantId, deptName);
    res.json({ success: true, status: 'OPERATIONAL', workload: overview.workload, attendance: overview.attendance });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

