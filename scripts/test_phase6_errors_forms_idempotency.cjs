const http = require('http');
const fs = require('fs');
const path = require('path');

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
  console.log('================================================================');
  console.log('   PHASE 6 AUTOMATED VERIFICATION: ERRORS, FORMS & IDEMPOTENCY   ');
  console.log('================================================================\n');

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
    // 1. Log in actors
    console.log('1. Authenticating test users...');
    const salesExec = await login('liam.c@acme.com', 'Password123!');
    const customer = await login('rachel.green@vertextech.com', 'Password123!');
    const salesHeaders = { Authorization: `Bearer ${salesExec.token}` };
    const customerHeaders = { Authorization: `Bearer ${customer.token}` };
    assert(Boolean(salesExec.token && customer.token), 'Acquired tokens for Sales Exec and Customer');

    // 2. Standardized Error Response Envelope
    console.log('\n2. Testing Standardized Error Schema Envelope...');
    const unauthRes = await makeRequest({
      method: 'GET',
      path: '/api/v1/leads/lead-non-existent-999',
    });
    assert(unauthRes.status === 401, 'Unauthenticated access returns 401 Unauthorized');
    assert(unauthRes.data && unauthRes.data.success === false, 'Error response includes success: false');
    assert(unauthRes.data && (unauthRes.data.code === 'UNAUTHORIZED' || unauthRes.data.code === 'AUTH_REQUIRED'), `Error response has code (${unauthRes.data?.code})`);
    assert(Boolean(unauthRes.data?.timestamp), 'Error response includes ISO timestamp');

    // 3. Server-Side Validation: Invalid Lead Payload
    console.log('\n3. Testing Server-Side Lead Creation Validation...');
    const badEmailRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: salesHeaders,
      body: {
        company: 'Valid Company Inc',
        email: 'invalid-email-address-format',
      },
    });
    assert(badEmailRes.status === 400, 'Rejects invalid email format with 400 Bad Request');
    assert(badEmailRes.data?.code === 'VALIDATION_ERROR', 'Error response returns code: VALIDATION_ERROR');
    assert(Boolean(badEmailRes.data?.errors?.email), `Field-level error for email returned: "${badEmailRes.data?.errors?.email}"`);

    const badPhoneRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: salesHeaders,
      body: {
        company: 'Valid Company Inc',
        phone: 'invalid_phone_number',
      },
    });
    assert(badPhoneRes.status === 400, 'Rejects invalid phone format with 400 Bad Request');
    assert(Boolean(badPhoneRes.data?.errors?.phone), `Field-level error for phone returned: "${badPhoneRes.data?.errors?.phone}"`);

    const missingCompanyRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: salesHeaders,
      body: {
        email: 'valid@example.com',
      },
    });
    assert(missingCompanyRes.status === 400, 'Rejects missing company/name with 400 Bad Request');
    assert(Boolean(missingCompanyRes.data?.errors?.company), `Field-level error for company returned: "${missingCompanyRes.data?.errors?.company}"`);

    // 4. Valid Lead Creation
    console.log('\n4. Testing Valid Lead Creation...');
    const validLeadRes = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: salesHeaders,
      body: {
        company: 'Alpha Innovations Corp',
        name: 'Jane Doe',
        email: 'jane.doe@alphacorp.io',
        phone: '+1 555-234-5678',
        source: 'Website Demo Request',
      },
    });
    assert(validLeadRes.status === 201, 'Valid lead creation returns 201 Created');
    assert(validLeadRes.data?.data?.company === 'Alpha Innovations Corp', 'Created lead contains accurate company name');
    assert(validLeadRes.data?.data?.organizationId === 'tenant-acme', 'Created lead belongs to tenant-acme');

    // 5. Idempotency Key Replay Protection
    console.log('\n5. Testing Idempotency Replay on POST Requests...');
    const uniqueIdempKey = `test-idemp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const idempReq1 = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: {
        ...salesHeaders,
        'Idempotency-Key': uniqueIdempKey,
      },
      body: {
        company: 'Idempotent Testing LLC',
        email: 'test@idempotent.io',
      },
    });
    assert(idempReq1.status === 201, 'First idempotent submission succeeds with 201');
    const firstLeadId = idempReq1.data?.data?.id;

    // Send exact duplicate request with same Idempotency-Key
    const idempReq2 = await makeRequest({
      method: 'POST',
      path: '/api/v1/leads',
      headers: {
        ...salesHeaders,
        'Idempotency-Key': uniqueIdempKey,
      },
      body: {
        company: 'Idempotent Testing LLC',
        email: 'test@idempotent.io',
      },
    });
    assert(idempReq2.status === 201, 'Duplicate idempotent submission returns 201 (replayed cached response)');
    assert(
      idempReq2.headers['x-idempotent-replay'] === 'true' || idempReq2.headers['x-cache'] === 'IDEMPOTENT_HIT',
      'Idempotency header returned on replay (X-Idempotent-Replay or X-Cache)'
    );
    assert(idempReq2.data?.data?.id === firstLeadId, 'Replayed response returns identical record ID without inserting duplicate');

    // 6. Duplicate Payment Prevention
    console.log('\n6. Testing Duplicate Invoice Payment Prevention...');
    // Create an invoice first for Rachel Green's account
    const customerAccount = customer.user.customerId || 'cust-1';
    const createInvRes = await makeRequest({
      method: 'POST',
      path: `/api/v1/customer-account/accounts/${customerAccount}/invoices`,
      headers: customerHeaders,
      body: {
        invoiceNumber: `INV-TEST-${Date.now()}`,
        amount: 2500,
        balanceDue: 2500,
        status: 'Draft',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      },
    });
    assert(createInvRes.status === 201, 'Created test invoice');
    const testInvoice = createInvRes.data?.invoice;
    const invoiceId = testInvoice?.id;

    if (invoiceId) {
      // Pay the invoice in full
      const payRes1 = await makeRequest({
        method: 'POST',
        path: `/api/v1/customer-account/accounts/${customerAccount}/invoices/${invoiceId}/pay`,
        headers: customerHeaders,
        body: {
          amount: 2500,
          paymentMethod: 'Credit Card',
        },
      });
      assert(payRes1.status === 200, 'Initial payment succeeded with 200 OK');
      assert(payRes1.data?.invoice?.status === 'Paid', 'Invoice status updated to "Paid"');

      // Attempt duplicate payment on the already paid invoice
      const payRes2 = await makeRequest({
        method: 'POST',
        path: `/api/v1/customer-account/accounts/${customerAccount}/invoices/${invoiceId}/pay`,
        headers: customerHeaders,
        body: {
          amount: 2500,
          paymentMethod: 'Credit Card',
        },
      });
      assert(payRes2.status === 200, 'Duplicate payment returns 200 without throwing 500 error');
      assert(payRes2.data?.code === 'DUPLICATE_PAYMENT_PREVENTED', 'Returns code DUPLICATE_PAYMENT_PREVENTED');
      assert(payRes2.data?.invoice?.status === 'Paid', 'Invoice remains Paid without negative balance');
    }

    // 7. Frontend Form Double-Submission Verification
    console.log('\n7. Verifying Frontend Modal Double-Submission Guards...');
    const createLeadModalPath = path.resolve(__dirname, '../frontend/src/components/crm/CreateLeadModal.tsx');
    const createLeadContent = fs.readFileSync(createLeadModalPath, 'utf8');
    assert(createLeadContent.includes('isSubmitting'), 'CreateLeadModal uses isSubmitting state');
    assert(createLeadContent.includes('disabled={isSubmitting}'), 'CreateLeadModal disables submit button when isSubmitting is true');
    assert(createLeadContent.includes('setIsSubmitting(true)'), 'CreateLeadModal sets isSubmitting to true upon submission start');
    assert(createLeadContent.includes('finally'), 'CreateLeadModal resets isSubmitting in finally block');

    console.log('\n----------------------------------------------------------------');
    console.log(`PHASE 6 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('----------------------------------------------------------------\n');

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
