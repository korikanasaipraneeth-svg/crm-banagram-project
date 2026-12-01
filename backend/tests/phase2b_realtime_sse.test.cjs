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

async function login(email, password = 'Password123!') {
  const r = await req('POST', '/api/v1/auth/login', { body: { email, password } });
  assert.strictEqual(r.status, 200, `Login failed for ${email}: ${r.raw}`);
  return r.body.token;
}

async function main() {
  console.log('=== PHASE 2B TWO-SESSION REAL-TIME SSE VERIFICATION ===');

  const tokenA = await login('sales.exec@acme.com');
  const tokenB = await login('sales.mgr@acme.com');
  const headersA = { Authorization: `Bearer ${tokenA}` };
  const headersB = { Authorization: `Bearer ${tokenB}` };

  // Session B obtains single-use SSE ticket
  const ticketRes = await req('POST', '/api/v1/realtime/ticket', { headers: headersB });
  assert.strictEqual(ticketRes.status, 200, ticketRes.raw);
  const ticket = ticketRes.body.ticket;
  assert(ticket, 'SSE ticket missing');

  const receivedTypes = new Set();
  const controller = new AbortController();

  const streamPromise = (async () => {
    const res = await fetch(`${BASE_URL}/api/v1/realtime/stream?ticket=${encodeURIComponent(ticket)}`, {
      signal: controller.signal,
    });
    assert.strictEqual(res.status, 200);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';
      for (const blk of blocks) {
        const dataLine = blk.split('\n').find((l) => l.startsWith('data:'));
        if (!dataLine) continue;
        try {
          const parsed = JSON.parse(dataLine.slice(5).trim());
          if (parsed.type) receivedTypes.add(parsed.type);
        } catch {}
      }
    }
  })().catch((e) => {
    if (e.name !== 'AbortError') throw e;
  });

  // Allow SSE stream handshake to settle
  await new Promise((r) => setTimeout(r, 400));

  // Session A creates lead, posts chatter, edits chatter, creates/completes/reschedules activities, moves deal
  const leadRes = await req('POST', '/api/v1/leads', {
    headers: headersA,
    body: { name: 'SSE Live Lead', email: `sse.${Date.now()}@example.com`, company: 'SSE Corp', source: 'Web' },
  });
  assert.strictEqual(leadRes.status, 201);
  const leadId = leadRes.body.data?.id || leadRes.body.id;

  const msgRes = await req('POST', `/api/v1/chatter/lead/${leadId}/messages`, {
    headers: headersA,
    body: { body: 'SSE real-time message test' },
  });
  assert.strictEqual(msgRes.status, 201);
  const msgId = msgRes.body.data.id;

  await req('PATCH', `/api/v1/chatter/messages/${msgId}`, {
    headers: headersA,
    body: { body: 'SSE real-time message edited' },
  });

  const act1 = await req('POST', '/api/v1/activities', {
    headers: headersA,
    body: {
      entityType: 'lead',
      entityId: leadId,
      activityType: 'call',
      summary: 'SSE Call 1',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    },
  });
  assert.strictEqual(act1.status, 201);
  await req('POST', `/api/v1/activities/${act1.body.data.id}/complete`, {
    headers: headersA,
    body: { completionNotes: 'Completed via SSE test' },
  });

  const act2 = await req('POST', '/api/v1/activities', {
    headers: headersA,
    body: {
      entityType: 'lead',
      entityId: leadId,
      activityType: 'meeting',
      summary: 'SSE Meeting 2',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    },
  });
  assert.strictEqual(act2.status, 201);
  await req('PATCH', `/api/v1/activities/${act2.body.data.id}/reschedule`, {
    headers: headersA,
    body: { dueDate: new Date(Date.now() + 2 * 86400000).toISOString() },
  });

  const conv = await req('POST', `/api/v1/leads/${leadId}/convert-transactional`, {
    headers: headersA,
    body: { createOpportunity: true, opportunityTitle: 'SSE Deal', opportunityValue: 20000 },
  });
  assert.strictEqual(conv.status, 201);
  const dealId = conv.body.data.dealId;

  await req('PATCH', `/api/v1/pipeline/deals/${dealId}/move`, {
    headers: headersA,
    body: { targetStage: 'Qualification' },
  });

  // Wait briefly for SSE delivery
  await new Promise((r) => setTimeout(r, 600));
  controller.abort();
  await streamPromise;

  const expected = [
    'CHATTER_MESSAGE_CREATED',
    'CHATTER_MESSAGE_EDITED',
    'ACTIVITY_CREATED',
    'ACTIVITY_COMPLETED',
    'ACTIVITY_RESCHEDULED',
    'DEAL_STAGE_UPDATED',
  ];

  for (const t of expected) {
    assert(receivedTypes.has(t), `Session B did not receive SSE event ${t}. Received: ${[...receivedTypes].join(', ')}`);
    console.log(`[PASS] Session B received real-time SSE event: ${t}`);
  }

  console.log('=== TWO-SESSION REAL-TIME SSE VERIFICATION PASSED (6/6) ===');
}

main().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
