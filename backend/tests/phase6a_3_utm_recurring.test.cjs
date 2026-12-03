const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const { computeMonthlyRecurringRevenue } = await import('../dist/core/crmDataCore.js');

  let passed = 0;
  let failed = 0;

  function runTest(name, fn) {
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err);
      failed++;
    }
  }

  console.log('=== CRM UTM ATTRIBUTION & RECURRING REVENUE TESTS ===');

  runTest('MRR Calculation: handles monthly, quarterly, yearly, and one-time plans', () => {
    assert.equal(computeMonthlyRecurringRevenue(12000, 12), 1000);
    assert.equal(computeMonthlyRecurringRevenue(3000, 3), 1000);
    assert.equal(computeMonthlyRecurringRevenue(500, 1), 500);
    assert.equal(computeMonthlyRecurringRevenue(1000, 6), 166.67);
    assert.equal(computeMonthlyRecurringRevenue(5000, 0), 0);
    assert.equal(computeMonthlyRecurringRevenue(0, 12), 0);
    assert.equal(computeMonthlyRecurringRevenue(-100, 12), 0);
    assert.equal(computeMonthlyRecurringRevenue(null, undefined), 0);
  });

  runTest('Migration 023: up and down SQL files exist with UTM and recurring columns', () => {
    const upPath = path.resolve(process.cwd(), 'database/migrations/023_crm_utm_and_recurring_revenue.up.sql');
    const downPath = path.resolve(process.cwd(), 'database/migrations/023_crm_utm_and_recurring_revenue.down.sql');
    const upSql = fs.readFileSync(upPath, 'utf8');
    const downSql = fs.readFileSync(downPath, 'utf8');

    assert.match(upSql, /utm_source/);
    assert.match(upSql, /utm_medium/);
    assert.match(upSql, /utm_campaign/);
    assert.match(upSql, /recurring_revenue/);
    assert.match(upSql, /recurring_plan_months/);
    assert.match(downSql, /DROP COLUMN IF EXISTS recurring_plan_months/);
  });

  console.log(`\nUTM & Recurring Revenue Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
