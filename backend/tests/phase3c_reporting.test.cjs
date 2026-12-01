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
  return { status: res.status, headers: res.headers, body: json, raw: text };
}

async function login(email, password = 'Password123!') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let savedReportId = null;

  try {
    // 1. FORCE RLS on saved_reports
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'saved_reports'`
    );
    assert.strictEqual(rlsRes.rows.length, 1);
    assert.strictEqual(rlsRes.rows[0].relrowsecurity, true);
    assert.strictEqual(rlsRes.rows[0].relforcerowsecurity, true);
    console.log('[PASS] RLS & FORCE RLS verified on saved_reports');

    // Cross-tenant isolation as arsp_user
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      await client.query(
        `INSERT INTO saved_reports (id, tenant_id, name, dataset, group_by, owner_id, owner_name)
         VALUES ('rpt-rls-probe', 'tenant-acme', 'RLS Probe', 'deals', 'pipeline_stage', 'u-1', 'Admin')`
      );
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);
      assert.strictEqual((await client.query(`SELECT id FROM saved_reports WHERE id = 'rpt-rls-probe'`)).rows.length, 0);
      assert.strictEqual((await client.query(`DELETE FROM saved_reports WHERE id = 'rpt-rls-probe' RETURNING id`)).rows.length, 0);
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      await client.query(`DELETE FROM saved_reports WHERE id = 'rpt-rls-probe'`);
      console.log('[PASS] Cross-tenant SELECT/DELETE blocked on saved_reports (arsp_user)');
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // 2. Customer RBAC denial
    assert.strictEqual((await req('POST', '/api/v1/reports/run', { headers: custH, body: { dataset: 'deals', groupBy: 'pipeline_stage' } })).status, 403);
    console.log('[PASS] Customer blocked from internal reports (403)');

    // 3. Reject non-allowlisted / arbitrary SQL groupBy
    const badGroup = await req('POST', '/api/v1/reports/run', {
      headers: mgrH,
      body: { dataset: 'deals', groupBy: '1; DROP TABLE deals;--' },
    });
    assert.strictEqual(badGroup.status, 400);
    assert.strictEqual(badGroup.body.code, 'INVALID_GROUP_BY');
    console.log('[PASS] Arbitrary SQL / invalid groupBy rejected (400 INVALID_GROUP_BY)');

    // 4. Run pivot reports across multiple dimensions + pagination
    for (const groupBy of ['pipeline_stage', 'salesperson', 'revenue_range', 'creation_month']) {
      const r = await req('POST', '/api/v1/reports/run', {
        headers: mgrH,
        body: { dataset: 'deals', groupBy, page: 1, limit: 10 },
      });
      assert.strictEqual(r.status, 200, `Report failed for ${groupBy}: ${r.raw}`);
      assert(Array.isArray(r.body.data.groups));
      assert(r.body.data.pagination.page === 1);
    }
    const leadRpt = await req('POST', '/api/v1/reports/run', {
      headers: execH,
      body: { dataset: 'leads', groupBy: 'lead_source' },
    });
    assert.strictEqual(leadRpt.status, 200);
    console.log('[PASS] Pivot report dimensions (deals & leads) + pagination verified');

    // 5. CSV export integrity + nosniff
    const csvRes = await req('POST', '/api/v1/reports/export/csv', {
      headers: mgrH,
      body: { dataset: 'deals', groupBy: 'pipeline_stage' },
    });
    assert.strictEqual(csvRes.status, 200);
    assert(csvRes.raw.includes('Group'), 'Expected CSV header');
    assert.strictEqual(csvRes.headers.get('x-content-type-options'), 'nosniff');
    console.log('[PASS] CSV export integrity & nosniff verified');

    // 6. Save report + sharing permission (Exec cannot share tenant-wide; Manager can)
    assert.strictEqual((await req('POST', '/api/v1/reports/saved', {
      headers: execH,
      body: { name: 'Shared Attempt', dataset: 'deals', groupBy: 'pipeline_stage', isShared: true },
    })).status, 403);

    const saveRes = await req('POST', '/api/v1/reports/saved', {
      headers: mgrH,
      body: { name: 'Q4 Stage Breakdown', dataset: 'deals', groupBy: 'pipeline_stage', isShared: true },
    });
    assert.strictEqual(saveRes.status, 201);
    savedReportId = saveRes.body.data.id;

    const listRes = await req('GET', '/api/v1/reports/saved', { headers: execH });
    assert.strictEqual(listRes.status, 200);
    assert(listRes.body.data.some((r) => r.id === savedReportId), 'Shared report should be visible to Sales Exec');

    const delRes = await req('DELETE', `/api/v1/reports/saved/${savedReportId}`, { headers: mgrH });
    assert.strictEqual(delRes.status, 200);
    savedReportId = null;
    console.log('[PASS] Saved reports + sharing RBAC + delete verified');

    console.log('\nALL PHASE 3C REPORTING TESTS PASSED (6/6)');
  } finally {
    if (savedReportId) {
      await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`).catch(() => {});
      await pool.query(`DELETE FROM saved_reports WHERE id = $1`, [savedReportId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3C REPORTING TEST FAILED:', err);
  process.exit(1);
});
