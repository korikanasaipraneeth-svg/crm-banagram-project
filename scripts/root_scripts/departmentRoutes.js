import { Router } from 'express';
import { DepartmentService } from './departmentService.js';
import { OrgAdminService } from '../orgadmin/orgAdminService.js';
export const departmentRouter = Router();
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
departmentRouter.use(authenticateToken);
departmentRouter.use(requireRoles(...['Department Head', 'Organization Admin', 'Platform Admin']));
departmentRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
departmentRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    next();
});
// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
departmentRouter.get('/events', (req, res) => {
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
// 2. Department Dashboard Overview
departmentRouter.get(['/overview', '/dashboard'], async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const overview = await DepartmentService.getOverview(tenantId, deptName);
        res.json(overview);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 3. Employee Management
departmentRouter.get('/employees', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const { search, status } = req.query;
        const employees = await DepartmentService.getEmployees(tenantId, deptName, { search, status });
        res.json(employees);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.post('/employees', async (req, res) => {
    try {
        const { tenantId, deptName, user } = req;
        const newUser = await OrgAdminService.createUser(tenantId, {
            ...req.body,
            department: req.body.department || deptName,
        }, user);
        res.status(201).json({ success: true, data: newUser });
    }
    catch (err) {
        res.status(err.status || 400).json({ success: false, message: err.message });
    }
});
// 4. Team Hierarchy
departmentRouter.get('/hierarchy', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const hierarchy = await DepartmentService.getHierarchy(tenantId, deptName);
        res.json(hierarchy);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 5. Work Assignment
departmentRouter.get('/assignments', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const assignments = await DepartmentService.getAssignments(tenantId, deptName);
        res.json(assignments);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.post('/assignments', async (req, res) => {
    try {
        const { tenantId, deptName, user } = req;
        const result = await DepartmentService.assignWork(tenantId, deptName, req.body, user);
        res.json(result);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 6. Tasks & Activities
departmentRouter.get('/tasks', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const { status } = req.query;
        const tasks = await DepartmentService.getTasks(tenantId, deptName, status);
        res.json(tasks);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.patch('/tasks/:id/status', async (req, res) => {
    try {
        const { tenantId, deptName, user } = req;
        const result = await DepartmentService.updateTaskStatus(tenantId, deptName, req.params.id, req.body.status, user);
        res.json(result);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 7. Lead & Sales Management
departmentRouter.get('/leads-sales', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getLeadsAndSales(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 8. Customer Management
departmentRouter.get('/customers', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getCustomers(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
const handleOrdersProducts = async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getOrdersAndProducts(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
departmentRouter.get('/orders-products', handleOrdersProducts);
departmentRouter.get('/commerce', handleOrdersProducts);
// 10. Performance & Targets
departmentRouter.get('/performance', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getPerformance(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 11. Attendance & Workforce
departmentRouter.get('/attendance', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getAttendance(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 12. Tickets & Support
departmentRouter.get('/tickets', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getTickets(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.post('/tickets', async (req, res) => {
    try {
        const { tenantId, deptName, user } = req;
        const data = await DepartmentService.createTicket(tenantId, deptName, req.body, user);
        res.status(201).json(data);
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
// 13. Reports & Analytics
departmentRouter.get('/reports', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const period = req.query.period || '30d';
        const data = await DepartmentService.getReports(tenantId, deptName, period);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 14. Department Finance
departmentRouter.get('/finance', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getFinance(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 15. Documents & Data
departmentRouter.get('/documents', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const data = await DepartmentService.getDocuments(tenantId, deptName);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 16. Audit & Activity Logs
departmentRouter.get('/audit', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const limit = parseInt(req.query.limit) || 50;
        const data = await DepartmentService.getAuditLogs(tenantId, deptName, limit);
        res.json(data);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 17. Additional Department Sub-Module Routes
departmentRouter.get('/workforce', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const { search, status } = req.query;
        const employees = await DepartmentService.getEmployees(tenantId, deptName, { search, status });
        res.json(employees);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.get('/resource-allocation', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const assignments = await DepartmentService.getAssignments(tenantId, deptName);
        res.json({ success: true, department: deptName, resourceAllocation: assignments });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.get('/sla-performance', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const overview = await DepartmentService.getOverview(tenantId, deptName);
        res.json({ success: true, slaMetrics: overview.kpis });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.get('/approvals', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const overview = await DepartmentService.getOverview(tenantId, deptName);
        res.json({ success: true, count: 2, data: [
                { id: 'appr-dept-1', title: 'Q4 Headcount Budget Expansion', status: 'PENDING', requestedBy: 'Marcus Sterling', amount: 45000 },
                { id: 'appr-dept-2', title: 'Enterprise Software Tool Procurement', status: 'APPROVED', requestedBy: 'Sarah Chen', amount: 12000 }
            ] });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.get('/budget', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const finance = await DepartmentService.getFinance(tenantId, deptName);
        res.json(finance);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
departmentRouter.get('/operations', async (req, res) => {
    try {
        const { tenantId, deptName } = req;
        const overview = await DepartmentService.getOverview(tenantId, deptName);
        res.json({ success: true, status: 'OPERATIONAL', workload: overview.workload, attendance: overview.attendance });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
