const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const rootDir = path.resolve(__dirname, '..', '..');

test('Migration 028 defines whatsapp_messages and email_campaigns with FORCE ROW LEVEL SECURITY', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'database', 'migrations', '028_whatsapp_and_email_marketing.up.sql'),
    'utf8'
  );
  assert.match(sql, /CREATE TABLE IF NOT EXISTS whatsapp_messages/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS email_campaigns/i);
  assert.match(sql, /'whatsapp_messages',\s*'email_campaigns'/i);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/i);
});

test('Migration 029 defines doc_signature_requests and planning_slots with FORCE ROW LEVEL SECURITY', () => {
  const sql = fs.readFileSync(
    path.join(rootDir, 'database', 'migrations', '029_doc_signs_and_planning.up.sql'),
    'utf8'
  );
  assert.match(sql, /CREATE TABLE IF NOT EXISTS doc_signature_requests/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS planning_slots/i);
  assert.match(sql, /'doc_signature_requests',\s*'planning_slots'/i);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/i);
});

test('MarketingService and OperationsService reject Customer role with 403', async () => {
  const { MarketingService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'marketing', 'marketingService.js')).href
  );
  const { OperationsService } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'operations', 'operationsService.js')).href
  );

  const customerUser = {
    id: 'cust-user-1',
    tenantId: 'tenant-1',
    name: 'Customer Portal User',
    email: 'customer@example.com',
    role: 'Customer',
  };

  await assert.rejects(
    () => MarketingService.listWhatsAppMessages(customerUser),
    (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
  );

  await assert.rejects(
    () => MarketingService.listCampaigns(customerUser),
    (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
  );

  await assert.rejects(
    () => OperationsService.listDocSigns(customerUser),
    (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
  );

  await assert.rejects(
    () => OperationsService.listPlanning(customerUser),
    (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
  );

  await assert.rejects(
    () => OperationsService.getUnifiedAnalytics(customerUser),
    (err) => err && err.status === 403 && err.code === 'FORBIDDEN'
  );
  const { pool } = await import(
    pathToFileURL(path.join(rootDir, 'backend', 'dist', 'db', 'client.js')).href
  );
  await pool.end().catch(() => {});
});
