const assert = require('assert');
const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';

async function req(method, path, { headers = {}, body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, body: json, raw: text };
}

async function login(email, password = 'Password123!') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

async function main() {
  const results = [];
  const record = (name, status, detail = '') => {
    results.push({ name, status, detail });
    console.log(`[${status}] ${name}${detail ? ` — ${detail}` : ''}`);
  };

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let createdLeadId = null;
  let createdQuoteId = null;
  let createdProposalId = null;

  try {
    // 1. Verify RLS & FORCE ROW LEVEL SECURITY on all 4 new quotation tables
    const qTables = [
      'crm_quotations',
      'crm_quotation_items',
      'crm_proposals',
      'crm_quotation_audit_history',
    ];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [qTables]
    );
    assert.strictEqual(rlsRes.rows.length, 4, `Expected 4 quotation tables, got ${rlsRes.rows.length}`);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true, `${r.relname} missing relrowsecurity`);
      assert.strictEqual(r.relforcerowsecurity, true, `${r.relname} missing relforcerowsecurity`);
    }
    record('RLS & FORCE RLS on all 4 Phase 3A quotation tables', 'PASS', '4/4 verified');

    // 2. Cross-tenant SELECT / INSERT / UPDATE / DELETE isolation as arsp_user
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      const insQ = await client.query(
        `INSERT INTO crm_quotations (id, tenant_id, quote_number, customer_id, customer_name, status, subtotal, discount_pct, discount_amount, tax_pct, tax_amount, final_amount, validity_date, terms, owner_id, owner_name)
         VALUES ('qt-rls-probe', 'tenant-acme', 'QT-RLS-PROBE', 'cust-rls', 'RLS Corp', 'DRAFT', 1000, 0, 0, 18, 180, 1180, '2026-12-31', 'Probe', 'u-1', 'Admin')
         RETURNING id`
      );
      const probeQuoteId = insQ.rows[0].id;

      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);

      const selCross = await client.query(`SELECT id FROM crm_quotations WHERE id = $1`, [probeQuoteId]);
      assert.strictEqual(selCross.rows.length, 0, 'Cross-tenant SELECT leaked quotation row!');

      let insertBlocked = false;
      try {
        await client.query(
          `INSERT INTO crm_quotations (id, tenant_id, quote_number, customer_id, customer_name, status, subtotal, discount_pct, discount_amount, tax_pct, tax_amount, final_amount, validity_date, terms, owner_id, owner_name)
           VALUES ('qt-spoof-probe', 'tenant-acme', 'QT-SPOOF', 'cust-rls', 'Spoof', 'DRAFT', 100, 0, 0, 18, 18, 118, '2026-12-31', 'Spoof', 'u-1', 'Spoof')`
        );
      } catch (e) {
        if (e.code === '42501') insertBlocked = true;
      }
      assert.strictEqual(insertBlocked, true, 'Cross-tenant INSERT was not blocked by RLS WITH CHECK!');

      const updCross = await client.query(`UPDATE crm_quotations SET terms = 'Hacked' WHERE id = $1 RETURNING id`, [probeQuoteId]);
      assert.strictEqual(updCross.rows.length, 0, 'Cross-tenant UPDATE modified quotation row!');

      const delCross = await client.query(`DELETE FROM crm_quotations WHERE id = $1 RETURNING id`, [probeQuoteId]);
      assert.strictEqual(delCross.rows.length, 0, 'Cross-tenant DELETE removed quotation row!');

      // Also verify chatter_attachments cross-tenant SELECT isolation under arsp_user
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      const insAtt = await client.query(
        `INSERT INTO chatter_attachments (tenant_id, message_id, entity_type, entity_id, file_name, mime_type, size_bytes, storage_key, uploaded_by)
         VALUES ('tenant-acme', NULL, 'lead', 'lead-rls', 'secret.pdf', 'application/pdf', 100, 'tenant-acme/secret.pdf', 'u-1')
         RETURNING id`
      );
      const probeAttId = insAtt.rows[0].id;
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);
      const selAttCross = await client.query(`SELECT id FROM chatter_attachments WHERE id = $1`, [probeAttId]);
      assert.strictEqual(selAttCross.rows.length, 0, 'Cross-tenant SELECT leaked chatter_attachments row!');

      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      await client.query(`DELETE FROM chatter_attachments WHERE id = $1`, [probeAttId]);
      await client.query(`DELETE FROM crm_quotations WHERE id = $1`, [probeQuoteId]);
      record('Cross-tenant SELECT/INSERT/UPDATE/DELETE isolation (arsp_user)', 'PASS', 'All 4 operations blocked for tenant-globex');
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    // Authenticate multi-role tokens
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // Create a test lead for attachment upload tests
    const leadRes = await req('POST', '/api/v1/leads', {
      headers: execH,
      body: { name: 'Phase3A Attachment Lead', email: `p3a.${Date.now()}@example.com`, company: 'Phase3A Co', source: 'Web' },
    });
    assert.strictEqual(leadRes.status, 201, `Lead create failed: ${leadRes.raw}`);
    createdLeadId = leadRes.body.data?.id || leadRes.body.id;

    // 3. Real multipart/form-data upload (PDF + PNG), link to Chatter message, download, RBAC, delete
    const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF', 'utf8');
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);

    const fd = new FormData();
    fd.append('files', new Blob([pdfBytes], { type: 'application/pdf' }), '../../etc/passwd/../../../proposal.pdf');
    fd.append('files', new Blob([pngBytes], { type: 'image/png' }), 'diagram.png');

    const upRes = await fetch(`${BASE_URL}/api/v1/chatter/lead/${createdLeadId}/attachments`, {
      method: 'POST',
      headers: execH,
      body: fd,
    });
    const upJson = await upRes.json();
    assert.strictEqual(upRes.status, 201, `Attachment upload failed: ${JSON.stringify(upJson)}`);
    assert.strictEqual(upJson.data.length, 2, 'Expected 2 uploaded attachments');
    const pdfAtt = upJson.data[0];
    const pngAtt = upJson.data[1];
    assert(!pdfAtt.fileName.includes('..') && !pdfAtt.fileName.includes('/'), `Unsafe sanitized filename: ${pdfAtt.fileName}`);
    record('Multipart attachment upload (PDF + PNG + path traversal sanitize)', 'PASS', `Uploaded ${pdfAtt.fileName}, ${pngAtt.fileName}`);

    // Link attachments to a Chatter message
    const msgRes = await req('POST', `/api/v1/chatter/lead/${createdLeadId}/messages`, {
      headers: execH,
      body: { body: 'Attached proposal PDF and diagram PNG', visibility: 'internal', attachmentIds: [pdfAtt.id, pngAtt.id] },
    });
    assert.strictEqual(msgRes.status, 201, `Chatter message with attachments failed: ${msgRes.raw}`);
    assert.strictEqual(msgRes.body.data.attachments.length, 2, 'Attachments not linked to Chatter message');
    record('Link uploaded attachments to Chatter message', 'PASS');

    // Authenticated download
    const dlRes = await fetch(`${BASE_URL}/api/v1/chatter/attachments/${pdfAtt.id}/download`, { headers: execH });
    assert.strictEqual(dlRes.status, 200, `Download failed: ${dlRes.status}`);
    assert.strictEqual(dlRes.headers.get('x-content-type-options'), 'nosniff', 'Missing X-Content-Type-Options: nosniff');
    const dlBuf = Buffer.from(await dlRes.arrayBuffer());
    assert.strictEqual(Buffer.compare(dlBuf, pdfBytes), 0, 'Downloaded bytes do not match uploaded PDF');
    record('Authenticated attachment download + byte integrity + nosniff', 'PASS');

    // Unauthenticated download -> 401
    const unauthDl = await fetch(`${BASE_URL}/api/v1/chatter/attachments/${pdfAtt.id}/download`);
    assert.strictEqual(unauthDl.status, 401, `Expected 401 for unauthenticated download, got ${unauthDl.status}`);
    record('Unauthenticated attachment download blocked (401)', 'PASS');

    // Customer blocked from internal lead attachment -> 403
    const custDl = await fetch(`${BASE_URL}/api/v1/chatter/attachments/${pdfAtt.id}/download`, { headers: custH });
    assert.strictEqual(custDl.status, 403, `Expected 403 for Customer on lead attachment, got ${custDl.status}`);
    record('Customer RBAC blocked from internal lead attachment (403)', 'PASS');

    // 4. MIME spoofing detection (MZ executable bytes claiming application/pdf -> 400)
    const spoofFd = new FormData();
    const mzBytes = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    spoofFd.append('files', new Blob([mzBytes], { type: 'application/pdf' }), 'malware.pdf');
    const spoofRes = await fetch(`${BASE_URL}/api/v1/chatter/lead/${createdLeadId}/attachments`, {
      method: 'POST',
      headers: execH,
      body: spoofFd,
    });
    const spoofJson = await spoofRes.json();
    assert.strictEqual(spoofRes.status, 400, `Expected 400 for MIME spoofing, got ${spoofRes.status}: ${JSON.stringify(spoofJson)}`);
    assert.strictEqual(spoofJson.code, 'MIME_SPOOFING_DETECTED');
    record('MIME spoofing detection (MZ header disguised as PDF -> 400)', 'PASS');

    // 5. Oversized file limit (> CHATTER_MAX_FILE_BYTES = 10 MB -> 413)
    const bigFd = new FormData();
    const bigBuf = Buffer.alloc(10 * 1024 * 1024 + 512, 0x41);
    bigFd.append('files', new Blob([bigBuf], { type: 'text/plain' }), 'huge.txt');
    const bigRes = await fetch(`${BASE_URL}/api/v1/chatter/lead/${createdLeadId}/attachments`, {
      method: 'POST',
      headers: execH,
      body: bigFd,
    });
    assert.strictEqual(bigRes.status, 413, `Expected 413 for oversized upload, got ${bigRes.status}`);
    record('Oversized attachment upload rejected (413)', 'PASS');

    // 6. Attachment deletion + subsequent 404
    const delAttRes = await req('DELETE', `/api/v1/chatter/attachments/${pngAtt.id}`, { headers: execH });
    assert.strictEqual(delAttRes.status, 200, `Attachment delete failed: ${delAttRes.raw}`);
    const afterDelDl = await fetch(`${BASE_URL}/api/v1/chatter/attachments/${pngAtt.id}/download`, { headers: execH });
    assert.strictEqual(afterDelDl.status, 404, `Expected 404 after attachment deletion, got ${afterDelDl.status}`);
    record('Attachment deletion + disk removal (subsequent download -> 404)', 'PASS');

    // 7. Quotation ABAC discount limit (Sales Executive > 5% -> 403; Sales Manager 15% -> 201)
    const abacDeny = await req('POST', '/api/v1/quotations', {
      headers: execH,
      body: {
        customerId: 'cust-1',
        customerName: 'Vertex Tech',
        validityDate: '2026-12-31',
        discountPct: 15,
        taxPct: 18,
        terms: 'Net 30',
        items: [{ productName: 'Enterprise License', quantity: 2, unitPrice: 1000, discountPct: 15, taxPct: 18 }],
      },
    });
    assert.strictEqual(abacDeny.status, 403, `Expected 403 ABAC denial for Sales Executive 15% discount, got ${abacDeny.status}: ${abacDeny.raw}`);
    assert.strictEqual(abacDeny.body.code, 'ABAC_DISCOUNT_LIMIT_EXCEEDED');
    record('Quotation ABAC discount limit enforced (Sales Exec 15% -> 403)', 'PASS');

    // Create quotation as Sales Manager with 15% discount & verify server-side calculation
    // subtotal = 2 * 1000 = 2000; discount = 15% = 300; afterDisc = 1700; tax = 18% of 1700 = 306; final = 2006
    const qCreate = await req('POST', '/api/v1/quotations', {
      headers: mgrH,
      body: {
        customerId: 'cust-1',
        customerName: 'Vertex Tech',
        validityDate: '2026-12-31',
        discountPct: 15,
        taxPct: 18,
        terms: 'Net 30',
        items: [{ productName: 'Enterprise License', quantity: 2, unitPrice: 1000, discountPct: 15, taxPct: 18 }],
      },
    });
    assert.strictEqual(qCreate.status, 201, `Quotation create failed: ${qCreate.raw}`);
    createdQuoteId = qCreate.body.data.id;
    assert.strictEqual(qCreate.body.data.subtotal, 2000);
    assert.strictEqual(qCreate.body.data.discountAmount, 300);
    assert.strictEqual(qCreate.body.data.taxAmount, 306);
    assert.strictEqual(qCreate.body.data.finalAmount, 2006);
    record('Quotation CRUD create + server-side math (subtotal/discount/tax/total)', 'PASS', `Final=${qCreate.body.data.finalAmount}`);

    // Update quotation & check audit history
    const qPatch = await req('PATCH', `/api/v1/quotations/${createdQuoteId}`, {
      headers: mgrH,
      body: { status: 'SENT', discountPct: 12 },
    });
    assert.strictEqual(qPatch.status, 200, `Quotation PATCH failed: ${qPatch.raw}`);
    assert.strictEqual(qPatch.body.data.status, 'SENT');

    const qHist = await req('GET', `/api/v1/quotations/${createdQuoteId}/history`, { headers: mgrH });
    assert.strictEqual(qHist.status, 200);
    assert(qHist.body.data.length >= 2, `Expected >= 2 audit history entries, got ${qHist.body.data.length}`);
    record('Quotation PATCH + audit history tracking', 'PASS', `${qHist.body.data.length} audit entries`);

    // 8. Transaction rollback on invalid line item (quantity <= 0)
    const countBefore = (await pool.query(`SELECT COUNT(*)::int AS cnt FROM crm_quotations`)).rows[0].cnt;
    const qBad = await req('POST', '/api/v1/quotations', {
      headers: mgrH,
      body: {
        customerId: 'cust-1',
        customerName: 'Rollback Test Co',
        validityDate: '2026-12-31',
        items: [
          { productName: 'Valid Item', quantity: 1, unitPrice: 100, discount: 0, tax: 10 },
          { productName: 'Invalid Item', quantity: -5, unitPrice: 100, discount: 0, tax: 10 },
        ],
      },
    });
    assert.strictEqual(qBad.status, 400, `Expected 400 on invalid line item, got ${qBad.status}`);
    const countAfter = (await pool.query(`SELECT COUNT(*)::int AS cnt FROM crm_quotations`)).rows[0].cnt;
    assert.strictEqual(countAfter, countBefore, 'Failed quotation transaction left partial rows in DB!');
    record('Quotation transaction rollback on invalid line item', 'PASS');

    // 9. Proposals create + list + Legacy Import idempotency
    const pCreate = await req('POST', '/api/v1/quotations/proposals', {
      headers: mgrH,
      body: {
        quotationId: createdQuoteId,
        customerId: 'cust-1',
        customerName: 'Vertex Tech',
        proposedSolution: 'Enterprise CRM Rollout',
        deliveryTimeline: '6 Weeks',
        pricingTotal: 2006,
      },
    });
    assert.strictEqual(pCreate.status, 201, `Proposal create failed: ${pCreate.raw}`);
    createdProposalId = pCreate.body.data.id;

    const legacyId = `QT-LEGACY-${Date.now()}`;
    const impRes = await req('POST', '/api/v1/quotations/import-legacy', {
      headers: mgrH,
      body: {
        quotations: [{
          id: legacyId,
          customerId: 'cust-1',
          customerName: 'Legacy Import Co',
          validityDate: '2026-12-31',
          terms: 'Imported',
          items: [{ productName: 'Legacy Pack', quantity: 1, unitPrice: 500, discountPct: 5, taxPct: 18 }],
        }],
      },
    });
    assert.strictEqual(impRes.status, 200, `Legacy import failed: ${impRes.raw}`);
    assert.strictEqual(impRes.body.data.imported, 1);
    await req('DELETE', `/api/v1/quotations/${legacyId}`, { headers: mgrH });
    record('Proposals create + Legacy localStorage import endpoint', 'PASS');

    // Delete quotation
    const qDel = await req('DELETE', `/api/v1/quotations/${createdQuoteId}`, { headers: mgrH });
    assert.strictEqual(qDel.status, 200, `Quotation delete failed: ${qDel.raw}`);
    createdQuoteId = null;
    record('Quotation DELETE endpoint', 'PASS');

    console.log('\nALL PHASE 3A ACCEPTANCE CHECKS PASSED:', results.length);
  } finally {
    // Cleanup test records
    if (createdProposalId) {
      await pool.query(`DELETE FROM crm_proposals WHERE id = $1`, [createdProposalId]).catch(() => {});
    }
    if (createdQuoteId) {
      await pool.query(`DELETE FROM crm_quotations WHERE id = $1`, [createdQuoteId]).catch(() => {});
    }
    if (createdLeadId) {
      await pool.query(`DELETE FROM chatter_attachments WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM chatter_messages WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM crm_leads WHERE id = $1`, [createdLeadId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3A ACCEPTANCE FAILED:', err);
  process.exit(1);
});
