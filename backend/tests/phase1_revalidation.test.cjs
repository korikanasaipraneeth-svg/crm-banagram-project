const assert = require('assert');
const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });

async function main() {
  console.log('=== PHASE 1 REVALIDATION (DB ROLE, FORCE RLS, FAIL-CLOSED) ===');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    // 1. Verify FORCE ROW LEVEL SECURITY on approvals & approval_audit_history
    const rlsRes = await pool.query(`
      SELECT relname, relrowsecurity, relforcerowsecurity
      FROM pg_class
      WHERE relname IN ('approvals', 'approval_audit_history')
      ORDER BY relname
    `);
    assert.strictEqual(rlsRes.rows.length, 2, 'Missing approvals tables');
    for (const row of rlsRes.rows) {
      assert.strictEqual(row.relrowsecurity, true, `${row.relname} missing relrowsecurity`);
      assert.strictEqual(row.relforcerowsecurity, true, `${row.relname} missing relforcerowsecurity`);
    }
    console.log('[PASS] approvals and approval_audit_history enforce FORCE ROW LEVEL SECURITY');

    // 2. Verify migrations recorded
    const migRes = await pool.query(`SELECT version, name FROM schema_migrations ORDER BY version`);
    assert(migRes.rows.some(r => r.version === '001'), 'Migration 001 not recorded');
    assert(migRes.rows.some(r => r.version === '002'), 'Migration 002 not recorded');
    console.log('[PASS] schema_migrations has 001 and 002');

    // 3. Cross-tenant RLS isolation at PostgreSQL level using app role
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);
      const crossRes = await client.query(`SELECT id, tenant_id FROM approvals WHERE tenant_id = 'tenant-acme'`);
      assert.strictEqual(crossRes.rows.length, 0, 'Cross-tenant RLS leak detected on approvals!');
      console.log('[PASS] PostgreSQL RLS blocks tenant-globex from reading tenant-acme approvals');
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    // 4. Verify fail-closed logic in compiled client.js
    const clientMod = await import('../../backend/dist/db/client.js');
    const prevEnv = process.env.NODE_ENV;
    const prevFallback = process.env.ALLOW_MEMORY_FALLBACK;
    process.env.NODE_ENV = 'production';
    process.env.ALLOW_MEMORY_FALLBACK = 'true';
    assert.strictEqual(clientMod.isMemoryFallbackAllowed(), false, 'Production must never allow memory fallback!');
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_MEMORY_FALLBACK = prevFallback;
    console.log('[PASS] isMemoryFallbackAllowed() strictly returns false in production');
    await clientMod.pool.end().catch(() => {});
  } finally {
    await pool.end();
  }
  console.log('=== PHASE 1 REVALIDATION COMPLETE (4/4) ===');
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
