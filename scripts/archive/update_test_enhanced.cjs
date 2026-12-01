const fs = require('fs');

let code = fs.readFileSync('scripts/test_enhanced_status.cjs', 'utf8');

// Replace old resolvePath and sampleIds with full mappings
const targetSampleIds = `  let sampleIds = {
    customerId: 'cust-acme-mv3gwfow',
    leadId: 'lead-001',
    dealId: 'deal-001',
    taskId: 'task-001',
    documentId: 'doc-001',
    ticketId: 'tkt-mv3bopfe',
    userId: 'u-1',
    departmentId: 'dept-sales',
    territoryId: 'terr-east',
    branchId: 'br-ny-01',
    targetId: 'tgt-na-q3',
    approvalId: 'appr-reg-01',
    orderId: 'ord-1791561868875',
    quotationId: 'quot-1792422921257',
    invoiceId: 'inv-1791561868879',
    productId: 'prod-01',
    contactId: 'cnt-101',
    subId: 'sub-acme-101',
    activityId: 'act-1',
    noteId: 'note-1',
    checkId: 'chk-1',
    appId: 'app-crm-core',
    configKey: 'maintenance_mode',
    followupId: 'flw-001',
    escalationId: 'esc-001',
    notificationId: 'notif-001',
    orgId: 'tenant-acme'
  };`;

const newInitBlock = `  // Seed a valid reset token in password_resets for testing /api/v1/auth/reset-password
  const resetTokenBytes = 'audit-reset-token-' + Date.now();
  const resetTokenHash = crypto.createHash('sha256').update(resetTokenBytes).digest('hex');
  try {
    await pool.query(\`
      INSERT INTO password_resets (id, user_id, email, token_hash, expires_at, is_used)
      VALUES ($1, 'u-1', 'diana.vance@arsp.internal', $2, NOW() + INTERVAL '2 hours', FALSE)
      ON CONFLICT (id) DO UPDATE SET token_hash = EXCLUDED.token_hash, is_used = FALSE, expires_at = NOW() + INTERVAL '2 hours'
    \`, ['pwreset-audit-test', resetTokenHash]);
  } catch (e) {
    console.warn('[WARN] Password reset seed warning:', e.message);
  }

  // Authoritative Entity IDs
  let sampleIds = {
    customerId: 'cust-acme-1',
    leadId: 'lead-002',
    dealId: 'deal-001',
    taskId: 'task-101',
    documentId: 'doc-01',
    ticketId: 'tkt-1',
    userId: 'u-2',
    departmentId: 'dept-sales',
    territoryId: 'terr-east',
    branchId: 'br-ny-01',
    targetId: 'tgt-na-q3',
    approvalId: 'appr-01',
    orderId: 'ord-1791561868875',
    quotationId: 'quot-01',
    invoiceId: 'inv-1791561868879',
    productId: 'prod-01',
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
  };`;

if (code.includes(targetSampleIds)) {
  code = code.replace(targetSampleIds, newInitBlock);
}

// Replace entire resolvePath block
const resolvePathRegex = /\/\/ Context-aware Path Resolver[\s\S]*?return p;\s*\}/;
const fullResolvePath = `// Context-aware Path Resolver with Full Canonical Domain Fidelity
  function resolvePath(pathTemplate) {
    let p = pathTemplate;

    // Team domain mappings
    if (p.startsWith('/api/v1/team/tasks') && p.includes('/checklists')) {
      return p.replace(/:id\\b/g, 'task-101').replace(/:checkId\\b/g, 'chk-1');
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

    // OrgAdmin domain mappings
    if (p.startsWith('/api/v1/orgadmin/users')) {
      return p.replace(/:id\\b/g, 'u-2');
    }
    if (p.startsWith('/api/v1/orgadmin/integrations')) {
      return p.replace(/:key\\b/g, 'smtp_gateway');
    }
    if (p.startsWith('/api/v1/orgadmin/workflows')) {
      return p.replace(/:id\\b/g, 'wf-1');
    }

    // Regional domain mappings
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
      return p.replace(/:id\\b/g, 'cust-acme-1').replace(/:ticketId\\b/g, 'tkt-1').replace(/:docId\\b/g, 'doc-1');
    }
    if (p.startsWith('/api/v1/customers/tickets')) {
      return p.replace(/:ticketId\\b/g, 'tkt-1');
    }
    if (p.startsWith('/api/v1/customers/documents')) {
      return p.replace(/:docId\\b/g, 'doc-1');
    }

    // Executive domain mappings
    if (p.startsWith('/api/v1/executive/activities')) {
      return p.replace(/:id\\b/g, 'act-exec-1');
    }
    if (p.startsWith('/api/v1/executive/leads') || p.startsWith('/api/v1/leads')) {
      return p.replace(/:id\\b/g, sampleIds.leadId);
    }
    if (p.startsWith('/api/v1/executive/tasks') || p.startsWith('/api/v1/tasks') || p.startsWith('/api/v1/department/tasks')) {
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

code = code.replace(resolvePathRegex, fullResolvePath);

// Replace getPayloadForRoute with complete payload rules
const payloadTarget = `    if (routePath.includes('documents/process')) {`;
const extraPayloads = `    if (routePath.includes('/auth/login')) {
      return { email: 'diana.vance@arsp.internal', password: 'Password123!' };
    }
    if (routePath.includes('/auth/google')) {
      return { email: 'diana.vance@arsp.internal' };
    }
    if (routePath.includes('/auth/microsoft')) {
      return { email: 'diana.vance@arsp.internal' };
    }
    if (routePath.includes('/auth/reset-password')) {
      return { token: sampleIds.resetToken, newPassword: 'Password123!' };
    }
    if (routePath.includes('/auth/change-password')) {
      return { currentPassword: 'Password123!', newPassword: 'Password123!' };
    }
    if (routePath === '/api/v1/platform/permissions' && method === 'PATCH') {
      return { role: 'Sales Executive', module: 'CRM Modules', actions: ['VIEW', 'CREATE'] };
    }
    if (routePath.includes('/sales/teams/reps') && routePath.includes('/availability')) {
      return { availability: 'AVAILABLE' };
    }
    if (routePath.includes('/team/leads') && routePath.includes('/reassign')) {
      return { repId: 'u-8', targetRepId: 'u-8' };
    }
    if (routePath.includes('/team/tasks') && routePath.includes('/checklists')) {
      return { completed: true };
    }

    if (routePath.includes('documents/process')) {`;

code = code.replace(payloadTarget, extraPayloads);

fs.writeFileSync('scripts/test_enhanced_status.cjs', code, 'utf8');
console.log('test_enhanced_status.cjs fully updated with authoritative mappings and payloads!');
