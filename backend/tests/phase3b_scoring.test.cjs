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
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let createdLeadId = null;
  let customRuleId = null;

  try {
    // 1. RLS & FORCE RLS on all 3 scoring tables
    const tables = ['lead_scoring_configs', 'lead_scoring_rules', 'lead_score_history'];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [tables]
    );
    assert.strictEqual(rlsRes.rows.length, 3);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true, `${r.relname} missing RLS`);
      assert.strictEqual(r.relforcerowsecurity, true, `${r.relname} missing FORCE RLS`);
    }
    console.log('[PASS] RLS & FORCE RLS on all 3 lead scoring tables');

    // Cross-tenant isolation check under arsp_user
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      const ins = await client.query(
        `INSERT INTO lead_scoring_rules (id, tenant_id, name, category, field_name, operator, match_value, points)
         VALUES ('srule-rls-probe', 'tenant-acme', 'RLS Probe', 'source', 'source', 'equals', 'Web', 10)
         RETURNING id`
      );
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-globex', false)`);
      assert.strictEqual((await client.query(`SELECT id FROM lead_scoring_rules WHERE id = $1`, [ins.rows[0].id])).rows.length, 0);
      assert.strictEqual((await client.query(`UPDATE lead_scoring_rules SET points = 99 WHERE id = $1 RETURNING id`, [ins.rows[0].id])).rows.length, 0);
      assert.strictEqual((await client.query(`DELETE FROM lead_scoring_rules WHERE id = $1 RETURNING id`, [ins.rows[0].id])).rows.length, 0);
      await client.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
      await client.query(`DELETE FROM lead_scoring_rules WHERE id = $1`, [ins.rows[0].id]);
      console.log('[PASS] Cross-tenant SELECT/UPDATE/DELETE blocked on lead_scoring_rules (arsp_user)');
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // 2. Get auto-seeded config & rules
    assert.strictEqual((await req('GET', '/api/v1/lead-scoring/config', { headers: custH })).status, 403);
    const cfgRes = await req('GET', '/api/v1/lead-scoring/config', { headers: mgrH });
    assert.strictEqual(cfgRes.status, 200);
    assert.strictEqual(cfgRes.body.data.config.highThreshold, 70);
    assert(cfgRes.body.data.rules.length >= 8);
    console.log('[PASS] Lead scoring config & default rules seeded cleanly');

    // 3. RBAC on rule creation + custom rule
    assert.strictEqual((await req('POST', '/api/v1/lead-scoring/rules', {
      headers: execH,
      body: { name: 'Blocked', category: 'source', fieldName: 'source', operator: 'equals', matchValue: 'X', points: 10 },
    })).status, 403);

    const ruleRes = await req('POST', '/api/v1/lead-scoring/rules', {
      headers: mgrH,
      body: { name: 'Enterprise Domain Bonus', category: 'company', fieldName: 'company', operator: 'contains', matchValue: 'Enterprise', points: 25 },
    });
    assert.strictEqual(ruleRes.status, 201);
    customRuleId = ruleRes.body.data.id;
    console.log('[PASS] Custom scoring rule created + RBAC verified');

    // 4. Deterministic calculation + explainable breakdown
    createdLeadId = `lead-sc-${Date.now()}`;
    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
    await pool.query(
      `INSERT INTO leads (id, organization_id, tenant_id, name, email, company, source, status, score, budget_factor)
       VALUES ($1,'tenant-acme','tenant-acme','Scoring Prospect','sc@ent.io','Global Enterprise Corp','Inbound Email','New',0,20)`,
      [createdLeadId]
    );
    // Add 1 chatter message to trigger Chatter bonus (+10)
    await req('POST', `/api/v1/chatter/lead/${createdLeadId}/messages`, {
      headers: execH,
      body: { body: 'Discussed Q4 rollout budget', visibility: 'internal' },
    });

    // Expected: Inbound Email (+20) + Company not_empty (+10) + Chatter 1+ (+10) + Budget>=15 (+15) + Enterprise Domain Bonus (+25) = 80 (HIGH)
    const calcRes = await req('POST', `/api/v1/lead-scoring/leads/${createdLeadId}/calculate`, { headers: execH });
    assert.strictEqual(calcRes.status, 200, `Calculate failed: ${calcRes.raw}`);
    assert.strictEqual(calcRes.body.data.score, 80);
    assert.strictEqual(calcRes.body.data.priority, 'HIGH');
    assert(calcRes.body.data.breakdown.length >= 5);
    console.log('[PASS] Deterministic score calculation & explainable breakdown:', calcRes.body.data.score, calcRes.body.data.priority);

    // 5. Manual override RBAC + reason validation + history
    assert.strictEqual((await req('POST', `/api/v1/lead-scoring/leads/${createdLeadId}/override`, {
      headers: execH,
      body: { score: 50, reason: 'Unauthorized' },
    })).status, 403);

    assert.strictEqual((await req('POST', `/api/v1/lead-scoring/leads/${createdLeadId}/override`, {
      headers: mgrH,
      body: { score: 55, reason: '' },
    })).status, 400);

    const ovRes = await req('POST', `/api/v1/lead-scoring/leads/${createdLeadId}/override`, {
      headers: mgrH,
      body: { score: 55, reason: 'Adjusted after discovery call' },
    });
    assert.strictEqual(ovRes.status, 200);
    assert.strictEqual(ovRes.body.data.score, 55);
    assert.strictEqual(ovRes.body.data.priority, 'MEDIUM');

    const detRes = await req('GET', `/api/v1/lead-scoring/leads/${createdLeadId}`, { headers: mgrH });
    assert.strictEqual(detRes.status, 200);
    assert.strictEqual(detRes.body.data.history.length, 2);
    console.log('[PASS] Manual override + audit history verified (2 entries)');

    console.log('\nALL PHASE 3B LEAD SCORING TESTS PASSED (6/6)');
  } finally {
    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`).catch(() => {});
    if (customRuleId) await pool.query(`DELETE FROM lead_scoring_rules WHERE id = $1`, [customRuleId]).catch(() => {});
    if (createdLeadId) {
      await pool.query(`DELETE FROM lead_score_history WHERE lead_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM chatter_messages WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM leads WHERE id = $1`, [createdLeadId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3B SCORING TEST FAILED:', err);
  process.exit(1);
});
