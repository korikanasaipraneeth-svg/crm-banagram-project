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
  let teamId = null;
  let ruleId = null;
  const createdLeadIds = [];

  try {
    // 1. FORCE RLS on all 5 Phase 3B team/assignment tables
    const tables = [
      'sales_teams',
      'sales_team_members',
      'lead_assignment_rules',
      'lead_assignment_history',
      'lead_team_assignments',
    ];
    const rlsRes = await pool.query(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1::text[]) ORDER BY relname`,
      [tables]
    );
    assert.strictEqual(rlsRes.rows.length, 5);
    for (const r of rlsRes.rows) {
      assert.strictEqual(r.relrowsecurity, true, `${r.relname} missing RLS`);
      assert.strictEqual(r.relforcerowsecurity, true, `${r.relname} missing FORCE RLS`);
    }
    console.log('[PASS] RLS & FORCE RLS on all 5 sales team & assignment tables');

    const mgrH = { Authorization: `Bearer ${await login('sales.mgr@acme.com')}` };
    const execH = { Authorization: `Bearer ${await login('sales.exec@acme.com')}` };
    const custH = { Authorization: `Bearer ${await login('rachel.green@vertextech.com')}` };

    // 2. RBAC checks
    assert.strictEqual((await req('GET', '/api/v1/sales-teams', { headers: custH })).status, 403);
    assert.strictEqual((await req('GET', '/api/v1/sales-teams/unassigned-leads', { headers: custH })).status, 403);
    assert.strictEqual((await req('POST', '/api/v1/sales-teams', { headers: execH, body: { name: 'Blocked Team' } })).status, 403);
    console.log('[PASS] RBAC blocks Customer (403) and Sales Executive team creation (403)');

    // Fetch assignable users
    const usersRes = await req('GET', '/api/v1/sales-teams/users', { headers: mgrH });
    assert.strictEqual(usersRes.status, 200);
    const execUser = usersRes.body.data.find((u) => u.email === 'sales.exec@acme.com');
    const leadUser = usersRes.body.data.find((u) => u.email === 'team.lead@acme.com');
    assert(execUser && leadUser, 'Expected sales.exec and team.lead in assignable users');

    // 3. Create team + add 2 members
    const tRes = await req('POST', '/api/v1/sales-teams', {
      headers: mgrH,
      body: { name: 'Enterprise Inbound Squad', assignmentMode: 'round_robin' },
    });
    assert.strictEqual(tRes.status, 201, `Team create failed: ${tRes.raw}`);
    teamId = tRes.body.data.id;

    assert.strictEqual((await req('POST', `/api/v1/sales-teams/${teamId}/members`, {
      headers: mgrH,
      body: { userId: execUser.id, userName: execUser.name, userEmail: execUser.email, teamRole: 'member', maxActiveLeads: 50 },
    })).status, 201);
    assert.strictEqual((await req('POST', `/api/v1/sales-teams/${teamId}/members`, {
      headers: mgrH,
      body: { userId: leadUser.id, userName: leadUser.name, userEmail: leadUser.email, teamRole: 'lead', maxActiveLeads: 50 },
    })).status, 201);
    console.log('[PASS] Sales team created with 2 members');

    // 4. Create 3 unassigned leads in DB (set tenant RLS context for direct DB fixture)
    await pool.query(`SELECT set_config('app.current_tenant_id', 'tenant-acme', false)`);
    for (let i = 1; i <= 3; i++) {
      const lid = `lead-tm-${Date.now()}-${i}`;
      await pool.query(
        `INSERT INTO leads (id, organization_id, tenant_id, name, email, company, source, status, score)
         VALUES ($1,'tenant-acme','tenant-acme',$2,$3,$4,'Web','New',50)`,
        [lid, `Team Test Lead ${i}`, `tm${i}.${Date.now()}@example.com`, 'Enterprise Test Corp']
      );
      createdLeadIds.push(lid);
    }

    // 5. Concurrent assignment race test on Lead 1 (onlyIfUnassigned: true)
    const [raceA, raceB] = await Promise.all([
      req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[0]}/assign`, {
        headers: mgrH,
        body: { mode: 'round_robin', teamId, onlyIfUnassigned: true },
      }),
      req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[0]}/assign`, {
        headers: mgrH,
        body: { mode: 'round_robin', teamId, onlyIfUnassigned: true },
      }),
    ]);
    const statuses = [raceA.status, raceB.status].sort();
    assert.deepStrictEqual(statuses, [200, 409], `Expected [200, 409] on concurrent race, got ${statuses}`);
    console.log('[PASS] Concurrent assignment lock prevented double-assignment (200 + 409)');

    // 6. Concurrent round-robin on Lead 2 and Lead 3 must pick 2 distinct reps
    const [rr2, rr3] = await Promise.all([
      req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[1]}/assign`, {
        headers: mgrH,
        body: { mode: 'round_robin', teamId },
      }),
      req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[2]}/assign`, {
        headers: mgrH,
        body: { mode: 'round_robin', teamId },
      }),
    ]);
    assert.strictEqual(rr2.status, 200);
    assert.strictEqual(rr3.status, 200);
    assert.notStrictEqual(rr2.body.data.newOwnerId, rr3.body.data.newOwnerId, 'Round-robin picked same rep concurrently!');
    console.log('[PASS] Concurrent round-robin distributed leads across distinct reps');

    // 7. Create assignment rule + manual override + history check
    const rRes = await req('POST', '/api/v1/sales-teams/rules', {
      headers: mgrH,
      body: { name: 'Web Enterprise Rule', priority: 10, teamId, matchSource: 'Web', assignmentMode: 'workload' },
    });
    assert.strictEqual(rRes.status, 201);
    ruleId = rRes.body.data.id;

    // Sales Exec cannot manually reassign someone else's lead
    const otherOwnerId = rr2.body.data.newOwnerId === execUser.id ? leadUser.id : execUser.id;
    const execReassign = await req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[0]}/assign`, {
      headers: execH,
      body: { mode: 'manual', targetUserId: otherOwnerId },
    });
    assert.strictEqual(execReassign.status, 403);

    // Manager manual override succeeds & records history
    const mgrOverride = await req('POST', `/api/v1/sales-teams/leads/${createdLeadIds[0]}/assign`, {
      headers: mgrH,
      body: { mode: 'manual', targetUserId: leadUser.id, reason: 'Executive sponsor escalation' },
    });
    assert.strictEqual(mgrOverride.status, 200);

    const hist = await req('GET', `/api/v1/sales-teams/leads/${createdLeadIds[0]}/history`, { headers: mgrH });
    assert.strictEqual(hist.status, 200);
    assert(hist.body.data.length >= 2, `Expected >= 2 assignment history entries, got ${hist.body.data.length}`);
    console.log('[PASS] Manual override + RBAC + assignment history verified');

    console.log('\nALL PHASE 3B SALES TEAMS & ASSIGNMENT TESTS PASSED (7/7)');
  } finally {
    for (const lid of createdLeadIds) {
      await pool.query(`DELETE FROM lead_assignment_history WHERE lead_id = $1`, [lid]).catch(() => {});
      await pool.query(`DELETE FROM lead_team_assignments WHERE lead_id = $1`, [lid]).catch(() => {});
      await pool.query(`DELETE FROM leads WHERE id = $1`, [lid]).catch(() => {});
    }
    if (ruleId) await pool.query(`DELETE FROM lead_assignment_rules WHERE id = $1`, [ruleId]).catch(() => {});
    if (teamId) await pool.query(`DELETE FROM sales_teams WHERE id = $1`, [teamId]).catch(() => {});
    await pool.end();
  }
}

main().catch((err) => {
  console.error('PHASE 3B TEAMS TEST FAILED:', err);
  process.exit(1);
});
