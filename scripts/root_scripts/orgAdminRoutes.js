import { Router } from 'express';
import { OrgAdminService } from './orgAdminService.js';
export const orgAdminRouter = Router();
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
orgAdminRouter.use(authenticateToken);
orgAdminRouter.use(requireRoles(...['Organization Admin', 'Platform Admin']));
orgAdminRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
orgAdminRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    next();
});
// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
orgAdminRouter.get('/events', (req, res) => {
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
// ==============================================================================
// 2. Dashboard Overview Aggregator
// ==============================================================================
orgAdminRouter.get('/dashboard/overview', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const overview = await OrgAdminService.getDashboardOverview(tenantId);
        res.json(overview);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.get('/dashboard', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const overview = await OrgAdminService.getDashboardOverview(tenantId);
        res.json(overview);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 3. Organization Profile Management
// ==============================================================================
orgAdminRouter.get('/profile', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const profile = await OrgAdminService.getOrganizationProfile(tenantId);
        res.json({ success: true, data: profile });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/profile', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateOrganizationProfile(tenantId, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 4. User Directory & Management (Scoped to tenantId)
// ==============================================================================
orgAdminRouter.get('/users', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const { search, role, status } = req.query;
        const users = await OrgAdminService.getUsers(tenantId, {
            search: search,
            role: role,
            status: status,
        });
        res.json({ success: true, count: users.length, data: users });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/users', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const newUser = await OrgAdminService.createUser(tenantId, req.body, actor);
        res.status(201).json({ success: true, data: newUser });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/users/:id', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateUser(tenantId, req.params.id, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/users/:id/lock', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateUser(tenantId, req.params.id, { status: 'Locked' }, actor);
        res.json({ success: true, message: 'User locked.', data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/users/:id/unlock', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateUser(tenantId, req.params.id, { status: 'Active' }, actor);
        res.json({ success: true, message: 'User unlocked and activated.', data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 5. Department Management
// ==============================================================================
orgAdminRouter.get('/departments', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const depts = await OrgAdminService.getDepartments(tenantId);
        res.json({ success: true, count: depts.length, data: depts });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/departments', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const created = await OrgAdminService.createDepartment(tenantId, req.body, actor);
        res.status(201).json({ success: true, data: created });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/departments/:id', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateDepartment(tenantId, req.params.id, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.delete('/departments/:id', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const result = await OrgAdminService.deleteDepartment(tenantId, req.params.id, actor);
        res.json(result);
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 6. Roles & Permissions (RBAC/ABAC Matrix)
// ==============================================================================
orgAdminRouter.get('/roles', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const matrix = await OrgAdminService.getRolesAndPermissions(tenantId);
        res.json({ success: true, data: matrix });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/roles/:roleName', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateRolePermissions(tenantId, req.params.roleName, req.body.permissions, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 7. CRM & Pipeline Configuration
// ==============================================================================
orgAdminRouter.get('/crm-config', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const config = await OrgAdminService.getCRMConfiguration(tenantId);
        res.json({ success: true, data: config });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/crm-config', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateCRMConfiguration(tenantId, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 8. Sales & Analytics Scoped Data
// ==============================================================================
orgAdminRouter.get('/sales-analytics', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const metrics = await OrgAdminService.getSalesMetrics(tenantId);
        res.json({ success: true, data: metrics });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 9. Security & Access
// ==============================================================================
orgAdminRouter.get('/security', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const sec = await OrgAdminService.getSecurityOverview(tenantId);
        res.json({ success: true, data: sec });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/security/policy', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateSecurityPolicy(tenantId, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 10. Audit Logs
// ==============================================================================
orgAdminRouter.get('/audit', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const { action, search, limit } = req.query;
        const logs = await OrgAdminService.getAuditLogs(tenantId, {
            action: action,
            search: search,
            limit: limit ? Number(limit) : undefined,
        });
        res.json({ success: true, count: logs.length, data: logs });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 11. Integrations
// ==============================================================================
orgAdminRouter.get('/integrations', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const list = await OrgAdminService.getIntegrations(tenantId);
        res.json({ success: true, count: list.length, data: list });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/integrations/:key', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.updateIntegration(tenantId, req.params.key, req.body, actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 12. Workflow & Automation Management
// ==============================================================================
orgAdminRouter.get('/workflows', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const list = await OrgAdminService.getWorkflows(tenantId);
        res.json({ success: true, count: list.length, data: list });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/workflows/:id/toggle', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const updated = await OrgAdminService.toggleWorkflow(tenantId, req.params.id, Boolean(req.body.isActive), actor);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/workflows', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const created = await OrgAdminService.createWorkflow(tenantId, req.body, actor);
        res.status(201).json({ success: true, data: created });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 13. Data Governance & Hygiene
// ==============================================================================
orgAdminRouter.get('/governance', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const gov = await OrgAdminService.getDataGovernance(tenantId);
        res.json({ success: true, data: gov });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/governance/deduplicate', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const result = await OrgAdminService.runDeduplication(tenantId, actor);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 14 & 15. Support & Administrative Escalation Tickets
// ==============================================================================
orgAdminRouter.get('/support', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const support = await OrgAdminService.getSupportOverview(tenantId);
        res.json({ success: true, data: support });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.post('/support/tickets', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const created = await OrgAdminService.createSupportTicket(tenantId, req.body, actor);
        res.status(201).json({ success: true, data: created });
    }
    catch (err) {
        res.status(err.status || 500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 16. Workforce & Employee 360°
// ==============================================================================
orgAdminRouter.get('/workforce', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getWorkforceOverview(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 17. Customers & 360° Management
// ==============================================================================
orgAdminRouter.get('/customers', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const { search, status } = req.query;
        const result = await OrgAdminService.getCustomers(tenantId, {
            search: search,
            status: status,
        });
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/customers/:id/status', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const { status } = req.body;
        const custId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await OrgAdminService.updateCustomerStatus(tenantId, custId, status, actor);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 18. Leads & Sales Pipeline
// ==============================================================================
orgAdminRouter.get('/leads-sales', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getLeadsAndSales(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 19. Tasks & Workflows
// ==============================================================================
orgAdminRouter.get('/tasks', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getTasksAndWorkflows(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
orgAdminRouter.patch('/tasks/:id/status', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const actor = req.user;
        const { status } = req.body;
        const taskId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await OrgAdminService.updateTaskStatus(tenantId, taskId, status, actor);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 20. Products & Categories
// ==============================================================================
orgAdminRouter.get('/products', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getProductsAndCategories(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 21. Orders & Purchases
// ==============================================================================
orgAdminRouter.get('/orders', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getOrdersAndPurchases(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 22. Billing & Finance
// ==============================================================================
orgAdminRouter.get('/finance', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getBillingAndFinance(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 23. Profit & Commission
// ==============================================================================
orgAdminRouter.get('/profit-commission', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getProfitAndCommission(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 24. Reports & Analytics Scoped
// ==============================================================================
orgAdminRouter.get('/reports', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const { period, startDate, endDate } = req.query;
        const result = await OrgAdminService.getOrgReports(tenantId, period, startDate, endDate);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 25. Real-Time Activity Scoped
// ==============================================================================
orgAdminRouter.get('/realtime', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getOrgRealtimeActivity(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 26. Data & Documents
// ==============================================================================
orgAdminRouter.get('/documents', async (req, res) => {
    try {
        const tenantId = req.tenantId;
        const result = await OrgAdminService.getOrgDocuments(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
