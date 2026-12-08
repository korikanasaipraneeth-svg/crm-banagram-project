import { Router, Request, Response } from 'express';
import { PlatformService, platformEventEmitter } from './platformService.js';
import { ObservabilityService } from '../observability/observabilityService.js';

export const platformRouter = Router();

import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';

import { pool } from '../db/client.js';

// SECURE GLOBAL MIDDLEWARE PIPELINE
platformRouter.use(authenticateToken);
platformRouter.use(requireRoles(...['Platform Admin']));
platformRouter.use(requireTenantIsolation);

// Mutating Admin Action Audit Logger (records POST, PUT, PATCH, DELETE to platform_audit_logs)
platformRouter.use((req: any, res: Response, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const originalJson = res.json.bind(res);
    res.json = function (body: any) {
      try {
        const user = req.user || {};
        const actorId = user.id || 'system';
        const actorName = user.name || user.email || 'Platform Admin';
        const actorRole = user.role || 'Platform Admin';
        const orgId = user.tenantId || req.tenantId || 'platform';
        const action = `${req.method} ${req.baseUrl || ''}${req.path || ''}`;
        const resource = (req.path || '').split('/').filter(Boolean)[0] || 'platform';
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
platformRouter.use((req: any, res, next) => {
  req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId || (req.headers['x-tenant-id'] as string) || 'tenant-acme';
  req.department = req.authorizationContext?.department || req.user?.department;
  next();
});

// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
let platformEventSeq = 0;

platformRouter.get('/events', (req: any, res: any) => {
  const tenantId = req.tenantId;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  ObservabilityService.recordSseConnection(1);
  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tenantId, seq: platformEventSeq, timestamp: new Date().toISOString() })}\n\n`);

  const eventHandler = (event: any) => {
    try {
      const seq = ++platformEventSeq;
      const payload = {
        ...event,
        seq,
        id: event?.id || `plt-evt-${seq}-${Date.now()}`,
        timestamp: event?.timestamp || new Date().toISOString(),
      };
      res.write(`id: ${seq}\ndata: ${JSON.stringify(payload)}\n\n`);
    } catch (_) {}
  };

  platformEventEmitter.on('platform_event', eventHandler);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch (_) {}
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    platformEventEmitter.off('platform_event', eventHandler);
    ObservabilityService.recordSseConnection(-1);
  });
});

// ==============================================================================
// 1. Dashboard Overview
// ==============================================================================
platformRouter.get(['/', '/dashboard/overview', '/dashboard', '/overview'], async (req: Request, res: Response) => {
  try {
    const data = await PlatformService.getDashboardOverview();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 2. Organization Management
// ==============================================================================
platformRouter.get(['/organizations', '/tenants'], async (req: Request, res: Response) => {
  try {
    const { search, status, tier } = req.query;
    const result = await PlatformService.getOrganizations({
      search: search as string,
      status: status as string,
      tier: tier as string,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/organizations', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const result = await PlatformService.createOrganization(req.body, actor);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/organizations/:id/status', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { status } = req.body;
    const normalizedStatus = (status || 'ACTIVE').toUpperCase();
    if (!['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(normalizedStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status parameter.' });
    }
    const orgId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await PlatformService.updateOrganizationStatus(orgId, normalizedStatus, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/organizations/:id', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const orgId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await PlatformService.updateOrganization(orgId, req.body || {}, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 3. User & Access Management
// ==============================================================================
platformRouter.get('/users', async (req: Request, res: Response) => {
  try {
    const { search, role, status, organizationId } = req.query;
    const result = await PlatformService.getUsers({
      search: search as string,
      role: role as string,
      status: status as string,
      organizationId: organizationId as string,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/users/:id/status', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { status } = req.body;
    const normalizedStatus = status ? (status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()) : 'Active';
    if (!['Active', 'Locked', 'Suspended'].includes(normalizedStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid user status.' });
    }
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await PlatformService.updateUserStatus(userId, normalizedStatus, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/users/:id/block', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await PlatformService.updateUserStatus(userId, 'Suspended', actor);
    res.json({
      success: true,
      userId,
      status: 'BLOCKED',
      message: `User ${userId} blocked by Platform Admin. Real-time SSE connection severed and API requests revoked.`
    });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/users/:id/unblock', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const userId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'A valid justification reason (minimum 3 characters) is required to unblock a user.',
      });
    }
    await PlatformService.updateUserStatus(userId, 'Active', actor, reason);
    res.json({
      success: true,
      userId,
      status: 'ACTIVE',
      reason,
      message: `User ${userId} unblocked by ${actor.name || 'Platform Admin'}. Reason: ${reason}`
    });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 4. Security Center
// ==============================================================================
platformRouter.get(['/security', '/security/events'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getSecurityEvents();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/security/event', async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.logSecurityEvent(req.body);
    res.status(201).json({ success: true, event: result });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 5. Audit Trail
// ==============================================================================
platformRouter.get(['/audit', '/audit-logs'], async (req: Request, res: Response) => {
  try {
    const { search, action, limit } = req.query;
    const result = await PlatformService.getAuditLogs({
      search: search as string,
      action: action as string,
      limit: limit ? parseInt(limit as string) : 50,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 6. Global Configuration
// ==============================================================================
platformRouter.get(['/configuration', '/configurations'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getConfiguration();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch(['/configuration', '/configurations', '/configuration/:key'], async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const rawKey = req.params.key || req.body.key || (req.body.name ? String(req.body.name).toLowerCase().replace(/\s+/g, '_') : 'system_config');
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    const value = req.body.value !== undefined ? req.body.value : (req.body.status || req.body.description || true);
    const result = await PlatformService.updateConfiguration(key, value, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 7. System Monitoring & Health
// ==============================================================================
platformRouter.get('/monitoring', async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getMonitoringTelemetry();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 8. Cross-Tenant CRM Summary
// ==============================================================================
platformRouter.get(['/crm', '/crm/summary', '/crm-summary'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getCRMPlatformSummary();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ==============================================================================
// 10. Application Functionality (Module Toggles)
// ==============================================================================
platformRouter.get('/application-functionality', async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getApplicationFunctionality();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/application-functionality/:id', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { status } = req.body;
    const modId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await PlatformService.updateModuleFunctionality(modId, status, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 11. Application Creator (App / Module Builder)
// ==============================================================================
platformRouter.get(['/application-creator', '/applications'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getCustomApplications();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post(['/application-creator/module', '/applications/:id/modules', '/applications/:appId/modules'], async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const rawAppId = req.params.appId || req.params.id || req.body.appId;
    const appId = Array.isArray(rawAppId) ? rawAppId[0] : rawAppId;
    const moduleData = req.body.moduleData || req.body;
    const result = await PlatformService.createCustomModule(appId, moduleData, actor);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.post(['/applications/:id/deploy', '/applications/:appId/deploy', '/application-creator/:id/deploy', '/application-creator/:appId/deploy'], async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const rawAppId = req.params.appId || req.params.id || req.body.appId;
    const appId = Array.isArray(rawAppId) ? rawAppId[0] : rawAppId;
    const environment = req.body.environment || 'PRODUCTION';
    const result = await PlatformService.deployCustomApplication(appId, environment, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 12. Tickets Raised (Platform Support & SLAs)
// ==============================================================================
platformRouter.get(['/tickets', '/support/tickets'], async (req: Request, res: Response) => {
  try {
    const { status, priority, search } = req.query;
    const result = await PlatformService.getPlatformTickets({
      status: status as string,
      priority: priority as string,
      search: search as string,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch(['/tickets/:id', '/support/tickets/:id'], async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const rawTicketId = req.params.id;
    const ticketId = Array.isArray(rawTicketId) ? rawTicketId[0] : rawTicketId;
    const result = await PlatformService.updatePlatformTicket(ticketId, req.body, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 13. Permissions Matrix (RBAC / ABAC)
// ==============================================================================
platformRouter.get(['/permissions', '/permissions/roles', '/roles'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getPermissionsMatrix();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/permissions', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { role, module, actions } = req.body;
    const result = await PlatformService.updatePermissionsMatrix(role, module, actions, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/permissions/save-role', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { role, matrix } = req.body;
    if (!role || !matrix) {
      return res.status(400).json({ success: false, message: 'Role and matrix are required.' });
    }
    const result = await PlatformService.saveRolePermissions(role, matrix, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/permissions/reset-role', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const { role } = req.body;
    if (!role) {
      return res.status(400).json({ success: false, message: 'Role is required.' });
    }
    const result = await PlatformService.resetRolePermissionsToDefault(role, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 14. Backend Connection & Telemetry
// ==============================================================================
platformRouter.get(['/backend/health', '/health/connection', '/backend/connection', '/database/diagnostics', '/backend/diagnostics'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getBackendConnectionHealth();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post(['/health/test-db', '/backend/test-db'], async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const result = await PlatformService.testDatabaseConnection(actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 15. AI Connection & Status
// ==============================================================================
platformRouter.get(['/ai/status', '/ai/config', '/ai/configuration'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getAIConnectionStatus();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/ai/sync', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const result = await PlatformService.syncAIModels(actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.patch('/ai/config', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const result = await PlatformService.updateAIConfig(req.body, actor);
    res.json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 16. Real-Time Telemetry
// ==============================================================================
platformRouter.get(['/realtime', '/telemetry/realtime', '/telemetry', '/realtime/metrics'], async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getRealtimeTelemetry();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 17. Application Health System
// ==============================================================================
platformRouter.get('/health', async (req: Request, res: Response) => {
  try {
    const result = await PlatformService.getFullHealthSystem();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 18. Reports & Analytics
// ==============================================================================
platformRouter.get('/reports', async (req: Request, res: Response) => {
  try {
    const { period } = req.query;
    const result = await PlatformService.getPlatformReports(period as string);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/reports/generate', async (req: Request, res: Response) => {
  try {
    const actor = (req as any).user || { id: 'u-1', name: 'Platform Admin', role: 'Platform Admin' };
    const result = await PlatformService.generatePlatformReport(req.body, actor);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ==============================================================================
// 19. Email Configuration & Testing
// ==============================================================================
import { EmailService } from '../providers/email/EmailService.js';

platformRouter.get('/email/status', async (req: Request, res: Response) => {
  try {
    const status = await EmailService.getProviderStatus();
    res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/email/test-connection', async (req: Request, res: Response) => {
  try {
    const result = await EmailService.verifyConnection();
    res.json({ success: result, message: result ? 'Connection verified successfully.' : 'Failed to connect to email provider.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/email/send-test', async (req: Request, res: Response) => {
  try {
    const { to } = req.body;
    if (!to) return res.status(400).json({ success: false, message: 'Recipient email is required.' });
    
    const result = await EmailService.send({
      to,
      subject: 'TENANTHRX CRM - Test Email',
      textBody: 'This is a test email sent from the TENANTHRX CRM Platform Administration console.'
    });
    
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==============================================================================
// 20. Omnichannel Configuration & Testing
// ==============================================================================
import { OmnichannelService } from '../providers/omnichannel/OmnichannelService.js';

platformRouter.get('/omnichannel/status', async (req: Request, res: Response) => {
  try {
    const whatsapp = await OmnichannelService.checkWhatsAppHealth();
    const sms = await OmnichannelService.checkSmsHealth();
    res.json({ success: true, whatsapp, sms });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/omnichannel/test-connection', async (req: Request, res: Response) => {
  try {
    const { channel } = req.body;
    if (channel === 'whatsapp') {
      const result = await OmnichannelService.checkWhatsAppHealth();
      res.json({ success: result.status === 'HEALTHY', message: result.message });
    } else if (channel === 'sms') {
      const result = await OmnichannelService.checkSmsHealth();
      res.json({ success: result.status === 'HEALTHY', message: result.message });
    } else {
      res.status(400).json({ success: false, message: 'Invalid channel specified.' });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

platformRouter.post('/omnichannel/send-test', async (req: Request, res: Response) => {
  try {
    const { to, channel, message, template } = req.body;
    if (!to || !channel) return res.status(400).json({ success: false, message: 'Recipient and channel are required.' });
    
    const result = await OmnichannelService.sendMessage({
      to,
      channel,
      message,
      template,
      tenantId: (req as any).tenantId
    });
    
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
