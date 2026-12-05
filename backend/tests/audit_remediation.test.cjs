const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const rootDir = path.resolve(__dirname, '..', '..');

test('Migration 030 hardens RLS policies to fail-closed and adds composite indexes', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'database', 'migrations', '030_harden_rls_and_indexes.up.sql'),
    'utf8'
  );
  assert.match(sql, /NULLIF\(current_setting\(''app\.current_tenant_id'', true\), ''''\) IS NOT NULL/i);
  assert.match(sql, /crm_event_outbox/i);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/i);
  assert.match(sql, /idx_crm_vector_embeddings_tenant_doc/i);
  assert.match(sql, /idx_approval_audit_tenant_approval/i);
  assert.match(sql, /idx_crm_quotation_items_tenant_quotation/i);
});

test('Customer role variants ("Customer / Client", "Customer Account") are rejected across internal services', async () => {
  const { MarketingService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'marketing', 'marketingService.js')).href
  );
  const { OperationsService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'operations', 'operationsService.js')).href
  );
  const { PurchaseService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'purchase', 'purchaseService.js')).href
  );
  const { TimeOffService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'hr', 'timeOffService.js')).href
  );
  const { TimesheetService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'hr', 'timesheetService.js')).href
  );
  const { AppManagerService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'orgadmin', 'appManagerService.js')).href
  );

  for (const role of ['Customer', 'Customer / Client', 'Customer Account']) {
    const user = { id: 'u-1', tenantId: 't-1', name: 'Cust', email: 'c@test.com', role };
    await assert.rejects(() => MarketingService.listWhatsAppMessages(user), (e) => e?.status === 403);
    await assert.rejects(() => OperationsService.listDocSigns(user), (e) => e?.status === 403);
    await assert.rejects(() => PurchaseService.listVendors(user), (e) => e?.status === 403);
    await assert.rejects(() => TimeOffService.listRequests(user), (e) => e?.status === 403);
    await assert.rejects(() => TimesheetService.listTimesheets(user), (e) => e?.status === 403);
    await assert.rejects(() => AppManagerService.listAppsState(user), (e) => e?.status === 403);
  }
});

test('genericCrud assertValidTableName blocks SQL injection identifiers', async () => {
  const { assertValidTableName } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'db', 'genericCrud.js')).href
  );
  assert.equal(assertValidTableName('leads'), 'leads');
  assert.throws(() => assertValidTableName('leads; DROP TABLE users;--'), /Invalid SQL table identifier/);
  assert.throws(() => assertValidTableName('users WHERE 1=1'), /Invalid SQL table identifier/);
});

test.after(async () => {
  const { pool } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'db', 'client.js')).href
  );
  await pool.end().catch(() => {});
});
