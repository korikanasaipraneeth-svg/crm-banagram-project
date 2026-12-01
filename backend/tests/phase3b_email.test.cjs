const assert = require('assert');
const crypto = require('crypto');
const { Pool } = require('pg');
require('dotenv').config({ path: 'backend/.env' });

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';

async function req(method, path, { headers = {}, body } = {}) {
  const rawBody = body !== undefined ? JSON.stringify(body) : undefined;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(rawBody !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: rawBody,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, body: json, raw: text };
}

async function login(email, password = 'Password123!') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

function sign(secret, payloadObj) {
  const raw = JSON.stringify(payloadObj);
  return {
    raw,
    sig: `sha256=${crypto.createHmac('sha256', secret).update(raw, 'utf8').digest('hex')}`,
  };
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let accountId = null;
  let createdLeadId = null;

  try {
    // 1. RLS & FORCE RLS check on all 3 inbound email tables
    const tables = ['inbound_email_accounts', 'inbound_emails', 'inbound_email_failures'];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [tables]
    );
    assert.strictEqual(rlsRes.rows.length, 3);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true, `${r.relname} missing RLS`);
      assert.strictEqual(r.relforcerowsecurity, true, `${r.relname} missing FORCE RLS`);
    }
    console.log('[PASS] RLS & FORCE RLS on all 3 inbound email tables');

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };

    // Sales Exec cannot create mailbox account (403)
    const execDenied = await req('POST', '/api/v1/email/accounts', {
      headers: execH,
      body: { name: 'Unauthorized', emailAddress: 'nope@acme.com' },
    });
    assert.strictEqual(execDenied.status, 403);
    console.log('[PASS] Sales Executive blocked from creating email accounts (403)');

    // 2. Create mailbox account as Sales Manager
    const acctRes = await req('POST', '/api/v1/email/accounts', {
      headers: mgrH,
      body: {
        name: 'Enterprise Sales Inbox',
        emailAddress: `sales.${Date.now()}@acme.com`,
        provider: 'webhook',
        autoCreateLead: true,
        defaultLeadSource: 'Inbound Email',
      },
    });
    assert.strictEqual(acctRes.status, 201, `Account create failed: ${acctRes.raw}`);
    accountId = acctRes.body.data.id;
    const secret = acctRes.body.data.webhookSecret;
    assert(secret && secret.length >= 16);

    // Verify GET /accounts masks webhookSecret
    const listAccts = await req('GET', '/api/v1/email/accounts', { headers: mgrH });
    const found = listAccts.body.data.find((a) => a.id === accountId);
    assert(found && !found.webhookSecret && found.webhookSecretMasked.includes('••••'));
    console.log('[PASS] Inbound email account created with masked secret on GET');

    // 3. Reject spoofed / invalid webhook signature (401)
    const msgId1 = `<msg-${Date.now()}-1@prospect.io>`;
    const payload1 = {
      providerMessageId: msgId1,
      fromEmail: `buyer.${Date.now()}@prospect.io`,
      fromName: 'Alex Buyer',
      toEmails: ['sales@acme.com'],
      subject: 'Pricing inquiry for 250 seats',
      bodyText: 'Hi team, please send enterprise pricing.',
      attachments: [{
        filename: 'specs.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('%PDF-1.4\n%test\n%%EOF', 'utf8').toString('base64'),
      }],
    };
    const badWebhook = await req('POST', `/api/v1/email/inbound/webhook/tenant-acme/${accountId}`, {
      headers: { 'X-ARSP-Signature': 'sha256=deadbeef' },
      body: payload1,
    });
    assert.strictEqual(badWebhook.status, 401);
    console.log('[PASS] Spoofed webhook signature rejected (401)');

    // 4. Valid signed webhook creates Lead + Chatter + Attachment
    const signed1 = sign(secret, payload1);
    const okWebhook = await req('POST', `/api/v1/email/inbound/webhook/tenant-acme/${accountId}`, {
      headers: { 'X-ARSP-Signature': signed1.sig },
      body: payload1,
    });
    assert.strictEqual(okWebhook.status, 201, `Webhook ingest failed: ${okWebhook.raw}`);
    assert.strictEqual(okWebhook.body.data.duplicate, false);
    assert(okWebhook.body.data.createdLeadId, 'Expected auto-created lead');
    assert.strictEqual(okWebhook.body.data.attachmentIds.length, 1);
    createdLeadId = okWebhook.body.data.createdLeadId;
    console.log('[PASS] Signed inbound email created lead + chatter + attachment:', createdLeadId);

    // 5. Idempotency: duplicate providerMessageId returns 200 duplicate=true
    const dupWebhook = await req('POST', `/api/v1/email/inbound/webhook/tenant-acme/${accountId}`, {
      headers: { 'X-ARSP-Signature': signed1.sig },
      body: payload1,
    });
    assert.strictEqual(dupWebhook.status, 200);
    assert.strictEqual(dupWebhook.body.data.duplicate, true);
    console.log('[PASS] Duplicate providerMessageId idempotency verified');

    // 6. Threading via In-Reply-To / References attaches reply to the same lead
    const msgId2 = `<msg-${Date.now()}-2@prospect.io>`;
    const payload2 = {
      providerMessageId: msgId2,
      inReplyTo: msgId1,
      references: [msgId1],
      fromEmail: `colleague.${Date.now()}@prospect.io`,
      fromName: 'Sam Colleague',
      subject: 'Re: Pricing inquiry for 250 seats',
      bodyText: 'Following up on Alex thread — adding our procurement team.',
    };
    const signed2 = sign(secret, payload2);
    const replyRes = await req('POST', `/api/v1/email/inbound/webhook/tenant-acme/${accountId}`, {
      headers: { 'X-ARSP-Signature': signed2.sig },
      body: payload2,
    });
    assert.strictEqual(replyRes.status, 201, `Reply ingest failed: ${replyRes.raw}`);
    assert.strictEqual(replyRes.body.data.createdLeadId, null, 'Reply should NOT create a new lead');
    assert.strictEqual(replyRes.body.data.entityId, createdLeadId, 'Reply did not thread to original lead');
    assert.strictEqual(replyRes.body.data.threadId, msgId1);
    console.log('[PASS] Email reply threaded to original lead via In-Reply-To/References');

    // Verify GET /messages returns both threaded emails
    const threadMsgs = await req('GET', `/api/v1/email/messages?entityType=lead&entityId=${createdLeadId}`, { headers: mgrH });
    assert.strictEqual(threadMsgs.status, 200);
    assert.strictEqual(threadMsgs.body.data.length, 2);
    console.log('[PASS] GET /api/v1/email/messages returned 2 threaded emails');

    // 7. Failure recording & administrator retry
    const failPayload = {
      providerMessageId: `<msg-${Date.now()}-fail@prospect.io>`,
      fromEmail: 'retry.user@prospect.io',
      subject: 'Temporary failure test',
      bodyText: 'Retry me!',
      simulateFailure: true,
    };
    const signedFail = sign(secret, failPayload);
    const failRes = await req('POST', `/api/v1/email/inbound/webhook/tenant-acme/${accountId}`, {
      headers: { 'X-ARSP-Signature': signedFail.sig },
      body: failPayload,
    });
    assert.strictEqual(failRes.status, 422);
    const failureId = failRes.body.failureId;
    assert(failureId);

    const retryRes = await req('POST', `/api/v1/email/failures/${failureId}/retry`, { headers: mgrH, body: {} });
    assert.strictEqual(retryRes.status, 200, `Retry failed: ${retryRes.raw}`);
    assert.strictEqual(retryRes.body.data.status, 'PROCESSED');
    if (retryRes.body.data.createdLeadId) {
      await pool.query(`DELETE FROM leads WHERE id = $1`, [retryRes.body.data.createdLeadId]).catch(() => {});
    }
    console.log('[PASS] Ingestion failure recorded (422) and retried cleanly (PROCESSED)');

    console.log('\nALL PHASE 3B INBOUND EMAIL TESTS PASSED (8/8)');
  } finally {
    if (createdLeadId) {
      await pool.query(`DELETE FROM chatter_attachments WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM chatter_messages WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM inbound_emails WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM leads WHERE id = $1`, [createdLeadId]).catch(() => {});
    }
    if (accountId) {
      await pool.query(`DELETE FROM inbound_email_failures WHERE account_id = $1`, [accountId]).catch(() => {});
      await pool.query(`DELETE FROM inbound_emails WHERE account_id = $1`, [accountId]).catch(() => {});
      await pool.query(`DELETE FROM inbound_email_accounts WHERE id = $1`, [accountId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3B EMAIL TEST FAILED:', err);
  process.exit(1);
});
