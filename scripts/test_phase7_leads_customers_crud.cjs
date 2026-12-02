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
  console.log('  PHASE 7 AUTOMATED VERIFICATION: LEADS & CUSTOMERS CORE CRUD & TENANT  ');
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

    assert(Boolean(salesExec.token && orgAdmin.token && customer.token && otherTenantUser.token), 'All 4 test credentials authenticated successfully');

    // ========================================================================
    // PART A: LEADS CORE CRUD, SEARCH, FILTER, PAGINATION & TENANT ISOLATION
    // ========================================================================
    console.log('\n--- PART A: LEADS CORE CRUD, SEARCH, FILTER & TENANT ISOLATION ---');

    // A1. Create Lead
    const createLeadRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: salesHeaders,
      body: {
        company: 'Starlight Robotics Corp',
        contactPerson: 'David Miller',
        email: 'david.miller@starlight.io',
        phone: '+1 555-876-5432',
        source: 'Inbound Webform',
        notes: 'Autonomous robotics perception integration requirement.',
      },
    });
    assert(createLeadRes.status === 201, 'POST /api/v1/leads creates lead with 201 Created');
    assert(createLeadRes.data?.data?.company === 'Starlight Robotics Corp', 'Created lead contains accurate company');
    const createdLeadId = createLeadRes.data?.data?.id;

    // A2. View Lead by ID
    const getLeadRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/leads/${createdLeadId}`,
      headers: salesHeaders,
    });
    assert(getLeadRes.status === 200, 'GET /api/v1/leads/:id returns 200 OK');
    assert(getLeadRes.data?.data?.id === createdLeadId, 'Retrieved lead matches created ID');

    // A3. Edit / Patch Lead
    const patchLeadRes = await makeRequest({
      method: 'PATCH',
      path: `/api/v1/leads/${createdLeadId}`,
      headers: salesHeaders,
      body: {
        status: 'Contacted',
        notes: 'Discovery call held with CTO. Moving to technical scoping.',
        score: 85,
      },
    });
    assert(patchLeadRes.status === 200, 'PATCH /api/v1/leads/:id updates lead with 200 OK');
    assert(patchLeadRes.data?.data?.status === 'Contacted', 'Lead status successfully updated to Contacted');
    assert(Number(patchLeadRes.data?.data?.score) === 85, 'Lead score updated to 85');

    // A4. Filter Leads by Status
    const filterStatusRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?status=Contacted',
      headers: salesHeaders,
    });
    assert(filterStatusRes.status === 200, 'GET /api/v1/leads?status=Contacted returns 200 OK');
    assert(filterStatusRes.data?.data?.every(l => l.status === 'Contacted'), 'All returned leads match status filter Contacted');

    // A5. Search Leads
    const searchRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?search=Starlight',
      headers: salesHeaders,
    });
    assert(searchRes.status === 200, 'GET /api/v1/leads?search=Starlight returns 200 OK');
    assert(searchRes.data?.data?.some(l => l.id === createdLeadId), 'Search finds newly created lead by keyword');

    // A6. Pagination on Leads
    const paginationRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads?page=1&limit=2',
      headers: salesHeaders,
    });
    assert(paginationRes.status === 200, 'GET /api/v1/leads?page=1&limit=2 returns 200 OK');
    assert(paginationRes.data?.data?.length <= 2, 'Page limit correctly limits records returned (<= 2)');
    assert(typeof paginationRes.data?.total === 'number', 'Pagination metadata includes total count');
    assert(paginationRes.data?.page === 1, 'Pagination metadata reflects page = 1');

    // A7. Role Boundary: Customer cannot access leads
    const customerLeadAccessRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads',
      headers: customerHeaders,
    });
    assert(customerLeadAccessRes.status === 403, 'Customer role blocked from GET /api/v1/leads with 403 Forbidden');

    const customerLeadPostRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: customerHeaders,
      body: { company: 'Unauthorized Corp' },
    });
    assert(customerLeadPostRes.status === 403, 'Customer role blocked from POST /api/v1/leads with 403 Forbidden');

    // A8. Multi-Tenant Isolation on Leads
    const otherTenantLeadRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/leads/${createdLeadId}`,
      headers: otherTenantHeaders,
    });
    assert(otherTenantLeadRes.status === 403 || otherTenantLeadRes.status === 404, 'Cross-tenant user blocked from accessing lead (403/404)');

    // A9. Delete Lead
    const deleteLeadRes = await makeRequest({
      method: 'DELETE',
      path: `/api/v1/leads/${createdLeadId}`,
      headers: salesHeaders,
    });
    assert(deleteLeadRes.status === 200, 'DELETE /api/v1/leads/:id successfully removes lead (200 OK)');

    const verifyDeletedRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/leads/${createdLeadId}`,
      headers: salesHeaders,
    });
    assert(verifyDeletedRes.status === 404, 'Deleted lead returns 404 Not Found on subsequent lookup');

    // ========================================================================
    // PART B: CUSTOMERS CORE CRUD, SEARCH, FILTER, PAGINATION & GOVERNANCE
    // ========================================================================
    console.log('\n--- PART B: CUSTOMERS CORE CRUD, DETAILS & GOVERNANCE ---');

    // B1. Create Customer Account
    const uniqueAccName = `AcroTech Systems ${Date.now().toString(36)}`;
    const createAccRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/customer-account/accounts',
      headers: salesHeaders,
      body: {
        name: uniqueAccName,
        legalName: `${uniqueAccName} Corporation`,
        tier: 'Tier 1',
        industry: 'FinTech & Banking',
        annualRevenue: 250000,
        email: 'contact@acrotech.example.com',
        phone: '+1 555-321-9876',
        address: {
          street: '400 Market Street, Suite 800',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'United States',
        },
      },
    });
    assert(createAccRes.status === 201, 'POST /api/v1/customer-account/accounts creates account with 201 Created');
    assert(createAccRes.data?.account?.name === uniqueAccName, 'Created account name matches input');
    const createdAccountId = createAccRes.data?.account?.id;

    // B2. View Accounts List with Filter and Pagination
    const listAccRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/customer-account/accounts?tier=Tier%201&page=1&limit=5',
      headers: salesHeaders,
    });
    assert(listAccRes.status === 200, 'GET /api/v1/customer-account/accounts with tier filter and pagination returns 200 OK');
    assert(listAccRes.data?.accounts?.every(a => a.tier === 'Tier 1'), 'All accounts match tier filter Tier 1');
    assert(typeof listAccRes.data?.total === 'number', 'Accounts listing includes total count');
    assert(listAccRes.data?.accounts?.length <= 5, 'Accounts listing limits results to limit = 5');

    // B3. Search Customer Accounts
    const searchAccRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/customer-account/accounts?search=${encodeURIComponent(uniqueAccName)}`,
      headers: salesHeaders,
    });
    assert(searchAccRes.status === 200, 'GET /api/v1/customer-account/accounts?search=... returns 200 OK');
    assert(searchAccRes.data?.accounts?.some(a => a.id === createdAccountId), 'Search finds newly created account by name');

    // B4. Customer 360 Overview
    const overviewRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: salesHeaders,
    });
    assert(overviewRes.status === 200, 'GET /api/v1/customer-account/accounts/:id returns Customer 360 overview (200 OK)');
    assert(Boolean(overviewRes.data?.health), 'Customer 360 response contains dynamic health object');
    assert(Boolean(overviewRes.data?.summary), 'Customer 360 response contains activity summary metrics');

    // B5. Account Details Breakdown (General, Business, Legal, Tax, Location)
    const detailsRes = await makeRequest({
      method: 'GET',
      path: `/api/v1/customer-account/accounts/${createdAccountId}/details`,
      headers: salesHeaders,
    });
    assert(detailsRes.status === 200, 'GET /api/v1/customer-account/accounts/:id/details returns 200 OK');
    assert(Boolean(detailsRes.data?.details?.general), 'Details includes general configuration');
    assert(Boolean(detailsRes.data?.details?.business), 'Details includes business metrics');
    assert(Boolean(detailsRes.data?.details?.legal), 'Details includes legal info');
    assert(Boolean(detailsRes.data?.details?.tax), 'Details includes tax config');
    assert(Boolean(detailsRes.data?.details?.location), 'Details includes location and timezone');

    // B6. Update Customer Account
    const updateAccRes = await makeRequest({
      method: 'PUT',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: salesHeaders,
      body: {
        tier: 'Tier 2',
        annualRevenue: 500000,
      },
    });
    assert(updateAccRes.status === 200, 'PUT /api/v1/customer-account/accounts/:id updates account with 200 OK');
    assert(updateAccRes.data?.account?.tier === 'Tier 2', 'Account tier successfully changed to Tier 2');

    // B7. Customer role forbidden from modifying master account config
    const custEditRes = await makeRequest({
      method: 'PUT',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: customerHeaders,
      body: { tier: 'Tier 1' },
    });
    assert(custEditRes.status === 403, 'Customer role blocked from modifying account with 403 Forbidden');

    // B8. Deletion Governance: Sales Exec forbidden from deleting account
    const salesExecDeleteRes = await makeRequest({
      method: 'DELETE',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: salesHeaders,
    });
    assert(salesExecDeleteRes.status === 403, 'Sales Executive role blocked from deleting customer account (403 Forbidden)');

    // B9. Multi-Tenant Isolation on Customer Deletion: Other tenant user cannot delete
    const otherTenantDeleteRes = await makeRequest({
      method: 'DELETE',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: otherTenantHeaders,
    });
    assert(otherTenantDeleteRes.status === 403, 'Other tenant blocked from deleting customer account (403 Forbidden)');

    // B10. Org Admin successfully deletes / archives account
    const orgAdminDeleteRes = await makeRequest({
      method: 'DELETE',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: orgAdminHeaders,
    });
    assert(orgAdminDeleteRes.status === 200, 'Organization Admin successfully deleted customer account (200 OK)');

    const verifyAccDeleted = await makeRequest({
      method: 'GET',
      path: `/api/v1/customer-account/accounts/${createdAccountId}`,
      headers: salesHeaders,
    });
    assert(verifyAccDeleted.status === 404, 'Deleted customer account returns 404 Not Found on subsequent lookup');

    console.log('\n------------------------------------------------------------------------');
    console.log(`PHASE 7 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('------------------------------------------------------------------------\n');

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
