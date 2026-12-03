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
  console.log('=== PHASE 5C CUSTOMER SUCCESS EXPERIENCE, ACTIONS & GROWTH ===');
  const suffix = Date.now().toString(36);
  const sparseCustId = `cust-5c-sparse-${suffix}`;
  const richCustId = `cust-5c-rich-${suffix}`;
  const prodBaseId = `prod-5c-base-${suffix}`;
  const prodUpId = `prod-5c-up-${suffix}`;
  const prodCrossId = `prod-5c-cross-${suffix}`;
  const quoteId = `quot-5c-${suffix}`;
  const ord1 = `ord-5c-1-${suffix}`;
  const ord2 = `ord-5c-2-${suffix}`;
  const invId = `inv-5c-${suffix}`;
  const tkt1 = `tkt-5c-1-${suffix}`;
  const tkt2 = `tkt-5c-2-${suffix}`;
  let hiddenFieldId = null;
  const createdActivityIds = [];

  try {
    // 1. RLS & FORCE RLS on all 3 Phase 5C tables
    const rlsRes = await pool.query(`
      SELECT c.relname, c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname IN (
        'customer_retention_recommendations', 'customer_growth_opportunities', 'customer_success_action_audit'
      )
    `);
    assert(rlsRes.rows.length === 3 && rlsRes.rows.every((r) => r.rls && r.force_rls),
      'RLS & FORCE RLS enforced on all 3 Phase 5C tables');

    const emptySel = await pool.query(`SELECT count(*)::int AS c FROM customer_retention_recommendations`);
    assert(emptySel.rows[0].c === 0, 'Missing tenant context SELECT returns 0 rows');

    let insBlocked = false;
    try {
      await pool.query(
        `INSERT INTO customer_retention_recommendations (id, tenant_id, customer_id, category, title, description, reason, priority, dedupe_key, created_by)
         VALUES ('rrec-bad', 'tenant-acme', 'cust-acme-1', 'CONTACT_CUSTOMER', 't', 'd', 'r', 'LOW', 'k', 'u-1')`
      );
    } catch (e) {
      insBlocked = e.code === '42501';
    }
    assert(insBlocked, 'Missing tenant context INSERT blocked with 42501');

    // 2. Auth & RBAC
    const unauth = await api('GET', `/api/v1/customer-success/customers/${richCustId}/success-overview`, null);
    assert(unauth.status === 401, 'Unauthenticated request blocked with 401');

    const orgAdminTok = await login('arthur.p@acme.com');
    const execTok = await login('sales.exec@acme.com');
    const custTok = await login('rachel.green@vertextech.com');
    const otherTenantTok = await login('test.user.123@example.com');

    const custDenied = await api('GET', `/api/v1/customer-success/customers/${richCustId}/success-overview`, custTok);
    assert(custDenied.status === 403, 'Customer portal user blocked from success-overview (403)');

    // 3. Seed isolated fixtures
    const now = Date.now();
    const d45 = new Date(now - 45 * 86_400_000).toISOString();
    const dPast = new Date(now - 7 * 86_400_000).toISOString();
    const futureDate = new Date(now + 25 * 86_400_000).toISOString().slice(0, 10);
    const pastDate = new Date(now - 10 * 86_400_000).toISOString().slice(0, 10);

    const seed = await pool.connect();
    try {
      await seed.query('BEGIN');
      await seed.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
      await seed.query(
        `INSERT INTO customers (id, organization_id, tenant_id, name, company, status, tier, owner_id, owner_name)
         VALUES ($1,'tenant-acme','tenant-acme',$2,$2,'Active','Tier 2','u-1','Arthur Pendelton'),
                ($3,'tenant-acme','tenant-acme',$4,$4,'Active','Tier 1','u-1','Arthur Pendelton')`,
        [sparseCustId, `Sparse 5C ${suffix}`, richCustId, `Rich 5C ${suffix}`]
      );
      await seed.query(
        `INSERT INTO products (id, tenant_id, organization_id, name, category, price, status)
         VALUES ($1,'tenant-acme','tenant-acme','Core Suite','Platform',1000,'Active'),
                ($2,'tenant-acme','tenant-acme','Enterprise Suite','Platform',5000,'Active'),
                ($3,'tenant-acme','tenant-acme','Analytics Add-on','Analytics',1500,'Active')`,
        [prodBaseId, prodUpId, prodCrossId]
      );
      await seed.query(
        `INSERT INTO crm_quotations (id, tenant_id, quote_number, customer_id, customer_name, subtotal, final_amount, validity_date, status, owner_id, owner_name)
         VALUES ($1,'tenant-acme',$2,$3,$4,1000,1000,$5,'ACCEPTED','u-1','Arthur Pendelton')`,
        [quoteId, `Q-5C-${suffix}`, richCustId, `Rich 5C ${suffix}`, futureDate]
      );
      await seed.query(
        `INSERT INTO crm_quotation_items (id, quotation_id, tenant_id, product_id, product_name, quantity, unit_price, line_total)
         VALUES ($1,$2,'tenant-acme',$3,'Core Suite',1,1000,1000)`,
        [crypto.randomUUID(), quoteId, prodBaseId]
      );
      await seed.query(
        `INSERT INTO orders (id, tenant_id, organization_id, customer_id, total_amount, status, owner_id, created_at)
         VALUES ($1,'tenant-acme','tenant-acme',$3,1000,'Fulfilled','u-1',$4),
                ($2,'tenant-acme','tenant-acme',$3,1000,'Fulfilled','u-1',$4)`,
        [ord1, ord2, richCustId, d45]
      );
      await seed.query(
        `INSERT INTO invoices (id, tenant_id, organization_id, customer_id, amount, status, due_date)
         VALUES ($1,'tenant-acme','tenant-acme',$2,2500,'Overdue',$3)`,
        [invId, richCustId, dPast]
      );
      await seed.query(
        `INSERT INTO tickets (id, organization_id, tenant_id, customer_id, subject, description, status, priority, created_at)
         VALUES ($1,'tenant-acme','tenant-acme',$3,'Invoice billing dispute','Overcharge on invoice','Open','High',$4),
                ($2,'tenant-acme','tenant-acme',$3,'Billing refund request','Duplicate billing charge','Open','Medium',$4)`,
        [tkt1, tkt2, richCustId, d45]
      );
      await seed.query('COMMIT');
    } finally {
      seed.release();
    }

    // Add upcoming & overdue renewals for richCustId
    await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: `Upcoming 5C ${suffix}`, renewalDate: futureDate, contractValue: 20000, status: 'UPCOMING',
    });
    await api('POST', `/api/v1/customer-success/customers/${richCustId}/renewals`, orgAdminTok, {
      renewalName: `Overdue 5C ${suffix}`, renewalDate: pastDate, contractValue: 5000, status: 'UPCOMING',
    });

    // HIDDEN custom field on richCustId
    const cfRes = await api('POST', '/api/v1/custom-fields', orgAdminTok, {
      entityType: 'customer',
      fieldKey: `cs5c_secret_${suffix}`,
      label: 'CS5C Secret',
      fieldType: 'text',
      defaultVisibility: 'HIDDEN',
    });
    hiddenFieldId = cfRes.data?.data?.id;
    if (hiddenFieldId) {
      await api('PUT', `/api/v1/custom-fields/values/customer/${richCustId}`, orgAdminTok, {
        values: { [`cs5c_secret_${suffix}`]: 'SECRET_5C_HIDDEN_VALUE' },
      });
    }

    // 4. Sparse customer -> 0 retention recommendations, 0 growth opportunities
    const sparseRet = await api('POST', `/api/v1/customer-success/customers/${sparseCustId}/retention-actions/assess`, orgAdminTok);
    const sparseGrowth = await api('POST', `/api/v1/customer-success/customers/${sparseCustId}/growth-opportunities/assess`, orgAdminTok);
    assert(sparseRet.status === 200 && sparseRet.data?.data?.created?.length === 0,
      'Insufficient-data customer generates 0 retention recommendations');
    assert(sparseGrowth.status === 200 && sparseGrowth.data?.data?.insufficientEvidence === true && sparseGrowth.data?.data?.items?.length === 0,
      'Customer without commercial history generates 0 growth opportunities');

    // 5. Rich customer retention recommendations & deduplication
    const ret1 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/retention-actions/assess`, orgAdminTok);
    const ret2 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/retention-actions/assess`, orgAdminTok);
    timings.retentionAssessMs = ret1.ms;
    assert(
      ret1.status === 200 && ret1.data?.data?.created?.length >= 4 && ret2.data?.data?.created?.length === 0,
      'Retention recommendations generated for overdue renewal, billing, tickets, complaints, and deduplicated'
    );

    const firstRecId = ret1.data?.data?.items?.[0]?.id;
    const secondRecId = ret1.data?.data?.items?.[1]?.id;

    // Dismiss second recommendation + invalid transition check
    const disRes = await api('PATCH', `/api/v1/customer-success/retention-actions/${secondRecId}`, orgAdminTok, {
      status: 'DISMISSED',
      dismissReason: 'Handled offline',
    });
    const badRecTrans = await api('PATCH', `/api/v1/customer-success/retention-actions/${secondRecId}`, orgAdminTok, {
      status: 'OPEN',
    });
    assert(disRes.status === 200 && disRes.data?.data?.status === 'DISMISSED' && badRecTrans.status === 400,
      'Recommendation dismissal and invalid status transition guardrails work');

    // 6. Growth opportunities (UPSELL, CROSS_SELL, REPEAT_PURCHASE, RENEWAL_EXPANSION) & deduplication
    const gr1 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/growth-opportunities/assess`, orgAdminTok);
    const gr2 = await api('POST', `/api/v1/customer-success/customers/${richCustId}/growth-opportunities/assess`, orgAdminTok);
    timings.growthAssessMs = gr1.ms;
    const gItems = gr1.data?.data?.items || [];
    assert(
      gr1.status === 200 &&
      gItems.some((g) => g.opportunity_type === 'UPSELL' && Number(g.potential_value) === 5000) &&
      gItems.some((g) => g.opportunity_type === 'CROSS_SELL') &&
      gItems.some((g) => g.opportunity_type === 'REPEAT_PURCHASE') &&
      gItems.some((g) => g.opportunity_type === 'RENEWAL_EXPANSION') &&
      gr2.data?.data?.created?.length === 0,
      'Grounded UPSELL, CROSS_SELL, REPEAT_PURCHASE, and RENEWAL_EXPANSION opportunities created and deduplicated'
    );

    // 7. Customer Success Action Management (backed by crm_activities + audit)
    const actCreate = await api('POST', `/api/v1/customer-success/customers/${richCustId}/success-actions`, orgAdminTok, {
      title: 'Execute retention outreach call',
      description: 'Review open billing dispute and overdue renewal',
      priority: 'high',
      recommendationId: firstRecId,
    });
    const actionId = actCreate.data?.data?.id;
    if (actionId) createdActivityIds.push(actionId);
    assert(actCreate.status === 201 && Boolean(actionId), 'Created Customer Success action linked to recommendation');

    const recAfterAct = await api('GET', `/api/v1/customer-success/retention-actions/${firstRecId}`, orgAdminTok);
    assert(
      recAfterAct.status === 200 &&
      recAfterAct.data?.data?.status === 'ACCEPTED' &&
      recAfterAct.data?.data?.linked_activity_id === actionId,
      'Creating action transitions recommendation to ACCEPTED and links activity ID'
    );

    const actDone = await api('PATCH', `/api/v1/customer-success/success-actions/${actionId}`, orgAdminTok, {
      status: 'completed',
      resolutionNotes: 'Customer aligned on renewal.',
    });
    const actBadTrans = await api('PATCH', `/api/v1/customer-success/success-actions/${actionId}`, orgAdminTok, {
      status: 'planned',
    });
    assert(actDone.status === 200 && actDone.data?.data?.status === 'completed' && actBadTrans.status === 400,
      'Action completion and invalid transition guardrails verified');

    // Unauthorized owner assignment blocked (Sales Exec -> 403)
    const execAssignFail = await api('POST', `/api/v1/customer-success/customers/${richCustId}/success-actions`, execTok, {
      title: 'Unauthorized assign',
      ownerUserId: 'u-1',
    });
    assert(execAssignFail.status === 403, 'Unauthorized action assignment/access by Sales Exec blocked with 403');

    // 8. Consolidated Success Overview, Portfolio Views, Cross-Tenant 404 & HIDDEN exclusion
    const [ovRes, portRet, portGr, portAct, crossOv, crossRec, crossGr, crossAct] = await Promise.all([
      api('GET', `/api/v1/customer-success/customers/${richCustId}/success-overview`, orgAdminTok),
      api('GET', '/api/v1/customer-success/portfolio/retention-actions?limit=10&offset=0', orgAdminTok),
      api('GET', '/api/v1/customer-success/portfolio/growth-opportunities?limit=10&offset=0', orgAdminTok),
      api('GET', '/api/v1/customer-success/portfolio/success-actions?limit=10&offset=0', orgAdminTok),
      api('GET', `/api/v1/customer-success/customers/${richCustId}/success-overview`, otherTenantTok),
      api('GET', `/api/v1/customer-success/retention-actions/${firstRecId}`, otherTenantTok),
      api('GET', `/api/v1/customer-success/growth-opportunities/${gItems[0]?.id}`, otherTenantTok),
      api('GET', `/api/v1/customer-success/success-actions/${actionId}`, otherTenantTok),
    ]);
    timings.successOverviewMs = ovRes.ms;

    assert(
      ovRes.status === 200 &&
      ovRes.data?.data?.overview &&
      Array.isArray(ovRes.data?.data?.retentionActions) &&
      Array.isArray(ovRes.data?.data?.growthOpportunities) &&
      Array.isArray(ovRes.data?.data?.successActions) &&
      !JSON.stringify(ovRes.data).includes('SECRET_5C_HIDDEN_VALUE'),
      'Consolidated success-overview returns all sections and excludes HIDDEN custom fields'
    );
    assert(
      portRet.status === 200 && portGr.status === 200 && portAct.status === 200,
      'Portfolio retention, growth, and success-action endpoints return paginated tenant items'
    );
    assert(
      crossOv.status === 404 && crossRec.status === 404 && crossGr.status === 404 && crossAct.status === 404,
      'Cross-tenant access blocked with 404 across all Phase 5C endpoints'
    );

    console.log('LATENCIES_MS:', JSON.stringify(timings));
  } finally {
    try {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', true)`);
        for (const aId of createdActivityIds) {
          await c.query(`DELETE FROM crm_activities WHERE id = $1::uuid`, [aId]).catch(() => {});
        }
        for (const cid of [sparseCustId, richCustId]) {
          await c.query(`DELETE FROM customer_success_action_audit WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM customer_growth_opportunities WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM customer_retention_recommendations WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM customer_renewals WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM customer_ai_insights WHERE customer_id = $1`, [cid]).catch(() => {});
          await c.query(`DELETE FROM custom_field_values WHERE entity_id = $1`, [cid]).catch(() => {});
        }
        await c.query(`DELETE FROM crm_quotation_items WHERE quotation_id = $1`, [quoteId]).catch(() => {});
        await c.query(`DELETE FROM crm_quotations WHERE id = $1`, [quoteId]).catch(() => {});
        await c.query(`DELETE FROM orders WHERE id IN ($1, $2)`, [ord1, ord2]).catch(() => {});
        await c.query(`DELETE FROM invoices WHERE id = $1`, [invId]).catch(() => {});
        await c.query(`DELETE FROM tickets WHERE id IN ($1, $2)`, [tkt1, tkt2]).catch(() => {});
        await c.query(`DELETE FROM products WHERE id IN ($1, $2, $3)`, [prodBaseId, prodUpId, prodCrossId]).catch(() => {});
        await c.query(`DELETE FROM customers WHERE id IN ($1, $2)`, [sparseCustId, richCustId]).catch(() => {});
        if (hiddenFieldId) await c.query(`DELETE FROM custom_field_definitions WHERE id = $1`, [hiddenFieldId]).catch(() => {});
        await c.query('COMMIT');
      } finally {
        c.release();
      }
    } catch {}
    await pool.end();
  }

  console.log(`\nPhase 5C Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Fatal Phase 5C test error:', err);
  process.exit(1);
});
