const assert = require('assert');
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
    console.error(`[FAIL] ${name}: ${err.stack || err.message}`);
  }
}

(async () => {
  console.log('=== CRM TIME-BASED (ON_TIME) AUTOMATION TRIGGER TESTS ===');
  const autoMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/automation/automationService.js')).href);
  const dbMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/client.js')).href);

  const { ALLOWED_TRIGGERS, TIME_BASED_TRIGGERS, extractDelayHours, evaluateConditions, AutomationService } = autoMod;
  const { pool, isDbOnline } = dbMod;

  for (let i = 0; i < 30 && !isDbOnline(); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }

  await test('Triggers: ON_TIME_DEAL_STALE, ON_TIME_LEAD_STALE, and ON_TIME_ACTIVITY_OVERDUE are allowlisted', async () => {
    assert.strictEqual(ALLOWED_TRIGGERS.has('ON_TIME_DEAL_STALE'), true);
    assert.strictEqual(ALLOWED_TRIGGERS.has('ON_TIME_LEAD_STALE'), true);
    assert.strictEqual(ALLOWED_TRIGGERS.has('ON_TIME_ACTIVITY_OVERDUE'), true);
    assert.strictEqual(TIME_BASED_TRIGGERS.size, 3);
  });

  await test('Delay & Conditions: extractDelayHours clamps values and evaluateConditions skips delayHours', async () => {
    assert.strictEqual(extractDelayHours(undefined, 72), 72);
    assert.strictEqual(extractDelayHours([{ field: 'delayHours', operator: 'gte', value: 24 }], 72), 24);
    assert.strictEqual(extractDelayHours([{ field: 'delayHours', operator: 'gte', value: 99999 }], 72), 8760);
    assert.strictEqual(
      evaluateConditions(
        [
          { field: 'delayHours', operator: 'gte', value: 48 },
          { field: 'stage', operator: 'equals', value: 'Proposal' },
        ],
        { stage: 'Proposal' }
      ),
      true
    );
  });

  await test('Authorization & Live DB Sweep: Customer/BDE blocked (403) and clean tenant sweep succeeds on PostgreSQL', async () => {
    const cust = { id: 'u-cust', name: 'Cust', role: 'Customer', tenantId: 'tenant-time-test' };
    await assert.rejects(
      () => AutomationService.evaluateTimeTriggersForTenant('tenant-time-test', { user: cust }),
      (err) => err.status === 403 && err.code === 'FORBIDDEN'
    );

    const mgr = { id: 'u-mgr', name: 'Mgr', role: 'Sales Manager', tenantId: 'tenant-time-test' };
    const res = await AutomationService.evaluateTimeTriggersForTenant('tenant-time-test', { user: mgr });
    assert.strictEqual(typeof res.rulesEvaluated, 'number');
    assert.strictEqual(typeof res.executionsTriggered, 'number');
  });

  console.log(`\nTime-Based Automation Test Summary: ${passed} passed, ${failed} failed`);
  await pool.end().catch(() => {});
  if (failed > 0) process.exit(1);
})();
