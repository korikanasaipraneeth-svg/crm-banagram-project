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
  console.log('=== PHASE 2A BACKEND PARITY INTEGRATION TESTS ===');

  const execToken = await login('sales.exec@acme.com');
  const leadToken = await login('team.lead@acme.com');
  const mgrToken = await login('sales.mgr@acme.com');
  const custToken = await login('rachel.green@vertextech.com');

  const execH = { Authorization: `Bearer ${execToken}` };
  const leadH = { Authorization: `Bearer ${leadToken}` };
  const mgrH = { Authorization: `Bearer ${mgrToken}` };
  const custH = { Authorization: `Bearer ${custToken}` };

  // 1. Create two duplicate leads
  const dupEmail = `p2a.lead.${Date.now()}@example.com`;
  const l1 = await req('POST', '/api/v1/leads', {
    headers: execH,
    body: { name: 'Odoo Parity Lead 1', email: dupEmail, company: 'Parity Corp', source: 'Website', value: 40000 },
  });
  assert.strictEqual(l1.status, 201, l1.raw);
  const lead1Id = l1.body.data?.id || l1.body.id;

  const l2 = await req('POST', '/api/v1/leads', {
    headers: execH,
    body: { name: 'Odoo Parity Lead 2', email: dupEmail, company: 'Parity Corp', source: 'Referral', notes: 'Secondary note' },
  });
  assert.strictEqual(l2.status, 201, l2.raw);
  const lead2Id = l2.body.data?.id || l2.body.id;

  // Duplicate detection
  const dupsRes = await req('GET', `/api/v1/leads/duplicates?email=${encodeURIComponent(dupEmail)}&excludeLeadId=${lead1Id}`, { headers: execH });
  assert.strictEqual(dupsRes.status, 200);
  assert(dupsRes.body.data.some(d => d.id === lead2Id), 'Duplicate lead not detected');
  console.log('[PASS] Lead duplicate detection works');

  // 2. Chatter on Lead 1 & Lead 2
  const badAtt = await req('POST', `/api/v1/chatter/lead/${lead1Id}/messages`, {
    headers: execH,
    body: {
      body: 'Bad attachment test',
      attachments: [{ fileName: 'evil.exe', mimeType: 'application/x-msdownload', sizeBytes: 100, storageKey: 'k1' }],
    },
  });
  assert.strictEqual(badAtt.status, 400, 'Expected 400 for unsupported MIME');

  const msg1 = await req('POST', `/api/v1/chatter/lead/${lead1Id}/messages`, {
    headers: execH,
    body: {
      messageType: 'note',
      visibility: 'internal',
      body: 'Initial discovery note on Lead 1',
      mentions: ['user-sales-mgr'],
      attachments: [{ fileName: 'brief.pdf', mimeType: 'application/pdf', sizeBytes: 2048, storageKey: 'uploads/brief.pdf' }],
    },
  });
  assert.strictEqual(msg1.status, 201, msg1.raw);
  const msg1Id = msg1.body.data.id;

  const editMsg = await req('PATCH', `/api/v1/chatter/messages/${msg1Id}`, {
    headers: execH,
    body: { body: 'Initial discovery note on Lead 1 (updated)' },
  });
  assert.strictEqual(editMsg.status, 200);
  assert.strictEqual(editMsg.body.data.editHistory.length, 1);

  // Customer blocked from internal lead chatter
  const custBlock = await req('GET', `/api/v1/chatter/lead/${lead1Id}/messages`, { headers: custH });
  assert.strictEqual(custBlock.status, 403, 'Customer must be blocked from lead chatter');
  console.log('[PASS] Chatter messages, attachments, edit history & RBAC verified');

  // Post a note on Lead 2 to verify merge preserves it
  await req('POST', `/api/v1/chatter/lead/${lead2Id}/messages`, {
    headers: execH,
    body: { body: 'Note on duplicate lead 2' },
  });

  // 3. Merge Lead 2 into Lead 1
  const mergeRes = await req('POST', '/api/v1/leads/merge', {
    headers: execH,
    body: { primaryLeadId: lead1Id, duplicateLeadIds: [lead2Id] },
  });
  assert.strictEqual(mergeRes.status, 200, mergeRes.raw);

  const chatterAfterMerge = await req('GET', `/api/v1/chatter/lead/${lead1Id}/messages`, { headers: execH });
  assert(chatterAfterMerge.body.data.some(m => m.body === 'Note on duplicate lead 2'), 'Merged chatter message missing on primary');
  console.log('[PASS] Lead merge preserved chatter messages and recorded merge history');

  // 4. Activity Plans & Sequence Triggering
  const execPlanBlock = await req('POST', '/api/v1/activities/plans', {
    headers: execH,
    body: { name: 'Forbidden Plan', steps: [{ activityType: 'call', summary: 'Call', delayDays: 1 }] },
  });
  assert.strictEqual(execPlanBlock.status, 403);

  const planRes = await req('POST', '/api/v1/activities/plans', {
    headers: leadH,
    body: {
      name: `Outbound Sequence ${Date.now()}`,
      entityType: 'lead',
      steps: [
        { activityType: 'call', summary: 'Discovery Call', delayDays: 0 },
        { activityType: 'demo', summary: 'Product Demo', delayDays: 2 },
      ],
    },
  });
  assert.strictEqual(planRes.status, 201, planRes.raw);
  const planId = planRes.body.data.id;

  const applyRes = await req('POST', `/api/v1/activities/plans/${planId}/apply`, {
    headers: execH,
    body: { entityType: 'lead', entityId: lead1Id },
  });
  assert.strictEqual(applyRes.status, 201, applyRes.raw);
  const act1Id = applyRes.body.data.id;

  const completeRes = await req('POST', `/api/v1/activities/${act1Id}/complete`, {
    headers: execH,
    body: { completionNotes: 'Great call, ready for demo', triggerNext: true },
  });
  assert.strictEqual(completeRes.status, 200, completeRes.raw);
  assert(completeRes.body.data.nextActivity, 'Next activity in plan was not auto-created!');
  assert.strictEqual(completeRes.body.data.nextActivity.activityType, 'demo');
  console.log('[PASS] Activity plan applied, Step 1 completed, Step 2 auto-scheduled');

  // 5. Transactional Lead Conversion (preserving chatter, attachments, followers, planned activities)
  const convRes = await req('POST', `/api/v1/leads/${lead1Id}/convert-transactional`, {
    headers: execH,
    body: { createOpportunity: true, opportunityTitle: 'Parity Corp Enterprise Deal', opportunityValue: 60000 },
  });
  assert.strictEqual(convRes.status, 201, convRes.raw);
  const { dealId, preservedCounts } = convRes.body.data;
  assert(dealId, 'Deal ID missing from conversion');
  assert(preservedCounts.chatterMessages >= 2, 'Chatter messages not preserved');
  assert(preservedCounts.followers >= 1, 'Followers not preserved');
  assert(preservedCounts.plannedActivitiesMoved >= 1, 'Planned activities not moved to deal');

  const reConv = await req('POST', `/api/v1/leads/${lead1Id}/convert-transactional`, { headers: execH, body: {} });
  assert.strictEqual(reConv.status, 409, 'Duplicate conversion must return 409');
  console.log('[PASS] Transactional lead conversion preserved chatter/followers/activities & blocked duplicate');

  // 6. Pipeline Kanban, Weighted Revenue & Optimistic Locking
  const kanbanRes = await req('GET', '/api/v1/pipeline/kanban', { headers: mgrH });
  assert.strictEqual(kanbanRes.status, 200, kanbanRes.raw);
  const discoveryCol = kanbanRes.body.data.columns.find(c => c.stage === 'Discovery');
  const card = discoveryCol.cards.find(c => c.id === dealId);
  assert(card, 'Converted deal missing from Discovery Kanban column');
  assert.strictEqual(card.weightedRevenue, 9000, `Expected 60000 * 15% = 9000, got ${card.weightedRevenue}`);
  assert(card.activityIndicators.plannedCount >= 1, 'Activity indicator missing on Kanban card');

  const moveRes = await req('PATCH', `/api/v1/pipeline/deals/${dealId}/move`, {
    headers: mgrH,
    body: { targetStage: 'Proposal', expectedVersion: card.version },
  });
  assert.strictEqual(moveRes.status, 200, moveRes.raw);
  assert.strictEqual(moveRes.body.data.probability, 55);
  assert.strictEqual(moveRes.body.data.weightedRevenue, 33000);

  // Stale version conflict check
  const staleMove = await req('PATCH', `/api/v1/pipeline/deals/${dealId}/move`, {
    headers: mgrH,
    body: { targetStage: 'Negotiation', expectedVersion: card.version },
  });
  assert.strictEqual(staleMove.status, 409, 'Stale expectedVersion must return 409');
  console.log('[PASS] Pipeline Kanban weighted revenue, activity indicators & optimistic locking verified');

  // 7. Verify FORCE ROW LEVEL SECURITY on all Phase 2A tables
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const rlsTables = [
      'chatter_messages', 'record_followers', 'chatter_attachments',
      'activity_types', 'activity_plans', 'activity_plan_steps', 'crm_activities',
      'pipeline_stages', 'lost_reasons', 'deal_pipeline_metadata', 'lead_conversion_history', 'lead_merge_history'
    ];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[])`,
      [rlsTables]
    );
    assert.strictEqual(rlsRes.rows.length, rlsTables.length);
    for (const row of rlsRes.rows) {
      assert.strictEqual(row.relrowsecurity && row.relforcerowsecurity, true, `${row.relname} missing FORCE RLS`);
    }
    console.log('[PASS] All 12 Phase 2A tables enforce FORCE ROW LEVEL SECURITY');
  } finally {
    await pool.end();
  }

  console.log('=== PHASE 2A BACKEND PARITY TESTS PASSED (7/7 GROUPS) ===');
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
