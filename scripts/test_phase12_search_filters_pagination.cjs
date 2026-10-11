const http = require('http');

const BASE_URL = 'http://localhost:5000';

function makeRequest({ method = 'GET', path: reqPath, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, BASE_URL);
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
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = data;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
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

async function login(email, password) {
  const res = await makeRequest({
    method: 'POST',
    path: '/api/v1/auth/login',
    body: { email, password },
  });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Login failed for ${email}: ${JSON.stringify(res.data)}`);
  }
  return {
    token: res.data.token,
    user: res.data.user,
  };
}

async function runTests() {
  console.log('========================================================================');
  console.log('  PHASE 12: SEARCH, FILTERS & PAGINATION STANDARDIZATION (ISS-25)');
  console.log('========================================================================\n');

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

  try {
    console.log('1. Authenticating test users across roles and tenants...');
    const salesExec = await login('liam.c@acme.com', 'Password123!');
    const orgAdmin = await login('arthur.p@acme.com', 'Password123!');
    const customer = await login('rachel.green@vertextech.com', 'Password123!');
    const otherTenantUser = await login('test.user.123@example.com', 'Password123!');

    const salesHeaders = { Authorization: `Bearer ${salesExec.token}` };
    const orgAdminHeaders = { Authorization: `Bearer ${orgAdmin.token}` };
    const customerHeaders = { Authorization: `Bearer ${customer.token}` };
    const otherTenantHeaders = { Authorization: `Bearer ${otherTenantUser.token}` };

    assert(Boolean(salesExec.token && orgAdmin.token && customer.token && otherTenantUser.token), 'All credentials authenticated successfully');

    // ========================================================================
    // PART A: LEADS SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART A: LEADS STANDARDIZATION ---');

    // A1. Standard envelope and pagination metadata
    const leadsRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?page=1&limit=5',
      headers: salesHeaders,
    });
    assert(leadsRes.status === 200, 'GET /api/v1/leads?page=1&limit=5 returns 200 OK');
    assert(leadsRes.data.success === true, 'Response contains success: true');
    assert(typeof leadsRes.data.total === 'number', `Response contains numeric total (${leadsRes.data.total})`);
    assert(typeof leadsRes.data.totalPages === 'number', `Response contains numeric totalPages (${leadsRes.data.totalPages})`);
    assert(leadsRes.data.page === 1, 'Response reflects page: 1');
    assert(leadsRes.data.limit === 5, 'Response reflects limit: 5');
    assert(Array.isArray(leadsRes.data.data), 'Response data is an array');

    // A2. Pagination limit cap at 100
    const leadsOverLimitRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?limit=500',
      headers: salesHeaders,
    });
    assert(leadsOverLimitRes.status === 200, 'GET /api/v1/leads?limit=500 returns 200 OK');
    assert(leadsOverLimitRes.data.limit === 100, `Excessive limit (500) capped strictly to 100 (got ${leadsOverLimitRes.data.limit})`);

    // A3. Slicing pagination (page 2)
    const leadsPage2Res = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?page=2&limit=2',
      headers: salesHeaders,
    });
    assert(leadsPage2Res.status === 200, 'GET /api/v1/leads?page=2&limit=2 returns 200 OK');
    assert(leadsPage2Res.data.page === 2, 'Page 2 reflected in envelope');
    assert(leadsPage2Res.data.data.length <= 2, 'Page 2 returns at most 2 records');

    // A4. Sorting by score descending vs ascending
    const leadsSortDesc = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?sortBy=score&sortOrder=DESC&limit=10',
      headers: salesHeaders,
    });
    assert(leadsSortDesc.status === 200, 'GET /api/v1/leads?sortBy=score&sortOrder=DESC returns 200');
    const scoresDesc = leadsSortDesc.data.data.map(l => Number(l.aiScore || 0));
    const isSortedDesc = scoresDesc.every((v, idx) => idx === 0 || scoresDesc[idx - 1] >= v);
    assert(isSortedDesc, 'Leads successfully sorted by score DESC');

    const leadsSortAsc = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?sortBy=score&sortOrder=ASC&limit=10',
      headers: salesHeaders,
    });
    assert(leadsSortAsc.status === 200, 'GET /api/v1/leads?sortBy=score&sortOrder=ASC returns 200');
    const scoresAsc = leadsSortAsc.data.data.map(l => Number(l.aiScore || 0));
    const isSortedAsc = scoresAsc.every((v, idx) => idx === 0 || scoresAsc[idx - 1] <= v);
    assert(isSortedAsc, 'Leads successfully sorted by score ASC');

    // A5. SQL Injection defense on sortBy
    const leadsSqlInject = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?sortBy=id;SELECT+1;--&sortOrder=ASC',
      headers: salesHeaders,
    });
    assert(leadsSqlInject.status === 200, 'Malicious SQL injection sortBy safely sanitized without SQL error');

    // ========================================================================
    // PART B: DEALS SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART B: DEALS STANDARDIZATION ---');

    // B1. Deals envelope and pagination
    const dealsRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?page=1&limit=3',
      headers: salesHeaders,
    });
    assert(dealsRes.status === 200, 'GET /api/v1/deals?page=1&limit=3 returns 200 OK');
    assert(dealsRes.data.success === true, 'Deals response reports success: true');
    assert(typeof dealsRes.data.total === 'number', `Deals contains numeric total (${dealsRes.data.total})`);
    assert(typeof dealsRes.data.totalPages === 'number', `Deals contains numeric totalPages (${dealsRes.data.totalPages})`);
    assert(dealsRes.data.page === 1, 'Deals page is 1');
    assert(dealsRes.data.limit === 3, 'Deals limit is 3');
    assert(dealsRes.data.data.length <= 3, 'Deals data respects limit 3');

    // B2. Deals limit cap at 100
    const dealsOverLimit = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?limit=250',
      headers: salesHeaders,
    });
    assert(dealsOverLimit.status === 200, 'GET /api/v1/deals?limit=250 returns 200');
    assert(dealsOverLimit.data.limit === 100, `Excessive deals limit capped to 100 (got ${dealsOverLimit.data.limit})`);

    // B3. Deals sorting by value DESC and ASC
    const dealsSortValDesc = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?sortBy=value&sortOrder=DESC',
      headers: salesHeaders,
    });
    assert(dealsSortValDesc.status === 200, 'GET /api/v1/deals?sortBy=value&sortOrder=DESC returns 200');
    const dealValsDesc = dealsSortValDesc.data.data.map(d => Number(d.value || 0));
    const isDealsDesc = dealValsDesc.every((v, idx) => idx === 0 || dealValsDesc[idx - 1] >= v);
    assert(isDealsDesc, 'Deals successfully sorted by value DESC');

    const dealsSortValAsc = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?sortBy=value&sortOrder=ASC',
      headers: salesHeaders,
    });
    assert(dealsSortValAsc.status === 200, 'GET /api/v1/deals?sortBy=value&sortOrder=ASC returns 200');
    const dealValsAsc = dealsSortValAsc.data.data.map(d => Number(d.value || 0));
    const isDealsAsc = dealValsAsc.every((v, idx) => idx === 0 || dealValsAsc[idx - 1] <= v);
    assert(isDealsAsc, 'Deals successfully sorted by value ASC');

    // B4. Deals stage filter
    const dealsStageFilter = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?stage=Discovery',
      headers: salesHeaders,
    });
    assert(dealsStageFilter.status === 200, 'GET /api/v1/deals?stage=Discovery returns 200');
    assert(dealsStageFilter.data.data.every(d => d.stage === 'Discovery'), 'All returned deals match filtered stage Discovery');

    // B5. Deals search
    const dealsSearch = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals?search=CRM',
      headers: salesHeaders,
    });
    assert(dealsSearch.status === 200, 'GET /api/v1/deals?search=CRM returns 200');

    // ========================================================================
    // PART C: ORDERS SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART C: ORDERS STANDARDIZATION ---');

    const ordersRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/orders?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(ordersRes.status === 200, 'GET /api/v1/orders?page=1&limit=2 returns 200 OK');
    assert(ordersRes.data.success === true, 'Orders reports success: true');
    assert(typeof ordersRes.data.total === 'number', `Orders contains numeric total (${ordersRes.data.total})`);
    assert(typeof ordersRes.data.totalPages === 'number', `Orders contains numeric totalPages (${ordersRes.data.totalPages})`);
    assert(ordersRes.data.limit === 2, 'Orders limit is 2');
    assert(ordersRes.data.data.length <= 2, 'Orders data respects limit 2');

    const ordersSortDesc = await makeRequest({
      method: 'GET',
      path: '/api/v1/orders?sortBy=total_amount&sortOrder=DESC',
      headers: salesHeaders,
    });
    assert(ordersSortDesc.status === 200, 'GET /api/v1/orders?sortBy=total_amount&sortOrder=DESC returns 200');

    // ========================================================================
    // PART D: INVOICES SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART D: INVOICES STANDARDIZATION ---');

    const invoicesRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/invoices?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(invoicesRes.status === 200, 'GET /api/v1/invoices?page=1&limit=2 returns 200 OK');
    assert(invoicesRes.data.success === true, 'Invoices reports success: true');
    assert(typeof invoicesRes.data.total === 'number', `Invoices contains numeric total (${invoicesRes.data.total})`);
    assert(typeof invoicesRes.data.totalPages === 'number', `Invoices contains numeric totalPages (${invoicesRes.data.totalPages})`);
    assert(invoicesRes.data.limit === 2, 'Invoices limit is 2');
    assert(invoicesRes.data.data.length <= 2, 'Invoices data respects limit 2');

    const invoicesSortDesc = await makeRequest({
      method: 'GET',
      path: '/api/v1/invoices?sortBy=amount&sortOrder=DESC',
      headers: salesHeaders,
    });
    assert(invoicesSortDesc.status === 200, 'GET /api/v1/invoices?sortBy=amount&sortOrder=DESC returns 200');

    // ========================================================================
    // PART E: TICKETS SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART E: TICKETS STANDARDIZATION ---');

    const ticketsRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/tickets?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(ticketsRes.status === 200, 'GET /api/v1/tickets?page=1&limit=2 returns 200 OK');
    assert(ticketsRes.data.success === true, 'Tickets reports success: true');
    assert(typeof ticketsRes.data.total === 'number', `Tickets contains numeric total (${ticketsRes.data.total})`);
    assert(typeof ticketsRes.data.totalPages === 'number', `Tickets contains numeric totalPages (${ticketsRes.data.totalPages})`);
    assert(ticketsRes.data.limit === 2, 'Tickets limit is 2');

    const ticketsPriorityFilter = await makeRequest({
      method: 'GET',
      path: '/api/v1/tickets?priority=Urgent',
      headers: salesHeaders,
    });
    assert(ticketsPriorityFilter.status === 200, 'GET /api/v1/tickets?priority=Urgent returns 200');

    // ========================================================================
    // PART F: ACTIVITIES SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART F: ACTIVITIES STANDARDIZATION ---');

    const activitiesRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/activities?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(activitiesRes.status === 200, 'GET /api/v1/activities?page=1&limit=2 returns 200 OK');
    assert(activitiesRes.data.success === true, 'Activities reports success: true');
    assert(typeof activitiesRes.data.total === 'number', `Activities contains numeric total (${activitiesRes.data.total})`);
    assert(typeof activitiesRes.data.totalPages === 'number', `Activities contains numeric totalPages (${activitiesRes.data.totalPages})`);
    assert(activitiesRes.data.limit === 2, 'Activities limit is 2');

    // ========================================================================
    // PART G: CUSTOMER ACCOUNTS SEARCH, FILTERS, PAGINATION & SORTING
    // ========================================================================
    console.log('\n--- PART G: CUSTOMER ACCOUNTS STANDARDIZATION ---');

    const accountsRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/customer-account/accounts?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(accountsRes.status === 200, 'GET /api/v1/customer-account/accounts?page=1&limit=2 returns 200 OK');
    assert(accountsRes.data.success === true, 'Accounts reports success: true');
    assert(typeof accountsRes.data.total === 'number', `Accounts contains numeric total (${accountsRes.data.total})`);
    assert(typeof accountsRes.data.totalPages === 'number', `Accounts contains numeric totalPages (${accountsRes.data.totalPages})`);
    assert(Array.isArray(accountsRes.data.accounts), 'Accounts property is an array for backwards compatibility');
    assert(Array.isArray(accountsRes.data.data), 'Data property is an array for standardized envelope parity');
    assert(accountsRes.data.limit === 2, 'Accounts limit is 2');
    assert(accountsRes.data.accounts.length <= 2, 'Accounts respects limit 2');

    const accountsSortNameAsc = await makeRequest({
      method: 'GET',
      path: '/api/v1/customer-account/accounts?sortBy=name&sortOrder=ASC',
      headers: salesHeaders,
    });
    assert(accountsSortNameAsc.status === 200, 'GET /api/v1/customer-account/accounts?sortBy=name&sortOrder=ASC returns 200');

    // ========================================================================
    // PART H: MULTI-TENANT ISOLATION ON PAGINATED ENDPOINTS
    // ========================================================================
    console.log('\n--- PART H: MULTI-TENANT ISOLATION ON PAGINATED ENDPOINTS ---');

    const otherTenantLeads = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads',
      headers: otherTenantHeaders,
    });
    assert(otherTenantLeads.status === 200, 'Other tenant can query /api/v1/leads');
    const allBelongToOther = otherTenantLeads.data.data.every(l => l.organizationId === 'org-muzpvo37-bris');
    assert(allBelongToOther, 'All leads returned strictly belong to other tenant (zero cross-tenant leak)');

    const otherTenantDeals = await makeRequest({
      method: 'GET',
      path: '/api/v1/deals',
      headers: otherTenantHeaders,
    });
    assert(otherTenantDeals.status === 200, 'Other tenant can query /api/v1/deals');
    const dealsBelongToOther = otherTenantDeals.data.data.every(d => d.organizationId === 'org-muzpvo37-bris');
    assert(dealsBelongToOther, 'All deals returned strictly belong to other tenant (zero cross-tenant leak)');

    // Summary
    console.log('\n========================================================================');
    console.log(`  PHASE 12 SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
