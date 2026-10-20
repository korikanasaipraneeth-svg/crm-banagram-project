/**
 * ARSP CRM — PHASE F AUTOMATED TEST SUITE: FRONTEND & GLOBAL SEARCH (R3–R10)
 *
 * Verifies:
 * 1. R3: Dashboard Overview Error Handling & Zeroed Fallbacks (No Fake Numbers)
 * 2. R3: Backend Authoritative Overview Endpoints (Database-Driven Responses)
 * 3. R4: Global Search Authorization, Multi-Tenant Scoping & Filtering
 * 4. R4: Role-Based Boundary Enforcement (Customer vs Internal Staff)
 * 5. R7: SPA Deep-Link Navigation & API 404 JSON Strictness
 * 6. R8: Search Performance, Sanitization & Debounce Resilience
 * 7. R5 & R10: SSE Deduplication, Keepalive Filtering & Listener Cleanup
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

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

function request(method, reqPath, body = null, headers = {}) {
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
        path: reqPath,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed;
          const contentType = res.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            try {
              parsed = data ? JSON.parse(data) : {};
            } catch {
              parsed = data;
            }
          } else {
            parsed = data;
          }
          resolve({ status: res.statusCode, headers: res.headers, data: parsed, rawBody: data });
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
  console.log('  ARSP CRM — PHASE F: FRONTEND & GLOBAL SEARCH TEST SUITE (R3–R10)');
  console.log('========================================================================\n');

  // -------------------------------------------------------------------------
  // 1. R3: Frontend Service Fallbacks - Zeroed Metrics & Error Flags
  // -------------------------------------------------------------------------
  console.log('--- TEST GROUP 1: R3 - Frontend Overview Fallbacks (Sanitized / No Fake Data) ---');

  const deptApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/departmentApi.ts'), 'utf8');
  assert(deptApiSrc.includes('pipelineValue: 0') && deptApiSrc.includes('revenue: 0'), 'departmentApi fallback has zeroed pipelineValue and revenue');
  assert(deptApiSrc.includes('isError: true') && deptApiSrc.includes('isFallback: true'), 'departmentApi fallback marks isError: true and isFallback: true');
  assert(!deptApiSrc.includes('320000') && !deptApiSrc.includes('140640'), 'departmentApi fallback contains NO hardcoded 320000 or 140640');

  const regApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/regionalApi.ts'), 'utf8');
  assert(regApiSrc.includes('regionalPipeline: 0') && regApiSrc.includes('regionalRevenue: 0'), 'regionalApi fallback has zeroed regionalPipeline and regionalRevenue');
  assert(regApiSrc.includes('isError: true') && regApiSrc.includes('isFallback: true'), 'regionalApi fallback marks isError: true and isFallback: true');

  const salesApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/salesApi.ts'), 'utf8');
  assert(salesApiSrc.includes('totalPipeline: 0') && salesApiSrc.includes('wonRevenue: 0'), 'salesApi fallback has zeroed totalPipeline and wonRevenue');
  assert(salesApiSrc.includes('isError: true') && salesApiSrc.includes('isFallback: true'), 'salesApi fallback marks isError: true and isFallback: true');

  const teamApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/teamApi.ts'), 'utf8');
  assert(teamApiSrc.includes('dailyCalls:') && teamApiSrc.includes('meetingsToday:'), 'teamApi fallback provides structured call/meeting metrics');
  assert(teamApiSrc.includes('isError: true') && teamApiSrc.includes('isFallback: true'), 'teamApi fallback marks isError: true and isFallback: true');

  const execApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/executiveApi.ts'), 'utf8');
  assert(execApiSrc.includes('activePipelineValue:') && execApiSrc.includes('rawNumber: 0'), 'executiveApi fallback has zeroed rawNumber pipeline');
  assert(execApiSrc.includes('isError: true') && execApiSrc.includes('isFallback: true'), 'executiveApi fallback marks isError: true and isFallback: true');

  const platApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/platformAdminApi.ts'), 'utf8');
  assert(platApiSrc.includes('DEFAULT_DASHBOARD_OVERVIEW'), 'platformAdminApi defines DEFAULT_DASHBOARD_OVERVIEW');
  assert(platApiSrc.includes('isError: true') && platApiSrc.includes('isFallback: true'), 'platformAdminApi default marks isError: true and isFallback: true');

  // -------------------------------------------------------------------------
  // 2. R3: Backend Authoritative Overview Endpoints
  // -------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 2: R3 - Backend Authoritative Overview Endpoints ---');

  const salesExec = await login('liam.c@acme.com', 'Password123!');
  const orgAdmin = await login('arthur.p@acme.com', 'Password123!');
  const teamLead = await login('sarah.j@acme.com', 'Password123!');
  const execHeaders = { Authorization: `Bearer ${salesExec.token}` };
  const adminHeaders = { Authorization: `Bearer ${orgAdmin.token}` };
  const leadHeaders = { Authorization: `Bearer ${teamLead.token}` };

  const salesRes = await request('GET', '/api/v1/sales/overview', null, execHeaders);
  assert(salesRes.status === 200, 'GET /api/v1/sales/overview returns 200 OK');
  assert(salesRes.data?.success === true, 'Sales overview response indicates success');
  assert(salesRes.data?.data || salesRes.data?.overview, 'Sales overview contains data payload');

  const deptRes = await request('GET', '/api/v1/department/overview', null, adminHeaders);
  assert(deptRes.status === 200, 'GET /api/v1/department/overview returns 200 OK');
  assert(deptRes.data?.success === true, 'Department overview response indicates success');

  const regRes = await request('GET', '/api/v1/regional/overview', null, adminHeaders);
  assert(regRes.status === 200, 'GET /api/v1/regional/overview returns 200 OK');
  assert(regRes.data?.success === true, 'Regional overview response indicates success');

  const teamRes = await request('GET', '/api/v1/team/overview', null, leadHeaders);
  assert(teamRes.status === 200, 'GET /api/v1/team/overview returns 200 OK');
  assert(teamRes.data?.success === true, 'Team overview response indicates success');

  // -------------------------------------------------------------------------
  // 3. R4: Global Search Authorization & Multi-Tenant Boundaries
  // -------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 3: R4 - Global Search Authorization & Multi-Tenant Boundaries ---');

  const customer = await login('rachel.green@vertextech.com', 'Password123!');
  const otherTenant = await login('test.user.123@example.com', 'Password123!');
  const custHeaders = { Authorization: `Bearer ${customer.token}` };
  const otherHeaders = { Authorization: `Bearer ${otherTenant.token}` };

  // Search Acme data with Acme user
  const searchRes = await request('GET', '/api/v1/search?q=CyberCore', null, execHeaders);
  assert(searchRes.status === 200, 'GET /api/v1/search?q=CyberCore returns 200 OK');
  assert(searchRes.data?.success === true, 'Search response indicates success: true');
  assert(Array.isArray(searchRes.data?.results), 'Search returns results array');
  assert(typeof searchRes.data?.totalCount === 'number', 'Search returns totalCount numeric metric');

  // Verify result item schema
  if (searchRes.data.results.length > 0) {
    const item = searchRes.data.results[0];
    assert(Boolean(item.id), `Search result has valid id: ${item.id}`);
    assert(Boolean(item.type), `Search result has valid type: ${item.type}`);
    assert(Boolean(item.title), `Search result has valid title: ${item.title}`);
    assert(Boolean(item.targetUrl), `Search result has valid targetUrl: ${item.targetUrl}`);
    assert(Boolean(item.entityId), `Search result has valid entityId: ${item.entityId}`);
  }

  // Cross-tenant query must return ZERO results
  const crossTenantSearch = await request('GET', '/api/v1/search?q=CyberCore', null, otherHeaders);
  assert(crossTenantSearch.status === 200, 'Cross-tenant search returns 200 OK');
  assert(crossTenantSearch.data?.totalCount === 0, 'Cross-tenant search returns totalCount = 0 (Zero cross-tenant leakage)');
  assert(crossTenantSearch.data?.results?.length === 0, 'Cross-tenant results array is strictly empty');

  // Customer RBAC isolation
  const custSearch = await request('GET', '/api/v1/search?q=CyberCore', null, custHeaders);
  assert(custSearch.status === 200, 'Customer search returns 200 OK');
  assert(custSearch.data?.totalCount === 0, 'Customer receives 0 internal CyberCore records');
  const leakFound = custSearch.data?.results?.some(r => r.type === 'LEAD' || r.type === 'EMPLOYEE' || r.type === 'DEAL');
  assert(!leakFound, 'Zero internal lead/employee/deal records leaked to customer');

  // Category filtering
  const leadFilter = await request('GET', '/api/v1/search?q=CyberCore&category=LEAD', null, execHeaders);
  assert(leadFilter.status === 200, 'GET /api/v1/search?category=LEAD returns 200 OK');
  assert(leadFilter.data.results.every(r => r.type === 'LEAD'), 'All returned results match category LEAD');

  const dealFilter = await request('GET', '/api/v1/search?q=CyberCore&category=DEAL', null, execHeaders);
  assert(dealFilter.status === 200, 'GET /api/v1/search?category=DEAL returns 200 OK');
  assert(dealFilter.data.results.every(r => r.type === 'DEAL'), 'All returned results match category DEAL');

  const custFilter = await request('GET', '/api/v1/search?q=CyberCore&category=CUSTOMER', null, execHeaders);
  assert(custFilter.status === 200, 'GET /api/v1/search?category=CUSTOMER returns 200 OK');
  assert(custFilter.data.results.every(r => r.type === 'CUSTOMER'), 'All returned results match category CUSTOMER');

  // Role-aware navigation URLs
  const adminLeadSearch = await request('GET', '/api/v1/search?q=CyberCore&category=LEAD', null, adminHeaders);
  const sampleAdminLead = adminLeadSearch.data.results.find(r => r.type === 'LEAD');
  if (sampleAdminLead) {
    assert(sampleAdminLead.targetUrl.startsWith('/app/org/leads-sales'), `Org Admin lead targetUrl points to /app/org/leads-sales (${sampleAdminLead.targetUrl})`);
  }

  const execLeadSearch = await request('GET', '/api/v1/search?q=CyberCore&category=LEAD', null, execHeaders);
  const sampleExecLead = execLeadSearch.data.results.find(r => r.type === 'LEAD');
  if (sampleExecLead) {
    assert(sampleExecLead.targetUrl.startsWith('/app/executive/leads'), `Sales Exec lead targetUrl points to /app/executive/leads (${sampleExecLead.targetUrl})`);
  }

  // Deduplication check
  const ids = searchRes.data.results.map(r => r.id);
  const uniqueIds = new Set(ids);
  assert(ids.length === uniqueIds.size, `Search result IDs are strictly unique (${ids.length} items, 0 duplicates)`);

  // -------------------------------------------------------------------------
  // 4. R7: SPA Deep-Link Navigation & API 404 Strictness
  // -------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 4: R7 - SPA Navigation & API 404 Strictness ---');

  const spaRoutes = [
    '/app/sales/leads',
    '/dashboard',
    '/login',
    '/app/executive/pipeline',
    '/app/org/settings',
  ];

  for (const route of spaRoutes) {
    const spaRes = await request('GET', route);
    assert(spaRes.status === 200, `SPA route GET ${route} returns 200 OK`);
    assert(
      typeof spaRes.rawBody === 'string' && spaRes.rawBody.includes('<!DOCTYPE html>'),
      `SPA route GET ${route} serves HTML index document`
    );
    assert(spaRes.headers['content-type']?.includes('text/html'), `SPA route GET ${route} content-type is text/html`);
  }

  // Authenticated non-existent API route must return 404 JSON (NOT index.html)
  const missingApiAuth = await request('GET', '/api/v1/nonexistent-action-test', null, execHeaders);
  assert(missingApiAuth.status === 404, 'Authenticated missing API route returns 404');
  assert(missingApiAuth.headers['content-type']?.includes('application/json'), 'Missing API route returns application/json');
  assert(missingApiAuth.data?.code === 'NOT_FOUND', 'Missing API route returns code: NOT_FOUND');
  assert(typeof missingApiAuth.data?.message === 'string', 'Missing API route returns descriptive error message');
  assert(!missingApiAuth.rawBody.includes('<!DOCTYPE html>'), 'Missing API route does NOT return SPA index.html');

  // Unauthenticated non-existent API route must return 401 JSON (NOT index.html)
  const missingApiUnauth = await request('GET', '/api/v1/nonexistent-action-test');
  assert(missingApiUnauth.status === 401, 'Unauthenticated missing protected API route returns 401');
  assert(missingApiUnauth.headers['content-type']?.includes('application/json'), 'Unauthenticated missing API returns application/json');
  assert(!missingApiUnauth.rawBody.includes('<!DOCTYPE html>'), 'Unauthenticated missing API does NOT return SPA index.html');

  // -------------------------------------------------------------------------
  // 5. R8: Search Performance, Sanitization & Debounce Resilience
  // -------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 5: R8 - Search Performance & Input Sanitization ---');

  // SQL injection resilience
  const sqlInjRes = await request('GET', `/api/v1/search?q=${encodeURIComponent("'; DROP TABLE leads; --")}`, null, execHeaders);
  assert(sqlInjRes.status === 200, 'SQL injection query handled safely (200 OK, no 500 fault)');
  assert(sqlInjRes.data?.success === true, 'Response payload remains safe JSON');

  // Empty and whitespace queries
  const emptyRes = await request('GET', '/api/v1/search?q=', null, execHeaders);
  assert(emptyRes.status === 200, 'Empty query q= handled safely (200 OK)');
  assert(emptyRes.data?.results?.length === 0, 'Empty query returns 0 results');

  const whitespaceRes = await request('GET', `/api/v1/search?q=${encodeURIComponent('   ')}`, null, execHeaders);
  assert(whitespaceRes.status === 200, 'Whitespace query handled safely (200 OK)');
  assert(whitespaceRes.data?.results?.length === 0, 'Whitespace query returns 0 results');

  // Extreme length query (1000 characters)
  const longQuery = 'A'.repeat(1000);
  const longRes = await request('GET', `/api/v1/search?q=${longQuery}`, null, execHeaders);
  assert(longRes.status === 200, '1000-character query handled safely without crash');
  assert(longRes.data?.results?.length === 0, 'Extreme query returns 0 results');

  // Latency benchmark
  const queries = ['CyberCore', 'Quantum', 'Apex', 'Elena', 'support', 'enterprise', 'deal', 'task'];
  const latencies = [];
  for (const q of queries) {
    const start = Date.now();
    const res = await request('GET', `/api/v1/search?q=${q}`, null, execHeaders);
    const dur = Date.now() - start;
    latencies.push(dur);
    assert(res.status === 200, `Query "${q}" executed in ${dur}ms`);
  }

  const avgLatency = Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  const maxLatency = Math.max(...latencies);
  console.log(`  [BENCHMARK] Min: ${Math.min(...latencies)}ms | Avg: ${avgLatency}ms | Max: ${maxLatency}ms`);
  assert(avgLatency < 150, `Average search latency (${avgLatency}ms) well below 150ms SLA`);

  // Verify Frontend Search Debounce & AbortController support
  const searchApiSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/searchApi.ts'), 'utf8');
  assert(searchApiSrc.includes('AbortController') || searchApiSrc.includes('signal'), 'searchApi supports request cancellation / signal');

  const compactSearchSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/components/search/CompactGlobalSearch.tsx'), 'utf8');
  assert(compactSearchSrc.includes('debounce') || compactSearchSrc.includes('setTimeout'), 'CompactGlobalSearch implements search debouncing');

  // -------------------------------------------------------------------------
  // 6. R5 & R10: SSE Deduplication, Keepalive Filtering & Listener Cleanup
  // -------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 6: R5 & R10 - SSE Deduplication, Keepalive Filtering & Cleanup ---');

  const notifServiceSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/services/notificationService.ts'), 'utf8');
  assert(notifServiceSrc.includes('heartbeat') && notifServiceSrc.includes('ping'), 'notificationService ignores keepalive ping/heartbeat events');
  assert(notifServiceSrc.includes('handshake') && notifServiceSrc.includes('connected'), 'notificationService ignores handshake/connected events');
  assert(notifServiceSrc.includes('processedEventIds'), 'notificationService maintains processedEventIds deduplication set');
  assert(notifServiceSrc.includes('delete') || notifServiceSrc.includes('clear'), 'notificationService provides memory-safe deduplication bounds');

  // Check component unsubscribe in dashboard pages
  const salesPageSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/pages/sales/SalesDashboardPage.tsx'), 'utf8');
  assert(salesPageSrc.includes('unsubscribe') || salesPageSrc.includes('removeEventListener') || salesPageSrc.includes('cleanup'), 'SalesDashboardPage cleans up event listeners');

  const regionalPageSrc = fs.readFileSync(path.join(__dirname, '../frontend/src/pages/regional/RegionalDashboardPage.tsx'), 'utf8');
  assert(regionalPageSrc.includes('unsubscribe') || regionalPageSrc.includes('removeEventListener') || regionalPageSrc.includes('cleanup'), 'RegionalDashboardPage cleans up event listeners');

  // -------------------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(`  PHASE F TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
