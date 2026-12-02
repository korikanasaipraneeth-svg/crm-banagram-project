const crypto = require('crypto');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

const BASE_URL = 'http://localhost:5000';
const JWT_SECRET = process.env.JWT_SECRET || 'arsp-crm-enterprise-super-secure-jwt-secret-key-2026';
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm';

const pool = new Pool({ connectionString: DATABASE_URL });

async function tenantQuery(sql, params = [], tenantId = 'tenant-acme') {
  const client = await pool.connect();
  try {
    await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
    return await client.query(sql, params);
  } finally {
    await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
    client.release();
  }
}

function generateToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    sub: payload.id || payload.sub,
    iat: now,
    exp: now + 3600,
    nbf: now - 1,
    iss: 'arsp-crm-auth-server',
    aud: 'arsp-crm-api',
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const msg = `${b64(header)}.${b64(fullPayload)}`;
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(msg).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${msg}.${sig}`;
}

const acmeAdminToken = generateToken({
  id: 'u-2',
  name: 'Arthur Pendelton',
  email: 'arthur.p@acme.com',
  role: 'Organization Admin',
  tenantId: 'tenant-acme',
  organizationId: 'tenant-acme',
});

const acmeStaffToken = generateToken({
  id: 'u-liam',
  name: 'Liam Cooper',
  email: 'liam.c@acme.com',
  role: 'Sales Executive',
  tenantId: 'tenant-acme',
  organizationId: 'tenant-acme',
});

const nonAcmeAdminToken = generateToken({
  id: 'u-muzpx26e-ndhi',
  name: 'Test Admin',
  email: 'test124@example.com',
  role: 'Organization Admin',
  tenantId: 'org-muzpx26e-clul',
  organizationId: 'org-muzpx26e-clul',
});

let passed = 0;
let failed = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName} ${detail ? '- ' + detail : ''}`);
    failed++;
  }
}

async function runTests() {
  console.log('================================================================');
  console.log(' ARSP CRM - Phase C Business Workflow Consistency Test Suite');
  console.log(' Findings: M8, M9, M10, M11, M12');
  console.log('================================================================\n');

  try {
    // -------------------------------------------------------------------------
    // M8: Deal-to-order and Invoice Consistency (Idempotency)
    // -------------------------------------------------------------------------
    console.log('--- 1. Testing M8: Deal-to-Order and Invoice Idempotency ---');
    const testDealId = `deal-m8-test-${Date.now()}`;
    const custRes = await tenantQuery(`SELECT id FROM customers LIMIT 1`);
    const custId = custRes.rows[0]?.id;
    assert(!!custId, 'M8.0: Valid tenant-acme customer exists in PostgreSQL');

    // Seed the deal via POST /api/v1/deals
    const createDealRes = await fetch(`${BASE_URL}/api/v1/deals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({
        id: testDealId,
        title: 'M8 Test Enterprise Deal',
        customer: 'Acme Corp',
        customerId: custId,
        value: 150000,
        stage: 'Discovery',
        ownerId: 'u-2',
        ownerName: 'Arthur Pendelton',
      }),
    });
    const createDealJson = await createDealRes.json();
    assert(createDealRes.ok && createDealJson.success, 'M8.1: Deal created successfully for idempotency testing', JSON.stringify(createDealJson));

    // First transition to "Closed Won"
    const patch1 = await fetch(`${BASE_URL}/api/v1/deals/${testDealId}/stage`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({ stage: 'Closed Won' }),
    });
    const patch1Json = await patch1.json();
    assert(patch1.ok && patch1Json.success, 'M8.2: First Closed Won transition succeeds');

    // Query orders and invoices count in DB for this deal
    const ordersAfter1 = await tenantQuery('SELECT * FROM orders WHERE deal_id = $1', [testDealId]);
    const invoicesAfter1 = await tenantQuery('SELECT * FROM invoices WHERE order_id = $1', [ordersAfter1.rows[0]?.id]);
    assert(ordersAfter1.rows.length === 1, 'M8.3: Exactly 1 order created on first Closed Won');
    assert(invoicesAfter1.rows.length === 1, 'M8.4: Exactly 1 invoice created on first Closed Won');

    // Second transition to "Closed Won" (Repeated / Idempotent request)
    const patch2 = await fetch(`${BASE_URL}/api/v1/deals/${testDealId}/stage`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({ stage: 'Closed Won' }),
    });
    const patch2Json = await patch2.json();
    assert(patch2.ok && patch2Json.success, 'M8.5: Repeated Closed Won request succeeds without error');

    // Re-query orders and invoices count in DB
    const ordersAfter2 = await tenantQuery('SELECT * FROM orders WHERE deal_id = $1', [testDealId]);
    const invoicesAfter2 = await tenantQuery('SELECT * FROM invoices WHERE order_id = $1', [ordersAfter1.rows[0]?.id]);
    assert(ordersAfter2.rows.length === 1, 'M8.6: Orders count remains exactly 1 (no duplicate orders created)');
    assert(invoicesAfter2.rows.length === 1, 'M8.7: Invoices count remains exactly 1 (no duplicate invoices created)');

    // -------------------------------------------------------------------------
    // M9: Payment Idempotency and Concurrent Settlement
    // -------------------------------------------------------------------------
    console.log('\n--- 2. Testing M9: Payment Idempotency & Concurrent Settlement ---');
    const invoiceId = invoicesAfter1.rows[0]?.id;
    assert(!!invoiceId, 'M9.1: Valid invoice ID available for payment testing');

    // Check initial invoice status is 'Issued'
    const invInit = await tenantQuery('SELECT status, amount FROM invoices WHERE id = $1', [invoiceId]);
    assert(invInit.rows[0]?.status === 'Issued', 'M9.2: Initial invoice status is Issued');

    // Repeated payments with Idempotency-Key
    const idemKey = `idem-key-${Date.now()}`;
    const payRes1 = await fetch(`${BASE_URL}/api/v1/invoices/${invoiceId}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
        'Idempotency-Key': idemKey,
      },
      body: JSON.stringify({
        amount: Number(invInit.rows[0]?.amount) || 150000,
        paymentMethod: 'CreditCard',
      }),
    });
    const payJson1 = await payRes1.json();
    assert(payRes1.ok && payJson1.success && payJson1.data.status === 'Paid', 'M9.3: First payment settles invoice to Paid');

    // Repeated payment with the same Idempotency-Key
    const payRes2 = await fetch(`${BASE_URL}/api/v1/invoices/${invoiceId}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
        'Idempotency-Key': idemKey,
      },
      body: JSON.stringify({
        amount: Number(invInit.rows[0]?.amount) || 150000,
        paymentMethod: 'CreditCard',
      }),
    });
    const payJson2 = await payRes2.json();
    assert(payRes2.ok && payJson2.success && payJson2.data.status === 'Paid', 'M9.4: Repeated payment returns 200 Paid idempotently');
    const isIdempotent = payRes2.headers.get('x-idempotent-replay') === 'true' || payJson2.message === 'Invoice is already settled.';
    assert(isIdempotent, 'M9.5: Response confirms idempotency (via X-Idempotent-Replay or settled message)');

    // Call payment again with a fresh key on the settled invoice to verify database-level idempotency
    const payRes3 = await fetch(`${BASE_URL}/api/v1/invoices/${invoiceId}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
        'Idempotency-Key': `fresh-key-${Date.now()}`,
      },
      body: JSON.stringify({
        amount: Number(invInit.rows[0]?.amount) || 150000,
        paymentMethod: 'CreditCard',
      }),
    });
    const payJson3 = await payRes3.json();
    assert(payRes3.ok && payJson3.message === 'Invoice is already settled.', 'M9.5b: Database-level check confirms invoice is already settled without double charge');

    // Check invoices table: status remains Paid
    const invDbAfterPay = await tenantQuery('SELECT status FROM invoices WHERE id = $1', [invoiceId]);
    assert(invDbAfterPay.rows[0]?.status === 'Paid', 'M9.6: Invoice status securely persists as Paid');

    // Concurrent payments test on a newly created invoice
    const concOrderId = `ord-conc-${Date.now()}`;
    const concInvId = `inv-conc-${Date.now()}`;
    await tenantQuery(
      `INSERT INTO orders (id, tenant_id, organization_id, customer_id, total_amount, status)
       VALUES ($1, 'tenant-acme', 'tenant-acme', $2, 50000, 'Fulfilled')`,
      [concOrderId, custId]
    );
    await tenantQuery(
      `INSERT INTO invoices (id, tenant_id, organization_id, customer_id, order_id, amount, status)
       VALUES ($1, 'tenant-acme', 'tenant-acme', $2, $3, 50000, 'Issued')`,
      [concInvId, custId, concOrderId]
    );

    // Fire 3 simultaneous payment requests under FOR UPDATE row-level locking
    const concKey = `conc-key-${Date.now()}`;
    const concurrentResponses = await Promise.all([
      fetch(`${BASE_URL}/api/v1/invoices/${concInvId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${acmeAdminToken}`,
          'Idempotency-Key': concKey,
        },
        body: JSON.stringify({ amount: 50000, paymentMethod: 'ACH' }),
      }),
      fetch(`${BASE_URL}/api/v1/invoices/${concInvId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${acmeAdminToken}`,
          'Idempotency-Key': concKey,
        },
        body: JSON.stringify({ amount: 50000, paymentMethod: 'ACH' }),
      }),
      fetch(`${BASE_URL}/api/v1/invoices/${concInvId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${acmeAdminToken}`,
          'Idempotency-Key': concKey,
        },
        body: JSON.stringify({ amount: 50000, paymentMethod: 'ACH' }),
      }),
    ]);

    const concStatuses = concurrentResponses.map(r => r.status);
    assert(concStatuses.every(s => s === 200), 'M9.7: All concurrent payment requests handled successfully (200)');
    const concInvDb = await tenantQuery('SELECT status FROM invoices WHERE id = $1', [concInvId]);
    assert(concInvDb.rows[0]?.status === 'Paid', 'M9.8: Concurrent settlement leaves invoice settled cleanly as Paid');

    // -------------------------------------------------------------------------
    // M10: Product Catalog CRUD and Schema Consistency
    // -------------------------------------------------------------------------
    console.log('\n--- 3. Testing M10: Product Catalog CRUD & Scoping ---');
    const prodPayload = {
      name: 'Automated Revenue Intelligence AI',
      category: 'Autonomous AI Engines',
      price: 2400,
      billingFrequency: 'Annual',
      billingPeriod: 'Monthly',
      features: ['Real-time forecasting', 'Deal risk scoring'],
    };

    // 1. Create Product
    const createProdRes = await fetch(`${BASE_URL}/api/v1/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify(prodPayload),
    });
    const createProdJson = await createProdRes.json();
    assert(createProdRes.status === 201 && createProdJson.success, 'M10.1: Product created via POST /api/v1/products');
    const createdProdId = createProdJson.data?.id;
    assert(createdProdId && createdProdId.startsWith('prod-'), 'M10.2: Generated product ID starts with prod-');

    // 2. Read Product by ID
    const getProdRes = await fetch(`${BASE_URL}/api/v1/products/${createdProdId}`, {
      headers: { Authorization: `Bearer ${acmeAdminToken}` },
    });
    const getProdJson = await getProdRes.json();
    assert(getProdRes.ok && getProdJson.data?.name === prodPayload.name, 'M10.3: GET /api/v1/products/:id returns correct product');

    // 3. Update Product (PATCH)
    const patchProdRes = await fetch(`${BASE_URL}/api/v1/products/${createdProdId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({ price: 3200, status: 'FEATURED' }),
    });
    const patchProdJson = await patchProdRes.json();
    assert(patchProdRes.ok && Number(patchProdJson.data?.price) === 3200, 'M10.4: PATCH /api/v1/products/:id updates price in database');

    // 4. Cross-Tenant Isolation: Non-Acme tenant cannot delete Acme product
    const crossDeleteRes = await fetch(`${BASE_URL}/api/v1/products/${createdProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${nonAcmeAdminToken}` },
    });
    assert(crossDeleteRes.status === 404, 'M10.5: Cross-tenant product delete is rejected with 404');

    // 5. Delete Product (Authorized Acme Admin)
    const deleteProdRes = await fetch(`${BASE_URL}/api/v1/products/${createdProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${acmeAdminToken}` },
    });
    assert(deleteProdRes.ok, 'M10.6: DELETE /api/v1/products/:id succeeds for authorized tenant');

    // Verify deletion in database
    const verifyProdDb = await tenantQuery('SELECT * FROM products WHERE id = $1', [createdProdId]);
    assert(verifyProdDb.rows.length === 0, 'M10.7: Product permanently removed from PostgreSQL products table');

    // -------------------------------------------------------------------------
    // M11: Ticket Persistence and Event Publication
    // -------------------------------------------------------------------------
    console.log('\n--- 4. Testing M11: Ticket Persistence & Post-Commit Events ---');
    const ticketPayload = {
      subject: 'Database Replication Latency SLA Breach',
      description: 'Secondary cluster replication lag exceeding 500ms.',
      priority: 'High',
      status: 'Open',
      customerId: custId,
    };

    // 1. Create Ticket
    const createTktRes = await fetch(`${BASE_URL}/api/v1/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeStaffToken}`,
      },
      body: JSON.stringify(ticketPayload),
    });
    const createTktJson = await createTktRes.json();
    assert(createTktRes.status === 201 && createTktJson.success, 'M11.1: Ticket created via POST /api/v1/tickets', JSON.stringify(createTktJson));
    const createdTktId = createTktJson.data?.id;
    assert(createdTktId && createdTktId.startsWith('tkt-'), 'M11.2: Generated ticket ID has valid tkt- prefix');

    // Verify persisted directly in PostgreSQL
    const tktDb = await tenantQuery('SELECT * FROM tickets WHERE id = $1', [createdTktId]);
    assert(tktDb.rows.length === 1, 'M11.3: Ticket immediately exists in PostgreSQL tickets table');
    assert(tktDb.rows[0].subject === ticketPayload.subject, 'M11.4: Persisted ticket subject matches database state');

    // 2. Read Single Ticket
    const getTktRes = await fetch(`${BASE_URL}/api/v1/tickets/${createdTktId}`, {
      headers: { Authorization: `Bearer ${acmeStaffToken}` },
    });
    const getTktJson = await getTktRes.json();
    assert(getTktRes.ok && getTktJson.data?.id === createdTktId, 'M11.5: GET /api/v1/tickets/:id returns persisted ticket');

    // 3. Update Ticket
    const patchTktRes = await fetch(`${BASE_URL}/api/v1/tickets/${createdTktId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeStaffToken}`,
      },
      body: JSON.stringify({ status: 'In Progress', priority: 'Critical' }),
    });
    const patchTktJson = await patchTktRes.json();
    assert(patchTktRes.ok && patchTktJson.data?.status === 'In Progress', 'M11.6: PATCH /api/v1/tickets/:id updates ticket status in DB');

    // 4. Cross-Tenant Isolation: Non-Acme tenant cannot read Acme ticket
    const crossTktRes = await fetch(`${BASE_URL}/api/v1/tickets/${createdTktId}`, {
      headers: { Authorization: `Bearer ${nonAcmeAdminToken}` },
    });
    assert(crossTktRes.status === 404, 'M11.7: Cross-tenant ticket access returns 404');

    // 5. Delete Ticket
    const deleteTktRes = await fetch(`${BASE_URL}/api/v1/tickets/${createdTktId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${acmeStaffToken}` },
    });
    assert(deleteTktRes.ok, 'M11.8: DELETE /api/v1/tickets/:id deletes ticket');
    const verifyTktDb = await tenantQuery('SELECT * FROM tickets WHERE id = $1', [createdTktId]);
    assert(verifyTktDb.rows.length === 0, 'M11.9: Ticket permanently removed from PostgreSQL tickets table');

    // -------------------------------------------------------------------------
    // M12: Audit-Log Completeness
    // -------------------------------------------------------------------------
    console.log('\n--- 5. Testing M12: Audit-Log Completeness & PostgreSQL Persistence ---');
    // Trigger sensitive sales operations: create lead and qualify lead
    const auditLeadName = `Audit Test Lead ${Date.now()}`;
    const createLeadRes = await fetch(`${BASE_URL}/api/v1/sales/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({
        name: auditLeadName,
        company: 'Audit Security Inc',
        email: `audit.${Date.now()}@security.com`,
        phone: '+1-555-0199',
        department: 'Enterprise Sales',
      }),
    });
    const createLeadJson = await createLeadRes.json();
    assert(createLeadRes.ok && createLeadJson.success, 'M12.1: Lead created to trigger audit log', JSON.stringify(createLeadJson));
    const auditLeadId = createLeadJson.data?.id;

    // Check platform_audit_logs in PostgreSQL
    const auditDb = await tenantQuery(
      `SELECT * FROM platform_audit_logs 
       WHERE resource_id = $1 AND action = 'CREATE_LEAD'`,
      [auditLeadId]
    );
    assert(auditDb.rows.length === 1, 'M12.2: CREATE_LEAD operation written to platform_audit_logs in PostgreSQL');
    assert(auditDb.rows[0].organization_id === 'tenant-acme', 'M12.3: Audit log records correct tenant organization_id');
    assert(auditDb.rows[0].actor_name.includes('Arthur Pendelton'), 'M12.4: Audit log records attributable actor name');

    // Trigger second sensitive operation: qualify lead
    const qualifyRes = await fetch(`${BASE_URL}/api/v1/sales/leads/${auditLeadId}/qualify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${acmeAdminToken}`,
      },
      body: JSON.stringify({
        status: 'Qualified',
        department: 'Enterprise Sales',
      }),
    });
    const qualifyJson = await qualifyRes.json();
    assert(qualifyRes.ok && qualifyJson.success, 'M12.5: Lead qualified to trigger second audit log');

    const auditQualifyDb = await tenantQuery(
      `SELECT * FROM platform_audit_logs 
       WHERE resource_id = $1 AND action = 'QUALIFY_LEAD'`,
      [auditLeadId]
    );
    assert(auditQualifyDb.rows.length === 1, 'M12.6: QUALIFY_LEAD operation written to platform_audit_logs in PostgreSQL');

    // Read audit logs via API endpoint
    const getAuditRes = await fetch(`${BASE_URL}/api/v1/sales/audit?department=Enterprise%20Sales`, {
      headers: { Authorization: `Bearer ${acmeAdminToken}` },
    });
    const getAuditJson = await getAuditRes.json();
    assert(getAuditRes.ok && getAuditJson.success, 'M12.7: GET /api/v1/sales/audit returns audit records');
    const hasCreateAudit = getAuditJson.data?.some(a => a.resourceId === auditLeadId && a.action === 'CREATE_LEAD');
    const hasQualifyAudit = getAuditJson.data?.some(a => a.resourceId === auditLeadId && a.action === 'QUALIFY_LEAD');
    assert(hasCreateAudit, 'M12.8: Persisted CREATE_LEAD audit record retrieved via API');
    assert(hasQualifyAudit, 'M12.9: Persisted QUALIFY_LEAD audit record retrieved via API');

    // Cross-tenant audit isolation: non-Acme tenant cannot see Acme audit records
    const otherAuditRes = await fetch(`${BASE_URL}/api/v1/sales/audit?department=Enterprise%20Sales`, {
      headers: { Authorization: `Bearer ${nonAcmeAdminToken}` },
    });
    const otherAuditJson = await otherAuditRes.json();
    const otherSeesAcme = otherAuditJson.data?.some(a => a.organizationId === 'tenant-acme');
    assert(!otherSeesAcme, 'M12.10: Other tenant cannot view Acme audit records (Tenant Isolation)');

    console.log('\n================================================================');
    console.log(` Phase C Test Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    await pool.end();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
