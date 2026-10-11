/**
 * Phase 8 Test Suite: Opportunities & Sales Pipeline Stage Transitions, Revenue Totals & Multi-Tenant Governance (ISS-20)
 *
 * Verification Areas:
 * 1. Canonical Stage Validation & Allowed Sequential Transitions (Discovery -> Qualification -> Proposal -> Negotiation -> Contract -> Closed Won)
 * 2. Non-Manager / Non-Admin Illegal Stage Skip Jump Prevention (Structured 400 INVALID_STAGE_TRANSITION)
 * 3. Invalid Non-Canonical Stage Rejection (Structured 400 INVALID_STAGE)
 * 4. Manager / Admin Stage Override Authorization (Sales Manager / Org Admin can override pipeline stages)
 * 5. Closed Won Cascading (Actual close date set, Order & Invoice automatically generated, Customer 360 updated)
 * 6. Sales Overview & Dashboard Totals Synchronization (Won Revenue, Active Pipeline, Target Achievement Pct)
 * 7. Multi-Tenant Isolation (Cross-tenant deal update rejected with 403 CROSS_TENANT_VIOLATION, Tenant Overview Isolation)
 * 8. Role Governance (Customer forbidden from accessing or mutating internal deals/opportunities with 403)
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
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data });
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

const TOKENS = {};

async function loginUser(key, email, password) {
  try {
    const res = await request('POST', '/api/v1/auth/login', { email, password });
    if (res.data && res.data.token) {
      TOKENS[key] = res.data.token;
      return res.data.token;
    }
  } catch (err) {
    console.error(`  [AUTH ERROR] Login error for ${key}:`, err.message);
  }
  return null;
}

function authHeader(key) {
  return TOKENS[key] ? { Authorization: `Bearer ${TOKENS[key]}` } : {};
}

async function runPhase8Tests() {
  console.log('======================================================================');
  console.log('  PHASE 8: SALES PIPELINE, STAGE TRANSITIONS & TOTALS TEST SUITE (ISS-20)');
  console.log('======================================================================\n');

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

  // 1. Authenticate Actors
  console.log('--- Step 1: Authenticate Multi-Role Actors ---');
  await loginUser('salesExec', 'liam.c@acme.com', 'Password123!');
  assert(!!TOKENS.salesExec, 'Sales Executive (Liam Cooper) authenticated successfully');

  await loginUser('salesManager', 'sales.mgr@acme.com', 'Password123!');
  assert(!!TOKENS.salesManager, 'Sales Manager (David Kim) authenticated successfully');

  await loginUser('orgAdmin', 'arthur.p@acme.com', 'Password123!');
  assert(!!TOKENS.orgAdmin, 'Organization Admin (Arthur Pendelton) authenticated successfully');

  await loginUser('customer', 'rachel.green@vertextech.com', 'Password123!');
  assert(!!TOKENS.customer, 'Customer Account (Rachel Green) authenticated successfully');

  await loginUser('otherTenantUser', 'test.user.123@example.com', 'Password123!');
  assert(!!TOKENS.otherTenantUser, 'Other Tenant User (org-muzpvo37-bris) authenticated successfully');

  // 2. Baseline Overview
  console.log('\n--- Step 2: Sales Overview Baseline Metrics ---');
  const overviewBaseline = await request('GET', '/api/v1/sales/overview', null, authHeader('salesExec'));
  assert(overviewBaseline.status === 200, 'GET /api/v1/sales/overview returns 200 OK');
  assert(overviewBaseline.data.success === true, 'Sales overview returns success = true');
  const baselineWonRevenue = Number(overviewBaseline.data.data?.summary?.wonRevenue || 0);
  const baselineWonCount = Number(overviewBaseline.data.data?.summary?.wonDealsCount || 0);
  console.log(`  Baseline Won Deals Count: ${baselineWonCount}, Won Revenue: $${baselineWonRevenue}`);

  // 3. Create a New Deal for Pipeline Testing
  console.log('\n--- Step 3: Create Canonical Deal for Stage Transition Testing ---');
  const createDealRes = await request('POST', '/api/v1/sales/deals', {
    title: 'Enterprise Pipeline Audit Deal',
    customer: 'Acme Corp',
    customerId: 'cust-acme-1',
    value: 75000,
    stage: 'Discovery',
    expectedClose: '2026-12-15'
  }, authHeader('salesExec'));

  assert(createDealRes.status === 201, 'POST /api/v1/sales/deals creates new deal with 201 Created');
  const testDeal = createDealRes.data.data;
  assert(testDeal && testDeal.id, `Created Deal ID: ${testDeal?.id}`);
  assert(testDeal?.stage === 'Discovery', 'New deal initial stage is Discovery');
  assert(testDeal?.status === 'ACTIVE', 'New deal initial status is ACTIVE');

  // 4. Invalid Non-Canonical Stage Rejection
  console.log('\n--- Step 4: Invalid Non-Canonical Stage Rejection ---');
  const invalidStageRes = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, {
    stage: 'ImaginaryStage'
  }, authHeader('salesExec'));

  assert(invalidStageRes.status === 400, 'Invalid non-canonical stage rejected with 400 Bad Request');
  assert(invalidStageRes.data.code === 'INVALID_STAGE', 'Error code is INVALID_STAGE');
  assert(invalidStageRes.data.message.includes('Canonical stages'), 'Error message lists canonical stages');

  // 5. Illegal Stage Skip Jump by Non-Manager / Non-Admin
  console.log('\n--- Step 5: Illegal Stage Skip Jump Prevention for Sales Executive ---');
  // Attempting to jump directly from Discovery to Negotiation (skipping Qualification and Proposal)
  const illegalJumpRes = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, {
    stage: 'Negotiation'
  }, authHeader('salesExec'));

  assert(illegalJumpRes.status === 400, 'Illegal skip jump from Discovery to Negotiation rejected with 400');
  assert(illegalJumpRes.data.code === 'INVALID_STAGE_TRANSITION', 'Error code is INVALID_STAGE_TRANSITION');
  assert(illegalJumpRes.data.message.includes('Allowed transitions'), 'Error message lists allowed transitions (Qualification, Closed Lost)');

  // Attempting to jump directly from Discovery to Closed Won
  const illegalWonRes = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, {
    stage: 'Closed Won'
  }, authHeader('salesExec'));

  assert(illegalWonRes.status === 400, 'Direct skip jump from Discovery to Closed Won rejected with 400');
  assert(illegalWonRes.data.code === 'INVALID_STAGE_TRANSITION', 'Error code is INVALID_STAGE_TRANSITION');

  // 6. Sequential Canonical Progression by Sales Executive
  console.log('\n--- Step 6: Sequential Canonical Progression (Discovery -> Qualification -> Proposal -> Negotiation -> Contract) ---');
  
  // Transition 1: Discovery -> Qualification
  const step1 = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, { stage: 'Qualification' }, authHeader('salesExec'));
  assert(step1.status === 200, 'Transition Discovery -> Qualification returns 200 OK');
  assert(step1.data.data?.stage === 'Qualification', 'Deal stage updated to Qualification');

  // Transition 2: Qualification -> Proposal
  const step2 = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, { stage: 'Proposal' }, authHeader('salesExec'));
  assert(step2.status === 200, 'Transition Qualification -> Proposal returns 200 OK');
  assert(step2.data.data?.stage === 'Proposal', 'Deal stage updated to Proposal');

  // Transition 3: Proposal -> Negotiation
  const step3 = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, { stage: 'Negotiation' }, authHeader('salesExec'));
  assert(step3.status === 200, 'Transition Proposal -> Negotiation returns 200 OK');
  assert(step3.data.data?.stage === 'Negotiation', 'Deal stage updated to Negotiation');

  // Transition 4: Negotiation -> Contract
  const step4 = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, { stage: 'Contract' }, authHeader('salesExec'));
  assert(step4.status === 200, 'Transition Negotiation -> Contract returns 200 OK');
  assert(step4.data.data?.stage === 'Contract', 'Deal stage updated to Contract');

  // 7. Transition Contract -> Closed Won & Order/Invoice Cascading
  console.log('\n--- Step 7: Transition to Closed Won & Commercial Cascading ---');
  const step5 = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, { stage: 'Closed Won' }, authHeader('salesExec'));
  assert(step5.status === 200, 'Transition Contract -> Closed Won returns 200 OK');
  assert(step5.data.data?.stage === 'Closed Won', 'Deal stage is Closed Won');
  assert(step5.data.data?.status === 'WON', 'Deal status transitioned to WON');

  // Verify actual close date populated
  const todayStr = new Date().toISOString().split('T')[0];
  assert(step5.data.data?.actualClose === todayStr || !!step5.data.data?.actualClose, `Actual close date populated: ${step5.data.data?.actualClose}`);

  // Verify Customer Orders cascade
  const custOrdersRes = await request('GET', `/api/v1/customer-account/accounts/${testDeal.customerId}/orders`, null, authHeader('salesExec'));
  assert(custOrdersRes.status === 200, 'Customer orders endpoint responds 200 OK');
  const orders = custOrdersRes.data.data?.orders || custOrdersRes.data.orders || [];
  assert(orders.length >= 1, `Customer has cascaded orders (count: ${orders.length})`);

  // Verify Customer Invoices cascade
  const custInvoicesRes = await request('GET', `/api/v1/customer-account/accounts/${testDeal.customerId}/invoices`, null, authHeader('salesExec'));
  assert(custInvoicesRes.status === 200, 'Customer invoices endpoint responds 200 OK');
  const invoices = custInvoicesRes.data.data?.invoices || custInvoicesRes.data.invoices || [];
  assert(invoices.length >= 1, `Customer has cascaded invoices (count: ${invoices.length})`);

  // 8. Overview Totals Synchronization
  console.log('\n--- Step 8: Dashboard Totals Synchronization ---');
  const overviewUpdated = await request('GET', '/api/v1/sales/overview', null, authHeader('salesExec'));
  assert(overviewUpdated.status === 200, 'Sales overview returns 200 OK');
  const updatedWonRevenue = Number(overviewUpdated.data.data?.summary?.wonRevenue || 0);
  const updatedWonCount = Number(overviewUpdated.data.data?.summary?.wonDealsCount || 0);
  assert(updatedWonCount >= baselineWonCount + 1, `Won deals count incremented (${baselineWonCount} -> ${updatedWonCount})`);
  assert(updatedWonRevenue >= baselineWonRevenue + 75000, `Won revenue increased by at least deal value ($${baselineWonRevenue} -> $${updatedWonRevenue})`);

  // 9. Manager / Admin Stage Override Authorization
  console.log('\n--- Step 9: Sales Manager & Org Admin Stage Override Authorization ---');
  // Create another deal starting at Discovery
  const deal2Res = await request('POST', '/api/v1/sales/deals', {
    title: 'Manager Fast-Track Deal',
    customer: 'Acme Corp',
    customerId: 'cust-acme-1',
    value: 50000,
    stage: 'Discovery',
    expectedClose: '2026-12-31'
  }, authHeader('salesManager'));
  assert(deal2Res.status === 201, 'Sales Manager created second deal');
  const deal2 = deal2Res.data.data;

  // Sales Manager can jump directly from Discovery to Negotiation
  const mgrOverrideRes = await request('PATCH', `/api/v1/sales/deals/${deal2.id}/stage`, {
    stage: 'Negotiation'
  }, authHeader('salesManager'));
  assert(mgrOverrideRes.status === 200, 'Sales Manager allowed to override pipeline stage jump (Discovery -> Negotiation)');
  assert(mgrOverrideRes.data.data?.stage === 'Negotiation', 'Deal stage updated to Negotiation');

  // Org Admin can move to Closed Lost directly
  const adminOverrideRes = await request('PATCH', `/api/v1/sales/deals/${deal2.id}/stage`, {
    stage: 'Closed Lost'
  }, authHeader('orgAdmin'));
  assert(adminOverrideRes.status === 200, 'Organization Admin allowed to override deal stage to Closed Lost');
  assert(adminOverrideRes.data.data?.stage === 'Closed Lost', 'Deal stage updated to Closed Lost');
  assert(adminOverrideRes.data.data?.status === 'LOST', 'Deal status updated to LOST');

  // 10. Opportunities Stage Transitions
  console.log('\n--- Step 10: Opportunities Stage Transitions ---');
  const getOppsRes = await request('GET', '/api/v1/sales/opportunities', null, authHeader('salesExec'));
  assert(getOppsRes.status === 200, 'GET /api/v1/sales/opportunities returns 200 OK');
  const oppsList = getOppsRes.data.data || [];
  assert(oppsList.length > 0, `Opportunities retrieved (count: ${oppsList.length})`);
  const targetOpp = oppsList[0];

  const updateOppRes = await request('PATCH', `/api/v1/sales/opportunities/${targetOpp.id}/stage`, {
    stage: 'Negotiation'
  }, authHeader('salesExec'));
  assert(updateOppRes.status === 200, 'PATCH /api/v1/sales/opportunities/:id/stage returns 200 OK');
  assert(updateOppRes.data.data?.stage === 'Negotiation', 'Opportunity stage updated to Negotiation');

  // Invalid opp stage
  const invalidOppStageRes = await request('PATCH', `/api/v1/sales/opportunities/${targetOpp.id}/stage`, {
    stage: 'InvalidOppStage'
  }, authHeader('salesExec'));
  assert(invalidOppStageRes.status === 400, 'Invalid opportunity stage rejected with 400');
  assert(invalidOppStageRes.data.code === 'INVALID_STAGE', 'Error code is INVALID_STAGE');

  // 11. Multi-Tenant Isolation Protection
  console.log('\n--- Step 11: Multi-Tenant Deal Isolation Protection ---');
  // Other tenant user attempts to update tenant-acme deal
  const crossTenantDealRes = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, {
    stage: 'Contract'
  }, authHeader('otherTenantUser'));
  assert(crossTenantDealRes.status === 403, 'Cross-tenant deal update rejected with 403 Forbidden');
  assert(crossTenantDealRes.data.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // Other tenant user attempts to update tenant-acme opportunity
  const crossTenantOppRes = await request('PATCH', `/api/v1/sales/opportunities/${targetOpp.id}/stage`, {
    stage: 'Contract'
  }, authHeader('otherTenantUser'));
  assert(crossTenantOppRes.status === 403, 'Cross-tenant opportunity update rejected with 403 Forbidden');
  assert(crossTenantOppRes.data.code === 'CROSS_TENANT_VIOLATION', 'Error code is CROSS_TENANT_VIOLATION');

  // Other tenant overview isolation
  const otherOverviewRes = await request('GET', '/api/v1/sales/overview', null, authHeader('otherTenantUser'));
  assert(otherOverviewRes.status === 200, 'Other tenant sales overview returns 200 OK');
  const otherWonRev = Number(otherOverviewRes.data.data?.summary?.wonRevenue || 0);
  assert(otherWonRev === 0, `Other tenant won revenue is isolated from tenant-acme (won revenue: $${otherWonRev})`);

  // 12. Role Governance Protection
  console.log('\n--- Step 12: Customer Role Governance (Sales Routes Forbidden) ---');
  const customerDealRes = await request('PATCH', `/api/v1/sales/deals/${testDeal.id}/stage`, {
    stage: 'Contract'
  }, authHeader('customer'));
  assert(customerDealRes.status === 403, 'Customer role blocked from modifying deal stage with 403 Forbidden');

  const customerOppRes = await request('PATCH', `/api/v1/sales/opportunities/${targetOpp.id}/stage`, {
    stage: 'Contract'
  }, authHeader('customer'));
  assert(customerOppRes.status === 403, 'Customer role blocked from modifying opportunity stage with 403 Forbidden');

  const customerOverviewRes = await request('GET', '/api/v1/sales/overview', null, authHeader('customer'));
  assert(customerOverviewRes.status === 403, 'Customer role blocked from viewing internal sales overview with 403 Forbidden');

  // Summary
  console.log('\n======================================================================');
  console.log(`  PHASE 8 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase8Tests().catch((err) => {
  console.error('Fatal Phase 8 test error:', err);
  process.exit(1);
});
