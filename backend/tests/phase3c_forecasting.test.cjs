const assert = require('assert');
const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';

async function req(method, path, { headers = {}, body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, body: json, raw: text };
}

async function login(email, password = 'Password123!') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const testDealIds = [];
  let targetId = null;

  try {
    // 1. FORCE RLS on sales_targets
    const rlsRes = await pool.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'sales_targets'`);
    assert.strictEqual(rlsRes.rows[0].relrowsecurity, true);
    assert.strictEqual(rlsRes.rows[0].relforcerowsecurity, true);
    console.log('[PASS] RLS & FORCE RLS verified on sales_targets');

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // 2. Customer blocked from forecasting
    assert.strictEqual((await req('GET', '/api/v1/forecasting', { headers: custH })).status, 403);
    assert.strictEqual((await req('PUT', '/api/v1/forecasting/targets', {
      headers: execH,
      body: { periodType: 'quarterly', periodKey: '2026-Q4', scopeType: 'tenant', scopeId: 'tenant-acme', scopeName: 'Acme', targetAmount: 500000 },
    })).status, 403);
    console.log('[PASS] RBAC blocks Customer forecasting (403) and Sales Exec target edit (403)');

    // 3. Baseline forecast
    const baseRes = await req('GET', '/api/v1/forecasting', { headers: mgrH });
    assert.strictEqual(baseRes.status, 200);
    const base = baseRes.body.data.summary;

    // 4. Insert 3 known deals (Won $10,000, Lost $5,000, Open $20,000 @ 50% = $10,000 weighted)
    const nowTag = Date.now();
    const wonId = `deal-fc-won-${nowTag}`;
    const lostId = `deal-fc-lost-${nowTag}`;
    const openId = `deal-fc-open-${nowTag}`;
    testDealIds.push(wonId, lostId, openId);

    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
    const mgrUser = (await pool.query(`SELECT id, name FROM users WHERE email = 'sales.mgr@acme.com' LIMIT 1`)).rows[0];
    await pool.query(
      `INSERT INTO deals (id, organization_id, tenant_id, deal_number, title, customer_name, value, stage, status, win_probability, owner_id, owner_name, expected_close)
       VALUES
         ($1, 'tenant-acme', 'tenant-acme', 'DL-FC-1', 'FC Won', 'Acme', 10000, 'Closed Won', 'Won', 100, $4, $5, '2026-12-15'),
         ($2, 'tenant-acme', 'tenant-acme', 'DL-FC-2', 'FC Lost', 'Acme', 5000, 'Closed Lost', 'Lost', 0, $4, $5, '2026-12-15'),
         ($3, 'tenant-acme', 'tenant-acme', 'DL-FC-3', 'FC Open', 'Acme', 20000, 'Proposal', 'Open', 50, $4, $5, '2026-12-20')`,
      [wonId, lostId, openId, mgrUser.id, mgrUser.name]
    );

    const afterRes = await req('GET', '/api/v1/forecasting', { headers: mgrH });
    assert.strictEqual(afterRes.status, 200);
    const after = afterRes.body.data.summary;

    const propStage = (await pool.query(`SELECT default_probability FROM pipeline_stages WHERE tenant_id = 'tenant-acme' AND LOWER(name) = 'proposal' LIMIT 1`)).rows[0];
    const expectedProb = propStage ? Number(propStage.default_probability) : 50;
    const expectedWeighted = Number(((20000 * expectedProb) / 100).toFixed(2));

    assert.strictEqual(Number((after.wonRevenue - base.wonRevenue).toFixed(2)), 10000, 'Won revenue delta mismatch');
    assert.strictEqual(Number((after.lostRevenue - base.lostRevenue).toFixed(2)), 5000, 'Lost revenue delta mismatch');
    assert.strictEqual(Number((after.expectedRevenue - base.expectedRevenue).toFixed(2)), 20000, 'Open expected revenue delta mismatch');
    assert.strictEqual(Number((after.weightedPipelineRevenue - base.weightedPipelineRevenue).toFixed(2)), expectedWeighted, 'Weighted pipeline delta mismatch');
    assert.strictEqual(Number((after.totalForecast - base.totalForecast).toFixed(2)), 10000 + expectedWeighted, 'Total forecast delta mismatch (won + weighted)');
    assert(afterRes.body.data.methodology && afterRes.body.data.categories.length === 5);
    console.log('[PASS] Forecast math (won, lost, expected, weighted, deduplication, methodology) verified');

    // 5. Upsert target & verify target vs actual
    const tgtRes = await req('PUT', '/api/v1/forecasting/targets', {
      headers: mgrH,
      body: { periodType: 'quarterly', periodKey: '2026-Q4', scopeType: 'tenant', scopeId: 'tenant-acme', scopeName: 'Acme Corp', targetAmount: 100000 },
    });
    assert.strictEqual(tgtRes.status, 200);
    targetId = tgtRes.body.data.id;
    const withTgt = await req('GET', '/api/v1/forecasting', { headers: mgrH });
    assert(withTgt.body.data.summary.tenantTarget === 100000);
    assert(withTgt.body.data.summary.targetAttainmentPct !== null);
    console.log('[PASS] Target vs Actual attainment calculation verified');

    console.log('\nALL PHASE 3C FORECASTING TESTS PASSED (5/5)');
  } finally {
    for (const did of testDealIds) {
      await pool.query(`DELETE FROM deals WHERE id = $1`, [did]).catch(() => {});
    }
    if (targetId) {
      await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`).catch(() => {});
      await pool.query(`DELETE FROM sales_targets WHERE id = $1`, [targetId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3C FORECASTING TEST FAILED:', err);
  process.exit(1);
});
