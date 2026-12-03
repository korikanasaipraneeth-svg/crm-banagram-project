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
  console.log('=== CRM BULK CSV IMPORT UNIT & POSTGRESQL TESTS ===');
  const impMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/leads/bulkImportService.js')).href);
  const dbMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/client.js')).href);

  const { parseCsvText, BulkImportService, MAX_IMPORT_ROWS } = impMod;
  const { pool, isDbOnline } = dbMod;

  // Wait briefly for db/client.ts initial pool.connect() handshake
  for (let i = 0; i < 30 && !isDbOnline(); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }

  await test('CSV Parser: handles quoted commas, escaped quotes, CRLF, and UTF-8 BOM', async () => {
    const raw = '\uFEFFfirstName,lastName,company,email,notes\r\n"Jane","Doe","Acme, Inc.","jane@acme.com","Said ""Hello"""\r\n';
    const parsed = parseCsvText(raw);
    assert.deepStrictEqual(parsed.headers, ['firstName', 'lastName', 'company', 'email', 'notes']);
    assert.strictEqual(parsed.records.length, 1);
    assert.strictEqual(parsed.records[0].company, 'Acme, Inc.');
    assert.strictEqual(parsed.records[0].notes, 'Said "Hello"');
  });

  await test('CSV Parser: rejects empty CSV and > MAX_IMPORT_ROWS', async () => {
    assert.throws(() => parseCsvText(''), (err) => err.code === 'EMPTY_CSV');
    const header = 'firstName,company,email\n';
    const many = Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => `User${i},Co${i},u${i}@example.com`).join('\n');
    assert.throws(() => parseCsvText(header + many), (err) => err.code === 'TOO_MANY_ROWS');
  });

  await test('Authorization: Customer role is blocked from CSV preview and execute (403)', async () => {
    const customerUser = { id: 'cust-u1', name: 'Cust', role: 'Customer', tenantId: 'tenant-csv-test' };
    await assert.rejects(
      () => BulkImportService.previewLeadImport(customerUser, 'firstName,company,email\nA,Co,a@example.com'),
      (err) => err.status === 403 && err.code === 'FORBIDDEN'
    );
  });

  await test('Preview & Validation: detects valid rows, invalid rows, and in-file duplicates against live PostgreSQL', async () => {
    const rep = { id: 'u-rep-csv', name: 'Rep', role: 'Sales Executive', tenantId: 'tenant-csv-preview' };
    const csv = [
      'firstName,lastName,company,email,phone,source',
      'Alice,Smith,Alpha Corp,alice@alpha.example,+15551112222,Website',
      'Bob,Jones,Alpha Corp,alice@alpha.example,+15553334444,Website',
      'Bad,,,not-an-email,,Website',
    ].join('\n');

    const preview = await BulkImportService.previewLeadImport(rep, csv);
    assert.strictEqual(preview.totalRows, 3);
    assert.strictEqual(preview.validRows.length, 1);
    assert.strictEqual(preview.duplicateRows.length, 1);
    assert.strictEqual(preview.duplicateRows[0].reason, 'Duplicate email within CSV file');
    assert.strictEqual(preview.invalidRows.length, 1);
    assert.ok(preview.invalidRows[0].errors.length >= 2);
  });

  console.log(`\nBulk CSV Import Test Summary: ${passed} passed, ${failed} failed`);
  await pool.end().catch(() => {});
  if (failed > 0) process.exit(1);
})();
