import { Router, Request, Response, NextFunction } from 'express';
import { RegionalService, regionalEventEmitter } from './regionalService.js';

export const regionalRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
regionalRouter.use(authenticateToken);
regionalRouter.use(requireRoles(...['Regional Manager', 'Organization Admin', 'Platform Admin']));
regionalRouter.use(requireTenantIsolation);

// Attach legacy properties expected by services
regionalRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
  req.department = req.authorizationContext?.department || req.user?.department;
  let region = req.authorizationContext?.region || req.user?.region;
  if (!region || region === 'Global' || req.user?.role === 'Platform Admin') {
    region = (req.headers['x-region-name'] as string) || 'North America';
  }
  req.regionName = region;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
regionalRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId;
  const department = req.department;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\n\n`);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch (_) {}
  }, 25000);

  const eventListener = (event: any) => {
    try {
      if (!event) return;
      const eventTenant = event.organizationId || event.tenantId;
      if (eventTenant && eventTenant !== tenantId) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (_) {}
  };

  regionalEventEmitter.on('regional-update', eventListener);

  req.on('close', () => {
    clearInterval(heartbeat);
    regionalEventEmitter.off('regional-update', eventListener);
  });
});



// 2. Regional Overview
regionalRouter.get(['/', '/overview', '/dashboard'], async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getOverview(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. Sales & Customers Workspace
regionalRouter.get('/sales-customers', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getSalesAndCustomers(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. Branches & Territories
regionalRouter.get('/branches', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getBranches(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/branches', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.createBranch(tenantId, regionName, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

regionalRouter.put('/branches/:id', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.updateBranch(tenantId, regionName, String(req.params.id), req.body, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

regionalRouter.get('/territories', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getTerritories(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. Regional Targets & Planning
regionalRouter.get('/targets', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getTargets(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/targets', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.createTarget(tenantId, regionName, req.body, user);
    res.status(201).json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

regionalRouter.patch('/targets/:id', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.updateTarget(tenantId, regionName, req.params.id as string, req.body, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 6. Teams & Performance
regionalRouter.get(['/teams-performance', '/teams'], async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getTeamsAndPerformance(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err.message });
  }
});

const handleUpdateRepQuota = async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.updateRepQuota(
      tenantId,
      regionName,
      String(req.params.repId),
      req.body || {},
      {
        id: user?.id || 'regional-mgr',
        name: user?.name || 'Regional Manager',
        role: user?.role || 'Regional Manager',
      }
    );
    res.json(data);
  } catch (err: any) {
    res.status(err?.status || 400).json({ success: false, message: err.message || 'Failed to update quota.' });
  }
};

regionalRouter.patch(['/teams-performance/reps/:repId', '/teams/reps/:repId'], handleUpdateRepQuota);
regionalRouter.put(['/teams-performance/reps/:repId', '/teams/reps/:repId'], handleUpdateRepQuota);

// 7. Resource & Workforce Management
regionalRouter.get('/workforce', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getWorkforce(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/workforce/reassign', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.reassignWorkforce(tenantId, regionName, req.body, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 8. Tickets & Support
regionalRouter.get('/tickets', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getTickets(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/tickets/:id/escalate', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.escalateTicket(tenantId, regionName, req.params.id as string, req.body.reason || 'Regional Manager Escalation', user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// 9. Approvals & Escalations
regionalRouter.get('/approvals', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getApprovals(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/approvals/:id/action', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.actionApproval(
      tenantId,
      regionName,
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

// 10. Regional Operations
regionalRouter.get('/operations', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getOperations(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 11. Customer & Market Intelligence
regionalRouter.get('/customer-intelligence', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getCustomerIntelligence(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 12. Reports & Analytics
regionalRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const period = (req.query.period as string) || '30d';
    const data = await RegionalService.getReports(tenantId, regionName, period);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 13. AI Insights
regionalRouter.get('/ai-insights', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getAIInsights(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 14. Notifications Center
regionalRouter.get('/notifications', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getNotifications(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.patch('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.markNotificationRead(tenantId, regionName, req.params.id as string);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

regionalRouter.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.markAllNotificationsRead(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 15. Activity & Audit Logs
regionalRouter.get('/audit', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const limit = parseInt(req.query.limit as string) || 50;
    const data = await RegionalService.getAuditLogs(tenantId, regionName, limit);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 16. Regional Administration
regionalRouter.get('/administration', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName } = req as any;
    const data = await RegionalService.getAdministration(tenantId, regionName);
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

regionalRouter.patch('/administration/config', async (req: Request, res: Response) => {
  try {
    const { tenantId, regionName, user } = req as any;
    const data = await RegionalService.updateRegionalConfig(tenantId, regionName, req.body, user);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});
