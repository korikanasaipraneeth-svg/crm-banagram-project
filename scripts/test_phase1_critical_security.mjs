/**
 * Phase 1 Critical Security & Data Integrity Verification Test Suite
 * Tests:
 * 1. Audit Item 1: Platform Admin fallback data and error state handling
 * 2. Audit Item 2: Customer Portal and Customer API data isolation (Positive & Negative tests)
 * 3. Audit Item 3: Credentials and configuration (.env files, git history, secret audit)
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

// Load backend environment
const backendEnvPath = path.resolve('backend/.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
}
process.env.NODE_ENV = 'test';
process.env.ENABLE_DEMO_AUTH = 'true';

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName}${details ? ` -> ${details}` : ''}`);
    failed++;
  }
}

async function run() {
  console.log('========================================================================');
  console.log('  PHASE 1: CRITICAL DATA INTEGRITY & APPLICATION SECURITY TEST SUITE    ');
  console.log('========================================================================\n');

  // Dynamically import compiled modules
  const { app } = await import('../backend/dist/index.js');
  const { generateToken } = await import('../backend/dist/auth/crypto.js');

  // Start test server on random port
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  function apiRequest(method, endpoint, token = null, body = null) {
    return new Promise((resolve, reject) => {
      const url = new URL(endpoint, baseUrl);
      const headers = {
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-acme',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const req = http.request(url, { method, headers }, (res) => {
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            resolve({ status: res.statusCode, data });
          } catch {
            resolve({ status: res.statusCode, raw });
          }
        });
      });
      req.on('error', reject);
      if (body) {
        req.write(JSON.stringify(body));
      }
      req.end();
    });
  }

  try {
    // =========================================================================
    // SECTION 1: AUDIT ITEM 1 — Platform Admin Dashboard Fallback Data & Error Handling
    // =========================================================================
    console.log('[SECTION 1] Audit Item 1: Platform Admin Dashboard Data Integrity');

    // 1.1 Source code verification: DEFAULT_DASHBOARD_OVERVIEW is NOT used as fallback in PlatformAdminDashboard.tsx
    const platformAdminCode = fs.readFileSync('frontend/src/pages/dashboards/PlatformAdminDashboard.tsx', 'utf-8');
    assert(
      !platformAdminCode.includes('DEFAULT_DASHBOARD_OVERVIEW'),
      'PlatformAdminDashboard.tsx does NOT import or reference DEFAULT_DASHBOARD_OVERVIEW',
      'DEFAULT_DASHBOARD_OVERVIEW found in PlatformAdminDashboard.tsx'
    );

    // 1.2 Explicit error banner & state verification
    assert(
      platformAdminCode.includes('Platform Telemetry Unavailable') &&
      platformAdminCode.includes('isStaleData') &&
      platformAdminCode.includes('Displaying verified cached data from'),
      'PlatformAdminDashboard renders explicit error state on failure and stale indicator on cached snapshot',
      'Missing explicit error state or stale banner in JSX'
    );

    // 1.3 Preservation of legitimate empty list
    assert(
      platformAdminCode.includes('Array.isArray(data.organizations?.list) ? data.organizations.list : []'),
      'PlatformAdminDashboard preserves legitimate empty lists without injecting fake tenants',
      'Empty list preservation pattern not found'
    );

    // 1.4 Test Backend API: Platform Admin overview endpoint with Platform Admin token
    const platformAdminToken = generateToken({
      sub: 'u-platform-admin',
      email: 'diana.vance@arsp.internal',
      name: 'Diana Vance',
      role: 'Platform Admin',
      tenantId: 'tenant-acme'
    });

    const overviewRes = await apiRequest('GET', '/api/v1/platform-admin/dashboard/overview', platformAdminToken);
    assert(
      overviewRes.status === 200 && overviewRes.data?.success === true && overviewRes.data?.organizations !== undefined,
      'Platform Admin overview endpoint returns authoritative telemetry response (HTTP 200)',
      `Status: ${overviewRes.status}`
    );

    // 1.5 Non-Platform Admin cannot access Platform Admin API
    const nonAdminToken = generateToken({
      sub: 'u-user-sales',
      email: 'sales@acme.com',
      name: 'Sales Rep',
      role: 'Sales Executive',
      tenantId: 'tenant-acme'
    });
    const unauthOverviewRes = await apiRequest('GET', '/api/v1/platform-admin/dashboard/overview', nonAdminToken);
    assert(
      unauthOverviewRes.status === 403,
      'Non-Platform Admin token is strictly blocked from Platform Admin overview (HTTP 403)',
      `Status: ${unauthOverviewRes.status}`
    );

    console.log();

    // =========================================================================
    // SECTION 2: AUDIT ITEM 2 — Customer Portal & Customer Record Isolation
    // =========================================================================
    console.log('[SECTION 2] Audit Item 2: Customer Account Data Isolation');

    const customerAToken = generateToken({
      sub: 'u-cust-a',
      email: 'customer.a@acme.com',
      name: 'Customer A Lead',
      role: 'Customer',
      tenantId: 'tenant-acme',
      customerId: 'cust-acme-1'
    });

    const customerBToken = generateToken({
      sub: 'u-cust-b',
      email: 'customer.b@apex.com',
      name: 'Customer B Lead',
      role: 'Customer',
      tenantId: 'tenant-acme',
      customerId: 'cust-apex-corp'
    });

    const unlinkedCustToken = generateToken({
      sub: 'u-cust-unlinked',
      email: 'unlinked@external.com',
      name: 'Unlinked Customer',
      role: 'Customer',
      tenantId: 'tenant-acme',
      customerId: undefined
    });

    // 2.1 Positive Test: Customer A accesses Customer A account
    const custAOwnRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-acme-1', customerAToken);
    assert(
      custAOwnRes.status === 200 && custAOwnRes.data?.account?.id === 'cust-acme-1',
      'Positive: Customer A successfully accesses their own account (HTTP 200)',
      `Status: ${custAOwnRes.status}`
    );

    // 2.2 Negative Test: Customer A attempts to access Customer B account
    const custAToBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp', customerAToken);
    assert(
      custAToBRes.status === 403 && custAToBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A attempting to access Customer B account is blocked with HTTP 403 (CUSTOMER_ISOLATION_VIOLATION)',
      `Status: ${custAToBRes.status}, Code: ${custAToBRes.data?.code}`
    );

    // 2.3 Negative Test: Customer A attempts to access Customer B orders
    const custAOrdersBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp/orders', customerAToken);
    assert(
      custAOrdersBRes.status === 403 && custAOrdersBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A cannot read Customer B orders (HTTP 403)',
      `Status: ${custAOrdersBRes.status}`
    );

    // 2.4 Negative Test: Customer A attempts to access Customer B invoices
    const custAInvoicesBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp/invoices', customerAToken);
    assert(
      custAInvoicesBRes.status === 403 && custAInvoicesBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A cannot read Customer B invoices (HTTP 403)',
      `Status: ${custAInvoicesBRes.status}`
    );

    // 2.5 Negative Test: Customer A attempts to access Customer B tickets
    const custATicketsBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp/tickets', customerAToken);
    assert(
      custATicketsBRes.status === 403 && custATicketsBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A cannot read Customer B support tickets (HTTP 403)',
      `Status: ${custATicketsBRes.status}`
    );

    // 2.6 Negative Test: Customer A attempts to access Customer B contacts
    const custAContactsBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp/contacts', customerAToken);
    assert(
      custAContactsBRes.status === 403 && custAContactsBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A cannot read Customer B contacts (HTTP 403)',
      `Status: ${custAContactsBRes.status}`
    );

    // 2.7 Negative Test: Customer A attempts to access Customer B details
    const custADetailsBRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-apex-corp/details', customerAToken);
    assert(
      custADetailsBRes.status === 403 && custADetailsBRes.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Customer A cannot read Customer B details (HTTP 403)',
      `Status: ${custADetailsBRes.status}`
    );

    // 2.8 Negative Test: Body Tampering / Spoofing: Customer A tries to post order with accountId: cust-apex-corp
    const custASpoofOrder = await apiRequest('POST', '/api/v1/customer-account/accounts/cust-acme-1/orders', customerAToken, {
      accountId: 'cust-apex-corp',
      productId: 'prod-1',
      quantity: 1,
    });
    assert(
      custASpoofOrder.status === 403 && custASpoofOrder.data?.code === 'CUSTOMER_ISOLATION_VIOLATION',
      'Negative: Body tampering with mismatched accountId is rejected (HTTP 403)',
      `Status: ${custASpoofOrder.status}`
    );

    // 2.9 Negative Test: Unlinked customer session cannot access accounts
    const unlinkedRes = await apiRequest('GET', '/api/v1/customer-account/accounts/cust-acme-1', unlinkedCustToken);
    assert(
      unlinkedRes.status === 403 && unlinkedRes.data?.code === 'CUSTOMER_NOT_LINKED',
      'Negative: Customer without linked customerId is blocked (HTTP 403 CUSTOMER_NOT_LINKED)',
      `Status: ${unlinkedRes.status}`
    );

    // 2.10 Directory Isolation: Customer A calling /accounts only gets Customer A
    const custADirectory = await apiRequest('GET', '/api/v1/customer-account/accounts', customerAToken);
    assert(
      custADirectory.status === 200 &&
      custADirectory.data?.accounts?.length === 1 &&
      custADirectory.data?.accounts[0]?.id === 'cust-acme-1',
      'Directory Isolation: Customer A calling /accounts receives ONLY Customer A record (1 account)',
      `Count: ${custADirectory.data?.accounts?.length}, ID: ${custADirectory.data?.accounts?.[0]?.id}`
    );

    // 2.11 Customer Portal UI Verification
    const customerPortalCode = fs.readFileSync('frontend/src/pages/dashboards/CustomerPortal.tsx', 'utf-8');
    assert(
      customerPortalCode.includes('isCustomerUser && !customerId') &&
      customerPortalCode.includes('Customer Account Not Linked'),
      'CustomerPortal.tsx contains strict unlinked customer security guard and UI notice',
      'Unlinked customer check missing in CustomerPortal.tsx'
    );

    console.log();

    // =========================================================================
    // SECTION 3: AUDIT ITEM 3 — Credentials and Configuration (.env & Secret Audit)
    // =========================================================================
    console.log('[SECTION 3] Audit Item 3: Credentials and Configuration Audit');

    // 3.1 Check .gitignore
    const gitignoreContent = fs.readFileSync('.gitignore', 'utf-8');
    assert(
      gitignoreContent.includes('.env') && gitignoreContent.includes('backend/.env'),
      '.gitignore properly excludes root .env and backend/.env',
      '.gitignore missing .env entries'
    );

    // 3.2 Check git history for committed .env files
    const gitEnvLog = execSync('git log --all --full-history --diff-filter=A -- "**/.env" ".env"', { encoding: 'utf-8' }).trim();
    assert(
      gitEnvLog === '',
      'Git history audit: .env files have NEVER been committed to git history',
      `Unexpected commits found: ${gitEnvLog}`
    );

    // 3.3 Check local .env for live Google client secrets
    const rootEnvContent = fs.readFileSync('.env', 'utf-8');
    assert(
      !rootEnvContent.includes('GOCSPX-'),
      '.env file does NOT contain active Google OAuth client secrets (GOCSPX-)',
      'GOCSPX secret string detected in .env'
    );

    // 3.4 Check backend/.env
    const backendEnvContent = fs.readFileSync('backend/.env', 'utf-8');
    assert(
      !backendEnvContent.includes('GOCSPX-') && !backendEnvContent.includes('AIzaSy'),
      'backend/.env contains sanitized development configuration with no exposed live keys',
      'Live keys detected in backend/.env'
    );

    console.log();
  } finally {
    server.close();
  }

  console.log('========================================================================');
  console.log(`  PHASE 1 TEST EXECUTION SUMMARY: ${passed} PASSED, ${failed} FAILED     `);
  console.log('========================================================================');

  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

run().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
