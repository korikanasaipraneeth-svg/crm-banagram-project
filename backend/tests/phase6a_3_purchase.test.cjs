const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const { PurchaseService } = await import('../dist/purchase/purchaseService.js');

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

  console.log('=== PURCHASE & VENDORS TESTS ===');

  await runTest('Migration 024: up and down SQL files include vendors, purchase_orders, and FORCE RLS', async () => {
    const rootDir = path.resolve(__dirname, '..', '..');
    const upSql = fs.readFileSync(
      path.join(rootDir, 'database', 'migrations', '024_purchase_and_vendors.up.sql'),
      'utf8'
    );
    const downSql = fs.readFileSync(
      path.join(rootDir, 'database', 'migrations', '024_purchase_and_vendors.down.sql'),
      'utf8'
    );
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS vendors/);
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS purchase_orders/);
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS purchase_order_items/);
    assert.match(upSql, /FORCE ROW LEVEL SECURITY/);
    assert.match(downSql, /DROP TABLE IF EXISTS purchase_orders/);
  });

  await runTest('Authorization: Customer role is blocked from PurchaseService (403)', async () => {
    const cust = { id: 'cust-1', tenantId: 'tenant-acme', role: 'Customer / Client', name: 'Cust', email: 'c@test.com' };
    await assert.rejects(
      () => PurchaseService.listVendors(cust),
      (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
    );
  });

  console.log(`\nPurchase & Vendors Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
