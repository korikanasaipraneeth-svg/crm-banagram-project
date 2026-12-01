const assert = require('assert');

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

async function login(email, password = 'Password123!', origin) {
  const headers = origin ? { Origin: origin } : {};
  const r = await req('POST', '/api/v1/auth/login', { headers, body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

async function main() {
  console.log('=== PHASE 1 SAFETY & PERSISTENCE VERIFICATION ===');

  // 1. Origin / CSRF alignment check for Vite dev port 3003
  const execToken = await login('sales.exec@acme.com', 'Password123!', 'http://localhost:3003');
  const mgrToken = await login('sales.mgr@acme.com', 'Password123!', 'http://localhost:3003');
  console.log('[PASS] Browser Origin http://localhost:3003 accepted for login');

  // 2. Create persistent approval
  const entityId = `deal-p1-${Date.now()}`;
  const createRes = await req('POST', '/api/v1/approvals', {
    headers: { Authorization: `Bearer ${execToken}` },
    body: {
      type: 'Special Discount',
      title: 'Phase 1 Persistent Approval Test',
      details: 'Testing PostgreSQL persistence and audit history',
      dealOrEntityId: entityId,
      amountOrValue: 50000,
      discountPct: 12,
    },
  });
  assert.strictEqual(createRes.status, 201, `Expected 201, got ${createRes.status}: ${createRes.raw}`);
  const approvalId = createRes.body.data.id;
  console.log('[PASS] Created persistent approval:', approvalId);

  // 3. Duplicate pending approval rejected (409)
  const dupRes = await req('POST', '/api/v1/approvals', {
    headers: { Authorization: `Bearer ${execToken}` },
    body: {
      type: 'Special Discount',
      title: 'Duplicate Approval Test',
      details: 'Should fail with 409',
      dealOrEntityId: entityId,
      discountPct: 12,
    },
  });
  assert.strictEqual(dupRes.status, 409, `Expected 409 for duplicate pending, got ${dupRes.status}`);
  console.log('[PASS] Duplicate pending approval blocked with 409');

  // 4. Self-approval rejected (403)
  const selfRes = await req('POST', `/api/v1/approvals/${approvalId}/action`, {
    headers: { Authorization: `Bearer ${execToken}` },
    body: { action: 'approve', notes: 'Self approve attempt' },
  });
  assert.strictEqual(selfRes.status, 403, `Expected 403 for self-approval, got ${selfRes.status}`);
  console.log('[PASS] Self-approval blocked with 403');

  // 5. Manager approves approval
  const approveRes = await req('POST', `/api/v1/approvals/${approvalId}/action`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
    body: { action: 'approve', notes: 'Approved by manager in Phase 1 test' },
  });
  assert.strictEqual(approveRes.status, 200, `Expected 200 on approve, got ${approveRes.status}: ${approveRes.raw}`);
  assert.strictEqual(approveRes.body.data.status, 'Approved');
  console.log('[PASS] Sales Manager approved request');

  // 6. Duplicate action on finalized approval rejected (409)
  const reApproveRes = await req('POST', `/api/v1/approvals/${approvalId}/action`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
    body: { action: 'reject', notes: 'Try to reject after approved' },
  });
  assert.strictEqual(reApproveRes.status, 409, `Expected 409 on finalized approval, got ${reApproveRes.status}`);
  console.log('[PASS] Re-actioning finalized approval blocked with 409');

  // 7. Audit history persisted
  const histRes = await req('GET', `/api/v1/approvals/${approvalId}/history`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  });
  assert.strictEqual(histRes.status, 200);
  assert(histRes.body.data.length >= 2, `Expected >=2 audit entries, got ${histRes.body.data.length}`);
  console.log('[PASS] Approval audit history persisted:', histRes.body.data.map(h => `${h.action}:${h.newStatus}`).join(' -> '));

  // 8. List approvals includes created item
  const listRes = await req('GET', '/api/v1/approvals', {
    headers: { Authorization: `Bearer ${mgrToken}` },
  });
  assert.strictEqual(listRes.status, 200);
  assert(listRes.body.data.items.some(i => i.id === approvalId), 'Created approval missing from GET /api/v1/approvals');
  console.log('[PASS] GET /api/v1/approvals returns persisted approval');

  console.log('=== PHASE 1 VERIFICATION PASSED (8/8) ===');
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
