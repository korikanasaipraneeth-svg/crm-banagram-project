const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../../backend/.env') });

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

let passed = 0;
let failed = 0;
const timings = {};

function assert(cond, msg) {
  if (cond) {
    console.log(`[PASS] ${msg}`);
    passed++;
  } else {
    console.error(`[FAIL] ${msg}`);
    failed++;
  }
}

async function api(method, urlPath, token, body) {
  const t0 = Date.now();
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data, ms: Date.now() - t0 };
}

async function login(email) {
  const res = await api('POST', '/api/v1/auth/login', null, { email, password: 'Password123!' });
  if (res.status !== 200 || !res.data?.token) {
    throw new Error(`Login failed for ${email}: ${res.status}`);
  }
  return res.data.token;
}

async function run() {
  console.log('=== PHASE 5A CUSTOMER SUCCESS, HEALTH, RISK & RENEWALS ===');
  const suffix = Date.now().toString(36);
  const sparseCustId = `cust-5a-sparse-${suffix}`;
  const richCustId = `cust-5a-rich-${suffix}`;
  const ticketId = `tkt-5a-${suffix}`;
  const invId = `inv-5a-${suffix}`;
  let hiddenFieldId = null;
  const createdRenewals = [];

  try {
    // 1. RLS, FORCE RLS & Connection-Pool Isolation
    const rlsRes = await pool.query(`
      SELECT c.relname, c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname IN ('customer_renewals', 'customer_ai_insights')
    `);
    assert(rlsRes.rows.length === 2 && rlsRes.rows.every((r) => r.rls && r.force_rls),
      'RLS & FORCE RLS enforced on customer_renewals and customer_ai_insights');

    const emptySel = await pool.query(`SELECT count(*)::int AS c FROM customer_renewals`);
    assert(emptySel.rows[0].c === 0, 'Missing tenant context SELECT on customer_renewals returns 0 rows');

    let insBlocked = false;
    try {
      await pool.query(
        `INSERT INTO customer_renewals (id, tenant_id, customer_id, renewal_name, renewal_date, created_by)
         VALUES ('ren-bad', 'tenant-acme', 'cust-acme-1', 'Bad', '2026-12-31', 'u-1')`
      );
    } catch (e) {
      insBlocked = e.code === '42501';
    }
    assert(insBlocked, 'Missing tenant context INSERT on customer_renewals blocked with 42501');

    // Connection-pool tenant isolation check
    const c1 = await pool.connect();
    await c1.query('BEGIN');
    await c1.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
    await c1.query('COMMIT');
    c1.release();
    const afterRelease = await pool.query(`SELECT count(*)::int AS c FROM customer_ai_insights`);
    assert(afterRelease.rows[0].c === 0, 'Connection-pool reuse resets local tenant GUC cleanly');

    // 2. Auth & RBAC
    const unauth = await api('GET', '/api/v1/customer-success/portfolio-risk', null);
    assert(unauth.status === 401, 'Unauthenticated request blocked with 401');

    const orgAdminTok = await login('arthur.p@acme.com');
    const execTok = await login('sales.exec@acme.com');
    const custTok = await login('rachel.green@vertextech.com');
    const otherTenantTok = await login('test.user.123@example.com');

    const custDenied = await api('GET', '/api/v1/customer-success/portfolio-risk', custTok);
    assert(custDenied.status === 403, 'Customer portal user denied access to internal CS intelligence (403)');

    // 3. Seed isolated sparse & rich customer fixtures in tenant-acme
    const seedClient = await pool.connect();
    try {
      await seedClient.query('BEGIN');
      await seedClient.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
      await seedClient.query(
        `INSERT INTO customers (id, organization_id, tenant_id, name, company, status, tier, health_score, arr, owner_id, owner_name)
         VALUES ($1,'tenant-acme','tenant-acme',$2,$2,'Active','Tier 2',80,50000,'u-1','Arthur Pendelton'),
                ($3,'tenant-acme','tenant-acme',$4,$4,'Active','Tier 1',90,150000,'u-1','Arthur Pendelton')`,
        [sparseCustId, `Sparse 5A ${suffix}`, richCustId, `Rich 5A ${suffix}`]
      );
      // System chatter ONLY on sparseCustId (must NOT count as meaningful interaction)
      await seedClient.query(
        `INSERT INTO chatter_messages (id, tenant_id, entity_type, entity_id, author_id, author_name, author_role, message_type, body)
         VALUES ($1, 'tenant-acme', 'customer', $2, 'sys', 'System', 'System', 'system', 'Automated notification')`,
        [crypto.randomUUID(), sparseCustId]
      );
      // Rich customer: 2 prior interactions (45d ago), 0 recent -> declining engagement; plus overdue activity, open High ticket, overdue invoice
      const d45 = new Date(Date.now() - 45 * 86_400_000).toISOString();
      const d5Past = new Date(Date.now() - 5 * 86_400_000).toISOString();
      await seedClient.query(
        `INSERT INTO crm_activities (id, tenant_id, entity_type, entity_id, activity_type, summary, status, assigned_to_id, assigned_to_name, created_by_id, completed_at, due_date, created_at)
         VALUES ($1,'tenant-acme','customer',$2,'call','QBR Call 1','completed','u-1','Arthur Pendelton','u-1',$3,$3,$3),
                ($4,'tenant-acme','customer',$2,'call','QBR Call 2','completed','u-1','Arthur Pendelton','u-1',$3,$3,$3),
                ($5,'tenant-acme','customer',$2,'follow_up','Overdue Follow-up','planned','u-1','Arthur Pendelton','u-1',NULL,$6,$3)`,
        [crypto.randomUUID(), richCustId, d45, crypto.randomUUID(), crypto.randomUUID(), d5Past]
      );
      await seedClient.query(
        `INSERT INTO tickets (id, organization_id, tenant_id, customer_id, subject, status, priority)
         VALUES ($1,'tenant-acme','tenant-acme',$2,'Production outage SLA','Open','High')`,
        [ticketId, richCustId]
      );
      await seedClient.query(
        `INSERT INTO invoices (id, tenant_id, organization_id, customer_id, amount, status, due_date)
         VALUES ($1,'tenant-acme','tenant-acme',$2,12000,'Overdue',$3)`,
        [invId, richCustId, d5Past]
      );
      await seedClient.query('COMMIT');
    } finally {
      seedClient.release();
    }

    // HIDDEN custom field on richCustId
    const cfRes = await api('POST', '/api/v1/custom-fields', orgAdminTok, {
      entityType: 'customer',
      fieldKey: `cs_secret_${suffix}`,
      label: 'CS Secret',
      fieldType: 'text',
      defaultVisibility: 'HIDDEN',
    });
    hiddenFieldId = cfRes.data?.data?.id;
    if (hiddenFieldId) {
      await api('PUT', `/api/v1/custom-fields/values/customer/${richCustId}`, orgAdminTok, {
        values: { [`cs_secret_${suffix}`]: 'HIDDEN_CS_SECRET_VALUE' },
      });
    }

    // 4. Sales Exec ownership check (403 on sparseCustId owned by u-exec-other)
    const execOtherCust = await api('GET', `/api/v1/customer-success/customers/${sparseCustId}/overview`, execTok);
    assert(execOtherCust.status === 403, 'Sales Exec blocked from inspecting unowned customer (403)');

    // 5. Sparse Customer Health & Engagement (system chatter excluded, INSUFFICIENT_DATA)
    const sparseOverview = await api('GET', `/api/v1/customer-success/customers/${sparseCustId}/overview`, orgAdminTok);
    timings.sparseOverviewMs = sparseOverview.ms;
    assert(
      sparseOverview.status === 200 &&
      sparseOverview.data?.data?.health?.category === 'INSUFFICIENT_DATA' &&
      sparseOverview.data?.data?.health?.score === null &&
      sparseOverview.data?.data?.retentionRisk?.category === 'INSUFFICIENT_DATA' &&
      sparseOverview.data?.data?.engagement?.lastMeaningfulInteractionAt === null,
      'Sparse customer returns INSUFFICIENT_DATA, null score, and excludes system-generated chatter'
    );

    // 6. Renewal CRUD, Validation, Pagination, Upcoming/Overdue, Cancellation
    const badCustRen = await api('POST', '/api/v1/customer-success/customers/non-existent-999/renewals', orgAdminTok, {
      renewalName: 'Test', renewalDate: '2026-12-31',
    });
    assert(badCustRen.status === 404, 'Renewal creation rejects invalid customer ID (404)');

    const crossCustRen = await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, otherTenantTok, {
      renewalName: 'Cross Tenant', renewalDate: '2026-12-31',
    });
    assert(crossCustRen.status === 404, 'Renewal creation rejects cross-tenant customer reference (404)');

    const badDateRen = await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: 'Bad Date', startDate: '2027-05-01', renewalDate: '2026-01-01',
    });
    assert(badDateRen.status === 400, 'Renewal creation rejects renewalDate < startDate (400)');

    const badValRen = await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: 'Negative Value', renewalDate: '2026-12-31', contractValue: -500,
    });
    assert(badValRen.status === 400, 'Renewal creation rejects negative contractValue (400)');

    const futureDate = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
    const pastDate = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10);

    const renUp = await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: `Annual Enterprise Renewal'; DROP TABLE customers; -- ${suffix}`,
      renewalType: 'CONTRACT',
      status: 'UPCOMING',
      renewalDate: futureDate,
      contractValue: 150000,
    });
    const renUpId = renUp.data?.data?.id;
    if (renUpId) createdRenewals.push(renUpId);
    assert(renUp.status === 201 && Boolean(renUpId), 'Created upcoming renewal safely (SQL injection payload parameterized)');

    const renOverdue = await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: `Overdue Renewal ${suffix}`,
      renewalType: 'SUBSCRIPTION',
      status: 'UPCOMING',
      renewalDate: pastDate,
      contractValue: 40000,
    });
    const renOverdueId = renOverdue.data?.data?.id;
    if (renOverdueId) createdRenewals.push(renOverdueId);
    assert(renOverdue.status === 201 && Boolean(renOverdueId), 'Created overdue renewal');

    const [listPage1, upList, odList] = await Promise.all([
      api('GET', `/api/v1/customer-success/customers/${richCustId}/renewals?limit=1&offset=0`, orgAdminTok),
      api('GET', '/api/v1/customer-success/renewals/upcoming?days=90', orgAdminTok),
      api('GET', '/api/v1/customer-success/renewals/overdue', orgAdminTok),
    ]);
    assert(
      listPage1.status === 200 && listPage1.data?.data?.items?.length === 1 && listPage1.data?.data?.total === 2,
      'Customer renewals pagination returns exact limit/total'
    );
    assert(
      upList.status === 200 && upList.data?.data?.items?.some((r) => r.id === renUpId) &&
      odList.status === 200 && odList.data?.data?.items?.some((r) => r.id === renOverdueId),
      'Upcoming and overdue renewal portfolio queries return accurate records'
    );

    const cancelRes = await api('POST', `/api/v1/customer-success/renewals/${renUpId}/cancel`, orgAdminTok, { notes: 'Cancelled in test' });
    assert(cancelRes.status === 200 && cancelRes.data?.data?.status === 'CANCELLED', 'Renewal cancellation sets status to CANCELLED');

    const badTrans = await api('PATCH', `/api/v1/customer-success/renewals/${renUpId}`, orgAdminTok, { status: 'UPCOMING' });
    assert(badTrans.status === 400, 'Invalid renewal status transition (CANCELLED -> UPCOMING) rejected with 400');

    // 7. Rich Customer Health, Risk Indicators, Persistence, Non-Mutation & HIDDEN Field Exclusion
    const richOverview = await api('GET', `/api/v1/customer-success/customers/${richCustId}/overview`, orgAdminTok);
    timings.richOverviewMs = richOverview.ms;
    const ovStr = JSON.stringify(richOverview.data || {});
    assert(
      richOverview.status === 200 &&
      ['NEEDS_ATTENTION', 'AT_RISK'].includes(richOverview.data?.data?.health?.category) &&
      richOverview.data?.data?.health?.score < 75 &&
      ['HIGH', 'CRITICAL'].includes(richOverview.data?.data?.retentionRisk?.category) &&
      richOverview.data?.data?.engagement?.engagementDeclining === true &&
      !ovStr.includes('HIDDEN_CS_SECRET_VALUE'),
      'Rich customer health & risk detects ticket, overdue activity, overdue invoice, overdue renewal, declining baseline, and excludes HIDDEN fields'
    );

    const assess1 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/health/assess`, orgAdminTok);
    const assess2 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/health/assess`, orgAdminTok);
    timings.assessMs = assess1.ms;
    assert(
      assess1.status === 201 && assess2.status === 201 &&
      assess1.data?.data?.health_score === assess2.data?.data?.health_score &&
      assess1.data?.data?.health_category === assess2.data?.data?.health_category,
      'Repeated deterministic health assessments produce identical scores and categories'
    );

    const custCheckClient = await pool.connect();
    let custRow = null;
    try {
      await custCheckClient.query('BEGIN');
      await custCheckClient.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
      custRow = (await custCheckClient.query(`SELECT status, health_score FROM customers WHERE id = $1`, [richCustId])).rows[0];
      await custCheckClient.query('COMMIT');
    } finally {
      custCheckClient.release();
    }
    assert(custRow?.status === 'Active' && Number(custRow?.health_score) === 90,
      'Health assessment never mutates deterministic customers.status or customers.health_score');

    // 8. Cross-tenant reads denied (404) & Portfolio risk
    const [crossOv, crossRisk, crossRenGet, portfolio] = await Promise.all([
      api('GET', `/api/v1/customer-success/customers/${richCustId}/overview`, otherTenantTok),
      api('GET', `/api/v1/customer-success/customers/${richCustId}/retention-risk`, otherTenantTok),
      api('GET', `/api/v1/customer-success/renewals/${renOverdueId}`, otherTenantTok),
      api('GET', '/api/v1/customer-success/portfolio-risk?limit=10&offset=0', orgAdminTok),
    ]);
    timings.portfolioMs = portfolio.ms;
    assert(crossOv.status === 404 && crossRisk.status === 404 && crossRenGet.status === 404,
      'Cross-tenant reads denied with 404 across overview, retention-risk, and renewals');
    assert(portfolio.status === 200 && Array.isArray(portfolio.data?.data?.items),
      'Portfolio risk returns paginated tenant-scoped items');

    console.log('LATENCIES_MS:', JSON.stringify(timings));
  } finally {
    try {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
        for (const id of createdRenewals) {
          await c.query(`DELETE FROM customer_renewals WHERE id = $1`, [id]).catch(() => {});
        }
        for (const cid of [sparseCustId, richCustId]) {
          await c.query(`DELETE FROM customer_ai_insights WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM customer_renewals WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM chatter_messages WHERE entity_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM crm_activities WHERE entity_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM custom_field_values WHERE entity_id = $1`, [cid]).catch(() => {});
        }
        await c.query(`DELETE FROM tickets WHERE id = $1`, [ticketId]).catch(() => {});
        await c.query(`DELETE FROM invoices WHERE id = $1`, [invId]).catch(() => {});
        await c.query(`DELETE FROM customers WHERE id IN ($1, $2)`, [sparseCustId, richCustId]).catch(() => {});
        if (hiddenFieldId) await c.query(`DELETE FROM custom_field_definitions WHERE id = $1`, [hiddenFieldId]).catch(() => {});
        await c.query('COMMIT');
      } finally {
        c.release();
      }
    } catch {}
    await pool.end();
  }

  console.log(`\nPhase 5A Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal Phase 5A test error:', err);
  process.exit(1);
});
