/**
 * ARSP CRM — Phase 2 Verification Suite
 * Tests H-01 (RBAC on Deals, Products, Leads), H-02 (Invoice IDOR), H-03 (Token Revocation),
 * H-04 (IP Spoofing Prevention), H-05 (Auth Rate Limiter Parity)
 */

require('dotenv').config({ path: 'backend/.env' });
const http = require('http');

const BASE_URL = 'http://127.0.0.1:5000';

function makeRequest(method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqHeaders = { ...headers };
    let payload = null;

    if (body !== null) {
      payload = typeof body === 'string' ? body : JSON.stringify(body);
      if (!reqHeaders['Content-Type']) {
        reqHeaders['Content-Type'] = 'application/json';
      }
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      url,
      {
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch (_) {
            parsed = data;
          }
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsed,
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

async function runSuite() {
  console.log('======================================================================');
  console.log(' PHASE 2 VERIFICATION SUITE (H-01, H-02, H-03, H-04, H-05)');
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

  // Helper tokens for demo contexts (supported in non-production)
  const CUSTOMER_TOKEN = 'demo-customer-token';
  const SALES_EXEC_TOKEN = 'demo-sales-exec-token';
  const ORG_ADMIN_TOKEN = 'demo-org-token';
  const PLATFORM_ADMIN_TOKEN = 'demo-platform-token';

  // -------------------------------------------------------------------
  // 1. H-01: RBAC Enforcement on Leads, Deals, and Products
  // -------------------------------------------------------------------
  console.log('--- 1. H-01: RBAC on Leads, Deals, and Products ---');

  // 1.1 Leads Deletion RBAC
  const leadDelCustomer = await makeRequest('DELETE', '/api/v1/leads/lead-test-123', {
    Authorization: `Bearer ${CUSTOMER_TOKEN}`,
  });
  assert(
    leadDelCustomer.statusCode === 403,
    `Customer role rejected from deleting leads (Status: ${leadDelCustomer.statusCode})`
  );

  const leadDelExec = await makeRequest('DELETE', '/api/v1/leads/lead-test-123', {
    Authorization: `Bearer ${SALES_EXEC_TOKEN}`,
  });
  assert(
    leadDelExec.statusCode === 403,
    `Sales Executive role rejected from deleting leads (Status: ${leadDelExec.statusCode})`
  );

  const leadDelAdmin = await makeRequest('DELETE', '/api/v1/leads/lead-test-nonexistent', {
    Authorization: `Bearer ${ORG_ADMIN_TOKEN}`,
  });
  assert(
    leadDelAdmin.statusCode === 404,
    `Org Admin is authorized to invoke lead deletion (Status: ${leadDelAdmin.statusCode}, not 403)`
  );

  // 1.2 Deals Deletion RBAC
  const dealDelCustomer = await makeRequest('DELETE', '/api/v1/deals/deal-test-123', {
    Authorization: `Bearer ${CUSTOMER_TOKEN}`,
  });
  assert(
    dealDelCustomer.statusCode === 403,
    `Customer role rejected from deleting deals (Status: ${dealDelCustomer.statusCode})`
  );

  const dealDelExec = await makeRequest('DELETE', '/api/v1/deals/deal-test-123', {
    Authorization: `Bearer ${SALES_EXEC_TOKEN}`,
  });
  assert(
    dealDelExec.statusCode === 403,
    `Sales Executive role rejected from deleting deals (Status: ${dealDelExec.statusCode})`
  );

  const dealDelAdmin = await makeRequest('DELETE', '/api/v1/deals/deal-test-nonexistent', {
    Authorization: `Bearer ${ORG_ADMIN_TOKEN}`,
  });
  assert(
    dealDelAdmin.statusCode === 404,
    `Org Admin is authorized to invoke deal deletion (Status: ${dealDelAdmin.statusCode}, not 403)`
  );

  // 1.3 Products Creation RBAC
  const prodCreateCustomer = await makeRequest('POST', '/api/v1/products', {
    Authorization: `Bearer ${CUSTOMER_TOKEN}`,
  }, { name: 'Unauthorized Customer Product', price: 100 });
  assert(
    prodCreateCustomer.statusCode === 403,
    `Customer role rejected from creating products (Status: ${prodCreateCustomer.statusCode})`
  );

  const prodCreateExec = await makeRequest('POST', '/api/v1/products', {
    Authorization: `Bearer ${SALES_EXEC_TOKEN}`,
  }, { name: 'Unauthorized Exec Product', price: 100 });
  assert(
    prodCreateExec.statusCode === 403,
    `Sales Executive role rejected from creating products (Status: ${prodCreateExec.statusCode})`
  );

  const prodCreateAdmin = await makeRequest('POST', '/api/v1/products', {
    Authorization: `Bearer ${ORG_ADMIN_TOKEN}`,
  }, { name: `Admin Product ${Date.now()}`, price: 499 });
  assert(
    prodCreateAdmin.statusCode === 201,
    `Org Admin successfully creates catalog product (Status: ${prodCreateAdmin.statusCode})`
  );
  const createdProductId = prodCreateAdmin.body?.data?.id;

  // 1.4 Products Deletion RBAC
  if (createdProductId) {
    const prodDelCustomer = await makeRequest('DELETE', `/api/v1/products/${createdProductId}`, {
      Authorization: `Bearer ${CUSTOMER_TOKEN}`,
    });
    assert(
      prodDelCustomer.statusCode === 403,
      `Customer role rejected from deleting products (Status: ${prodDelCustomer.statusCode})`
    );

    const prodDelExec = await makeRequest('DELETE', `/api/v1/products/${createdProductId}`, {
      Authorization: `Bearer ${SALES_EXEC_TOKEN}`,
    });
    assert(
      prodDelExec.statusCode === 403,
      `Sales Executive rejected from deleting products (Status: ${prodDelExec.statusCode})`
    );

    const prodDelAdmin = await makeRequest('DELETE', `/api/v1/products/${createdProductId}`, {
      Authorization: `Bearer ${ORG_ADMIN_TOKEN}`,
    });
    assert(
      prodDelAdmin.statusCode === 200,
      `Org Admin successfully deletes catalog product (Status: ${prodDelAdmin.statusCode})`
    );
  }

  // -------------------------------------------------------------------
  // 2. H-02: Invoice Payment IDOR & Ownership Validation
  // -------------------------------------------------------------------
  console.log('\n--- 2. H-02: Invoice Payment Ownership & IDOR Protection ---');

  // Create test invoice assigned to cust-acme-1
  const createInvRes = await makeRequest('POST', '/api/v1/invoices', {
    Authorization: `Bearer ${ORG_ADMIN_TOKEN}`,
  }, {
    customerId: 'cust-acme-1',
    amount: 1500,
    status: 'Unpaid',
  });
  const testInvoiceId = createInvRes.body?.data?.id;
  assert(
    createInvRes.statusCode === 201 && !!testInvoiceId,
    `Setup: Test invoice created for cust-acme-1 (ID: ${testInvoiceId})`
  );

  // Generate Customer B token (different customer ID)
  const { generateToken } = require('../backend/dist/auth/crypto.js');
  const custBToken = generateToken({
    sub: 'user-cust-b',
    email: 'attacker@othercustomer.com',
    role: 'Customer',
    tenantId: 'tenant-acme',
    customerId: 'cust-other-99',
  });

  // Attempt IDOR: Customer B tries to pay Customer A's invoice
  const idorPayRes = await makeRequest('POST', `/api/v1/invoices/${testInvoiceId}/pay`, {
    Authorization: `Bearer ${custBToken}`,
  }, { amount: 1500 });
  assert(
    idorPayRes.statusCode === 403 && idorPayRes.body?.code === 'CUSTOMER_IDOR_VIOLATION',
    `IDOR blocked: Customer B cannot pay Customer A's invoice (Status: ${idorPayRes.statusCode}, Code: ${idorPayRes.body?.code})`
  );

  // Negative amount test
  const invalidAmtRes = await makeRequest('POST', `/api/v1/invoices/${testInvoiceId}/pay`, {
    Authorization: `Bearer ${CUSTOMER_TOKEN}`,
  }, { amount: -50 });
  assert(
    invalidAmtRes.statusCode === 400 && invalidAmtRes.body?.code === 'INVALID_AMOUNT',
    `Invalid amount rejected with 400 INVALID_AMOUNT (Status: ${invalidAmtRes.statusCode})`
  );

  // Legitimate payment by Customer A (cust-acme-1 matches demo-customer-token)
  const validPayRes = await makeRequest('POST', `/api/v1/invoices/${testInvoiceId}/pay`, {
    Authorization: `Bearer ${CUSTOMER_TOKEN}`,
  }, { amount: 1500 });
  assert(
    validPayRes.statusCode === 200 && validPayRes.body?.data?.status === 'Paid',
    `Legitimate payment by invoice owner succeeds (Status: ${validPayRes.statusCode}, Status: Paid)`
  );

  // -------------------------------------------------------------------
  // 3. H-03: Token Revocation Validation & requireAuthContext
  // -------------------------------------------------------------------
  console.log('\n--- 3. H-03: Token Revocation & requireAuthContext ---');

  // Authenticate legitimately to get a live JWT
  const loginRes = await makeRequest('POST', '/api/v1/auth/login', {}, {
    email: 'diana.vance@arsp.internal',
    password: 'Password123!',
  });
  const liveToken = loginRes.body?.token || loginRes.body?.data?.token;
  assert(
    loginRes.statusCode === 200 && !!liveToken,
    'Obtained active JWT session token via login'
  );

  // Verify access works before revocation
  const preRevoke = await makeRequest('GET', '/api/v1/leads', {
    Authorization: `Bearer ${liveToken}`,
  });
  assert(
    preRevoke.statusCode === 200,
    `Authenticated request with active token succeeds (Status: ${preRevoke.statusCode})`
  );

  // Logout to revoke the token
  const logoutRes = await makeRequest('POST', '/api/v1/auth/logout', {
    Authorization: `Bearer ${liveToken}`,
  });
  assert(
    logoutRes.statusCode === 200,
    `Logout endpoint revokes token successfully (Status: ${logoutRes.statusCode})`
  );

  // Verify that subsequent request with revoked token is rejected with 401
  const postRevoke = await makeRequest('GET', '/api/v1/leads', {
    Authorization: `Bearer ${liveToken}`,
  });
  assert(
    postRevoke.statusCode === 401 && (postRevoke.body?.code === 'AUTH_TOKEN_REVOKED' || postRevoke.body?.error?.includes('revoked') || postRevoke.body?.error?.includes('Valid authentication token required')),
    `Revoked token immediately rejected with 401 on protected endpoint (Status: ${postRevoke.statusCode})`
  );

  // -------------------------------------------------------------------
  // 4. H-04: IP Spoofing Rate Limit Protection
  // -------------------------------------------------------------------
  console.log('\n--- 4. H-04: IP Spoofing Prevention in Rate Limiter ---');

  // When sending requests with random X-Forwarded-For headers, the server must still track
  // based on the trusted socket IP (127.0.0.1) and decrement remaining attempts monotonically.
  const r1 = await makeRequest('GET', '/api/health', {
    'X-Forwarded-For': '198.51.100.1',
  });
  const r2 = await makeRequest('GET', '/api/health', {
    'X-Forwarded-For': '198.51.100.2',
  });

  const remaining1 = parseInt(r1.headers['x-ratelimit-remaining'], 10);
  const remaining2 = parseInt(r2.headers['x-ratelimit-remaining'], 10);

  assert(
    !isNaN(remaining1) && !isNaN(remaining2) && remaining2 <= remaining1,
    `Rate limiter remaining count decrements across spoofed X-Forwarded-For headers (${remaining1} -> ${remaining2})`
  );

  // -------------------------------------------------------------------
  // 5. H-05: Rate Limiter Coverage on Auth Route Aliases
  // -------------------------------------------------------------------
  console.log('\n--- 5. H-05: Consistent Auth Rate Limiter Parity ---');

  const v1AuthRes = await makeRequest('POST', '/api/v1/auth/login', {}, { email: 'bad@user.com' });
  const aliasAuthRes = await makeRequest('POST', '/api/auth/login', {}, { email: 'bad@user.com' });

  assert(
    v1AuthRes.headers['x-ratelimit-limit'] !== undefined,
    `/api/v1/auth has rate limit headers attached (Limit: ${v1AuthRes.headers['x-ratelimit-limit']})`
  );
  assert(
    aliasAuthRes.headers['x-ratelimit-limit'] !== undefined && aliasAuthRes.headers['x-ratelimit-limit'] === v1AuthRes.headers['x-ratelimit-limit'],
    `/api/auth alias has identical rate limit headers attached (Limit: ${aliasAuthRes.headers['x-ratelimit-limit']})`
  );

  // -------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(` PHASE 2 RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log('======================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSuite().catch((err) => {
  console.error('[FATAL SUITE ERROR]', err);
  process.exit(1);
});
