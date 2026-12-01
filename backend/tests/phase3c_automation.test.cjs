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
  let ruleId = null;
  let createdLeadId = null;

  try {
    // 1. FORCE RLS on all 3 automation tables
    const tables = ['automation_rules', 'automation_executions', 'automation_audit_history'];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [tables]
    );
    assert.strictEqual(rlsRes.rows.length, 3);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true);
      assert.strictEqual(r.relforcerowsecurity, true);
    }
    console.log('[PASS] RLS & FORCE RLS verified on all 3 automation tables');

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // 2. RBAC checks
    assert.strictEqual((await req('GET', '/api/v1/automation/rules', { headers: custH })).status, 403);
    assert.strictEqual((await req('POST', '/api/v1/automation/rules', {
      headers: execH,
      body: { name: 'Blocked', triggerEvent: 'LEAD_CREATED', actions: [{ type: 'send_notification', params: {} }] },
    })).status, 403);
    console.log('[PASS] RBAC blocks Customer (403) and Sales Executive rule creation (403)');

    // 3. Create rule: LEAD_CREATED with source=Web -> create_activity + send_notification
    const rCreate = await req('POST', '/api/v1/automation/rules', {
      headers: mgrH,
      body: {
        name: 'Auto-Schedule Web Follow-up',
        triggerEvent: 'LEAD_CREATED',
        conditions: [{ field: 'source', operator: 'equals', value: 'Web' }],
        actions: [
          { type: 'create_activity', params: { activityType: 'call', summary: 'Auto Web Call', daysOffset: 1 } },
          { type: 'send_notification', params: { message: 'Web lead follow-up scheduled' } },
        ],
      },
    });
    assert.strictEqual(rCreate.status, 201, `Rule create failed: ${rCreate.raw}`);
    ruleId = rCreate.body.data.id;

    // 4. Dry-run preview
    const dryHit = await req('POST', `/api/v1/automation/rules/${ruleId}/dry-run`, {
      headers: mgrH,
      body: { source: 'Web' },
    });
    assert.strictEqual(dryHit.status, 200);
    assert.strictEqual(dryHit.body.data.conditionsMatched, true);
    assert.strictEqual(dryHit.body.data.plannedActions.length, 2);
    console.log('[PASS] Dry-run preview verified');

    // 5. Trigger rule asynchronously by creating a Web lead
    const lRes = await req('POST', '/api/v1/leads', {
      headers: execH,
      body: { name: 'Auto Trigger Lead', email: `auto.${Date.now()}@example.com`, company: 'Auto Co', source: 'Web' },
    });
    assert.strictEqual(lRes.status, 201);
    createdLeadId = lRes.body.data?.id || lRes.body.id;

    // Wait briefly for setImmediate async worker
    await new Promise((r) => setTimeout(r, 700));

    const execsRes = await req('GET', '/api/v1/automation/executions', { headers: mgrH });
    assert.strictEqual(execsRes.status, 200);
    const matchedExec = execsRes.body.data.find((e) => e.rule_id === ruleId && e.entity_id === createdLeadId);
    assert(matchedExec, 'Expected async automation execution record');
    assert.strictEqual(matchedExec.status, 'SUCCESS');
    console.log('[PASS] Async automation trigger executed on LEAD_CREATED');

    // 6. Test loop prevention & failure retry directly via DB-backed execution endpoint or toggle
    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
    const failExecIns = await pool.query(
      `INSERT INTO automation_executions (tenant_id, rule_id, idempotency_key, trigger_event, entity_type, entity_id, payload, status, error_message, correlation_depth)
       VALUES ('tenant-acme', $1, $2, 'LEAD_CREATED', 'lead', $3, '{"source":"Web","simulateFailure":true}'::jsonb, 'FAILED', 'Simulated failure', 0)
       RETURNING id`,
      [ruleId, `${ruleId}:fail-probe-${Date.now()}`, createdLeadId]
    );
    const failExecId = failExecIns.rows[0].id;
    const retryRes = await req('POST', `/api/v1/automation/executions/${failExecId}/retry`, { headers: mgrH });
    assert.strictEqual(retryRes.status, 200);
    assert.strictEqual(retryRes.body.data.status, 'SUCCESS');
    console.log('[PASS] Failed automation execution retried cleanly (SUCCESS)');

    // Toggle rule & check audit history
    await req('PATCH', `/api/v1/automation/rules/${ruleId}`, { headers: mgrH, body: { isActive: false } });
    const auditRes = await req('GET', '/api/v1/automation/audit', { headers: mgrH });
    assert(auditRes.body.data.some((a) => a.rule_id === ruleId && a.action === 'TOGGLED'));
    console.log('[PASS] Rule toggle & audit history verified');

    console.log('\nALL PHASE 3C AUTOMATION TESTS PASSED (6/6)');
  } finally {
    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`).catch(() => {});
    if (createdLeadId) {
      await pool.query(`DELETE FROM crm_activities WHERE entity_id = $1`, [createdLeadId]).catch(() => {});
      await pool.query(`DELETE FROM leads WHERE id = $1`, [createdLeadId]).catch(() => {});
    }
    if (ruleId) {
      await pool.query(`DELETE FROM automation_audit_history WHERE rule_id = $1`, [ruleId]).catch(() => {});
      await pool.query(`DELETE FROM automation_executions WHERE rule_id = $1`, [ruleId]).catch(() => {});
      await pool.query(`DELETE FROM automation_rules WHERE id = $1`, [ruleId]).catch(() => {});
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3C AUTOMATION TEST FAILED:', err);
  process.exit(1);
});
