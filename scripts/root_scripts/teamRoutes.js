import { Router } from 'express';
import { TeamService } from './teamService.js';
export const teamRouter = Router();
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
teamRouter.use(authenticateToken);
teamRouter.use(requireRoles(...['Sales Executive', 'Business Development Executive', 'BDE', 'Team Lead', 'Team Manager', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']));
teamRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
teamRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    next();
});
// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
teamRouter.get('/events', (req, res) => {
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
// 1. Team Overview & Members
// ==============================================================================
teamRouter.get(['/overview', '/dashboard'], async (req, res) => {
    try {
        const { tenantId, teamName } = req.user;
        const overview = await TeamService.getOverview(tenantId, teamName);
        res.json({ success: true, data: overview });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.get(['/members', '/members-workload'], async (req, res) => {
    try {
        const { tenantId, teamName } = req.user;
        const overview = await TeamService.getOverview(tenantId, teamName);
        const members = overview.members || [];
        res.json({ success: true, count: members.length, data: members });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 2. Work & Tasks
// ==============================================================================
teamRouter.get('/tasks', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const { assigneeId, priority, status } = req.query;
        const tasks = await TeamService.getTasks(tenantId, {
            assigneeId: assigneeId,
            priority: priority,
            status: status,
        });
        res.json({ success: true, count: tasks.length, data: tasks });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/tasks', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const task = await TeamService.createTask(tenantId, req.body, name);
        res.status(201).json({ success: true, message: 'Task created successfully', data: task });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
const handleTaskStatusUpdate = async (req, res) => {
    try {
        const { name } = req.user;
        const { status } = req.body;
        const task = await TeamService.updateTaskStatus(req.params.id, status, name);
        res.json({ success: true, message: 'Task status updated', data: task });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
teamRouter.put('/tasks/:id/status', handleTaskStatusUpdate);
teamRouter.patch('/tasks/:id/status', handleTaskStatusUpdate);
const handleChecklistToggle = async (req, res) => {
    try {
        const { name } = req.user;
        const task = await TeamService.toggleChecklistItem(req.params.id, req.params.checkId, name);
        res.json({ success: true, message: 'Checklist item toggled', data: task });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
teamRouter.put('/tasks/:id/checklists/:checkId', handleChecklistToggle);
teamRouter.patch('/tasks/:id/checklists/:checkId', handleChecklistToggle);
// ==============================================================================
// 3. Leads & Opportunities
// ==============================================================================
teamRouter.get('/leads-opportunities', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getLeadsAndOpportunities(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/leads/:id/reassign', async (req, res) => {
    try {
        const { name } = req.user;
        const { targetRepId } = req.body;
        const lead = await TeamService.reassignLead(req.params.id, targetRepId, name);
        res.json({ success: true, message: 'Lead reassigned successfully', data: lead });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 4. Customers & Follow-ups
// ==============================================================================
teamRouter.get('/customers-followups', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getCustomersAndFollowups(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/followups', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const followup = await TeamService.scheduleFollowup(tenantId, req.body, name);
        res.status(201).json({ success: true, message: 'Follow-up scheduled successfully', data: followup });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
const handleFollowupComplete = async (req, res) => {
    try {
        const { name } = req.user;
        const { notes } = req.body;
        const followup = await TeamService.completeFollowup(req.params.id, notes, name);
        res.json({ success: true, message: 'Follow-up marked completed', data: followup });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
teamRouter.put('/followups/:id/complete', handleFollowupComplete);
teamRouter.patch('/followups/:id/complete', handleFollowupComplete);
// ==============================================================================
// 5. Tickets & Escalations
// ==============================================================================
teamRouter.get(['/tickets-escalations', '/tickets'], async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getTicketsAndEscalations(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/escalations', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const escalation = await TeamService.escalateToManager(tenantId, req.body, `${name} (Team Lead)`);
        res.status(201).json({ success: true, message: 'Escalation routed to Sales Manager David Kim', data: escalation });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 6. Performance & Targets
// ==============================================================================
teamRouter.get('/performance-targets', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getPerformanceAndTargets(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 7. Reports & Analytics
// ==============================================================================
teamRouter.get('/reports', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const timeRange = req.query.timeRange || 'today';
        const data = await TeamService.getReports(tenantId, timeRange);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 8. AI Insights
// ==============================================================================
teamRouter.get('/ai-insights', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getAIInsights(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 9. Notifications
// ==============================================================================
teamRouter.get('/notifications', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getNotifications(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
const handleNotificationRead = async (req, res) => {
    try {
        const notif = await TeamService.markNotificationRead(req.params.id);
        res.json({ success: true, data: notif });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
teamRouter.put('/notifications/:id/read', handleNotificationRead);
teamRouter.patch('/notifications/:id/read', handleNotificationRead);
teamRouter.delete('/notifications', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const result = await TeamService.clearAllNotifications(tenantId);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 10. Team Calendar
// ==============================================================================
teamRouter.get('/calendar', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const events = await TeamService.getCalendar(tenantId);
        res.json({ success: true, count: events.length, data: events });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/calendar', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const event = await TeamService.scheduleEvent(tenantId, req.body, name);
        res.status(201).json({ success: true, message: 'Event scheduled', data: event });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 11. Work Assignment & Distribution
// ==============================================================================
teamRouter.get('/work-distribution', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getWorkDistribution(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/work-distribution/rebalance', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const result = await TeamService.rebalanceWorkload(tenantId, name);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/work-distribution/auto-assign', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const { enabled } = req.body;
        const result = await TeamService.toggleAutoAssignment(tenantId, enabled, name);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 12. Approvals & Requests
// ==============================================================================
teamRouter.get('/approvals', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const approvals = await TeamService.getApprovals(tenantId);
        res.json({ success: true, count: approvals.length, data: approvals });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/approvals/:id/action', async (req, res) => {
    try {
        const { name } = req.user;
        const { decision, notes } = req.body;
        const approval = await TeamService.actionApproval(req.params.id, decision, notes, name);
        res.json({ success: true, message: `Approval request ${decision}`, data: approval });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 13. Team Communication
// ==============================================================================
teamRouter.get('/communication', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const data = await TeamService.getCommunication(tenantId);
        res.json({ success: true, data });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/communication/messages', async (req, res) => {
    try {
        const { tenantId, name, role, id } = req.user;
        const { content, isAnnouncement, pinned } = req.body;
        const message = await TeamService.postMessage(tenantId, {
            senderName: name,
            senderRole: role,
            senderId: id,
            content,
            isAnnouncement,
            pinned,
        });
        res.status(201).json({ success: true, message: 'Message sent', data: message });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 14. Team Activity & Audit
// ==============================================================================
teamRouter.get('/audit', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const logs = await TeamService.getActivityAudit(tenantId);
        res.json({ success: true, count: logs.length, data: logs });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ==============================================================================
// 15. Team Resources & Documents
// ==============================================================================
teamRouter.get('/documents', async (req, res) => {
    try {
        const { tenantId } = req.user;
        const docs = await TeamService.getDocuments(tenantId);
        res.json({ success: true, count: docs.length, data: docs });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
teamRouter.post('/documents', async (req, res) => {
    try {
        const { tenantId, name } = req.user;
        const doc = await TeamService.uploadDocument(tenantId, req.body, name);
        res.status(201).json({ success: true, message: 'Document uploaded', data: doc });
    }
    catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
