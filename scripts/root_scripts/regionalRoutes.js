import { Router } from 'express';
import { RegionalService } from './regionalService.js';
export const regionalRouter = Router();
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
regionalRouter.use(authenticateToken);
regionalRouter.use(requireRoles(...['Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']));
regionalRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
regionalRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    req.regionName = req.authorizationContext?.region || req.user?.region || 'North America';
    next();
});
// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
regionalRouter.get('/events', (req, res) => {
    const tenantId = req.tenantId;
    const department = req.department;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\n\n`);
    const heartbeat = setInterval(() => {
        try {
            res.write(': heartbeat\n\n');
        }
        catch (_) { }
    }, 25000);
    req.on('close', () => clearInterval(heartbeat));
});
// 2. Regional Overview
regionalRouter.get(['/overview', '/dashboard'], async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getOverview(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 3. Sales & Customers Workspace
regionalRouter.get('/sales-customers', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getSalesAndCustomers(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 4. Branches & Territories
regionalRouter.get('/branches', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getBranches(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/branches', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.createBranch(tenantId, regionName, req.body, user);
        res.status(201).json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
regionalRouter.get('/territories', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getTerritories(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 5. Regional Targets & Planning
regionalRouter.get('/targets', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getTargets(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/targets', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.createTarget(tenantId, regionName, req.body, user);
        res.status(201).json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
regionalRouter.patch('/targets/:id', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.updateTarget(tenantId, regionName, req.params.id, req.body, user);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 6. Teams & Performance
regionalRouter.get('/teams-performance', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getTeamsAndPerformance(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 7. Resource & Workforce Management
regionalRouter.get('/workforce', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getWorkforce(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/workforce/reassign', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.reassignWorkforce(tenantId, regionName, req.body, user);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 8. Tickets & Support
regionalRouter.get('/tickets', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getTickets(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/tickets/:id/escalate', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.escalateTicket(tenantId, regionName, req.params.id, req.body.reason || 'Regional Manager Escalation', user);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 9. Approvals & Escalations
regionalRouter.get('/approvals', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getApprovals(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/approvals/:id/action', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.actionApproval(tenantId, regionName, req.params.id, req.body.action, req.body.decisionNote || '', user);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 10. Regional Operations
regionalRouter.get('/operations', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getOperations(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 11. Customer & Market Intelligence
regionalRouter.get('/customer-intelligence', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getCustomerIntelligence(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 12. Reports & Analytics
regionalRouter.get('/reports', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const period = req.query.period || '30d';
        const data = await RegionalService.getReports(tenantId, regionName, period);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 13. AI Insights
regionalRouter.get('/ai-insights', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getAIInsights(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 14. Notifications Center
regionalRouter.get('/notifications', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getNotifications(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.patch('/notifications/:id/read', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.markNotificationRead(tenantId, regionName, req.params.id);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
regionalRouter.post('/notifications/read-all', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.markAllNotificationsRead(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 15. Activity & Audit Logs
regionalRouter.get('/audit', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const limit = parseInt(req.query.limit) || 50;
        const data = await RegionalService.getAuditLogs(tenantId, regionName, limit);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 16. Regional Administration
regionalRouter.get('/administration', async (req, res) => {
    try {
        const { tenantId, regionName } = req;
        const data = await RegionalService.getAdministration(tenantId, regionName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
regionalRouter.patch('/administration/config', async (req, res) => {
    try {
        const { tenantId, regionName, user } = req;
        const data = await RegionalService.updateRegionalConfig(tenantId, regionName, req.body, user);
        res.json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
