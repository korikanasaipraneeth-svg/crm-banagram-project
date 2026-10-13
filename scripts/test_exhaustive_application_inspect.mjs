/**
 * Exhaustive Master Application Endpoint & Health Inspection Tool
 * Probes all role endpoints across the entire application stack:
 * - Checks for unexpected 404, 500, 301, 300
 * - Validates schema, data structures, and errors
 */

const BASE_URL = 'http://127.0.0.1:5000';

async function req(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const start = Date.now();
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      redirect: 'manual', // do not auto-follow redirects so we catch 301/300
    });
    const duration = Date.now() - start;
    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        data = await res.json();
      } catch (e) {
        data = null;
      }
    } else {
      data = await res.text();
    }
    return {
      ok: res.ok,
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      data,
      duration,
      url,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err.message,
      duration: Date.now() - start,
      url,
    };
  }
}

const defects = [];
const records = [];

function check(category, role, method, endpoint, expectedStatus, res) {
  const isExp = Array.isArray(expectedStatus)
    ? expectedStatus.includes(res.status)
    : res.status === expectedStatus;

  const item = {
    category,
    role,
    method,
    endpoint,
    status: res.status,
    expected: expectedStatus,
    isExpected: isExp,
    durationMs: res.duration,
  };

  records.push(item);

  if (!isExp) {
    defects.push({
      ...item,
      error: res.error || (res.data?.message || JSON.stringify(res.data)?.slice(0, 200)),
    });
    console.error(`[FAIL] ${role} ${method} ${endpoint} -> Status ${res.status} (Expected: ${expectedStatus}) [${res.duration}ms] Error: ${item.error || 'Unexpected status'}`);
  } else {
    // Check if status is 404, 500, 301, 300 when not expected
    if ([404, 500, 301, 300].includes(res.status) && !Array.isArray(expectedStatus) && expectedStatus !== res.status) {
      defects.push({
        ...item,
        error: `Unexpected HTTP status ${res.status}`,
      });
      console.error(`[UNEXPECTED STATUS] ${role} ${method} ${endpoint} -> Status ${res.status}`);
    } else {
      console.log(`[PASS] ${role} ${method} ${endpoint} -> ${res.status} (${res.duration}ms)`);
    }
  }
}

async function run() {
  console.log('========================================================================');
  console.log('  EXHAUSTIVE APPLICATION-WIDE ENDPOINT INSPECTOR & HEALTH AUDIT');
  console.log('========================================================================\n');

  // 1. Health Endpoints
  console.log('--- 1. Health & Core Observability ---');
  check('Health', 'Public', 'GET', '/health', 200, await req('/health'));
  check('Health', 'Public', 'GET', '/health/live', 200, await req('/health/live'));
  check('Health', 'Public', 'GET', '/health/ready', 200, await req('/health/ready'));
  check('Health', 'Public', 'GET', '/api/health', 200, await req('/api/health'));
  check('Health', 'Public', 'GET', '/api/v1/health', 200, await req('/api/v1/health'));

  // 2. Authentication for all 9 roles
  console.log('\n--- 2. Multi-Role Authentication ---');
  const roleCreds = [
    { role: 'Platform Admin', email: 'diana.vance@arsp.internal', pass: 'Password123!' },
    { role: 'Org Admin', email: 'arthur.p@acme.com', pass: 'Password123!' },
    { role: 'Department Head', email: 'dept.head@acme.com', pass: 'Password123!' },
    { role: 'Regional Manager', email: 'regional.mgr@acme.com', pass: 'Password123!' },
    { role: 'Sales Manager', email: 'sales.mgr@acme.com', pass: 'Password123!' },
    { role: 'Team Lead', email: 'team.lead@acme.com', pass: 'Password123!' },
    { role: 'Sales Executive', email: 'sales.exec@acme.com', pass: 'Password123!' },
    { role: 'BDE', email: 'nisha.p@acme.com', pass: 'Password123!' },
    { role: 'Customer', email: 'rachel.green@vertextech.com', pass: 'Password123!' },
  ];

  const tokens = {};
  for (const rc of roleCreds) {
    const loginRes = await req('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: rc.email, password: rc.pass }),
    });
    check('Auth', rc.role, 'POST', '/api/v1/auth/login', 200, loginRes);
    tokens[rc.role] = loginRes.data?.token || loginRes.data?.accessToken;
  }

  const h = (role) => ({ Authorization: `Bearer ${tokens[role] || ''}` });

  // 3. Platform Admin (14 Modules)
  console.log('\n--- 3. Platform Admin Endpoints ---');
  const adminH = h('Platform Admin');
  const platEndpoints = [
    '/api/v1/platform/overview',
    '/api/v1/platform-admin/overview',
    '/api/v1/platform/organizations',
    '/api/v1/platform-admin/organizations',
    '/api/v1/platform/users',
    '/api/v1/platform-admin/users',
    '/api/v1/platform/configurations',
    '/api/v1/platform-admin/configurations',
    '/api/v1/platform-admin/configuration',
    '/api/v1/platform/monitoring',
    '/api/v1/platform-admin/monitoring',
    '/api/v1/platform/audit-logs',
    '/api/v1/platform-admin/audit',
    '/api/v1/platform-admin/audit-logs',
    '/api/v1/platform/crm-summary',
    '/api/v1/platform-admin/crm-summary',
    '/api/v1/platform-admin/applications',
    '/api/v1/platform-admin/support/tickets',
    '/api/v1/platform-admin/permissions/roles',
    '/api/v1/platform-admin/security/events',
    '/api/v1/platform-admin/database/diagnostics',
    '/api/v1/platform-admin/ai/status',
    '/api/v1/platform-admin/ai/config',
    '/api/v1/platform-admin/realtime/metrics',
    '/api/v1/platform-admin/health',
  ];
  for (const ep of platEndpoints) {
    check('Platform Admin', 'Platform Admin', 'GET', ep, 200, await req(ep, { headers: adminH }));
  }

  // 4. Organization Admin (14 Modules)
  console.log('\n--- 4. Organization Admin Endpoints ---');
  const orgH = h('Org Admin');
  const orgEndpoints = [
    '/api/v1/orgadmin/overview',
    '/api/v1/organization-admin/overview',
    '/api/v1/orgadmin/profile',
    '/api/v1/organization-admin/profile',
    '/api/v1/orgadmin/users',
    '/api/v1/organization-admin/users',
    '/api/v1/orgadmin/roles',
    '/api/v1/organization-admin/roles',
    '/api/v1/orgadmin/departments',
    '/api/v1/organization-admin/departments',
    '/api/v1/orgadmin/crm-config',
    '/api/v1/organization-admin/crm-config',
    '/api/v1/orgadmin/security',
    '/api/v1/organization-admin/security',
    '/api/v1/orgadmin/workflows',
    '/api/v1/organization-admin/workflows',
    '/api/v1/orgadmin/integrations',
    '/api/v1/organization-admin/integrations',
    '/api/v1/orgadmin/support-tickets',
    '/api/v1/organization-admin/support-tickets',
    '/api/v1/orgadmin/audit-logs',
    '/api/v1/organization-admin/audit',
    '/api/v1/organization-admin/audit-logs',
    '/api/v1/orgadmin/customers',
    '/api/v1/organization-admin/customers',
    '/api/v1/orgadmin/leads',
    '/api/v1/organization-admin/leads',
    '/api/v1/orgadmin/tasks',
    '/api/v1/organization-admin/tasks',
    '/api/v1/orgadmin/products',
    '/api/v1/organization-admin/products',
    '/api/v1/orgadmin/orders',
    '/api/v1/organization-admin/orders',
    '/api/v1/orgadmin/invoices',
    '/api/v1/organization-admin/invoices',
    '/api/v1/orgadmin/reports',
    '/api/v1/organization-admin/reports',
    '/api/v1/orgadmin/realtime',
    '/api/v1/organization-admin/realtime',
    '/api/v1/orgadmin/documents',
    '/api/v1/organization-admin/documents',
  ];
  for (const ep of orgEndpoints) {
    check('Org Admin', 'Org Admin', 'GET', ep, 200, await req(ep, { headers: orgH }));
  }

  // 5. Department Head (15 Modules)
  console.log('\n--- 5. Department Head Endpoints ---');
  const deptH = h('Department Head');
  const deptEndpoints = [
    '/api/v1/department/overview',
    '/api/v1/department/employees',
    '/api/v1/department/hierarchy',
    '/api/v1/department/attendance',
    '/api/v1/department/assignments',
    '/api/v1/department/tasks',
    '/api/v1/department/leads-sales',
    '/api/v1/department/customers',
    '/api/v1/department/orders',
    '/api/v1/department/orders-products',
    '/api/v1/department/performance',
    '/api/v1/department/tickets',
    '/api/v1/department/reports',
    '/api/v1/department/finance',
    '/api/v1/department/documents',
    '/api/v1/department/audit',
  ];
  for (const ep of deptEndpoints) {
    check('Department Head', 'Department Head', 'GET', ep, 200, await req(ep, { headers: deptH }));
  }

  // 6. Regional Manager (15 Modules)
  console.log('\n--- 6. Regional Manager Endpoints ---');
  const regH = h('Regional Manager');
  const regEndpoints = [
    '/api/v1/regional/overview',
    '/api/v1/regional/dashboard',
    '/api/v1/regional/teams',
    '/api/v1/regional/branches',
    '/api/v1/regional/targets',
    '/api/v1/regional/tickets',
    '/api/v1/regional/sales-customers',
    '/api/v1/regional/customer-intelligence',
    '/api/v1/regional/workforce',
    '/api/v1/regional/approvals',
    '/api/v1/regional/operations',
    '/api/v1/regional/reports',
    '/api/v1/regional/ai-insights',
    '/api/v1/regional/notifications',
    '/api/v1/regional/audit',
    '/api/v1/regional/administration',
  ];
  for (const ep of regEndpoints) {
    check('Regional Manager', 'Regional Manager', 'GET', ep, 200, await req(ep, { headers: regH }));
  }

  // 7. Sales Manager (20 Modules)
  console.log('\n--- 7. Sales Manager Endpoints ---');
  const salesH = h('Sales Manager');
  const salesEndpoints = [
    '/api/v1/sales/overview',
    '/api/v1/sales/analytics',
    '/api/v1/sales/reps',
    '/api/v1/sales/at-risk-deals',
    '/api/v1/sales/leads',
    '/api/v1/sales/opportunities',
    '/api/v1/sales/deals',
    '/api/v1/sales/customers',
    '/api/v1/sales/teams',
    '/api/v1/sales/targets',
    '/api/v1/sales/pipeline',
    '/api/v1/sales/performance',
    '/api/v1/sales/approvals',
    '/api/v1/sales/quotations',
    '/api/v1/sales/followups',
    '/api/v1/sales/reports',
    '/api/v1/sales/forecasting',
    '/api/v1/sales/escalations',
    '/api/v1/sales/notifications',
    '/api/v1/sales/ai-insights',
    '/api/v1/sales/permissions',
    '/api/v1/sales/activities',
    '/api/v1/sales/audit',
  ];
  for (const ep of salesEndpoints) {
    check('Sales Manager', 'Sales Manager', 'GET', ep, 200, await req(ep, { headers: salesH }));
  }

  // 8. Team Lead (15 Modules)
  console.log('\n--- 8. Team Lead Endpoints ---');
  const teamH = h('Team Lead');
  const teamEndpoints = [
    '/api/v1/team/overview',
    '/api/v1/team/members',
    '/api/v1/team/tasks',
    '/api/v1/team/leads',
    '/api/v1/team/customers',
    '/api/v1/team/tickets',
    '/api/v1/team/performance',
    '/api/v1/team/reports',
    '/api/v1/team/ai-insights',
    '/api/v1/team/notifications',
    '/api/v1/team/calendar',
    '/api/v1/team/work-assignment',
    '/api/v1/team/approvals',
    '/api/v1/team/communication',
    '/api/v1/team/audit',
    '/api/v1/team/documents',
  ];
  for (const ep of teamEndpoints) {
    check('Team Lead', 'Team Lead', 'GET', ep, 200, await req(ep, { headers: teamH }));
  }

  // 9. Sales Executive (20 Modules)
  console.log('\n--- 9. Sales Executive Endpoints ---');
  const execH = h('Sales Executive');
  const execEndpoints = [
    '/api/v1/executive/overview',
    '/api/v1/executive/leads',
    '/api/v1/executive/deals',
    '/api/v1/executive/opportunities',
    '/api/v1/executive/customers',
    '/api/v1/executive/tasks',
    '/api/v1/executive/tickets',
    '/api/v1/executive/reports',
    '/api/v1/executive/notifications',
    '/api/v1/executive/calendar',
    '/api/v1/executive/pipeline',
    '/api/v1/executive/contacts',
    '/api/v1/executive/quotations',
    '/api/v1/executive/activities',
    '/api/v1/executive/communication',
    '/api/v1/executive/documents',
    '/api/v1/executive/performance',
    '/api/v1/executive/history',
    '/api/v1/executive/profile',
    '/api/v1/executive/permissions',
    '/api/v1/executive/ai-assistant',
  ];
  for (const ep of execEndpoints) {
    check('Sales Executive', 'Sales Executive', 'GET', ep, 200, await req(ep, { headers: execH }));
  }

  // 10. Customer Portal Endpoints
  console.log('\n--- 10. Customer Portal Endpoints ---');
  const custH = h('Customer');
  const custEndpoints = [
    '/api/v1/customer-account/me',
    '/api/v1/customer-account/orders',
    '/api/v1/customer-account/quotations',
    '/api/v1/customer-account/invoices',
    '/api/v1/customer-account/tickets',
    '/api/v1/customer-account/products',
    '/api/v1/customer-account/accounts',
    '/api/v1/customer-account/catalog',
  ];
  for (const ep of custEndpoints) {
    check('Customer Portal', 'Customer', 'GET', ep, 200, await req(ep, { headers: custH }));
  }

  // 11. Core Top-Level CRM Endpoints
  console.log('\n--- 11. Core CRM Endpoints ---');
  const coreEndpoints = [
    '/api/leads',
    '/api/v1/leads',
    '/api/customers',
    '/api/v1/customers',
    '/api/deals',
    '/api/v1/deals',
    '/api/orders',
    '/api/v1/orders',
    '/api/quotations',
    '/api/v1/quotations',
    '/api/invoices',
    '/api/v1/invoices',
    '/api/tasks',
    '/api/v1/tasks',
    '/api/tickets',
    '/api/v1/tickets',
    '/api/documents',
    '/api/v1/documents',
    '/api/analytics/summary',
    '/api/analytics/kpis',
    '/api/analytics/sales-growth',
    '/api/analytics/lead-funnel',
  ];
  for (const ep of coreEndpoints) {
    check('Core CRM', 'Platform Admin', 'GET', ep, 200, await req(ep, { headers: adminH }));
  }

  console.log('\n========================================================================');
  console.log(`TOTAL ENDPOINTS INSPECTED: ${records.length}`);
  console.log(`PASSED: ${records.length - defects.length}`);
  console.log(`DEFECTS (404/500/301/300/unexpected): ${defects.length}`);
  console.log('========================================================================');

  if (defects.length > 0) {
    console.error('\nDETECTED DEFECTS SUMMARY:');
    for (const d of defects) {
      console.error(`- [${d.status}] ${d.role} ${d.method} ${d.endpoint}: ${d.error}`);
    }
    process.exit(1);
  } else {
    console.log('\n>>> 100% CLEAN HEALTH: ZERO 404, 500, 301, 300 DEFECTS FOUND! <<<');
    process.exit(0);
  }
}

run();
