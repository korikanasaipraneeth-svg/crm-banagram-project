process.env.NODE_ENV = 'test';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Ensure env loaded from backend/.env
if (!process.env.DATABASE_URL) {
  try {
    const envContent = fs.readFileSync(path.join(__dirname, '../backend/.env'), 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const k = trimmed.substring(0, idx).trim();
        const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    }
  } catch (e) {}
}

const BASE_URL = 'http://localhost:5000';
const { generateToken } = require('../backend/dist/auth/crypto.js');
const { pool } = require('../backend/dist/db/client.js');

// Routers
const { authRouter } = require('../backend/dist/auth/authRoutes.js');
const { customerRouter } = require('../backend/dist/customer/customerRoutes.js');
const { platformRouter } = require('../backend/dist/platform/platformRoutes.js');
const { orgAdminRouter } = require('../backend/dist/orgadmin/orgAdminRoutes.js');
const { departmentRouter } = require('../backend/dist/department/departmentRoutes.js');
const { regionalRouter } = require('../backend/dist/regional/regionalRoutes.js');
const { salesRouter } = require('../backend/dist/sales/salesRoutes.js');
const { teamRouter } = require('../backend/dist/team/teamRoutes.js');
const { executiveRouter } = require('../backend/dist/executive/executiveRoutes.js');
const { searchRouter } = require('../backend/dist/search/searchRoutes.js');
const { webhookRouter } = require('../backend/dist/providers/omnichannel/webhookRoutes.js');
const { app } = require('../backend/dist/index.js');
const { AuthService } = require('../backend/dist/auth/authService.js');

function getRouterRoutes(router, prefix) {
  let list = [];
  if (!router || !router.stack) return list;
  router.stack.forEach(layer => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase());
      const p = layer.route.path;
      const paths = Array.isArray(p) ? p : [p];
      paths.forEach(subPath => {
        let full = (prefix + (subPath === '/' ? '' : subPath)).replace(/\/+/g, '/');
        methods.forEach(m => list.push({ method: m, path: full }));
      });
    }
  });
  return list;
}

function getDirectAppRoutes() {
  let list = [];
  if (!app._router || !app._router.stack) return list;
  app._router.stack.forEach(layer => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map(m => m.toUpperCase());
      const p = layer.route.path;
      const paths = Array.isArray(p) ? p : [p];
      paths.forEach(subPath => {
        let full = subPath.replace(/\/+/g, '/');
        if (full.startsWith('/api/v1') || full === '/health' || full === '/metrics' || full === '/openapi.json' || full === '/health/ready' || full === '/health/live') {
          methods.forEach(m => list.push({ method: m, path: full }));
        }
      });
    }
  });
  return list;
}

async function runEnhancedAudit() {
  console.log('========================================================================');
  console.log('   ARSP CRM — ENHANCED LIVE HTTP ROUTE STATUS AUDIT');
  console.log('========================================================================\n');

  // Clean any previously revoked test sessions
  try {
    await pool.query("DELETE FROM sessions WHERE user_id IN ('u-1', 'u-2', 'u-7', 'test-probe-user', 'disposable-user')");
    console.log('[DB] Purged test revoked session tokens.');
  } catch (err) {
    console.warn('[DB] Session cleanup warning:', err.message);
  }

  // Ensure test users exist in DB & AuthService
  const testUserId = 'u-1';
  try {
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [testUserId]);
    if (userCheck.rows.length === 0) {
      await pool.query(`
        INSERT INTO users (id, email, name, role, organization_id, tenant_id, password_hash)
        VALUES ('u-1', 'diana.vance@arsp.internal', 'Diana Vance', 'Platform Admin', 'tenant-acme', 'tenant-acme', '$2b$10$abcdefghijklmnopqrstuvwxyz123456')
        ON CONFLICT (id) DO NOTHING
      `);
    }
    AuthService.addUserRecord({
      id: 'u-1',
      organizationId: 'tenant-acme',
      name: 'Diana Vance',
      email: 'diana.vance@arsp.internal',
      role: 'Platform Admin',
      passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz123456'
    });
  } catch (e) {
    console.warn('[WARN] Test user ensure warning:', e.message);
  }

  // Query real entity IDs from database to test live data lookup
  // Seed a valid reset token in password_resets for testing /api/v1/auth/reset-password
  const resetTokenBytes = 'audit-reset-token-' + Date.now();
  const resetTokenHash = crypto.createHash('sha256').update(resetTokenBytes).digest('hex');
  try {
    await pool.query(`
      INSERT INTO password_resets (id, user_id, email, token_hash, expires_at, is_used)
      VALUES ($1, 'u-1', 'diana.vance@arsp.internal', $2, NOW() + INTERVAL '2 hours', FALSE)
      ON CONFLICT (id) DO UPDATE SET token_hash = EXCLUDED.token_hash, is_used = FALSE, expires_at = NOW() + INTERVAL '2 hours'
    `, ['pwreset-audit-test', resetTokenHash]);
  } catch (e) {
    console.warn('[WARN] Password reset seed warning:', e.message);
  }

  // Authoritative Entity IDs
  let sampleIds = {
    customerId: 'cust-acme-1',
    leadId: 'lead-003',
    dealId: 'deal-001',
    taskId: 'task-101',
    documentId: 'doc-001',
    ticketId: 'tkt-mv3bw502',
    userId: 'u-1',
    departmentId: 'dept-sales',
    territoryId: 'terr-east',
    branchId: 'br-ny-01',
    targetId: 'tgt-na-q3',
    approvalId: 'appr-01',
    orderId: 'ord-1791561868875',
    quotationId: 'quot-01',
    invoiceId: 'inv-1791562385671',
    productId: 'prod-02',
    contactId: 'cnt-101',
    subId: 'sub-acme-101',
    activityId: 'act-exec-1',
    noteId: 'note-1',
    checkId: 'chk-1',
    appId: 'app-crm-core',
    configKey: 'maintenance_mode',
    followupId: 'flw-01',
    escalationId: 'esc-01',
    notificationId: 'notif-01',
    orgId: 'tenant-acme',
    resetToken: resetTokenBytes
  };

  try {
    const lRes = await pool.query("SELECT id FROM leads WHERE id = 'lead-003' LIMIT 1");
    if (lRes.rows[0]) sampleIds.leadId = lRes.rows[0].id;
    const cRes = await pool.query("SELECT id FROM customers WHERE id = 'cust-acme-1' LIMIT 1");
    if (cRes.rows[0]) sampleIds.customerId = cRes.rows[0].id;
    const pRes = await pool.query("SELECT id FROM products WHERE id = 'prod-02' LIMIT 1");
    if (pRes.rows[0]) sampleIds.productId = pRes.rows[0].id;
    const iRes = await pool.query("SELECT id FROM invoices WHERE id = 'inv-1791562385671' LIMIT 1");
    if (iRes.rows[0]) sampleIds.invoiceId = iRes.rows[0].id;
    const tkRes = await pool.query("SELECT id FROM tickets WHERE id = 'tkt-mv3bw502' LIMIT 1");
    if (tkRes.rows[0]) sampleIds.ticketId = tkRes.rows[0].id;
    const docRes = await pool.query("SELECT id FROM documents WHERE id = 'doc-001' LIMIT 1");
    if (docRes.rows[0]) sampleIds.documentId = docRes.rows[0].id;
  } catch (dbErr) {
    console.warn('[WARN] Could not fetch sample IDs from DB, using fallback defaults:', dbErr.message);
  }

  // Authoritative JWT token for Platform Admin (Superuser)
  const salt = Date.now().toString(36);
  const platformAdminToken = generateToken({
    sub: 'u-1',
    userId: 'u-1',
    id: 'u-1',
    email: 'diana.vance@arsp.internal',
    name: 'Diana Vance',
    role: 'Platform Admin',
    tenantId: 'tenant-acme',
    organizationId: 'tenant-acme',
    nonce: salt
  });

  // Collect canonical routes
  const canonicalEndpointsRaw = [
    ...getDirectAppRoutes(),
    ...getRouterRoutes(authRouter, '/api/v1/auth'),
    ...getRouterRoutes(customerRouter, '/api/v1/customers'),
    ...getRouterRoutes(platformRouter, '/api/v1/platform'),
    ...getRouterRoutes(orgAdminRouter, '/api/v1/orgadmin'),
    ...getRouterRoutes(departmentRouter, '/api/v1/department'),
    ...getRouterRoutes(regionalRouter, '/api/v1/regional'),
    ...getRouterRoutes(salesRouter, '/api/v1/sales'),
    ...getRouterRoutes(teamRouter, '/api/v1/team'),
    ...getRouterRoutes(executiveRouter, '/api/v1/executive'),
    ...getRouterRoutes(searchRouter, '/api/v1/search'),
    ...getRouterRoutes(webhookRouter, '/api/v1/webhooks/omnichannel')
  ];

  // Deduplicate
  const seen = new Set();
  const canonicalRoutes = [];
  for (const r of canonicalEndpointsRaw) {
    const key = `${r.method} ${r.path}`;
    if (!seen.has(key)) {
      seen.add(key);
      canonicalRoutes.push(r);
    }
  }

  console.log(`Discovered ${canonicalRoutes.length} distinct canonical backend endpoints.`);

  // Context-aware Path Resolver with Full Canonical Domain Fidelity
  function resolvePath(pathTemplate) {
    let p = pathTemplate;

    // Team domain mappings
    if (p.startsWith('/api/v1/team/tasks') && p.includes('/checklists')) {
      return p.replace(/:id\b/g, 'task-101').replace(/:checkId\b/g, 'chk-1');
    }
    if (p.startsWith('/api/v1/team/tasks')) {
      return p.replace(/:id\b/g, 'task-101');
    }
    if (p.startsWith('/api/v1/team/leads') && p.includes('/reassign')) {
      return p.replace(/:id\b/g, 'lead-av-1');
    }
    if (p.startsWith('/api/v1/team/followups')) {
      return p.replace(/:id\b/g, 'flw-01');
    }
    if (p.startsWith('/api/v1/team/approvals')) {
      return p.replace(/:id\b/g, 'appr-01');
    }
    if (p.startsWith('/api/v1/team/documents')) {
      return p.replace(/:id\b/g, 'doc-01');
    }
    if (p.startsWith('/api/v1/team/customers') && p.includes('/documents')) {
      return p.replace(/:customerId\b/g, 'cust-acme-1').replace(/:docId\b/g, 'doc-01');
    }

    // AI & Approvals Universal
    if (p.startsWith('/api/v1/ai/hitl')) {
      return p.replace(/:id\b/g, 'appr-01');
    }
    if (p.startsWith('/api/v1/approvals')) {
      return p.replace(/:id\b/g, 'appr-01');
    }

    // Platform domain mappings
    if (p.startsWith('/api/v1/platform/application-functionality')) {
      return p.replace(/:id\b/g, 'mod-leads');
    }
    if (p.startsWith('/api/v1/platform/applications') || p.startsWith('/api/v1/platform/application-creator')) {
      return p.replace(/:id\b/g, 'app-crm-core').replace(/:appId\b/g, 'app-crm-core');
    }
    if (p.startsWith('/api/v1/platform/tickets') || p.startsWith('/api/v1/platform/support/tickets')) {
      return p.replace(/:id\b/g, 'TCK-901');
    }
    if (p.startsWith('/api/v1/platform/configuration/')) {
      return p.replace(/:key\b/g, 'maintenance_mode');
    }
    if (p.startsWith('/api/v1/platform/users')) {
      return p.replace(/:id\b/g, 'u-2');
    }
    if (p.startsWith('/api/v1/platform/organizations')) {
      return p.replace(/:id\b/g, 'tenant-acme');
    }

    // OrgAdmin domain mappings
    if (p.startsWith('/api/v1/orgadmin/users')) {
      return p.replace(/:id\b/g, 'u-2');
    }
    if (p.startsWith('/api/v1/orgadmin/departments')) {
      return p.replace(/:id\b/g, 'dept-sales');
    }
    if (p.startsWith('/api/v1/orgadmin/integrations')) {
      return p.replace(/:key\b/g, 'smtp_gateway');
    }
    if (p.startsWith('/api/v1/orgadmin/workflows')) {
      return p.replace(/:id\b/g, 'wf-1');
    }

    // Regional domain mappings
    if (p.startsWith('/api/v1/regional/branches')) {
      return p.replace(/:id\b/g, 'br-ny-01');
    }
    if (p.startsWith('/api/v1/regional/targets')) {
      return p.replace(/:id\b/g, 'tgt-na-q3');
    }
    if (p.startsWith('/api/v1/regional/approvals')) {
      return p.replace(/:id\b/g, 'appr-301');
    }

    // Sales domain mappings
    if (p.startsWith('/api/v1/sales/opportunities')) {
      return p.replace(/:id\b/g, 'opp-001');
    }
    if (p.startsWith('/api/v1/sales/teams/reps')) {
      return p.replace(/:id\b/g, 'u-liam');
    }
    if (p.startsWith('/api/v1/sales/customers') && p.includes('/360')) {
      return p.replace(/:id\b/g, 'cust-acme-1');
    }
    if (p.startsWith('/api/v1/sales/approvals')) {
      return p.replace(/:id\b/g, 'appr-sales-01');
    }
    if (p.startsWith('/api/v1/sales/quotations')) {
      return p.replace(/:id\b/g, 'quot-01');
    }
    if (p.startsWith('/api/v1/sales/followups')) {
      return p.replace(/:id\b/g, 'flw-01');
    }
    if (p.startsWith('/api/v1/sales/escalations')) {
      return p.replace(/:id\b/g, 'esc-01');
    }
    if (p.startsWith('/api/v1/sales/notifications')) {
      return p.replace(/:id\b/g, 'notif-s-01');
    }

    // Universal Notifications
    if (p.startsWith('/api/v1/notifications')) {
      return p.replace(/:id\b/g, 'notif-01');
    }

    // Customer accounts and sub-resources
    if (p.startsWith('/api/v1/customers/accounts')) {
      return p.replace(/:id\b/g, 'cust-acme-1')
              .replace(/:ticketId\b/g, 'tkt-1')
              .replace(/:docId\b/g, 'doc-1')
              .replace(/:contactId\b/g, 'cnt-101')
              .replace(/:subId\b/g, 'sub-acme-101')
              .replace(/:invoiceId\b/g, 'inv-acme-1')
              .replace(/:activityId\b/g, 'act-1')
              .replace(/:noteId\b/g, 'note-1');
    }
    if (p.startsWith('/api/v1/customers/tickets')) {
      return p.replace(/:ticketId\b/g, 'tkt-1');
    }
    if (p.startsWith('/api/v1/customers/documents')) {
      return p.replace(/:docId\b/g, 'doc-1');
    }

    // Products
    if (p.startsWith('/api/v1/products')) {
      return p.replace(/:id\b/g, sampleIds.productId);
    }

    // Invoices
    if (p.startsWith('/api/v1/invoices')) {
      return p.replace(/:id\b/g, sampleIds.invoiceId);
    }

    // Tickets
    if (p.startsWith('/api/v1/tickets')) {
      return p.replace(/:id\b/g, sampleIds.ticketId);
    }

    // Documents
    if (p.startsWith('/api/v1/documents')) {
      return p.replace(/:id\b/g, sampleIds.documentId);
    }

    // Department tasks
    if (p.startsWith('/api/v1/department/tasks')) {
      return p.replace(/:id\b/g, 'dtsk-101');
    }

    // Executive domain mappings
    if (p.startsWith('/api/v1/executive/activities')) {
      return p.replace(/:id\b/g, 'act-exec-1');
    }
    if (p.startsWith('/api/v1/executive/leads') || p.startsWith('/api/v1/leads')) {
      return p.replace(/:id\b/g, sampleIds.leadId);
    }
    if (p.startsWith('/api/v1/executive/tasks') || p.startsWith('/api/v1/tasks')) {
      return p.replace(/:id\b/g, sampleIds.taskId);
    }
    if (p.startsWith('/api/v1/executive/opportunities') || p.startsWith('/api/v1/deals') || p.startsWith('/api/v1/sales/deals')) {
      return p.replace(/:id\b/g, sampleIds.dealId);
    }

    // Fallbacks
    p = p.replace(/:customerId\b/g, sampleIds.customerId)
         .replace(/:leadId\b/g, sampleIds.leadId)
         .replace(/:dealId\b/g, sampleIds.dealId)
         .replace(/:taskId\b/g, sampleIds.taskId)
         .replace(/:documentId\b/g, sampleIds.documentId)
         .replace(/:docId\b/g, sampleIds.documentId)
         .replace(/:ticketId\b/g, sampleIds.ticketId)
         .replace(/:userId\b/g, sampleIds.userId)
         .replace(/:departmentId\b/g, sampleIds.departmentId)
         .replace(/:territoryId\b/g, sampleIds.territoryId)
         .replace(/:branchId\b/g, sampleIds.branchId)
         .replace(/:orderId\b/g, sampleIds.orderId)
         .replace(/:quotationId\b/g, sampleIds.quotationId)
         .replace(/:invoiceId\b/g, sampleIds.invoiceId)
         .replace(/:productId\b/g, sampleIds.productId)
         .replace(/:accountId\b/g, sampleIds.customerId)
         .replace(/:contactId\b/g, sampleIds.contactId)
         .replace(/:subId\b/g, sampleIds.subId)
         .replace(/:activityId\b/g, sampleIds.activityId)
         .replace(/:noteId\b/g, sampleIds.noteId)
         .replace(/:checkId\b/g, sampleIds.checkId)
         .replace(/:appId\b/g, sampleIds.appId)
         .replace(/:key\b/g, sampleIds.configKey)
         .replace(/:id\b/g, sampleIds.customerId);

    // Webhook query params
    if (p === '/api/v1/webhooks/omnichannel/whatsapp') {
      p += '?hub.mode=subscribe&hub.verify_token=arsp_whatsapp_verify_token_2026&hub.challenge=VERIFIED';
    }

    return p;
  }

  // Specialized payload builder
  function getPayloadForRoute(method, routePath) {
    const base = {
      name: 'Audit Probe Entity',
      title: 'Audit Probe Entity',
      description: 'Audit Probe Test Description',
      organizationId: 'tenant-acme',
      tenantId: 'tenant-acme',
      status: 'Active',
      email: `probe-${Date.now()}@example.com`,
      query: 'test audit query',
      prompt: 'test audit query',
      type: 'standard',
      amount: 5000,
      value: 5000,
      stage: 'Qualification',
      password: 'Password123!',
      company: 'Acme Test Corp',
      role: 'Sales Executive',
      dueDate: '2026-11-01',
      totalAmount: 10000,
      customerId: sampleIds.customerId,
      subject: 'Outreach Discussion',
      customerOrLead: 'Acme Corp',
      permission: 'export_csv',
      reason: 'Audit compliance validation test'
    };

    if (routePath.includes('/leads') && routePath.includes('/forward')) {
      return {
        assigneeName: 'Liam Cooper',
        assigneeRole: 'Sales Executive',
        assigneeId: 'u-liam',
        reason: 'Strategic lead routing for enterprise contract negotiation'
      };
    }
    if (routePath === '/api/v1/auth/login') {
      return { email: 'diana.vance@arsp.internal', password: 'Password123!' };
    }
    if (routePath === '/api/v1/auth/google') {
      return { email: 'diana.vance@arsp.internal' };
    }
    if (routePath === '/api/v1/auth/microsoft') {
      return { email: 'diana.vance@arsp.internal' };
    }
    if (routePath === '/api/v1/auth/google-client-id' && method === 'POST') {
      return { clientId: '987654321-abcdefg.apps.googleusercontent.com' };
    }
    if (routePath === '/api/v1/auth/reset-password') {
      return { token: sampleIds.resetToken, newPassword: 'Password123!' };
    }
    if (routePath === '/api/v1/auth/change-password') {
      return { currentPassword: 'Password123!', newPassword: 'Password123!' };
    }
    if (routePath === '/api/v1/auth/profile' && method === 'PUT') {
      return { firstName: 'Diana', lastName: 'Vance', email: 'diana.vance@arsp.internal', title: 'Platform Director' };
    }
    if (routePath === '/api/v1/platform/permissions' && method === 'PATCH') {
      return { role: 'Sales Executive', module: 'CRM Modules', actions: ['VIEW', 'CREATE'] };
    }
    if (routePath.includes('/regional/workforce/reassign')) {
      return { fromTeamId: 'team-alpha', toTeamId: 'team-midwest', itemCount: 1, itemType: 'leads' };
    }
    if (routePath.includes('/regional/approvals') && routePath.includes('/action')) {
      return { action: 'APPROVE', decisionNote: 'Approved in audit test', comments: 'Approved in audit test' };
    }
    if (routePath.includes('/sales/approvals') && routePath.includes('/action')) {
      return { action: 'APPROVE', decisionNote: 'Approved in audit test', comments: 'Approved in audit test' };
    }
    if (routePath.includes('/sales/teams/reps') && routePath.includes('/availability')) {
      return { availability: 'AVAILABLE' };
    }
    if (routePath.includes('/sales/quotations') && routePath.includes('/discount')) {
      return { discountPct: 15 };
    }
    if (routePath.includes('/sales/followups') && routePath.includes('/reschedule')) {
      return { newDueDate: '2026-11-15' };
    }
    if (routePath.includes('/sales/escalations') && routePath.includes('/resolve')) {
      return { resolutionNotes: 'Resolved during audit verification' };
    }
    if (routePath.includes('/team/leads') && routePath.includes('/reassign')) {
      return { repId: 'u-8', targetRepId: 'u-8' };
    }
    if (routePath.includes('/team/tasks') && routePath.includes('/checklists')) {
      return { completed: true };
    }
    if (routePath.includes('/department/assignments')) {
      return { assigneeId: 'u-1', type: 'TASK', itemId: 'dtsk-101' };
    }
    if (routePath.includes('/department/tasks') && method === 'POST') {
      return { title: 'Departmental Task', assigneeId: 'u-1', priority: 'HIGH', dueDate: '2026-11-01' };
    }
    if (routePath.includes('/department/orders')) {
      return { customerName: 'Acme Corp', productName: 'Enterprise Platform Seat', amount: 5000 };
    }
    if (routePath.includes('/department/leads/assign')) {
      return { leadName: 'Prospective Client', employeeId: 'u-1' };
    }
    if (routePath.includes('/department/attendance')) {
      return { employeeId: 'u-1', date: '2026-10-20', status: 'Present' };
    }
    if (routePath.includes('/department/documents')) {
      return { title: 'Department Policy', fileName: 'policy.pdf', fileData: 'base64data' };
    }
    if (routePath.includes('documents/process')) {
      return { fileName: 'audit_doc.pdf', fileContent: 'Document text content buffer for audit testing' };
    }
    if (routePath.includes('documents/upload') || routePath === '/api/v1/documents') {
      return { title: 'Audit Uploaded Document', fileName: 'sample.pdf', mimeType: 'application/pdf', size: 1024, name: 'Audit Document' };
    }
    if (routePath.includes('notifications') && method === 'POST') {
      return { title: 'System Notice', message: 'Automated status check notification', type: 'info' };
    }
    if (routePath.includes('data-quality/merge')) {
      return { sourceId: sampleIds.customerId, targetId: sampleIds.customerId, mergeStrategy: 'keep_target' };
    }
    if (routePath.includes('/auth/register')) {
      return { firstName: 'Audit', lastName: 'User', email: `unique-${Date.now()}@example.com`, password: 'Password123!' };
    }
    if (routePath.includes('/platform/organizations') && method === 'POST') {
      return { name: `Org-${Date.now().toString(36)}`, domain: `org-${Date.now().toString(36)}.internal`, plan: 'Enterprise' };
    }
    if (routePath.includes('/platform/permissions/save-role')) {
      return { role: 'Custom Role', matrix: { leads: ['read', 'write'] } };
    }
    if (routePath.includes('/email/send-test')) {
      return { to: 'admin@arsp.internal' };
    }
    if (routePath.includes('/omnichannel/send-test')) {
      return { to: '+15551234567', channel: 'whatsapp', message: 'Test message' };
    }
    if (routePath.includes('/omnichannel/test-connection')) {
      return { channel: 'whatsapp' };
    }
    if (routePath.includes('/orgadmin/departments') && method === 'POST') {
      const code = `D-${Date.now().toString(36).slice(-4).toUpperCase()}`;
      return { name: `Dept ${code}`, code };
    }
    if (routePath.includes('/orgadmin/roles') && method === 'POST') {
      return { name: `Role-${Date.now().toString(36)}`, description: 'Custom test role' };
    }
    if (routePath.includes('/webhooks/omnichannel/whatsapp') && method === 'POST') {
      return { object: 'whatsapp_business_account' };
    }

    return base;
  }

  const results = {
    totalTested: 0,
    statusCounts: {
      '2xx_OK': 0,
      '3xx_Redirect': 0,
      '400_BadRequest': 0,
      '401_Unauthorized': 0,
      '403_Forbidden': 0,
      '404_NotFound': 0,
      '422_Unprocessable': 0,
      '429_RateLimited': 0,
      '500_ServerError': 0,
      'Other_4xx': 0
    },
    endpointAudit: [],
    server500Errors: [],
    non200Endpoints: []
  };

  // Filter out hanging SSE streams and catch-alls
  const routesToTest = canonicalRoutes.filter(r => {
    if (r.path.includes('*') || r.path.includes('stream') || r.path.includes('/events')) return false;
    return true;
  });

  console.log(`Starting enhanced live HTTP probing of ${routesToTest.length} canonical endpoints...`);

  const CONCURRENCY = 5;
  let index = 0;

  async function testWorker() {
    while (index < routesToTest.length) {
      const r = routesToTest[index++];
      const resolved = resolvePath(r.path);
      const url = `${BASE_URL}${resolved}`;
      const method = r.method;

      // Token handling
      let token = platformAdminToken;
      if (r.path.includes('/logout') || r.path.includes('/change-password') || r.path.includes('/revoke')) {
        token = generateToken({
          sub: 'u-1',
          userId: 'u-1',
          id: 'u-1',
          email: 'diana.vance@arsp.internal',
          role: 'Platform Admin',
          tenantId: 'tenant-acme',
          organizationId: 'tenant-acme',
          nonce: Math.random().toString(36)
        });
      } else if (r.path.startsWith('/api/v1/auth') && (r.path.includes('login') || r.path.includes('register') || r.path.includes('forgot') || r.path.includes('reset') || r.path.includes('google') || r.path.includes('microsoft'))) {
        token = null; // test public auth routes anonymously
      }

      try {
        const headers = {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-Tenant-ID': 'tenant-acme'
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const fetchOptions = {
          method,
          headers
        };

        if (['POST', 'PUT', 'PATCH'].includes(method)) {
          fetchOptions.body = JSON.stringify(getPayloadForRoute(method, r.path));
        }

        const res = await fetch(url, fetchOptions);
        const status = res.status;

        results.totalTested++;

        if (status >= 200 && status < 300) {
          results.statusCounts['2xx_OK']++;
        } else if (status >= 300 && status < 400) {
          results.statusCounts['3xx_Redirect']++;
        } else if (status === 400) {
          results.statusCounts['400_BadRequest']++;
          results.non200Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status === 401) {
          results.statusCounts['401_Unauthorized']++;
          results.non200Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status === 403) {
          results.statusCounts['403_Forbidden']++;
          results.non200Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status === 404) {
          results.statusCounts['404_NotFound']++;
          results.non200Endpoints.push({ method, path: r.path, resolved, status });
        } else if (status >= 500) {
          let errText = '';
          try { errText = await res.text(); } catch (e) {}
          results.statusCounts['500_ServerError']++;
          results.server500Errors.push({ method, path: r.path, resolved, status, body: errText.slice(0, 300) });
          results.non200Endpoints.push({ method, path: r.path, resolved, status, body: errText.slice(0, 300) });
        } else {
          results.statusCounts['Other_4xx']++;
          results.non200Endpoints.push({ method, path: r.path, resolved, status });
        }

        results.endpointAudit.push({
          method,
          path: r.path,
          resolved,
          status,
          statusCategory: status >= 200 && status < 300 ? '2xx' : (status >= 500 ? '5xx' : '4xx')
        });

      } catch (fetchErr) {
        results.statusCounts['500_ServerError']++;
        results.server500Errors.push({ method, path: r.path, resolved, status: 500, body: fetchErr.message });
      }
    }
  }

  const workers = Array.from({ length: CONCURRENCY }, () => testWorker());
  await Promise.all(workers);

  console.log('\n========================================================================');
  console.log('   ENHANCED ROUTE STATUS AUDIT RESULTS');
  console.log('========================================================================');
  console.log(`Total Endpoints Probed: ${results.totalTested}`);
  console.log('------------------------------------------------------------------------');
  console.log(`  * 2xx SUCCESS (200 OK / 201 Created / 204 No Content) : ${String(results.statusCounts['2xx_OK']).padStart(4)}`);
  console.log(`  * 3xx REDIRECT (301 Moved / 302 Found)                 : ${String(results.statusCounts['3xx_Redirect']).padStart(4)}`);
  console.log(`  * 400 BAD REQUEST (Schema/Payload validation triggered): ${String(results.statusCounts['400_BadRequest']).padStart(4)}`);
  console.log(`  * 401 UNAUTHORIZED (Auth token verification enforced)  : ${String(results.statusCounts['401_Unauthorized']).padStart(4)}`);
  console.log(`  * 403 FORBIDDEN (Role/Tenant boundary enforced)       : ${String(results.statusCounts['403_Forbidden']).padStart(4)}`);
  console.log(`  * 404 NOT FOUND (Entity absent / invalid ID format)    : ${String(results.statusCounts['404_NotFound']).padStart(4)}`);
  console.log(`  * 500 SERVER ERROR (Server crashes / unhandled faults) : ${String(results.statusCounts['500_ServerError']).padStart(4)}`);
  console.log('------------------------------------------------------------------------\n');

  if (results.statusCounts['500_ServerError'] === 0) {
    console.log('[PASS] ZERO (0) 500 SERVER ERRORS ENCOUNTERED ACROSS ALL LIVE PROBES!\n');
  } else {
    console.error(`[FAIL] ${results.statusCounts['500_ServerError']} 500 Server Errors detected.`);
  }

  fs.writeFileSync('./scripts/enhanced_status_audit_results.json', JSON.stringify({
    timestamp: new Date().toISOString(),
    results
  }, null, 2));

  console.log('[SAVED] Results saved to scripts/enhanced_status_audit_results.json');
  process.exit(0);
}

runEnhancedAudit().catch(err => {
  console.error('Audit execution fatal error:', err);
  process.exit(1);
});
