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
  return { status: res.status, body: json, raw: text };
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

  try {
    // 1. Test all 12 Phase 2A tables for RLS & FORCE RLS
    const p2aTables = [
      'chatter_messages', 'record_followers', 'chatter_attachments',
      'activity_types', 'activity_plans', 'activity_plan_steps', 'crm_activities',
      'pipeline_stages', 'lost_reasons', 'deal_pipeline_metadata',
      'lead_conversion_history', 'lead_merge_history'
    ];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [p2aTables]
    );
    assert.strictEqual(rlsRes.rows.length, 12);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true, `${r.relname} missing relrowsecurity`);
      assert.strictEqual(r.relforcerowsecurity, true, `${r.relname} missing relforcerowsecurity`);
    }
    record('RLS & FORCE RLS on all 12 Phase 2A tables', 'PASS', '12/12 verified');

    // 2. Cross-tenant SELECT / INSERT / UPDATE / DELETE isolation as arsp_user
    const client = await pool.connect();
    try {
      // Seed a temporary tenant-acme chatter row under tenant-acme context
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      const insAcme = await client.query(
        `INSERT INTO chatter_messages (tenant_id, entity_type, entity_id, author_id, author_name, author_role, message_type, visibility, body)
         VALUES ('tenant-acme', 'lead', 'lead-rls-test', 'u-1', 'Diana', 'Platform Admin', 'note', 'internal', 'RLS isolation probe')
         RETURNING id`
      );
      const probeId = insAcme.rows[0].id;

      // Switch to tenant-globex
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);

      // Cross-tenant SELECT
      const selCross = await client.query(`SELECT id FROM chatter_messages WHERE id = $1`, [probeId]);
      assert.strictEqual(selCross.rows.length, 0, 'Cross-tenant SELECT leaked row!');

      // Cross-tenant INSERT (must fail with 42501 RLS WITH CHECK violation)
      let insertBlocked = false;
      try {
        await client.query(
          `INSERT INTO chatter_messages (tenant_id, entity_type, entity_id, author_id, author_name, author_role, message_type, visibility, body)
           VALUES ('tenant-acme', 'lead', 'lead-rls-test', 'u-1', 'Spoof', 'Sales Executive', 'note', 'internal', 'Spoofed')`
        );
      } catch (e) {
        if (e.code === '42501') insertBlocked = true;
      }
      assert.strictEqual(insertBlocked, true, 'Cross-tenant INSERT was not blocked by RLS WITH CHECK!');

      // Cross-tenant UPDATE
      const updCross = await client.query(`UPDATE chatter_messages SET body = 'Hacked' WHERE id = $1 RETURNING id`, [probeId]);
      assert.strictEqual(updCross.rows.length, 0, 'Cross-tenant UPDATE modified row!');

      // Cross-tenant DELETE
      const delCross = await client.query(`DELETE FROM chatter_messages WHERE id = $1 RETURNING id`, [probeId]);
      assert.strictEqual(delCross.rows.length, 0, 'Cross-tenant DELETE removed row!');

      // Cleanup as tenant-acme
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      await client.query(`DELETE FROM chatter_messages WHERE id = $1`, [probeId]);
      record('Cross-tenant SELECT/INSERT/UPDATE/DELETE isolation (arsp_user)', 'PASS', 'All 4 operations blocked for tenant-globex');
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    // 3. Authenticated multi-role endpoint coverage
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const leadH = { Authorization: `Bearer ${await login('team.lead@acme.com')}` };
    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    const stagePut = await req('PUT', '/api/v1/pipeline/stages', {
      headers: mgrH,
      body: { name: 'Discovery', sortOrder: 1, defaultProbability: 15, color: '#3B82F6' },
    });
    assert.strictEqual(stagePut.status, 200);
    const lostReasons = await req('GET', '/api/v1/pipeline/lost-reasons', { headers: execH });
    assert.strictEqual(lostReasons.status, 200);
    assert(lostReasons.body.data.length >= 5);
    record('Pipeline stages PUT & lost-reasons GET', 'PASS');

    // Activities dashboard & reschedule
    const leadRes = await req('POST', '/api/v1/leads', {
      headers: execH,
      body: { name: 'Accept Test Lead', email: `accept.${Date.now()}@example.com`, company: 'Accept Co', source: 'Web' },
    });
    assert.strictEqual(leadRes.status, 201);
    const leadId = leadRes.body.data?.id || leadRes.body.id;

    // Follow / unfollow / followers
    const folPost = await req('POST', `/api/v1/chatter/lead/${leadId}/follow`, { headers: mgrH });
    assert.strictEqual(folPost.status, 201);
    const folList = await req('GET', `/api/v1/chatter/lead/${leadId}/followers`, { headers: execH });
    assert.strictEqual(folList.status, 200);
    assert(folList.body.data.length >= 1);
    const folDel = await req('DELETE', `/api/v1/chatter/lead/${leadId}/follow`, { headers: mgrH });
    assert.strictEqual(folDel.status, 200);
    record('Chatter follow/followers/unfollow endpoints', 'PASS');

    // Schedule + reschedule + dashboard
    const actPost = await req('POST', '/api/v1/activities', {
      headers: execH,
      body: { entityType: 'lead', entityId: leadId, activityType: 'call', summary: 'Initial Call', dueDate: new Date(Date.now() + 86400000).toISOString() },
    });
    assert.strictEqual(actPost.status, 201);
    const actId = actPost.body.data.id;
    const actResched = await req('PATCH', `/api/v1/activities/${actId}/reschedule`, {
      headers: execH,
      body: { dueDate: new Date(Date.now() + 2 * 86400000).toISOString(), notes: 'Rescheduled' },
    });
    assert.strictEqual(actResched.status, 200);
    const actDash = await req('GET', '/api/v1/activities/dashboard', { headers: execH });
    assert.strictEqual(actDash.status, 200);
    assert(actDash.body.data.counts.planned >= 1);
    const actPlans = await req('GET', '/api/v1/activities/plans', { headers: leadH });
    assert.strictEqual(actPlans.status, 200);
    record('Activities POST, reschedule PATCH, dashboard GET, plans GET', 'PASS');

    // Customer RBAC denial across all new modules
    assert.strictEqual((await req('GET', '/api/v1/activities/dashboard', { headers: custH })).status, 403);
    assert.strictEqual((await req('GET', '/api/v1/pipeline/kanban', { headers: custH })).status, 403);
    assert.strictEqual((await req('GET', `/api/v1/leads/duplicates?email=x@y.com`, { headers: custH })).status, 403);
    record('Customer role blocked (403) across Activities, Pipeline, Lead Lifecycle', 'PASS');

    // 4. Failed merge & conversion rollback verification
    const badMerge = await req('POST', '/api/v1/leads/merge', {
      headers: execH,
      body: { primaryLeadId: leadId, duplicateLeadIds: ['non-existent-lead-id'] },
    });
    assert.strictEqual(badMerge.status, 404);
    const mergeHistCheck = await pool.query(`SELECT COUNT(*)::int AS cnt FROM lead_merge_history WHERE primary_lead_id = $1`, [leadId]);
    assert.strictEqual(mergeHistCheck.rows[0].cnt, 0, 'Failed merge left partial history!');

    const badConv = await req('POST', `/api/v1/leads/non-existent-lead-id/convert-transactional`, {
      headers: execH,
      body: { createOpportunity: true },
    });
    assert.strictEqual(badConv.status, 404);
    record('Failed merge & conversion rollback integrity', 'PASS');

    // 5. Relationship preservation on conversion
    const msgPost = await req('POST', `/api/v1/chatter/lead/${leadId}/messages`, {
      headers: execH,
      body: {
        body: 'Attachment message before conversion',
        attachments: [{ fileName: 'quote.pdf', mimeType: 'application/pdf', sizeBytes: 1024, storageKey: 's3/quote.pdf' }],
      },
    });
    assert.strictEqual(msgPost.status, 201);
    const convOk = await req('POST', `/api/v1/leads/${leadId}/convert-transactional`, {
      headers: execH,
      body: { createOpportunity: true, opportunityTitle: 'Accept Deal', opportunityValue: 30000 },
    });
    assert.strictEqual(convOk.status, 201);
    const { dealId, preservedCounts } = convOk.body.data;
    assert(preservedCounts.chatterMessages >= 1);
    assert(preservedCounts.attachments >= 1);
    assert(preservedCounts.followers >= 1);
    assert(preservedCounts.plannedActivitiesMoved >= 1);

    const dealMsgs = await req('GET', `/api/v1/chatter/deal/${dealId}/messages`, { headers: execH });
    assert.strictEqual(dealMsgs.status, 200);
    assert(dealMsgs.body.data.some(m => m.body === 'Attachment message before conversion'));
    const dealActs = await req('GET', `/api/v1/activities?entityType=deal&entityId=${dealId}`, { headers: execH });
    assert.strictEqual(dealActs.status, 200);
    assert(dealActs.body.data.some(a => a.id === actId));
    record('Relationship preservation (chatter, attachments, followers, activities) after conversion', 'PASS');

    console.log('\n=== ALL PHASE 2A ACCEPTANCE CHECKS PASSED ===');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
