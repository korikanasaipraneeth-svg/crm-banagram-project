const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const { TimeOffService } = await import('../dist/hr/timeOffService.js');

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

  console.log('=== HR TIME OFF TESTS ===');

  await runTest('Date calculation: computes inclusive days and rejects reversed range', async () => {
    assert.equal(TimeOffService.computeDaysCount('2026-12-01', '2026-12-01'), 1);
    assert.equal(TimeOffService.computeDaysCount('2026-12-01', '2026-12-05'), 5);
    assert.throws(
      () => TimeOffService.computeDaysCount('2026-12-05', '2026-12-01'),
      (err) => err && err.status === 400
    );
  });

  await runTest('Migration 026: up and down SQL files include hr_time_off_requests and FORCE RLS', async () => {
    const upSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/026_hr_time_off.up.sql'), 'utf8');
    const downSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/026_hr_time_off.down.sql'), 'utf8');
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS hr_time_off_requests/);
    assert.match(upSql, /FORCE ROW LEVEL SECURITY/);
    assert.match(downSql, /DROP TABLE IF EXISTS hr_time_off_requests/);
  });

  await runTest('Authorization: Customer and non-manager roles are blocked from reviewRequest (403)', async () => {
    await assert.rejects(
      () =>
        TimeOffService.listRequests({
          id: 'cust-1',
          tenantId: 'tenant-acme',
          role: 'Customer',
          name: 'Cust',
          email: 'c@test.com',
        }),
      (err) => err && err.status === 403
    );
    await assert.rejects(
      () =>
        TimeOffService.reviewRequest(
          {
            id: 'rep-1',
            tenantId: 'tenant-acme',
            role: 'Sales Executive',
            name: 'Rep',
            email: 'r@test.com',
          },
          'to-1',
          'APPROVED'
        ),
      (err) => err && err.status === 403
    );
  });

  console.log(`\nHR Time Off Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
