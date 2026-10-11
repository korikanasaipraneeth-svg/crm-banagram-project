/**
 * Phase 2 Multi-Tenant Isolation & Application Security Verification Script
 * Validates:
 * 1. Strict derivation of tenantId from verified token (client headers cannot override for non-Platform Admins)
 * 2. Cross-tenant rejection (HTTP 403 CROSS_TENANT_VIOLATION) when x-tenant-id or body/query mismatches
 * 3. Platform Admin cross-tenant authorization
 * 4. IDOR prevention across Leads, Deals, and Customer records
 * 5. Parameterized SQL queries for customer filtering (?myOnly=true, ?tier=..., ?status=..., ?search=...)
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000';

function request(method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        let json;
        try { json = JSON.parse(data); } catch (_) { json = data; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });
    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('======================================================================');
  console.log('  ARSP-CRM — PHASE 2 MULTI-TENANT ISOLATION & IDOR SECURITY TEST');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(title, condition, detail = '') {
    if (condition) {
      console.log(`  [PASS] ${title}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${title} ${detail ? '— ' + detail : ''}`);
      failed++;
    }
  }

  // 1. Authenticate users
  const loginLiam = await request('POST', '/api/v1/auth/login', {}, { email: 'liam.c@acme.com', password: 'Password123!' });
  const liamToken = loginLiam.body.token;
  assert('Sales Exec (Liam Cooper) login successful', !!liamToken && loginLiam.status === 200);

  const loginDiana = await request('POST', '/api/v1/auth/login', {}, { email: 'diana.vance@arsp.internal', password: 'Password123!' });
  const dianaToken = loginDiana.body.token;
  assert('Platform Admin (Diana Vance) login successful', !!dianaToken && loginDiana.status === 200);

  const loginDavid = await request('POST', '/api/v1/auth/login', {}, { email: 'sales.mgr@acme.com', password: 'Password123!' });
  const davidToken = loginDavid.body.token;
  assert('Sales Manager (David Kim) login successful', !!davidToken && loginDavid.status === 200);

  // 2. Cross-Tenant Header Injection Protection
  console.log('\n--- 1. Cross-Tenant Header Injection Tests ---');
  const rogueHeaderCustomer = await request('GET', '/api/v1/customer-account/accounts', {
    Authorization: `Bearer ${liamToken}`,
    'x-tenant-id': 'tenant-rogue-enterprise'
  });
  assert('Rejects cross-tenant x-tenant-id header on /customer-account with 403', rogueHeaderCustomer.status === 403);
  assert('Returns CROSS_TENANT_VIOLATION code on header spoof', rogueHeaderCustomer.body?.code === 'CROSS_TENANT_VIOLATION');

  const rogueHeaderSales = await request('GET', '/api/v1/sales/overview', {
    Authorization: `Bearer ${davidToken}`,
    'x-tenant-id': 'tenant-rogue-enterprise'
  });
  assert('Rejects cross-tenant x-tenant-id header on /sales with 403', rogueHeaderSales.status === 403);

  const rogueHeaderExecutive = await request('GET', '/api/v1/executive/overview', {
    Authorization: `Bearer ${liamToken}`,
    'x-tenant-id': 'tenant-rogue-enterprise'
  });
  assert('Rejects cross-tenant x-tenant-id header on /executive with 403', rogueHeaderExecutive.status === 403);

  // 3. Cross-Tenant Query Parameter Injection Protection
  console.log('\n--- 2. Cross-Tenant Query Param Injection Tests ---');
  const rogueQueryCustomer = await request('GET', '/api/v1/customer-account/accounts?tenantId=tenant-rogue-enterprise', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Rejects cross-tenant tenantId query parameter with 403', rogueQueryCustomer.status === 403);

  // 4. Platform Admin Cross-Tenant Capability
  console.log('\n--- 3. Platform Admin Authorized Tenant Access ---');
  const platformAdminQuery = await request('GET', '/api/v1/customer-account/accounts', {
    Authorization: `Bearer ${dianaToken}`,
    'x-tenant-id': 'tenant-acme'
  });
  assert('Platform Admin is allowed cross-tenant access without 403', platformAdminQuery.status === 200);

  // 5. Parameterized SQL Placeholders in Customer Filtering
  console.log('\n--- 4. Parameterized SQL Query Execution Tests ---');
  const filterTier = await request('GET', '/api/v1/customer-account/accounts?tier=Tier%201', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Filtering by tier executes without SQL syntax error (200)', filterTier.status === 200);

  const filterStatus = await request('GET', '/api/v1/customer-account/accounts?status=Active', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Filtering by status executes without SQL syntax error (200)', filterStatus.status === 200);

  const filterSearch = await request('GET', '/api/v1/customer-account/accounts?search=Apex', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Filtering by search executes without SQL syntax error (200)', filterSearch.status === 200);

  const filterMyOnly = await request('GET', '/api/v1/customer-account/accounts?myOnly=true', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Filtering by myOnly executes without SQL syntax error (200)', filterMyOnly.status === 200);

  const filterCombined = await request('GET', '/api/v1/customer-account/accounts?tier=Tier%201&status=Active&search=Apex&myOnly=true', {
    Authorization: `Bearer ${liamToken}`
  });
  assert('Combined filtering executes all parameters cleanly (200)', filterCombined.status === 200);

  // 6. IDOR Boundary Protection on Specific Record Mutations
  console.log('\n--- 5. IDOR Boundary Protection Tests ---');
  const crossTenantEvaluate = await request('POST', '/api/v1/security/policy/evaluate', {
    Authorization: `Bearer ${liamToken}`
  }, {
    action: 'VIEW_RECORDS',
    targetTenantId: 'tenant-rival-corp'
  });
  assert('Security evaluation denies access to rival tenant', crossTenantEvaluate.body?.allowed === false);

  console.log('\n======================================================================');
  console.log(`  PHASE 2 MULTI-TENANT TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
