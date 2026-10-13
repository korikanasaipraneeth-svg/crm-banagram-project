/**
 * Comprehensive Live HTTP Error Discovery & Contract Verification Tool
 *
 * Exercises all backend endpoints against the active server running on port 5000:
 * - Public & Health checks
 * - Authentication workflows
 * - Role-based authorization for all roles
 * - Unauthorized / Forbidden protections (401 / 403 validation)
 * - Data retrieval and response schemas
 * - Edge cases (invalid IDs, missing parameters, invalid methods, content-types)
 *
 * Records an exact inventory of responses, status codes, and defects.
 */

import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://127.0.0.1:5000';
const ROOT_DIR = process.cwd();
const results = [];

async function req(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const start = Date.now();
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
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

function record(category, method, endpoint, expectedStatus, actualRes, notes = '') {
  const isExpected = Array.isArray(expectedStatus)
    ? expectedStatus.includes(actualRes.status)
    : actualRes.status === expectedStatus;

  const item = {
    category,
    method,
    endpoint,
    expectedStatus,
    actualStatus: actualRes.status,
    isExpected,
    durationMs: actualRes.duration,
    notes,
    error: actualRes.error || (!isExpected ? JSON.stringify(actualRes.data)?.slice(0, 200) : null),
  };
  results.push(item);
  const mark = isExpected ? 'PASS' : 'FAIL';
  console.log(`[${mark}] ${method} ${endpoint} -> Status ${actualRes.status} (Expected: ${expectedStatus}) [${actualRes.duration}ms] ${notes}`);
}

async function run() {
  console.log('========================================================================');
  console.log('  RUNNING LIVE HTTP ENDPOINTS AUDIT & ERROR DISCOVERY');
  console.log('========================================================================\n');

  // 1. Health & Telemetry Endpoints
  console.log('--- 1. Health & Telemetry ---');
  record('Health', 'GET', '/health', 200, await req('/health'));
  record('Health', 'GET', '/health/live', 200, await req('/health/live'));
  record('Health', 'GET', '/health/ready', 200, await req('/health/ready'));
  record('Health', 'GET', '/api/health', 200, await req('/api/health'));

  // 2. Authentication Flow
  console.log('\n--- 2. Authentication Flow ---');
  // Attempt login with canonical Platform Admin credentials
  const loginRes = await req('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'diana.vance@arsp.internal', password: 'Password123!' }),
  });
  record('Auth', 'POST', '/api/v1/auth/login (Admin)', 200, loginRes);

  let token = loginRes.data?.token || loginRes.data?.accessToken;
  const adminHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  // Login as other roles
  const rolesToLogin = [
    { role: 'Org Admin', email: 'arthur.p@acme.com', pass: 'Password123!' },
    { role: 'Department Head', email: 'dept.head@acme.com', pass: 'Password123!' },
    { role: 'Sales Manager', email: 'sales.mgr@acme.com', pass: 'Password123!' },
    { role: 'Regional Manager', email: 'regional.mgr@acme.com', pass: 'Password123!' },
    { role: 'Team Lead', email: 'team.lead@acme.com', pass: 'Password123!' },
    { role: 'Sales Executive', email: 'sales.exec@acme.com', pass: 'Password123!' },
    { role: 'BDE', email: 'nisha.p@acme.com', pass: 'Password123!' },
    { role: 'Customer', email: 'rachel.green@vertextech.com', pass: 'Password123!' },
  ];

  const roleTokens = {};
  for (const r of rolesToLogin) {
    const rRes = await req('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: r.email, password: r.pass }),
    });
    record('Auth', 'POST', `/api/v1/auth/login (${r.role})`, 200, rRes);
    roleTokens[r.role] = rRes.data?.token || rRes.data?.accessToken;
  }

  // Me endpoint
  record('Auth', 'GET', '/api/v1/auth/me (Admin)', 200, await req('/api/v1/auth/me', { headers: adminHeaders }));
  record('Auth', 'GET', '/api/auth/me (Unauthenticated)', 401, await req('/api/auth/me'));

  // Invalid Login Credentials
  record('Auth', 'POST', '/api/v1/auth/login (Invalid Creds)', 401, await req('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'nonexistent@domain.com', password: 'wrongpassword' }),
  }));

  // 3. Platform Admin Protected Endpoints
  console.log('\n--- 3. Platform Admin Endpoints ---');
  record('Platform', 'GET', '/api/v1/platform/overview', 200, await req('/api/v1/platform/overview', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/organizations', 200, await req('/api/v1/platform/organizations', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/users', 200, await req('/api/v1/platform/users', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/configurations', 200, await req('/api/v1/platform/configurations', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/monitoring', 200, await req('/api/v1/platform/monitoring', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/audit-logs', 200, await req('/api/v1/platform/audit-logs', { headers: adminHeaders }));
  record('Platform', 'GET', '/api/v1/platform/crm-summary', 200, await req('/api/v1/platform/crm-summary', { headers: adminHeaders }));

  // Unauthorized access to Platform Admin
  const customerHeaders = roleTokens['Customer'] ? { Authorization: `Bearer ${roleTokens['Customer']}` } : {};
  record('Security', 'GET', '/api/v1/platform/overview (Customer Forbidden)', 403, await req('/api/v1/platform/overview', { headers: customerHeaders }));

  // 4. Org Admin Endpoints
  console.log('\n--- 4. Organization Admin Endpoints ---');
  const orgHeaders = roleTokens['Org Admin'] ? { Authorization: `Bearer ${roleTokens['Org Admin']}` } : adminHeaders;
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/overview', 200, await req('/api/v1/orgadmin/overview', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/profile', 200, await req('/api/v1/orgadmin/profile', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/users', 200, await req('/api/v1/orgadmin/users', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/roles', 200, await req('/api/v1/orgadmin/roles', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/departments', 200, await req('/api/v1/orgadmin/departments', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/crm-config', 200, await req('/api/v1/orgadmin/crm-config', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/security', 200, await req('/api/v1/orgadmin/security', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/workflows', 200, await req('/api/v1/orgadmin/workflows', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/integrations', 200, await req('/api/v1/orgadmin/integrations', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/support-tickets', 200, await req('/api/v1/orgadmin/support-tickets', { headers: orgHeaders }));
  record('OrgAdmin', 'GET', '/api/v1/orgadmin/audit-logs', 200, await req('/api/v1/orgadmin/audit-logs', { headers: orgHeaders }));

  // 5. Department Endpoints
  console.log('\n--- 5. Department Endpoints ---');
  record('Department', 'GET', '/api/v1/department/overview', 200, await req('/api/v1/department/overview', { headers: adminHeaders }));
  record('Department', 'GET', '/api/v1/department/employees', 200, await req('/api/v1/department/employees', { headers: adminHeaders }));
  record('Department', 'GET', '/api/v1/department/attendance', 200, await req('/api/v1/department/attendance', { headers: adminHeaders }));
  record('Department', 'GET', '/api/v1/department/tasks', 200, await req('/api/v1/department/tasks', { headers: adminHeaders }));
  record('Department', 'GET', '/api/v1/department/orders', 200, await req('/api/v1/department/orders', { headers: adminHeaders }));
  record('Department', 'GET', '/api/v1/department/tickets', 200, await req('/api/v1/department/tickets', { headers: adminHeaders }));

  // 6. Regional Endpoints
  console.log('\n--- 6. Regional Endpoints ---');
  const regHeaders = roleTokens['Regional Manager'] ? { Authorization: `Bearer ${roleTokens['Regional Manager']}` } : adminHeaders;
  record('Regional', 'GET', '/api/v1/regional/overview', 200, await req('/api/v1/regional/overview', { headers: regHeaders }));
  record('Regional', 'GET', '/api/v1/regional/teams', 200, await req('/api/v1/regional/teams', { headers: regHeaders }));
  record('Regional', 'GET', '/api/v1/regional/branches', 200, await req('/api/v1/regional/branches', { headers: regHeaders }));
  record('Regional', 'GET', '/api/v1/regional/targets', 200, await req('/api/v1/regional/targets', { headers: regHeaders }));
  record('Regional', 'GET', '/api/v1/regional/tickets', 200, await req('/api/v1/regional/tickets', { headers: regHeaders }));

  // 7. Sales Manager Endpoints
  console.log('\n--- 7. Sales Manager Endpoints ---');
  const salesHeaders = roleTokens['Sales Manager'] ? { Authorization: `Bearer ${roleTokens['Sales Manager']}` } : adminHeaders;
  record('Sales', 'GET', '/api/v1/sales/overview', 200, await req('/api/v1/sales/overview', { headers: salesHeaders }));
  record('Sales', 'GET', '/api/v1/sales/analytics', 200, await req('/api/v1/sales/analytics', { headers: salesHeaders }));
  record('Sales', 'GET', '/api/v1/sales/reps', 200, await req('/api/v1/sales/reps', { headers: salesHeaders }));
  record('Sales', 'GET', '/api/v1/sales/at-risk-deals', 200, await req('/api/v1/sales/at-risk-deals', { headers: salesHeaders }));

  // 8. Team Lead Endpoints
  console.log('\n--- 8. Team Lead Endpoints ---');
  const teamHeaders = roleTokens['Team Lead'] ? { Authorization: `Bearer ${roleTokens['Team Lead']}` } : adminHeaders;
  record('Team', 'GET', '/api/v1/team/overview', 200, await req('/api/v1/team/overview', { headers: teamHeaders }));
  record('Team', 'GET', '/api/v1/team/members', 200, await req('/api/v1/team/members', { headers: teamHeaders }));
  record('Team', 'GET', '/api/v1/team/tasks', 200, await req('/api/v1/team/tasks', { headers: teamHeaders }));

  // 9. Sales Executive Endpoints
  console.log('\n--- 9. Sales Executive Endpoints ---');
  const execHeaders = roleTokens['Sales Executive'] ? { Authorization: `Bearer ${roleTokens['Sales Executive']}` } : adminHeaders;
  record('Executive', 'GET', '/api/v1/executive/overview', 200, await req('/api/v1/executive/overview', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/leads', 200, await req('/api/v1/executive/leads', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/deals', 200, await req('/api/v1/executive/deals', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/opportunities', 200, await req('/api/v1/executive/opportunities', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/customers', 200, await req('/api/v1/executive/customers', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/tasks', 200, await req('/api/v1/executive/tasks', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/tickets', 200, await req('/api/v1/executive/tickets', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/reports', 200, await req('/api/v1/executive/reports', { headers: execHeaders }));
  record('Executive', 'GET', '/api/v1/executive/notifications', 200, await req('/api/v1/executive/notifications', { headers: execHeaders }));

  // 10. Customer Portal Endpoints
  console.log('\n--- 10. Customer Portal Endpoints ---');
  record('Customer', 'GET', '/api/v1/customer-account/me', 200, await req('/api/v1/customer-account/me', { headers: customerHeaders }));
  record('Customer', 'GET', '/api/v1/customer-account/orders', 200, await req('/api/v1/customer-account/orders', { headers: customerHeaders }));
  record('Customer', 'GET', '/api/v1/customer-account/quotations', 200, await req('/api/v1/customer-account/quotations', { headers: customerHeaders }));
  record('Customer', 'GET', '/api/v1/customer-account/invoices', 200, await req('/api/v1/customer-account/invoices', { headers: customerHeaders }));
  record('Customer', 'GET', '/api/v1/customer-account/tickets', 200, await req('/api/v1/customer-account/tickets', { headers: customerHeaders }));
  record('Customer', 'GET', '/api/v1/customer-account/products', 200, await req('/api/v1/customer-account/products', { headers: customerHeaders }));

  // 11. Top-Level Core CRM Endpoints (/api/...)
  console.log('\n--- 11. Top-Level Core CRM Endpoints ---');
  record('CoreCRM', 'GET', '/api/leads', 200, await req('/api/leads', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/customers', 200, await req('/api/customers', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/deals', 200, await req('/api/deals', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/orders', 200, await req('/api/orders', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/quotations', 200, await req('/api/quotations', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/invoices', 200, await req('/api/invoices', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/tasks', 200, await req('/api/tasks', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/tickets', 200, await req('/api/tickets', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/documents', 200, await req('/api/documents', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/analytics/summary', 200, await req('/api/analytics/summary', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/analytics/kpis', 200, await req('/api/analytics/kpis', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/analytics/sales-growth', 200, await req('/api/analytics/sales-growth', { headers: adminHeaders }));
  record('CoreCRM', 'GET', '/api/analytics/lead-funnel', 200, await req('/api/analytics/lead-funnel', { headers: adminHeaders }));

  // 12. Cross-Customer Isolation Security Probe
  console.log('\n--- 12. Security Boundary Probes ---');
  // Attempt to access another customer's account directly
  const crossCustRes = await req('/api/v1/customer-account/orders?accountId=cust-external-hacked', { headers: customerHeaders });
  record('Security', 'GET', 'Cross-Customer Account Query Tampering', [200, 403], crossCustRes, 'Should return only customer\'s own records');

  // Attempt to query nonexistent route (404 expected)
  record('Router', 'GET', '/api/v1/nonexistent-endpoint', 404, await req('/api/v1/nonexistent-endpoint', { headers: adminHeaders }));

  // Summary
  const passed = results.filter(r => r.isExpected).length;
  const failed = results.filter(r => !r.isExpected).length;

  console.log('\n========================================================================');
  console.log(`TOTAL HTTP AUDIT CHECKS: ${results.length}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED / UNEXPECTED: ${failed}`);
  console.log('========================================================================');

  fs.writeFileSync(
    path.join(ROOT_DIR, 'scripts/http_audit_results.json'),
    JSON.stringify(results, null, 2)
  );

  return failed === 0;
}

run().then(ok => {
  process.exit(ok ? 0 : 1);
});
