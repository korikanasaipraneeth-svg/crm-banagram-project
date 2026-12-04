const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const { TimesheetService } = await import('../dist/hr/timesheetService.js');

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

  console.log('=== HR TIMESHEETS & ATTENDANCE TESTS ===');

  await runTest('Migration 025: up and down SQL files include hr_timesheets, hr_attendance_logs, and FORCE RLS', async () => {
    const upSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/025_hr_timesheets_and_attendance.up.sql'), 'utf8');
    const downSql = fs.readFileSync(path.resolve(process.cwd(), 'database/migrations/025_hr_timesheets_and_attendance.down.sql'), 'utf8');
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS hr_timesheets/);
    assert.match(upSql, /CREATE TABLE IF NOT EXISTS hr_attendance_logs/);
    assert.match(upSql, /FORCE ROW LEVEL SECURITY/);
    assert.match(downSql, /DROP TABLE IF EXISTS hr_timesheets/);
  });

  await runTest('Authorization: Customer role is blocked from TimesheetService (403)', async () => {
    await assert.rejects(
      () =>
        TimesheetService.listTimesheets({
          id: 'cust-1',
          tenantId: 'tenant-acme',
          role: 'Customer',
          name: 'Cust',
          email: 'c@test.com',
        }),
      (err) => err && err.status === 403
    );
  });

  console.log(`\nHR Timesheets Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
