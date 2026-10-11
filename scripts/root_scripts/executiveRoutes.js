import { Router } from 'express';
import { ExecutiveService } from './executiveService.js';
export const executiveRouter = Router();
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
executiveRouter.use(authenticateToken);
executiveRouter.use(requireRoles('Sales Executive', 'Sales Representative', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin'));
executiveRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
executiveRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    next();
});
/**
 * 1. My Sales Overview
 */
executiveRouter.get(['/overview', '/dashboard'], async (req, res) => {
    try {
        const user = req.user;
        const overview = await ExecutiveService.getOverview(user.id, user.tenantId);
        res.json({ success: true, data: overview });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 2. My Leads
 */
executiveRouter.get(['/leads', '/my-leads'], async (req, res) => {
    try {
        const user = req.user;
        const leads = await ExecutiveService.getLeads(user.id, user.tenantId);
        res.json({ success: true, data: leads });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.post('/leads', async (req, res) => {
    try {
        const user = req.user;
        const lead = await ExecutiveService.createLead(req.body, user.id, user.tenantId);
        res.status(201).json({ success: true, data: lead });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
executiveRouter.patch('/leads/:id', async (req, res) => {
    try {
        const user = req.user;
        const lead = await ExecutiveService.updateLead(req.params.id, req.body, user.id, user.tenantId);
        res.json({ success: true, data: lead });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
executiveRouter.post('/leads/:id/convert', async (req, res) => {
    try {
        const user = req.user;
        const result = await ExecutiveService.convertLead(req.params.id, req.body, user.id, user.tenantId);
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 3. My Opportunities & Deals
 */
executiveRouter.get(['/opportunities', '/deals', '/my-deals'], async (req, res) => {
    try {
        const user = req.user;
        const opps = await ExecutiveService.getOpportunities(user.id, user.tenantId);
        res.json({ success: true, data: opps });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.get('/deals', async (req, res) => {
    try {
        const user = req.user;
        const deals = await ExecutiveService.getDeals(user.id, user.tenantId);
        res.json({ success: true, data: deals });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.patch('/deals/:id/stage', async (req, res) => {
    try {
        const user = req.user;
        const deal = await ExecutiveService.updateDealStage(req.params.id, req.body.stage, user.id, user.tenantId);
        res.json({ success: true, data: deal });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 4. My Customers & Customer 360
 */
executiveRouter.get('/customers', async (req, res) => {
    try {
        const user = req.user;
        const customers = await ExecutiveService.getCustomers(user.id, user.tenantId);
        res.json({ success: true, data: customers });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.get('/customers/:id/360', async (req, res) => {
    try {
        const user = req.user;
        const c360 = await ExecutiveService.getCustomer360(req.params.id, user.id, user.tenantId);
        res.json({ success: true, data: c360 });
    }
    catch (error) {
        res.status(404).json({ success: false, message: error.message });
    }
});
/**
 * 5. My Follow-ups & Tasks
 */
executiveRouter.get('/tasks', async (req, res) => {
    try {
        const user = req.user;
        const tasks = await ExecutiveService.getTasks(user.id, user.tenantId);
        res.json({ success: true, data: tasks });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.post('/tasks', async (req, res) => {
    try {
        const user = req.user;
        const task = await ExecutiveService.createTask(req.body, user.id, user.tenantId);
        res.status(201).json({ success: true, data: task });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
executiveRouter.patch('/tasks/:id/status', async (req, res) => {
    try {
        const user = req.user;
        const task = await ExecutiveService.updateTaskStatus(req.params.id, req.body.status, user.id, user.tenantId);
        res.json({ success: true, data: task });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 6. Tickets & Support
 */
executiveRouter.get('/tickets', async (req, res) => {
    try {
        const user = req.user;
        const tickets = await ExecutiveService.getTickets(user.id, user.tenantId);
        res.json({ success: true, data: tickets });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 7. Reports
 */
executiveRouter.get('/reports', async (req, res) => {
    try {
        const user = req.user;
        const reports = await ExecutiveService.getReports(user.id, user.tenantId);
        res.json({ success: true, data: reports });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 8. AI Assistant
 */
executiveRouter.post('/ai/query', async (req, res) => {
    try {
        const user = req.user;
        const { prompt } = req.body;
        const answer = await ExecutiveService.queryAIAssistant(prompt || '', user.id, user.tenantId);
        res.json({ success: true, data: answer });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 9. Notifications
 */
executiveRouter.get('/notifications', async (req, res) => {
    try {
        const user = req.user;
        const notifs = await ExecutiveService.getNotifications(user.id, user.tenantId);
        res.json({ success: true, data: notifs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.patch('/notifications/:id/read', async (req, res) => {
    try {
        const notif = await ExecutiveService.markNotificationRead(req.params.id);
        res.json({ success: true, data: notif });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 10. My Calendar & Schedule
 */
executiveRouter.get('/calendar', async (req, res) => {
    try {
        const user = req.user;
        const events = await ExecutiveService.getCalendar(user.id, user.tenantId);
        res.json({ success: true, data: events });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 11. My Sales Pipeline
 */
executiveRouter.get('/pipeline', async (req, res) => {
    try {
        const user = req.user;
        const pipeline = await ExecutiveService.getPipeline(user.id, user.tenantId);
        res.json({ success: true, data: pipeline });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 12. Contact Management
 */
executiveRouter.get('/contacts', async (req, res) => {
    try {
        const user = req.user;
        const contacts = await ExecutiveService.getContacts(user.id, user.tenantId);
        res.json({ success: true, data: contacts });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 13. Quotation / Proposal
 */
executiveRouter.get('/quotations', async (req, res) => {
    try {
        const user = req.user;
        const quotations = await ExecutiveService.getQuotations(user.id, user.tenantId);
        res.json({ success: true, data: quotations });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.post('/quotations', async (req, res) => {
    try {
        const user = req.user;
        const quotation = await ExecutiveService.createQuotation(req.body, user.id, user.tenantId);
        res.status(201).json({ success: true, data: quotation });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 14. Sales Activities
 */
executiveRouter.get('/activities', async (req, res) => {
    try {
        const user = req.user;
        const activities = await ExecutiveService.getActivities(user.id, user.tenantId);
        res.json({ success: true, data: activities });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
executiveRouter.post('/activities', async (req, res) => {
    try {
        const user = req.user;
        const activity = await ExecutiveService.logActivity(req.body, user.id, user.tenantId);
        res.status(201).json({ success: true, data: activity });
    }
    catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});
/**
 * 15. Communication
 */
executiveRouter.get('/communications', async (req, res) => {
    try {
        const user = req.user;
        const comms = await ExecutiveService.getCommunications(user.id, user.tenantId);
        res.json({ success: true, data: comms });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 16. Documents & Attachments
 */
executiveRouter.get('/documents', async (req, res) => {
    try {
        const user = req.user;
        const docs = await ExecutiveService.getDocuments(user.id, user.tenantId);
        res.json({ success: true, data: docs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 17. My Performance & Analytics
 */
executiveRouter.get('/performance', async (req, res) => {
    try {
        const user = req.user;
        const perf = await ExecutiveService.getPerformance(user.id, user.tenantId);
        res.json({ success: true, data: perf });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 18. Activity History
 */
executiveRouter.get('/history', async (req, res) => {
    try {
        const user = req.user;
        const history = await ExecutiveService.getActivityHistory(user.id, user.tenantId);
        res.json({ success: true, data: history });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 19. Profile & Availability
 */
executiveRouter.get('/profile', async (req, res) => {
    try {
        const user = req.user;
        const profile = await ExecutiveService.getProfile(user.id);
        res.json({ success: true, data: profile });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
/**
 * 20. Permission Access
 */
executiveRouter.get('/permissions', async (req, res) => {
    try {
        const user = req.user;
        const perms = await ExecutiveService.getPermissions(user.id);
        res.json({ success: true, data: perms });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
