const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const { AppManagerService } = await import('../dist/orgadmin/appManagerService.js');

  let passed = 0;
  let failed = 0;

  async function runTest(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err);
      failed++;
    }
  }

  console.log('=== ODOO APP MANAGER TESTS ===');

  await runTest('Migration 027: up and down SQL files include tenant_app_modules and FORCE RLS', async () => {
    const upSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/027_tenant_app_modules.up.sql'), 'utf8');
    const downSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/027_tenant_app_modules.down.sql'), 'utf8');
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS tenant_app_modules/);
    assert.match(upSql, /FORCE ROW LEVEL SECURITY/);
    assert.match(downSql, /DROP TABLE IF EXISTS tenant_app_modules/);
  });

  await runTest('Authorization & Lock Guard: non-admin blocked (403) and core crm/settings cannot be disabled (400)', async () => {
    await assert.rejects(
      () =>
        AppManagerService.setAppEnabled(
          {
            id: 'rep-1',
            tenantId: 'tenant-acme',
            role: 'Sales Executive',
            name: 'Rep',
            email: 'r@test.com',
          },
          'purchase',
          false
        ),
      (err) => err && err.status === 403
    );

    await assert.rejects(
      () =>
        AppManagerService.setAppEnabled(
          {
            id: 'adm-1',
            tenantId: 'tenant-acme',
            role: 'Organization Admin',
            name: 'Admin',
            email: 'a@test.com',
          },
          'crm',
          false
        ),
      (err) => err && err.status === 400 && err.code === 'CORE_APP_LOCKED'
    );
  });

  console.log(`\nOdoo App Manager Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
