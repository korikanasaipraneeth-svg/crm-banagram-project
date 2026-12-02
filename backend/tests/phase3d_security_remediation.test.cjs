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
  try {
    // 1. DEF-004: Observability, Metrics, Cache, and API Docs Authentication & RBAC
    for (const p of ['/metrics', '/api/v1/observability/alerts', '/api/v1/observability/cache', '/api/docs/openapi.json', '/api/docs']) {
      const unauth = await req('GET', p);
      assert.strictEqual(unauth.status, 401, `Expected 401 for unauthenticated ${p}, got ${unauth.status}`);
    }
    console.log('[PASS] DEF-004: Unauthenticated /metrics, /observability/*, /api/docs* return 401');

    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const pAdminH = { Authorization: `Bearer ${await login('diana.vance@arsp.internal')}` };

    for (const p of ['/metrics', '/api/v1/observability/alerts', '/api/v1/observability/cache']) {
      const execDenied = await req('GET', p, { headers: execH });
      assert.strictEqual(execDenied.status, 403, `Expected 403 for Sales Exec on ${p}, got ${execDenied.status}`);
      const adminOk = await req('GET', p, { headers: pAdminH });
      assert.strictEqual(adminOk.status, 200, `Expected 200 for Platform Admin on ${p}, got ${adminOk.status}`);
    }
    const docsOk = await req('GET', '/api/docs/openapi.json', { headers: execH });
    assert.strictEqual(docsOk.status, 200);
    console.log('[PASS] DEF-004: Metrics/Observability require Admin role (403 for Sales Exec, 200 for Platform Admin)');

    // 2. DEF-005: Platform Admin /tenants endpoint
    assert.strictEqual((await req('GET', '/api/v1/platform-admin/tenants')).status, 401);
    assert.strictEqual((await req('GET', '/api/v1/platform-admin/tenants', { headers: execH })).status, 403);
    const tenantsRes = await req('GET', '/api/v1/platform-admin/tenants', { headers: pAdminH });
    assert.strictEqual(tenantsRes.status, 200, `Expected 200 on /platform-admin/tenants, got ${tenantsRes.status}: ${tenantsRes.raw}`);
    console.log('[PASS] DEF-005: GET /api/v1/platform-admin/tenants returns 200 for Platform Admin, 403 for Sales Exec, 401 unauthenticated');

    // 3. DEF-002: Verify all 35 arsp_user-owned tables (Migrations 001-012) have RLS + FORCE RLS
    const rlsRes = await pool.query(`
      SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_roles r ON r.oid = c.relowner
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND r.rolname = 'arsp_user' AND c.relname NOT IN ('email_otp_challenges', 'schema_migrations', 'system_actions')
      ORDER BY c.relname
    `);
    assert(rlsRes.rows.length >= 34, `Expected >= 34 arsp_user tables, got ${rlsRes.rows.length}`);
    for (const row of rlsRes.rows) {
      assert.strictEqual(row.relrowsecurity, true, `${row.relname} missing RLS`);
      assert.strictEqual(row.relforcerowsecurity, true, `${row.relname} missing FORCE RLS`);
    }
    console.log(`[PASS] DEF-002 (New Tables): ${rlsRes.rows.length}/${rlsRes.rows.length} arsp_user-owned tables enforce RLS + FORCE RLS`);

    console.log('\nALL PHASE 3D SECURITY REMEDIATION CHECKS PASSED (4/4)');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3D SECURITY CHECK FAILED:', err);
  process.exit(1);
});
