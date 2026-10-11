import { Router } from 'express';
import { CustomerService } from './customerService.js';
export const customerRouter = Router();
const getParam = (req, param) => req.params[param] || req.query[param];
import { authenticateToken, requireRoles, requireTenantIsolation } from '../security/authorizationPolicy.js';
// SECURE GLOBAL MIDDLEWARE PIPELINE
customerRouter.use(authenticateToken);
customerRouter.use(requireRoles(...['Sales Executive', 'Sales Representative', 'BDE', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin', 'Platform Admin']));
customerRouter.use(requireTenantIsolation);
// Attach legacy properties expected by services
customerRouter.use((req, res, next) => {
    req.tenantId = req.authorizationContext?.tenantId || req.user?.tenantId;
    req.department = req.authorizationContext?.department || req.user?.department;
    next();
});
// ==============================================================================
// 1. Real-Time SSE Stream (Secured)
// ==============================================================================
customerRouter.get('/events', (req, res) => {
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
// 1. Account Overview & Customer 360 Aggregate
// ==============================================================================
customerRouter.get(['/dashboard', '/overview', '/profile'], (req, res) => {
    try {
        const user = req.user;
        const accountId = user.customerId || 'cust-acme-1';
        const account = CustomerService.getAccountById(accountId, user.tenantId) || CustomerService.getAccounts(user.tenantId)[0];
        res.json({ success: true, data: account, profile: account, user });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts', (req, res) => {
    try {
        const user = req.user;
        const filterOwner = user.role === 'Sales Executive' && req.query.myOnly === 'true' ? user.id : undefined;
        // If user is a customer, only return their assigned account
        if ((user.role === 'Customer / Client' || user.role === 'Customer Account') && user.customerId) {
            const single = CustomerService.getAccountById(user.customerId, user.tenantId);
            return res.json({ success: true, count: single ? 1 : 0, accounts: single ? [single] : [] });
        }
        let accounts = CustomerService.getAccounts(user.tenantId, filterOwner);
        // Optional query filtering
        if (req.query.search) {
            const q = String(req.query.search).toLowerCase();
            accounts = accounts.filter(a => (a.name || '').toLowerCase().includes(q) || (a.industry || '').toLowerCase().includes(q) || (a.id || '').toLowerCase().includes(q));
        }
        if (req.query.tier) {
            accounts = accounts.filter(a => a.tier === req.query.tier);
        }
        if (req.query.status) {
            accounts = accounts.filter(a => a.status === req.query.status);
        }
        res.json({ success: true, count: accounts.length, accounts });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts', (req, res) => {
    try {
        const user = req.user;
        const account = CustomerService.createAccount(req.body, user);
        res.status(201).json({ success: true, account });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handleGetOverview = (req, res) => {
    try {
        const user = req.user;
        const accountId = getParam(req, 'id');
        // Strict ABAC customer verification
        if ((user.role === 'Customer / Client' || user.role === 'Customer Account') && user.customerId && user.customerId !== accountId) {
            return res.status(403).json({ success: false, message: 'Forbidden: Access restricted to assigned account.' });
        }
        const account = CustomerService.getAccountById(accountId, user.tenantId);
        if (!account)
            return res.status(404).json({ success: false, message: 'Account not found' });
        const health = CustomerService.calculateHealth(accountId, user.tenantId);
        const contacts = CustomerService.getContacts(accountId, user.tenantId);
        const products = CustomerService.getCustomerProducts(accountId, user.tenantId);
        const subscriptions = CustomerService.getSubscriptions(accountId, user.tenantId);
        const orders = CustomerService.getOrders(accountId, user.tenantId);
        const invoices = CustomerService.getInvoices(accountId, user.tenantId);
        const tickets = CustomerService.getTickets(accountId, user.tenantId);
        const activities = CustomerService.getActivities(accountId, user.tenantId);
        const aiInsights = CustomerService.getAIInsights(accountId, user.tenantId);
        const timeline = CustomerService.getTimeline(accountId, user.tenantId).slice(0, 10);
        const payload = {
            account,
            health,
            summary: {
                contactsCount: contacts.length,
                productsCount: products.length,
                subscriptionsCount: subscriptions.length,
                ordersCount: orders.length,
                invoicesCount: invoices.length,
                openTicketsCount: tickets.filter(t => t.status !== 'Closed' && t.status !== 'Resolved').length,
                pendingActivitiesCount: activities.filter(a => a.status === 'Pending').length,
                aiInsightsCount: aiInsights.length,
            },
            contacts: contacts.slice(0, 4),
            products,
            subscriptions,
            recentOrders: orders.slice(0, 3),
            recentInvoices: invoices.slice(0, 3),
            openTickets: tickets.slice(0, 3),
            pendingActivities: activities.slice(0, 3),
            aiInsights,
            timeline,
        };
        res.json({
            success: true,
            ...payload,
            overview: payload,
        });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.get('/accounts/:id', handleGetOverview);
customerRouter.get('/accounts/:id/overview', handleGetOverview);
customerRouter.put('/accounts/:id', (req, res) => {
    try {
        const user = req.user;
        const account = CustomerService.updateAccount(getParam(req, 'id'), req.body, user);
        if (!account)
            return res.status(404).json({ success: false, message: 'Account not found' });
        res.json({ success: true, account });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 2. Customer Details (General, Business, Legal, Tax, Location)
// ==============================================================================
customerRouter.get('/accounts/:id/details', (req, res) => {
    try {
        const user = req.user;
        const details = CustomerService.getCustomerDetails(getParam(req, 'id'), user.tenantId);
        if (!details)
            return res.status(404).json({ success: false, message: 'Account not found' });
        res.json({ success: true, details });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 3. Contacts
// ==============================================================================
customerRouter.get('/accounts/:id/contacts', (req, res) => {
    try {
        const user = req.user;
        const contacts = CustomerService.getContacts(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: contacts.length, contacts });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/contacts', (req, res) => {
    try {
        const user = req.user;
        const contact = CustomerService.createContact(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, contact });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.put('/accounts/:id/contacts/:contactId', (req, res) => {
    try {
        const user = req.user;
        const contact = CustomerService.updateContact(getParam(req, 'contactId'), req.body, user);
        if (!contact)
            return res.status(404).json({ success: false, message: 'Contact not found' });
        res.json({ success: true, contact });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.delete('/accounts/:id/contacts/:contactId', (req, res) => {
    try {
        const user = req.user;
        const success = CustomerService.deleteContact(getParam(req, 'contactId'), user);
        if (!success)
            return res.status(404).json({ success: false, message: 'Contact not found' });
        res.json({ success: true, message: 'Contact removed successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 4, 5, 6, 7. Products, Catalog, Pricing, Purchased Products
// ==============================================================================
customerRouter.get('/accounts/:id/products', (req, res) => {
    try {
        const user = req.user;
        const products = CustomerService.getCustomerProducts(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: products.length, products });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handleGetCatalog = (req, res) => {
    try {
        const catalog = CustomerService.getCatalog();
        res.json({ success: true, count: catalog.length, catalog });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.get('/catalog', handleGetCatalog);
customerRouter.get('/accounts/:id/catalog', handleGetCatalog);
customerRouter.get('/accounts/:id/pricing', (req, res) => {
    try {
        const user = req.user;
        const pricing = CustomerService.getPricingRules(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: pricing.length, pricing });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/pricing', (req, res) => {
    try {
        const user = req.user;
        const rule = CustomerService.addPricingRule(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, rule });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/purchased', (req, res) => {
    try {
        const user = req.user;
        const products = CustomerService.getCustomerProducts(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: products.length, purchasedProducts: products });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 8. Subscriptions
// ==============================================================================
customerRouter.get('/accounts/:id/subscriptions', (req, res) => {
    try {
        const user = req.user;
        const subscriptions = CustomerService.getSubscriptions(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: subscriptions.length, subscriptions });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/subscriptions', (req, res) => {
    try {
        const user = req.user;
        const subscription = CustomerService.createSubscription(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, subscription });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.patch('/accounts/:id/subscriptions/:subId/status', (req, res) => {
    try {
        const user = req.user;
        const subscription = CustomerService.updateSubscriptionStatus(getParam(req, 'subId'), req.body.status, user);
        if (!subscription)
            return res.status(404).json({ success: false, message: 'Subscription not found' });
        res.json({ success: true, subscription });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 9, 10, 11, 12, 13. Orders, Invoices, Payments, Contracts, Quotes
// ==============================================================================
customerRouter.get('/accounts/:id/orders', (req, res) => {
    try {
        const user = req.user;
        const orders = CustomerService.getOrders(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: orders.length, orders });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/orders', (req, res) => {
    try {
        const user = req.user;
        const order = CustomerService.createOrder(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, order });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/invoices', (req, res) => {
    try {
        const user = req.user;
        const invoices = CustomerService.getInvoices(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: invoices.length, invoices });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/invoices', (req, res) => {
    try {
        const user = req.user;
        const invoice = CustomerService.createInvoice(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, invoice });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handlePayInvoice = (req, res) => {
    try {
        const user = req.user;
        const invId = getParam(req, 'invoiceId');
        const accountId = req.params.id ? getParam(req, 'id') : '';
        const allInvoices = CustomerService.getInvoices(accountId, user.tenantId);
        const existingInv = allInvoices.find(i => i.id === invId) || CustomerService.getInvoices('', user.tenantId).find(i => i.id === invId);
        const amount = Number(req.body.amount) || (existingInv ? existingInv.balanceDue : 0);
        const paymentMethod = req.body.paymentMethod || req.body.method || 'Wire Transfer';
        const payment = CustomerService.payInvoice(invId, amount, paymentMethod, user);
        if (!payment)
            return res.status(404).json({ success: false, message: 'Invoice not found' });
        const updatedInv = CustomerService.getInvoices(accountId, user.tenantId).find(i => i.id === invId);
        res.json({ success: true, payment, invoice: updatedInv });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.post('/accounts/:id/invoices/:invoiceId/pay', handlePayInvoice);
customerRouter.post('/invoices/:invoiceId/pay', handlePayInvoice);
customerRouter.get('/accounts/:id/payments', (req, res) => {
    try {
        const user = req.user;
        const payments = CustomerService.getPayments(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: payments.length, payments });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/contracts', (req, res) => {
    try {
        const user = req.user;
        const contracts = CustomerService.getContracts(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: contracts.length, contracts });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/contracts', (req, res) => {
    try {
        const user = req.user;
        const contract = CustomerService.createContract(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, contract });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/quotes', (req, res) => {
    try {
        const user = req.user;
        const quotes = CustomerService.getQuotes(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: quotes.length, quotes });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/quotes', (req, res) => {
    try {
        const user = req.user;
        const quote = CustomerService.createQuote(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, quote });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 14, 15, 16. Sales History, Communication, Activities & Tasks
// ==============================================================================
customerRouter.get('/accounts/:id/sales-history', (req, res) => {
    try {
        const user = req.user;
        const history = CustomerService.getSalesHistory(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: history.length, salesHistory: history });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/communication', (req, res) => {
    try {
        const user = req.user;
        const communication = CustomerService.getCommunications(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: communication.length, communication });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handleLogCommunication = (req, res) => {
    try {
        const user = req.user;
        const item = CustomerService.logCommunication(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, communication: item, touchpoint: item });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.post('/accounts/:id/communication', handleLogCommunication);
customerRouter.post('/accounts/:id/communication/touchpoints', handleLogCommunication);
customerRouter.get('/accounts/:id/activities', (req, res) => {
    try {
        const user = req.user;
        const activities = CustomerService.getActivities(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: activities.length, activities });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/activities', (req, res) => {
    try {
        const user = req.user;
        const activity = CustomerService.createActivity(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, activity });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.patch('/accounts/:id/activities/:activityId/status', (req, res) => {
    try {
        const user = req.user;
        const activity = CustomerService.updateActivityStatus(getParam(req, 'activityId'), req.body.status, user);
        if (!activity)
            return res.status(404).json({ success: false, message: 'Activity not found' });
        res.json({ success: true, activity });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 17, 18, 19, 20. Support Tickets, Product Usage, Renewals, Feedback
// ==============================================================================
customerRouter.get('/accounts/:id/tickets', (req, res) => {
    try {
        const user = req.user;
        const tickets = CustomerService.getTickets(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: tickets.length, tickets });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/tickets', (req, res) => {
    try {
        const user = req.user;
        const accountId = req.query.accountId || '';
        const tickets = CustomerService.getTickets(accountId, user.tenantId);
        res.json({ success: true, count: tickets.length, tickets });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/tickets', (req, res) => {
    try {
        const user = req.user;
        const ticket = CustomerService.createTicket(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, ticket, data: ticket });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/tickets', (req, res) => {
    try {
        const user = req.user;
        const accountId = req.body.accountId || (user.role === 'Customer / Client' ? user.customerId : 'cust-acme-corp') || 'cust-acme-corp';
        const ticket = CustomerService.createTicket(accountId, req.body, user);
        res.status(201).json({ success: true, ticket, data: ticket });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handleUpdateTicket = (req, res) => {
    try {
        const user = req.user;
        const ticket = CustomerService.updateTicket(getParam(req, 'ticketId'), req.body, user);
        if (!ticket)
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        res.json({ success: true, ticket, data: ticket });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.patch('/accounts/:id/tickets/:ticketId', handleUpdateTicket);
customerRouter.patch('/tickets/:ticketId', handleUpdateTicket);
customerRouter.get('/accounts/:id/usage', (req, res) => {
    try {
        const user = req.user;
        const usage = CustomerService.getUsage(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, available: !!usage, usage });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/renewals', (req, res) => {
    try {
        const user = req.user;
        const renewals = CustomerService.getRenewals(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: renewals.length, renewals });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/feedback', (req, res) => {
    try {
        const user = req.user;
        const feedback = CustomerService.getFeedback(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: feedback.length, feedback });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/feedback', (req, res) => {
    try {
        const user = req.user;
        const item = CustomerService.submitFeedback(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, feedback: item });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
// ==============================================================================
// 21, 22, 23. Documents, Customer Notes, Account Team
// ==============================================================================
customerRouter.get('/accounts/:id/documents', (req, res) => {
    try {
        const user = req.user;
        const documents = CustomerService.getDocuments(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: documents.length, documents });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/documents', (req, res) => {
    try {
        const user = req.user;
        const doc = CustomerService.uploadDocument(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, document: doc });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/notes', (req, res) => {
    try {
        const user = req.user;
        // Internal notes are strictly protected from external customer roles
        if (user.role === 'Customer / Client' || user.role === 'Customer Account') {
            return res.status(403).json({ success: false, message: 'Forbidden: Internal notes are confidential to ARSP personnel.' });
        }
        const notes = CustomerService.getNotes(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: notes.length, notes });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/notes', (req, res) => {
    try {
        const user = req.user;
        if (user.role === 'Customer / Client' || user.role === 'Customer Account') {
            return res.status(403).json({ success: false, message: 'Forbidden: Internal notes are confidential.' });
        }
        const note = CustomerService.createNote(getParam(req, 'id'), req.body, user);
        res.status(201).json({ success: true, note });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.patch('/accounts/:id/notes/:noteId/pin', (req, res) => {
    try {
        const user = req.user;
        const note = CustomerService.pinNote(getParam(req, 'noteId'), !!req.body.isPinned, user);
        if (!note)
            return res.status(404).json({ success: false, message: 'Note not found' });
        res.json({ success: true, note });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.delete('/accounts/:id/notes/:noteId', (req, res) => {
    try {
        const user = req.user;
        const ok = CustomerService.deleteNote(getParam(req, 'noteId'), user);
        if (!ok)
            return res.status(404).json({ success: false, message: 'Note not found' });
        res.json({ success: true, message: 'Note deleted' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
const handleGetTeam = (req, res) => {
    try {
        const user = req.user;
        const team = CustomerService.getTeam(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: team.length, team, accountTeam: team });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
customerRouter.get('/accounts/:id/team', handleGetTeam);
customerRouter.get('/accounts/:id/account-team', handleGetTeam);
// ==============================================================================
// 24, 25, 26, 27, 28. Health, Reports, AI Insights, Audit History, Permissions
// ==============================================================================
customerRouter.get('/accounts/:id/health', (req, res) => {
    try {
        const user = req.user;
        const health = CustomerService.calculateHealth(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, health });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/reports', (req, res) => {
    try {
        const user = req.user;
        const reports = CustomerService.getReports(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, reports });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/ai-insights', (req, res) => {
    try {
        const user = req.user;
        const insights = CustomerService.getAIInsights(getParam(req, 'id'), user.tenantId);
        const summaryInsights = {
            healthPrediction: 'Stable Positive',
            churnRisk: 'Low (4%)',
            expansionProbability: 88,
            suggestedAction: 'Propose Multi-Region High-Availability expansion add-on.',
            items: insights,
        };
        res.json({ success: true, count: insights.length, aiInsights: insights, insights: summaryInsights });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/audit', (req, res) => {
    try {
        const user = req.user;
        const auditLogs = CustomerService.getAuditLogs(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: auditLogs.length, auditLogs });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/permissions', (req, res) => {
    try {
        const user = req.user;
        const permissions = CustomerService.getPermissions(getParam(req, 'id'), user.tenantId);
        res.json({ success: true, count: permissions.length, permissions });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/accounts/:id/timeline', (req, res) => {
    try {
        const user = req.user;
        let timeline = CustomerService.getTimeline(getParam(req, 'id'), user.tenantId);
        if (req.query.type) {
            timeline = timeline.filter(t => t.type === req.query.type);
        }
        res.json({ success: true, count: timeline.length, timeline });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.post('/accounts/:id/tasks/:taskId/complete', (req, res) => {
    try {
        const user = req.user;
        const task = CustomerService.completeTask(getParam(req, 'id'), getParam(req, 'taskId'), user.tenantId, user);
        res.json({ success: true, task });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
customerRouter.get('/directory', (req, res) => {
    try {
        const user = req.user;
        const accounts = CustomerService.getAccounts(user.tenantId);
        res.json({ success: true, count: accounts.length, directory: accounts, data: accounts });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});
