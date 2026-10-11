/**
 * Automated Verification Suite for Phase 10: Reports, Exports & Data Accuracy (ISS-22)
 * 
 * Verifies:
 * 1. Data Accuracy: Org Admin reports eliminate fake mock fallbacks; empty tenants return 0, not fake $185k data.
 * 2. Sales Reports Live Aggregations: Dynamic pipeline and closed revenue calculations; rep quota attainment.
 * 3. Executive Reports Live Calculation: Dynamic quota attainment, stage distributions, lead conversion velocity.
 * 4. Team Reports Live Calculation: Dynamic funnel and lead source effectiveness.
 * 5. Strict Role Authorization: Customer role denied access to all internal reports and exports (403 Forbidden).
 * 6. Tenant Isolation: Cross-tenant access blocked (403 Forbidden).
 * 7. CSV Export Capabilities: Dedicated export endpoints and format=csv parameter support.
 * 8. CWE-1236 Formula Injection Mitigation: Verification of cell sanitization against spreadsheet attacks.
 */

const http = require('http');

const PORT = 5000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch (_) {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data,
          json,
        });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

const TOKENS = {};

async function loginUser(key, email, password) {
  try {
    const res = await request('POST', '/api/v1/auth/login', { email, password });
    if (res.json && res.json.token) {
      TOKENS[key] = res.json.token;
      return res.json.token;
    }
  } catch (err) {
    console.error(`  [AUTH ERROR] Login error for ${key}:`, err.message);
  }
  return null;
}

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

async function runTests() {
  console.log('\n======================================================================');
  console.log('  PHASE 10: REPORTS, EXPORTS & DATA ACCURACY TEST SUITE (ISS-22)');
  console.log('======================================================================\n');

  // Step 1: Authenticate actors
  console.log('--- Step 1: Authenticate Multi-Role Actors ---');
  await loginUser('admin', 'arthur.p@acme.com', 'Password123!');
  assert(!!TOKENS.admin, 'Org Admin (arthur.p@acme.com) authenticated');

  await loginUser('salesManager', 'sales.mgr@acme.com', 'Password123!');
  assert(!!TOKENS.salesManager, 'Sales Manager (sales.mgr@acme.com) authenticated');

  await loginUser('teamLead', 'sarah.j@acme.com', 'Password123!');
  assert(!!TOKENS.teamLead, 'Team Lead (sarah.j@acme.com) authenticated');

  await loginUser('salesExec', 'liam.c@acme.com', 'Password123!');
  assert(!!TOKENS.salesExec, 'Sales Executive (liam.c@acme.com) authenticated');

  await loginUser('customer', 'rachel.green@vertextech.com', 'Password123!');
  assert(!!TOKENS.customer, 'Customer (rachel.green@vertextech.com) authenticated');

  await loginUser('otherTenantUser', 'test.user.123@example.com', 'Password123!');
  assert(!!TOKENS.otherTenantUser, 'Other Tenant User (test.user.123@example.com) authenticated');

  // Step 2: Org Admin Reports Data Accuracy
  console.log('\n--- Step 2: Org Admin Reports Data Accuracy ---');
  {
    const res = await request('GET', '/api/v1/organization-admin/reports?period=30d', null, {
      Authorization: `Bearer ${TOKENS.admin}`,
      'x-tenant-id': 'tenant-acme',
    });

    assert(res.statusCode === 200, 'Org Admin reports returns 200 OK');
    assert(res.json && res.json.success === true, 'Response indicates success: true');
    assert(res.json.executiveKpis && typeof res.json.executiveKpis.totalRevenue === 'number', 'executiveKpis.totalRevenue is present and numeric');
    assert(Array.isArray(res.json.pipelineStageDistribution), 'pipelineStageDistribution is an array');
    assert(Array.isArray(res.json.leadFunnel), 'leadFunnel is an array');
    assert(Array.isArray(res.json.topPerformingReps), 'topPerformingReps is an array');
  }

  // Step 3: Other Tenant Zero-Mock Fallback Data Accuracy
  console.log('\n--- Step 3: Other Tenant Zero-Mock Fallback Data Accuracy ---');
  {
    const otherTenantId = 'org-muzpvo37-bris';
    const res = await request('GET', '/api/v1/organization-admin/reports?period=30d', null, {
      Authorization: `Bearer ${TOKENS.otherTenantUser}`,
      'x-tenant-id': otherTenantId,
    });

    assert(res.statusCode === 200, 'Other tenant reports returns 200 OK');
    const kpis = res.json?.executiveKpis || {};
    assert(kpis.totalRevenue === 0, `Other tenant revenue is strictly 0 (got: ${kpis.totalRevenue}, no $185k Acme fallback leak)`);
    assert(kpis.pipelineValue === 0, `Other tenant pipeline is strictly 0 (got: ${kpis.pipelineValue}, no $240k Acme fallback leak)`);
    
    const stages = res.json?.pipelineStageDistribution || [];
    const totalStageVal = stages.reduce((sum, s) => sum + (s.value || 0), 0);
    assert(totalStageVal === 0, `Pipeline stages total value is 0 (got: ${totalStageVal}, no fake fallback stages)`);

    const funnel = res.json?.leadFunnel || [];
    const inboundCount = funnel.find(f => f.stage === 'Inbound Inquiries')?.count || 0;
    assert(inboundCount === 0, `Lead funnel inbound count is 0 (got: ${inboundCount}, no fake 48 leads fallback)`);
  }

  // Step 4: Sales Reports Live Aggregations & Rep Performance
  console.log('\n--- Step 4: Sales Reports Live Aggregations & Rep Performance ---');
  {
    const res = await request('GET', '/api/v1/sales/reports?period=30d', null, {
      Authorization: `Bearer ${TOKENS.salesManager}`,
      'x-tenant-id': 'tenant-acme',
    });

    assert(res.statusCode === 200, 'Sales reports returns 200 OK');
    assert(res.json?.success === true, 'Sales reports response success is true');
    const summary = res.json?.data?.summary || {};
    assert(typeof summary.totalPipelineGenerated === 'number', 'totalPipelineGenerated is numeric');
    assert(typeof summary.totalRevenueClosed === 'number', 'totalRevenueClosed is numeric');
    assert(typeof summary.winRatePct === 'number', 'winRatePct is numeric');
    assert(typeof summary.leadToOpportunityConversionPct === 'number', 'leadToOpportunityConversionPct is numeric');
    assert(Array.isArray(res.json?.data?.timeSeries), 'timeSeries is an array');
    assert(Array.isArray(res.json?.data?.repPerformance), 'repPerformance is an array');

    // Verify timeSeries calculates both revenue and pipeline (not hardcoded revenue: 0)
    const timeSeries = res.json?.data?.timeSeries || [];
    if (timeSeries.length > 0) {
      assert(timeSeries.every(pt => typeof pt.revenue === 'number' && typeof pt.pipeline === 'number'), 'timeSeries items contain numeric revenue and pipeline');
    }

    // Verify repPerformance includes quota attainment
    const repPerf = res.json?.data?.repPerformance || [];
    if (repPerf.length > 0) {
      assert(repPerf.every(r => typeof r.quotaPct === 'number'), 'repPerformance items contain numeric quotaPct');
    }
  }

  // Step 5: Executive Reports Live Calculations
  console.log('\n--- Step 5: Executive Reports Live Calculations ---');
  {
    const res = await request('GET', '/api/v1/executive/reports?timeRange=month', null, {
      Authorization: `Bearer ${TOKENS.salesExec}`,
      'x-tenant-id': 'tenant-acme',
    });

    assert(res.statusCode === 200, 'Executive reports returns 200 OK');
    assert(res.json?.success === true, 'Executive reports response success is true');
    const reportData = res.json?.data || {};
    assert(reportData.summary !== undefined, 'Executive summary exists');
    assert(reportData.summary.target === 120000, `Quota target is standard monthly $120,000 (got: ${reportData.summary.target})`);
    assert(typeof reportData.summary.achieved === 'number', 'Quota achieved is numeric');
    assert(typeof reportData.summary.achievementPct === 'number', 'Quota achievementPct is numeric');
    assert(Array.isArray(reportData.stageDistribution), 'stageDistribution is an array of canonical stages');
    assert(reportData.stageDistribution.length >= 7, 'All canonical stages represented in distribution');
    assert(Array.isArray(reportData.leadConversionVelocity), 'leadConversionVelocity is an array');
  }

  // Step 6: Team Reports Live Calculations
  console.log('\n--- Step 6: Team Reports Live Calculations ---');
  {
    const res = await request('GET', '/api/v1/team/reports?timeRange=today', null, {
      Authorization: `Bearer ${TOKENS.teamLead}`,
      'x-tenant-id': 'tenant-acme',
    });

    assert(res.statusCode === 200, 'Team reports returns 200 OK');
    assert(res.json?.success === true, 'Team reports response success is true');
    assert(Array.isArray(res.json?.data?.funnel), 'Team funnel is an array');
    assert(Array.isArray(res.json?.data?.leadSourceEffectiveness), 'leadSourceEffectiveness is an array');
  }

  // Step 7: Strict Role Authorization (Customer Denied 403)
  console.log('\n--- Step 7: Strict Role Authorization (Customer Denied) ---');
  {
    // Customer requesting Sales Reports
    const res1 = await request('GET', '/api/v1/sales/reports', null, {
      Authorization: `Bearer ${TOKENS.customer}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res1.statusCode === 403, 'Customer role denied access to /sales/reports (403 Forbidden)');

    // Customer requesting Sales Reports Export
    const res2 = await request('GET', '/api/v1/sales/reports/export', null, {
      Authorization: `Bearer ${TOKENS.customer}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res2.statusCode === 403, 'Customer role denied access to /sales/reports/export (403 Forbidden)');

    // Customer requesting Executive Reports
    const res3 = await request('GET', '/api/v1/executive/reports', null, {
      Authorization: `Bearer ${TOKENS.customer}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res3.statusCode === 403, 'Customer role denied access to /executive/reports (403 Forbidden)');

    // Customer requesting Org Admin Reports
    const res4 = await request('GET', '/api/v1/organization-admin/reports', null, {
      Authorization: `Bearer ${TOKENS.customer}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res4.statusCode === 403, 'Customer role denied access to /organization-admin/reports (403 Forbidden)');

    // Customer requesting Team Reports
    const res5 = await request('GET', '/api/v1/team/reports', null, {
      Authorization: `Bearer ${TOKENS.customer}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res5.statusCode === 403, 'Customer role denied access to /team/reports (403 Forbidden)');

    // Unauthenticated request
    const res6 = await request('GET', '/api/v1/sales/reports', null, {});
    assert(res6.statusCode === 401, 'Unauthenticated request rejected with 401 Unauthorized');
  }

  // Step 8: Multi-Tenant Boundary Enforcement
  console.log('\n--- Step 8: Multi-Tenant Boundary Enforcement ---');
  {
    // Request with Acme token but Globex tenant header
    const res = await request('GET', '/api/v1/sales/reports', null, {
      Authorization: `Bearer ${TOKENS.salesManager}`,
      'x-tenant-id': 'tenant-globex',
    });
    assert(res.statusCode === 403, 'Cross-tenant request blocked with 403 Forbidden');
    assert(res.json?.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');
  }

  // Step 9: CSV Export Capabilities & Headers
  console.log('\n--- Step 9: CSV Export Endpoints & Format Parameter ---');
  {
    // Sales reports ?format=csv
    const res1 = await request('GET', '/api/v1/sales/reports?period=30d&format=csv', null, {
      Authorization: `Bearer ${TOKENS.salesManager}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res1.statusCode === 200, 'Sales reports format=csv returns 200 OK');
    assert(res1.headers['content-type']?.includes('text/csv'), 'Content-Type is text/csv');
    assert(res1.headers['content-disposition']?.includes('attachment'), 'Content-Disposition is attachment');
    assert(res1.data.includes('"Category"') && res1.data.includes('"Metric / Item"'), 'CSV contains proper header row');

    // Sales reports dedicated /reports/export endpoint
    const res2 = await request('GET', '/api/v1/sales/reports/export?period=30d', null, {
      Authorization: `Bearer ${TOKENS.salesManager}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res2.statusCode === 200, 'Sales /reports/export endpoint returns 200 OK');
    assert(res2.headers['content-type']?.includes('text/csv'), 'Content-Type is text/csv');

    // Executive reports ?format=csv
    const res3 = await request('GET', '/api/v1/executive/reports?timeRange=month&format=csv', null, {
      Authorization: `Bearer ${TOKENS.salesExec}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res3.statusCode === 200, 'Executive reports format=csv returns 200 OK');
    assert(res3.headers['content-type']?.includes('text/csv'), 'Executive Content-Type is text/csv');
    assert(res3.data.includes('"Quota & Performance"'), 'Executive CSV contains quota breakdown');

    // Executive reports dedicated /reports/export endpoint
    const res4 = await request('GET', '/api/v1/executive/reports/export?timeRange=month', null, {
      Authorization: `Bearer ${TOKENS.salesExec}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res4.statusCode === 200, 'Executive /reports/export endpoint returns 200 OK');
    assert(res4.headers['content-type']?.includes('text/csv'), 'Executive /reports/export Content-Type is text/csv');

    // Org Admin reports ?format=csv
    const res5 = await request('GET', '/api/v1/organization-admin/reports?period=30d&format=csv', null, {
      Authorization: `Bearer ${TOKENS.admin}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res5.statusCode === 200, 'Org Admin reports format=csv returns 200 OK');
    assert(res5.headers['content-type']?.includes('text/csv'), 'Org Admin Content-Type is text/csv');
    assert(res5.data.includes('"Executive KPIs"'), 'Org Admin CSV contains KPI metrics');

    // Org Admin reports dedicated /reports/export endpoint
    const res6 = await request('GET', '/api/v1/organization-admin/reports/export?period=30d', null, {
      Authorization: `Bearer ${TOKENS.admin}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res6.statusCode === 200, 'Org Admin /reports/export endpoint returns 200 OK');
    assert(res6.headers['content-type']?.includes('text/csv'), 'Org Admin /reports/export Content-Type is text/csv');

    // Team reports ?format=csv
    const res7 = await request('GET', '/api/v1/team/reports?timeRange=today&format=csv', null, {
      Authorization: `Bearer ${TOKENS.teamLead}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res7.statusCode === 200, 'Team reports format=csv returns 200 OK');
    assert(res7.headers['content-type']?.includes('text/csv'), 'Team Content-Type is text/csv');
    assert(res7.data.includes('"Sales Funnel"'), 'Team CSV contains sales funnel breakdown');

    // Team reports dedicated /reports/export endpoint
    const res8 = await request('GET', '/api/v1/team/reports/export?timeRange=today', null, {
      Authorization: `Bearer ${TOKENS.teamLead}`,
      'x-tenant-id': 'tenant-acme',
    });
    assert(res8.statusCode === 200, 'Team /reports/export endpoint returns 200 OK');
    assert(res8.headers['content-type']?.includes('text/csv'), 'Team /reports/export Content-Type is text/csv');
  }

  // Step 10: CWE-1236 Spreadsheet Formula Injection Defense
  console.log('\n--- Step 10: CWE-1236 Spreadsheet Formula Injection Defense ---');
  {
    const { sanitizeCsvCell, toCsvString } = await import('../backend/dist/security/exportHelper.js');

    const dangerousEqual = '=cmd|\' /C calc\'!A0';
    const dangerousPlus = '+1+2';
    const dangerousMinus = '-2+3';
    const dangerousAt = '@SUM(A1:A10)';
    const dangerousTab = '\tmalicious';
    const normalString = 'Standard Lead Title';
    const numberWithDecimals = 125000.50;

    const sanitizedEqual = sanitizeCsvCell(dangerousEqual);
    assert(sanitizedEqual.startsWith('"\'='), `Formula starting with '=' is neutralized with single quote: ${sanitizedEqual}`);

    const sanitizedPlus = sanitizeCsvCell(dangerousPlus);
    assert(sanitizedPlus.startsWith('"\'+'), `Formula starting with '+' is neutralized with single quote: ${sanitizedPlus}`);

    const sanitizedMinus = sanitizeCsvCell(dangerousMinus);
    assert(sanitizedMinus.startsWith('"\'-'), `Formula starting with '-' is neutralized with single quote: ${sanitizedMinus}`);

    const sanitizedAt = sanitizeCsvCell(dangerousAt);
    assert(sanitizedAt.startsWith('"\'@'), `Formula starting with '@' is neutralized with single quote: ${sanitizedAt}`);

    const sanitizedTab = sanitizeCsvCell(dangerousTab);
    assert(sanitizedTab.startsWith('"\'\t'), `Formula starting with tab is neutralized: ${sanitizedTab}`);

    const sanitizedNormal = sanitizeCsvCell(normalString);
    assert(sanitizedNormal === '"Standard Lead Title"', `Normal string is untouched: ${sanitizedNormal}`);

    const sanitizedNum = sanitizeCsvCell(numberWithDecimals);
    assert(sanitizedNum === '"125000.5"', `Numeric value serialized correctly: ${sanitizedNum}`);

    // Complete CSV test with formula injection row
    const testHeaders = ['Lead Name', 'Company', 'Revenue'];
    const testRows = [
      ['=SUM(A1:B1)', 'Dangerous Corp', 50000],
      ['Safe User', 'Normal Corp', 75000],
    ];
    const fullCsv = toCsvString(testHeaders, testRows);
    assert(fullCsv.includes('"\'=SUM(A1:B1)"'), 'Full CSV string neutralizes formula cell safely');
    assert(fullCsv.includes('"Safe User"'), 'Full CSV string preserves safe cell values');
  }

  console.log(`\n======================================================================`);
  console.log(`  Phase 10 Tests Completed: ${passed} Passed, ${failed} Failed`);
  console.log(`======================================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Unhandled test suite error:', err);
  process.exit(1);
});
