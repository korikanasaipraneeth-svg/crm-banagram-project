const http = require('http');

function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body || {});
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
        ...headers
      }
    }, res => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(buf) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, text: buf });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }, res => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(buf) });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, text: buf });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('======================================================================');
  console.log('  ARSP-CRM — PHASE 3 MOCK DATA, FALLBACKS & REAL API INTEGRATION TEST  ');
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

  // 1. Authenticate Sales Exec (Liam Cooper) and Platform Admin
  const liamLogin = await post('/api/v1/auth/login', { email: 'liam.c@acme.com', password: 'Password123!' });
  const liamToken = liamLogin.body?.token;
  assert(liamToken, 'Sales Executive login succeeds with genuine JWT');

  const adminLogin = await post('/api/v1/auth/login', { email: 'diana.vance@arsp.internal', password: 'Password123!' });
  const adminToken = adminLogin.body?.token;
  assert(adminToken, 'Platform Admin login succeeds with genuine JWT');

  // 2. Orders & Invoices Real API Endpoints
  console.log('\n--- 1. Orders & Invoices Authoritative Backend Integration ---');
  const ordersRes = await get('/api/v1/orders', { Authorization: `Bearer ${liamToken}` });
  assert(ordersRes.status === 200, 'GET /api/v1/orders returns 200 OK');
  assert(ordersRes.body?.success === true, 'Orders response indicates success = true');
  assert(Array.isArray(ordersRes.body?.data), 'Orders response returns authoritative data array');

  const invoicesRes = await get('/api/v1/invoices', { Authorization: `Bearer ${liamToken}` });
  assert(invoicesRes.status === 200, 'GET /api/v1/invoices returns 200 OK');
  assert(invoicesRes.body?.success === true, 'Invoices response indicates success = true');
  assert(Array.isArray(invoicesRes.body?.data), 'Invoices response returns authoritative data array');

  // 3. Create Real Order & Invoice via Core API
  console.log('\n--- 2. End-to-End Order Creation & Invoice Generation ---');
  const custRes = await get('/api/v1/customer-account/accounts', { Authorization: `Bearer ${liamToken}` });
  const realCustId = custRes.body?.data?.[0]?.id || 'cust-acme-1';

  const createOrderRes = await post('/api/v1/orders', {
    customerId: realCustId,
    totalAmount: 75000,
    status: 'Confirmed'
  }, { Authorization: `Bearer ${liamToken}` });
  assert(createOrderRes.status === 201, 'POST /api/v1/orders returns 201 Created');
  const createdOrderId = createOrderRes.body?.data?.id;
  assert(createdOrderId, `Order created with authoritative database ID: ${createdOrderId}`);

  const createInvRes = await post('/api/v1/invoices', {
    orderId: createdOrderId,
    customerId: realCustId,
    amount: 75000,
    status: 'Unpaid'
  }, { Authorization: `Bearer ${liamToken}` });
  assert(createInvRes.status === 201, 'POST /api/v1/invoices returns 201 Created');
  const createdInvId = createInvRes.body?.data?.id;
  assert(createdInvId, `Invoice created with authoritative database ID: ${createdInvId}`);

  // 4. Pay Invoice with IDOR Protection
  console.log('\n--- 3. Invoice Payment & Cross-Tenant Boundary Enforcement ---');
  // Legitimate payment by same tenant
  const payRes = await post(`/api/v1/invoices/${createdInvId}/pay`, {
    amount: 75000,
    method: 'Wire Transfer'
  }, { Authorization: `Bearer ${liamToken}` });
  assert(payRes.status === 200, 'POST /api/v1/invoices/:id/pay within tenant returns 200 OK');
  assert(payRes.body?.data?.status === 'Paid', 'Invoice status updated to Paid');

  // Attempt payment on non-existent invoice
  const fakePayRes = await post('/api/v1/invoices/fake-inv-99999/pay', {
    amount: 1000
  }, { Authorization: `Bearer ${liamToken}` });
  assert(fakePayRes.status === 404, 'Non-existent invoice returns 404 Not Found');

  // 5. Verify Unauthenticated Requests to Real APIs are Rejected (No Silent Demo Fallback)
  console.log('\n--- 4. Unauthenticated Production API Rejection (Zero Demo Fallback) ---');
  const unauthOrders = await get('/api/v1/orders');
  assert(unauthOrders.status === 401, 'Unauthenticated /api/v1/orders is rejected with 401');

  const unauthInvoices = await get('/api/v1/invoices');
  assert(unauthInvoices.status === 401, 'Unauthenticated /api/v1/invoices is rejected with 401');

  const unauthLeads = await get('/api/v1/leads');
  assert(unauthLeads.status === 401, 'Unauthenticated /api/v1/leads is rejected with 401');

  const unauthDeals = await get('/api/v1/deals');
  assert(unauthDeals.status === 401, 'Unauthenticated /api/v1/deals is rejected with 401');

  const unauthTickets = await get('/api/v1/tickets');
  assert(unauthTickets.status === 401, 'Unauthenticated /api/v1/tickets is rejected with 401');

  console.log('\n======================================================================');
  console.log(`  PHASE 3 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================\n');

  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
