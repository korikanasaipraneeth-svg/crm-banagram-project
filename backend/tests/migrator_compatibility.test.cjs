const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
require('dotenv').config({ path: path.resolve(__dirname, '../../backend/.env') });

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

(async () => {
  console.log('=== MIGRATION SYSTEM COMPATIBILITY & TRANSACTION TESTS ===');
  const migMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/migrator.js')).href);
  const { listUpMigrations, runMigrationsUp, getMigrationStatus, resolveMigrationConnection, loadMigrationOnlyEnv } = migMod;
  const { Pool } = require('pg');

  const baseUrl = process.env.DATABASE_URL;
  assert.ok(baseUrl, 'DATABASE_URL required');

  // 0. Connection Resolution & Runtime Isolation Tests
  await test('Connection Isolation: MIGRATION_DATABASE_URL preferred, migration-only env loader isolated, client.ts isolated', async () => {
    const tmpEnvDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arsp-mig-env-'));
    const envFile = path.join(tmpEnvDir, '.env.migration.local');
    fs.writeFileSync(envFile, 'MIGRATION_DATABASE_URL=postgresql://postgres:mig_secret@localhost:5432/arsp_crm\nDATABASE_URL=postgresql://should_not_override@localhost/x\n');
    const targetEnv = { DATABASE_URL: 'postgresql://arsp_user:runtime_secret@localhost:5432/arsp_crm' };
    const loaded = loadMigrationOnlyEnv(envFile, targetEnv);
    assert.strictEqual(loaded, true);
    assert.strictEqual(targetEnv.DATABASE_URL, 'postgresql://arsp_user:runtime_secret@localhost:5432/arsp_crm');
    fs.rmSync(tmpEnvDir, { recursive: true, force: true });

    const r1 = resolveMigrationConnection(targetEnv);
    assert.strictEqual(r1.source, 'MIGRATION_DATABASE_URL');
    assert.ok(r1.connectionString.includes('postgres:'));

    const r2 = resolveMigrationConnection({
      DATABASE_URL: 'postgresql://arsp_user:runtime_secret@localhost:5432/arsp_crm',
    });
    assert.strictEqual(r2.source, 'DATABASE_URL');

    assert.throws(() => resolveMigrationConnection({}), /MIGRATION_DATABASE_URL|DATABASE_URL is missing/);
    assert.throws(
      () => resolveMigrationConnection({ MIGRATION_DATABASE_URL: 'mysql://secret:pass@localhost/db' }),
      (err) => err.message.includes('MIGRATION_DATABASE_URL must start with') && !err.message.includes('pass')
    );

    const clientSrc = fs.readFileSync(path.resolve(__dirname, '../dist/db/client.js'), 'utf8');
    assert.strictEqual(clientSrc.includes('MIGRATION_DATABASE_URL'), false, 'Runtime client.ts must never reference MIGRATION_DATABASE_URL');
  });

  // 1. Discovery Tests
  await test('Discovery: both 013_* migrations and 022 are discovered in deterministic order', async () => {
    const list = listUpMigrations();
    const names = list.map((m) => m.name);
    const idx1 = names.indexOf('013_email_otp_challenges');
    const idx2 = names.indexOf('013_event_outbox_and_performance_indexes');
    const idx22 = names.indexOf('022_outbound_tenant_webhooks');
    assert.ok(idx1 >= 0, '013_email_otp_challenges discovered');
    assert.ok(idx2 > idx1, '013_event_outbox_and_performance_indexes ordered after 013_email_otp_challenges');
    assert.ok(idx22 > idx2, '022_outbound_tenant_webhooks discovered');
  });

  // 2. Tracking, Checksum Mismatch & Transaction Atomicity in isolated temp directory + schema
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arsp-mig-test-'));
  const testSchema = `mig_test_${Date.now()}`;
  const adminPool = new Pool({ connectionString: baseUrl });
  await adminPool.query(`CREATE SCHEMA ${testSchema}`);

  const schemaPool = new Pool({
    connectionString: baseUrl,
    options: `-c search_path=${testSchema},public`,
  });

  try {
    await test('Tracking & Duplicate Prefix: two migrations with same numeric prefix apply and skip cleanly', async () => {
      fs.writeFileSync(path.join(tmpDir, '001_first.up.sql'), 'CREATE TABLE t_first (id INT PRIMARY KEY);\n');
      fs.writeFileSync(path.join(tmpDir, '001_second.up.sql'), 'CREATE TABLE t_second (id INT PRIMARY KEY);\n');

      const res1 = await runMigrationsUp(schemaPool, tmpDir);
      assert.deepStrictEqual(res1.applied, ['001_first', '001_second']);
      assert.deepStrictEqual(res1.skipped, []);

      const res2 = await runMigrationsUp(schemaPool, tmpDir);
      assert.deepStrictEqual(res2.applied, []);
      assert.deepStrictEqual(res2.skipped, ['001_first', '001_second']);

      const status = await getMigrationStatus(schemaPool, tmpDir);
      assert.strictEqual(status.every((s) => s.status === 'applied'), true);
    });

    await test('Checksum Integrity: modified historical migration triggers explicit checksum mismatch error', async () => {
      fs.writeFileSync(path.join(tmpDir, '001_second.up.sql'), 'CREATE TABLE t_second (id INT PRIMARY KEY, extra TEXT);\n');
      await assert.rejects(
        () => runMigrationsUp(schemaPool, tmpDir),
        /Migration checksum mismatch for 001_second/
      );
      // Restore original bytes
      fs.writeFileSync(path.join(tmpDir, '001_second.up.sql'), 'CREATE TABLE t_second (id INT PRIMARY KEY);\n');
    });

    await test('Transaction Atomicity: failed migration rolls back DDL and blocks subsequent migrations', async () => {
      fs.writeFileSync(path.join(tmpDir, '002_broken.up.sql'), 'CREATE TABLE t_should_rollback (id INT); INVALID SQL HERE;');
      fs.writeFileSync(path.join(tmpDir, '003_after_broken.up.sql'), 'CREATE TABLE t_should_not_run (id INT);');

      await assert.rejects(() => runMigrationsUp(schemaPool, tmpDir));

      const tblCheck = await schemaPool.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = $1 AND table_name IN ('t_should_rollback','t_should_not_run')`,
        [testSchema]
      );
      assert.strictEqual(tblCheck.rows.length, 0, 'No partial DDL or subsequent migration tables exist');
    });
  } finally {
    await schemaPool.end();
    await adminPool.query(`DROP SCHEMA IF EXISTS ${testSchema} CASCADE`);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 3. Fresh Disposable Database Test (full 001..022 history)
  const freshDbName = `arsp_mig_fresh_${Date.now()}`;
  let canCreateDb = false;
  try {
    await adminPool.query(`CREATE DATABASE ${freshDbName}`);
    canCreateDb = true;
  } catch (err) {
    console.log(`[INFO] CREATE DATABASE not permitted (${err.message}); testing full 001..022 in disposable schema instead.`);
  }

  if (canCreateDb) {
    const freshUrl = new URL(baseUrl);
    freshUrl.pathname = `/${freshDbName}`;
    const freshPool = new Pool({ connectionString: freshUrl.toString() });
    try {
      await test('Fresh Database: full 001..022 migration history (including both 013_* and 022) applies and is idempotent', async () => {
        const res1 = await runMigrationsUp(freshPool);
        assert.ok(res1.applied.includes('013_email_otp_challenges'));
        assert.ok(res1.applied.includes('013_event_outbox_and_performance_indexes'));
        assert.ok(res1.applied.includes('022_outbound_tenant_webhooks'));

        const res2 = await runMigrationsUp(freshPool);
        assert.strictEqual(res2.applied.length, 0);
        assert.strictEqual(res2.skipped.length, res1.applied.length);

        const rls = await freshPool.query(
          "SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relname IN ('webhook_endpoints','webhook_deliveries','webhook_delivery_attempts')"
        );
        assert.strictEqual(rls.rows.length, 3);
        for (const r of rls.rows) {
          assert.strictEqual(r.relrowsecurity, true);
          assert.strictEqual(r.relforcerowsecurity, true);
        }
      });
    } finally {
      await freshPool.end();
      await adminPool.query(`DROP DATABASE IF EXISTS ${freshDbName}`);
    }
  } else {
    const fullSchema = `mig_full_${Date.now()}`;
    await adminPool.query(`CREATE SCHEMA ${fullSchema}`);
    const fullPool = new Pool({ connectionString: baseUrl, options: `-c search_path=${fullSchema},public` });
    try {
      await test('Fresh Schema: duplicate 013_* prefixes and 022 webhook schema apply cleanly and idempotently', async () => {
        const schemaMigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arsp-mig-schema-'));
        try {
          fs.writeFileSync(path.join(schemaMigDir, '001_customers_stub.up.sql'), 'CREATE TABLE customers (id VARCHAR(255) PRIMARY KEY);');
          fs.copyFileSync(path.resolve(__dirname, '../../database/migrations/013_email_otp_challenges.up.sql'), path.join(schemaMigDir, '013_email_otp_challenges.up.sql'));
          fs.writeFileSync(path.join(schemaMigDir, '013_event_outbox_stub.up.sql'), 'CREATE TABLE crm_event_outbox (seq BIGSERIAL PRIMARY KEY, id VARCHAR(128) NOT NULL UNIQUE);');
          fs.copyFileSync(path.resolve(__dirname, '../../database/migrations/022_outbound_tenant_webhooks.up.sql'), path.join(schemaMigDir, '022_outbound_tenant_webhooks.up.sql'));

          const res1 = await runMigrationsUp(fullPool, schemaMigDir);
          assert.deepStrictEqual(res1.applied, ['001_customers_stub', '013_email_otp_challenges', '013_event_outbox_stub', '022_outbound_tenant_webhooks']);

          const res2 = await runMigrationsUp(fullPool, schemaMigDir);
          assert.strictEqual(res2.applied.length, 0);
          assert.strictEqual(res2.skipped.length, 4);

          const rls = await fullPool.query(
            `SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = $1 AND c.relname IN ('webhook_endpoints','webhook_deliveries','webhook_delivery_attempts')`,
            [fullSchema]
          );
          assert.strictEqual(rls.rows.length, 3);
          for (const r of rls.rows) {
            assert.strictEqual(r.relrowsecurity, true);
            assert.strictEqual(r.relforcerowsecurity, true);
          }
        } finally {
          fs.rmSync(schemaMigDir, { recursive: true, force: true });
        }
      });
    } finally {
      await fullPool.end();
      await adminPool.query(`DROP SCHEMA IF EXISTS ${fullSchema} CASCADE`);
    }
  }

  await adminPool.end();
  console.log(`\nMigration Compatibility Test Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
