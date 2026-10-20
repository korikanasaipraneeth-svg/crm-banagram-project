/**
 * ARSP CRM — GLOBAL SEARCH INTEGRATION & VERIFICATION TEST SUITE
 * 
 * Verifies:
 * 1. Authoritative Backend Search API (/api/v1/search)
 * 2. Real PostgreSQL Data Queries (Leads, Customers, Deals, Tickets, Tasks, Employees)
 * 3. Multi-Tenant Boundary Enforcement (Tenant A vs Tenant B isolation)
 * 4. RBAC & Customer Role Isolation (Zero internal leak to customer accounts)
 * 5. Deduplication & Result Stability
 * 6. Latency & Performance Measurements
 * 7. Category filtering and query parameter safety
 */

const http = require('http');

const PORT = 5000;
const HOST = '127.0.0.1';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'Content-Type': 'application/json',
      ...headers,
    };
    if (postData) {
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      {
        hostname: HOST,
        port: PORT,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, headers: res.headers, data: parsed });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, data });
          }
        });
      }
    );

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function login(email, password) {
  const res = await request('POST', '/api/v1/auth/login', { email, password });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Login failed for ${email}: ${JSON.stringify(res.data)}`);
  }
  return {
    token: res.data.token,
    user: res.data.user,
  };
}

async function runTestSuite() {
  console.log('========================================================================');
  console.log('  ARSP CRM — COMPACT GLOBAL SEARCH COMPREHENSIVE AUDIT & VERIFICATION');
  console.log('========================================================================\n');

  console.log('1. Authenticating test personas across all roles...');
  const platformAdmin = await login('diana.vance@arsp.internal', 'Password123!');
  const orgAdmin = await login('arthur.p@acme.com', 'Password123!');
  const salesExec = await login('liam.c@acme.com', 'Password123!');
  const teamLead = await login('sarah.j@acme.com', 'Password123!');
  const customer = await login('rachel.green@vertextech.com', 'Password123!');
  const otherTenant = await login('test.user.123@example.com', 'Password123!');

  assert(Boolean(platformAdmin.token), 'Platform Admin session authenticated');
  assert(Boolean(orgAdmin.token), 'Organization Admin session authenticated');
  assert(Boolean(salesExec.token), 'Sales Executive session authenticated');
  assert(Boolean(teamLead.token), 'Team Lead session authenticated');
  assert(Boolean(customer.token), 'Customer Portal session authenticated');
  assert(Boolean(otherTenant.token), 'Other Tenant user authenticated');

  const adminHeaders = { Authorization: `Bearer ${orgAdmin.token}` };
  const execHeaders = { Authorization: `Bearer ${salesExec.token}` };
  const leadHeaders = { Authorization: `Bearer ${teamLead.token}` };
  const customerHeaders = { Authorization: `Bearer ${customer.token}` };
  const otherTenantHeaders = { Authorization: `Bearer ${otherTenant.token}` };

  // -------------------------------------------------------------------------
  // 2. Real Data Queries & Schema Verification
  // -------------------------------------------------------------------------
  console.log('\n2. Testing Real Data Queries against PostgreSQL database...');

  const queryTerm = 'CyberCore';
  const res1 = await request('GET', `/api/v1/search?q=${queryTerm}`, null, execHeaders);
  assert(res1.status === 200, `Search endpoint /api/v1/search?q=${queryTerm} returns 200 OK`);
  assert(res1.data?.success === true, 'Response contains success: true');
  assert(Array.isArray(res1.data?.results), 'Response results is an Array');
  assert(typeof res1.data?.totalCount === 'number', `Response contains totalCount (${res1.data?.totalCount})`);
  assert(Boolean(res1.data?.counts), 'Response contains category counts breakdown');

  // Verify item schema
  if (res1.data?.results?.length > 0) {
    const sample = res1.data.results[0];
    assert(Boolean(sample.id), `Result item has unique id (${sample.id})`);
    assert(Boolean(sample.type), `Result item has entity type (${sample.type})`);
    assert(Boolean(sample.typeLabel), `Result item has typeLabel (${sample.typeLabel})`);
    assert(Boolean(sample.title), `Result item has record title (${sample.title})`);
    assert(Boolean(sample.subtitle), `Result item has subtitle (${sample.subtitle})`);
    assert(Boolean(sample.details), `Result item has details (${sample.details})`);
    assert(Boolean(sample.targetUrl), `Result item has targetUrl (${sample.targetUrl})`);
    assert(Boolean(sample.entityId), `Result item has entityId (${sample.entityId})`);
  }

  // -------------------------------------------------------------------------
  // 3. Category Filtering
  // -------------------------------------------------------------------------
  console.log('\n3. Testing Category-Specific Filters...');
  const resLeadCat = await request('GET', `/api/v1/search?q=CyberCore&category=LEAD`, null, execHeaders);
  assert(resLeadCat.status === 200, 'GET /api/v1/search?category=LEAD returns 200');
  assert(resLeadCat.data.results.every(r => r.type === 'LEAD'), 'All filtered results have type LEAD');

  const resDealCat = await request('GET', `/api/v1/search?q=CyberCore&category=DEAL`, null, execHeaders);
  assert(resDealCat.status === 200, 'GET /api/v1/search?category=DEAL returns 200');
  assert(resDealCat.data.results.every(r => r.type === 'DEAL'), 'All filtered results have type DEAL');

  const resCustCat = await request('GET', `/api/v1/search?q=CyberCore&category=CUSTOMER`, null, execHeaders);
  assert(resCustCat.status === 200, 'GET /api/v1/search?category=CUSTOMER returns 200');
  assert(resCustCat.data.results.every(r => r.type === 'CUSTOMER'), 'All filtered results have type CUSTOMER');

  // -------------------------------------------------------------------------
  // 4. Role-Based Dynamic Route Generation
  // -------------------------------------------------------------------------
  console.log('\n4. Testing Role-Aware Target Routes...');
  const resAdminRoute = await request('GET', `/api/v1/search?q=CyberCore&category=LEAD`, null, adminHeaders);
  const sampleAdminLead = resAdminRoute.data.results.find(r => r.type === 'LEAD');
  if (sampleAdminLead) {
    assert(sampleAdminLead.targetUrl.startsWith('/app/org/leads-sales'), `Org Admin lead targetUrl points to /app/org/leads-sales (${sampleAdminLead.targetUrl})`);
  }

  const resExecRoute = await request('GET', `/api/v1/search?q=CyberCore&category=LEAD`, null, execHeaders);
  const sampleExecLead = resExecRoute.data.results.find(r => r.type === 'LEAD');
  if (sampleExecLead) {
    assert(sampleExecLead.targetUrl.startsWith('/app/executive/leads'), `Sales Exec lead targetUrl points to /app/executive/leads (${sampleExecLead.targetUrl})`);
  }

  // -------------------------------------------------------------------------
  // 5. Multi-Tenant Boundary Isolation
  // -------------------------------------------------------------------------
  console.log('\n5. Testing Multi-Tenant Boundary Isolation...');
  const resOtherTenantSearch = await request('GET', `/api/v1/search?q=CyberCore`, null, otherTenantHeaders);
  assert(resOtherTenantSearch.status === 200, 'Other tenant query returns 200');
  assert(resOtherTenantSearch.data.totalCount === 0, 'Other tenant receives 0 records for Acme CyberCore data (Zero cross-tenant leakage)');

  // -------------------------------------------------------------------------
  // 6. Customer Role RBAC & Account Isolation
  // -------------------------------------------------------------------------
  console.log('\n6. Testing Customer Role RBAC & Account Isolation...');
  const resCustomerSearch = await request('GET', `/api/v1/search?q=CyberCore`, null, customerHeaders);
  assert(resCustomerSearch.status === 200, 'Customer search returns 200');
  assert(resCustomerSearch.data.totalCount === 0, 'Customer cannot access CyberCore internal leads/deals/customers');

  const customerLeadLeak = resCustomerSearch.data.results.some(r => r.type === 'LEAD' || r.type === 'EMPLOYEE' || r.type === 'DEAL');
  assert(!customerLeadLeak, 'Zero internal employee/lead/deal records leaked to Customer role');

  // -------------------------------------------------------------------------
  // 7. Deduplication & Stability
  // -------------------------------------------------------------------------
  console.log('\n7. Testing Deduplication and Result Identifiers...');
  const ids = res1.data.results.map(r => r.id);
  const uniqueIds = new Set(ids);
  assert(ids.length === uniqueIds.size, `All ${ids.length} returned results have strictly unique item IDs`);

  // -------------------------------------------------------------------------
  // 8. Performance & Latency Benchmark
  // -------------------------------------------------------------------------
  console.log('\n8. Performance & Latency Benchmark...');
  const latencies = [];
  const testQueries = ['CyberCore', 'Quantum', 'Apex', 'Elena', 'support', 'enterprise', 'deal', 'task'];

  for (const q of testQueries) {
    const start = Date.now();
    const res = await request('GET', `/api/v1/search?q=${q}`, null, execHeaders);
    const duration = Date.now() - start;
    latencies.push(duration);
    assert(res.status === 200, `Query "${q}" executed successfully in ${duration}ms`);
  }

  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const maxLatency = Math.max(...latencies);
  const minLatency = Math.min(...latencies);

  console.log(`\n  Latency Statistics over ${testQueries.length} real queries:`);
  console.log(`    Min Latency: ${minLatency}ms`);
  console.log(`    Avg Latency: ${avgLatency}ms`);
  console.log(`    Max Latency: ${maxLatency}ms`);

  assert(avgLatency < 150, `Average database search latency (${avgLatency}ms) well below 150ms enterprise threshold`);

  // -------------------------------------------------------------------------
  // 9. Input Sanitization & SQL Injection Resilience
  // -------------------------------------------------------------------------
  console.log('\n9. Testing SQL Injection & Query Sanitization...');
  const maliciousQuery = "' OR '1'='1' -- \"; DROP TABLE leads;";
  const resSqlInj = await request('GET', `/api/v1/search?q=${encodeURIComponent(maliciousQuery)}`, null, execHeaders);
  assert(resSqlInj.status === 200, 'Malicious SQL injection input safely handled without error (200 OK)');
  assert(resSqlInj.data.success === true, 'Response remains safe JSON without server fault');

  console.log('\n========================================================================');
  console.log(`  SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
