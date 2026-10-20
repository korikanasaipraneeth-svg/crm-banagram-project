const fs = require('fs');
const crypto = require('crypto');

// 1. Update scripts/test_enhanced_status.cjs
let testCode = fs.readFileSync('scripts/test_enhanced_status.cjs', 'utf8');

// Ensure crypto import at top
if (!testCode.includes("const crypto = require('crypto');")) {
  testCode = testCode.replace("const path = require('path');", "const path = require('path');\nconst crypto = require('crypto');");
}

// Full authoritative resolvePath
const resolvePathStart = '  // Context-aware Path Resolver';
const resolvePathEnd = '  // Specialized payload builder';

const completeResolvePath = `  // Context-aware Path Resolver with Full Canonical Domain Fidelity
  function resolvePath(pathTemplate) {
    let p = pathTemplate;

    // Team domain mappings
    if (p.startsWith('/api/v1/team/tasks') && p.includes('/checklists')) {
      return p.replace(/:id\\b/g, 'task-101').replace(/:checkId\\b/g, 'chk-1');
    }
    if (p.startsWith('/api/v1/team/tasks')) {
      return p.replace(/:id\\b/g, 'task-101');
    }
    if (p.startsWith('/api/v1/team/leads') && p.includes('/reassign')) {
      return p.replace(/:id\\b/g, 'lead-av-1');
    }
    if (p.startsWith('/api/v1/team/followups')) {
      return p.replace(/:id\\b/g, 'flw-01');
    }
    if (p.startsWith('/api/v1/team/approvals')) {
      return p.replace(/:id\\b/g, 'appr-01');
    }
    if (p.startsWith('/api/v1/team/documents')) {
      return p.replace(/:id\\b/g, 'doc-01');
    }
    if (p.startsWith('/api/v1/team/customers') && p.includes('/documents')) {
      return p.replace(/:customerId\\b/g, 'cust-acme-1').replace(/:docId\\b/g, 'doc-01');
    }

    // AI & Approvals Universal
    if (p.startsWith('/api/v1/ai/hitl')) {
      return p.replace(/:id\\b/g, 'appr-01');
    }
    if (p.startsWith('/api/v1/approvals')) {
      return p.replace(/:id\\b/g, 'appr-01');
    }

    // Platform domain mappings
    if (p.startsWith('/api/v1/platform/application-functionality')) {
      return p.replace(/:id\\b/g, 'mod-leads');
    }
    if (p.startsWith('/api/v1/platform/applications') || p.startsWith('/api/v1/platform/application-creator')) {
      return p.replace(/:id\\b/g, 'app-crm-core').replace(/:appId\\b/g, 'app-crm-core');
    }
    if (p.startsWith('/api/v1/platform/tickets') || p.startsWith('/api/v1/platform/support/tickets')) {
      return p.replace(/:id\\b/g, 'TCK-901');
    }
    if (p.startsWith('/api/v1/platform/configuration/')) {
      return p.replace(/:key\\b/g, 'maintenance_mode');
    }
    if (p.startsWith('/api/v1/platform/users')) {
      return p.replace(/:id\\b/g, 'u-2');
    }
    if (p.startsWith('/api/v1/platform/organizations')) {
      return p.replace(/:id\\b/g, 'tenant-acme');
    }

    // OrgAdmin domain mappings
    if (p.startsWith('/api/v1/orgadmin/users')) {
      return p.replace(/:id\\b/g, 'u-2');
    }
    if (p.startsWith('/api/v1/orgadmin/departments')) {
      return p.replace(/:id\\b/g, 'dept-sales');
    }
    if (p.startsWith('/api/v1/orgadmin/integrations')) {
      return p.replace(/:key\\b/g, 'smtp_gateway');
    }
    if (p.startsWith('/api/v1/orgadmin/workflows')) {
      return p.replace(/:id\\b/g, 'wf-1');
    }

    // Regional domain mappings
    if (p.startsWith('/api/v1/regional/branches')) {
      return p.replace(/:id\\b/g, 'br-ny-01');
    }
    if (p.startsWith('/api/v1/regional/targets')) {
      return p.replace(/:id\\b/g, 'tgt-na-q3');
    }
    if (p.startsWith('/api/v1/regional/approvals')) {
      return p.replace(/:id\\b/g, 'appr-301');
    }

    // Sales domain mappings
    if (p.startsWith('/api/v1/sales/opportunities')) {
      return p.replace(/:id\\b/g, 'opp-001');
    }
    if (p.startsWith('/api/v1/sales/teams/reps')) {
      return p.replace(/:id\\b/g, 'u-liam');
    }
    if (p.startsWith('/api/v1/sales/customers') && p.includes('/360')) {
      return p.replace(/:id\\b/g, 'cust-acme-1');
    }
    if (p.startsWith('/api/v1/sales/approvals')) {
      return p.replace(/:id\\b/g, 'appr-sales-01');
    }
    if (p.startsWith('/api/v1/sales/quotations')) {
      return p.replace(/:id\\b/g, 'quot-01');
    }
    if (p.startsWith('/api/v1/sales/followups')) {
      return p.replace(/:id\\b/g, 'flw-01');
    }
    if (p.startsWith('/api/v1/sales/escalations')) {
      return p.replace(/:id\\b/g, 'esc-01');
    }
    if (p.startsWith('/api/v1/sales/notifications')) {
      return p.replace(/:id\\b/g, 'notif-s-01');
    }

    // Universal Notifications
    if (p.startsWith('/api/v1/notifications')) {
      return p.replace(/:id\\b/g, 'notif-01');
    }

    // Customer accounts and sub-resources
    if (p.startsWith('/api/v1/customers/accounts')) {
      return p.replace(/:id\\b/g, 'cust-acme-1')
              .replace(/:ticketId\\b/g, 'tkt-1')
              .replace(/:docId\\b/g, 'doc-1')
              .replace(/:contactId\\b/g, 'cnt-101')
              .replace(/:subId\\b/g, 'sub-acme-101')
              .replace(/:invoiceId\\b/g, 'inv-acme-1')
              .replace(/:activityId\\b/g, 'act-1')
              .replace(/:noteId\\b/g, 'note-1');
    }
    if (p.startsWith('/api/v1/customers/tickets')) {
      return p.replace(/:ticketId\\b/g, 'tkt-1');
    }
    if (p.startsWith('/api/v1/customers/documents')) {
      return p.replace(/:docId\\b/g, 'doc-1');
    }

    // Products
    if (p.startsWith('/api/v1/products')) {
      return p.replace(/:id\\b/g, sampleIds.productId);
    }

    // Invoices
    if (p.startsWith('/api/v1/invoices')) {
      return p.replace(/:id\\b/g, sampleIds.invoiceId);
    }

    // Tickets
    if (p.startsWith('/api/v1/tickets')) {
      return p.replace(/:id\\b/g, sampleIds.ticketId);
    }

    // Documents
    if (p.startsWith('/api/v1/documents')) {
      return p.replace(/:id\\b/g, sampleIds.documentId);
    }

    // Department tasks
    if (p.startsWith('/api/v1/department/tasks')) {
      return p.replace(/:id\\b/g, 'dtsk-101');
    }

    // Executive domain mappings
    if (p.startsWith('/api/v1/executive/activities')) {
      return p.replace(/:id\\b/g, 'act-exec-1');
    }
    if (p.startsWith('/api/v1/executive/leads') || p.startsWith('/api/v1/leads')) {
      return p.replace(/:id\\b/g, sampleIds.leadId);
    }
    if (p.startsWith('/api/v1/executive/tasks') || p.startsWith('/api/v1/tasks')) {
      return p.replace(/:id\\b/g, sampleIds.taskId);
    }
    if (p.startsWith('/api/v1/executive/opportunities') || p.startsWith('/api/v1/deals') || p.startsWith('/api/v1/sales/deals')) {
      return p.replace(/:id\\b/g, sampleIds.dealId);
    }

    // Fallbacks
    p = p.replace(/:customerId\\b/g, sampleIds.customerId)
         .replace(/:leadId\\b/g, sampleIds.leadId)
         .replace(/:dealId\\b/g, sampleIds.dealId)
         .replace(/:taskId\\b/g, sampleIds.taskId)
         .replace(/:documentId\\b/g, sampleIds.documentId)
         .replace(/:docId\\b/g, sampleIds.documentId)
         .replace(/:ticketId\\b/g, sampleIds.ticketId)
         .replace(/:userId\\b/g, sampleIds.userId)
         .replace(/:departmentId\\b/g, sampleIds.departmentId)
         .replace(/:territoryId\\b/g, sampleIds.territoryId)
         .replace(/:branchId\\b/g, sampleIds.branchId)
         .replace(/:orderId\\b/g, sampleIds.orderId)
         .replace(/:quotationId\\b/g, sampleIds.quotationId)
         .replace(/:invoiceId\\b/g, sampleIds.invoiceId)
         .replace(/:productId\\b/g, sampleIds.productId)
         .replace(/:accountId\\b/g, sampleIds.customerId)
         .replace(/:contactId\\b/g, sampleIds.contactId)
         .replace(/:subId\\b/g, sampleIds.subId)
         .replace(/:activityId\\b/g, sampleIds.activityId)
         .replace(/:noteId\\b/g, sampleIds.noteId)
         .replace(/:checkId\\b/g, sampleIds.checkId)
         .replace(/:appId\\b/g, sampleIds.appId)
         .replace(/:key\\b/g, sampleIds.configKey)
         .replace(/:id\\b/g, sampleIds.customerId);

    // Webhook query params
    if (p === '/api/v1/webhooks/omnichannel/whatsapp') {
      p += '?hub.mode=subscribe&hub.verify_token=arsp_whatsapp_verify_token_2026&hub.challenge=VERIFIED';
    }

    return p;
  }`;

const startPos = testCode.indexOf('  // Context-aware Path Resolver');
const endPos = testCode.indexOf('  // Specialized payload builder');
testCode = testCode.substring(0, startPos) + completeResolvePath + '\n\n' + testCode.substring(endPos);

// Replace getPayloadForRoute with complete robust payload generator
const payloadStart = '  // Specialized payload builder';
const payloadEnd = '  const results = {';

const completePayloadBuilder = `  // Specialized payload builder
  function getPayloadForRoute(method, routePath) {
    const base = {
      name: 'Audit Probe Entity',
      title: 'Audit Probe Entity',
      description: 'Audit Probe Test Description',
      organizationId: 'tenant-acme',
      tenantId: 'tenant-acme',
      status: 'Active',
      email: \`probe-\${Date.now()}@example.com\`,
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
      return { firstName: 'Audit', lastName: 'User', email: \`unique-\${Date.now()}@example.com\`, password: 'Password123!' };
    }
    if (routePath.includes('/platform/organizations') && method === 'POST') {
      return { name: \`Org-\${Date.now().toString(36)}\`, domain: \`org-\${Date.now().toString(36)}.internal\`, plan: 'Enterprise' };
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
      const code = \`D-\${Date.now().toString(36).slice(-4).toUpperCase()}\`;
      return { name: \`Dept \${code}\`, code };
    }
    if (routePath.includes('/orgadmin/roles') && method === 'POST') {
      return { name: \`Role-\${Date.now().toString(36)}\`, description: 'Custom test role' };
    }
    if (routePath.includes('/webhooks/omnichannel/whatsapp') && method === 'POST') {
      return { object: 'whatsapp_business_account' };
    }

    return base;
  }`;

const pStartPos = testCode.indexOf('  // Specialized payload builder');
const pEndPos = testCode.indexOf('  const results = {');
testCode = testCode.substring(0, pStartPos) + completePayloadBuilder + '\n\n' + testCode.substring(pEndPos);

fs.writeFileSync('scripts/test_enhanced_status.cjs', testCode, 'utf8');
console.log('scripts/test_enhanced_status.cjs written successfully!');
