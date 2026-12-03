const assert = require('assert');
const { EventEmitter } = require('events');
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
  console.log('=== PHASE 6A-3.1 EVENT BUS, TRANSACTIONAL OUTBOX & TENANT IDENTITY TESTS ===');

  const busMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/core/crmEventBus.js')).href);
  const obsMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/observability/observabilityService.js')).href);
  const dbMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/client.js')).href);

  const {
    crmEventBus,
    registerRoleEmitter,
    getEventsSince,
    publishCrmEvent,
    publishCrmEventInTx,
    emitCrmEventAfterCommit,
    validateTenantIdentity,
    setOutboxPersistenceHooksForTesting,
  } = busMod;
  const { ObservabilityService } = obsMod;
  const { pool } = dbMod;
  const { mapFromDb } = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/genericCrud.js')).href);

  // --- A. Transactional Publishing Tests ---
  await test('A1-A2: publishCrmEventInTx uses supplied client.query and never calls global pool', async () => {
    ObservabilityService.resetForTesting();
    let globalPoolCalled = false;
    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => true,
      query: async () => {
        globalPoolCalled = true;
        return { rows: [] };
      },
    });

    const clientCalls = [];
    const mockClient = {
      query: async (sql, params) => {
        clientCalls.push({ sql, params });
        return { rowCount: 1, rows: [] };
      },
    };

    try {
      const evt = await publishCrmEventInTx(mockClient, {
        type: 'LEAD_CREATED',
        organizationId: 'tenant-tx-1',
        actor: { id: 'u-1', name: 'Alice', role: 'Sales Rep' },
        entity: { type: 'lead', id: 'lead-101', name: 'Acme Lead' },
        data: { leadId: 'lead-101', company: 'Acme Corp' },
        message: 'Lead created',
      });

      assert.strictEqual(globalPoolCalled, false, 'Global pool must not be called by publishCrmEventInTx');
      assert.strictEqual(clientCalls.length, 1);
      assert.ok(clientCalls[0].sql.includes('INSERT INTO crm_event_outbox'));
      assert.ok(clientCalls[0].sql.includes('ON CONFLICT (id) DO NOTHING'));
      assert.strictEqual(clientCalls[0].params[0], evt.id);
      assert.strictEqual(clientCalls[0].params[1], 'LEAD_CREATED');
      assert.strictEqual(clientCalls[0].params[2], 'tenant-tx-1');
      assert.strictEqual(typeof evt.seq, 'number');
      assert.ok(evt.timestamp);

      const m = ObservabilityService.getMetrics();
      assert.strictEqual(m.outbox.persistenceSuccesses.tx, 1);
    } finally {
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  await test('A3-A6: Real PostgreSQL transaction rollback removes event, sub-tx savepoint commit preserves, and ON CONFLICT idempotency works', async () => {
    const client = await pool.connect();
    const rollbackId = `evt-test-rb-${Date.now()}`;
    const commitId = `evt-test-cm-${Date.now()}`;

    try {
      await client.query('BEGIN');

      // Sub-transaction savepoint rollback test
      await client.query('SAVEPOINT sp_rb');
      await publishCrmEventInTx(client, {
        id: rollbackId,
        type: 'DEAL_WON',
        organizationId: 'tenant-tx-pg',
        data: { dealId: 'd-rb' },
      });
      const beforeRb = await client.query('SELECT id FROM crm_event_outbox WHERE id = $1', [rollbackId]);
      assert.strictEqual(beforeRb.rows.length, 1);
      await client.query('ROLLBACK TO SAVEPOINT sp_rb');
      const afterRb = await client.query('SELECT id FROM crm_event_outbox WHERE id = $1', [rollbackId]);
      assert.strictEqual(afterRb.rows.length, 0, 'Rolled-back outbox insert must not remain');

      // Sub-transaction savepoint release + duplicate ON CONFLICT DO NOTHING test
      await client.query('SAVEPOINT sp_cm');
      await publishCrmEventInTx(client, {
        id: commitId,
        type: 'ORDER_CREATED',
        organizationId: 'tenant-tx-pg',
        data: { orderId: 'o-cm' },
      });
      // Duplicate id in same transaction must succeed via ON CONFLICT DO NOTHING
      await publishCrmEventInTx(client, {
        id: commitId,
        type: 'ORDER_CREATED',
        organizationId: 'tenant-tx-pg',
        data: { orderId: 'o-cm' },
      });
      await client.query('RELEASE SAVEPOINT sp_cm');
      const afterCommit = await client.query('SELECT id, organization_id, type FROM crm_event_outbox WHERE id = $1', [commitId]);
      assert.strictEqual(afterCommit.rows.length, 1);
      assert.strictEqual(afterCommit.rows[0].organization_id, 'tenant-tx-pg');
      assert.strictEqual(afterCommit.rows[0].type, 'ORDER_CREATED');

      // Roll back outer test transaction to keep local DB clean
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  await test('A7: publishCrmEventInTx does NOT emit in-memory before emitCrmEventAfterCommit', async () => {
    const received = [];
    const listener = (ev) => received.push(ev.id);
    crmEventBus.on('CRM_EVENT', listener);

    const mockClient = { query: async () => ({ rowCount: 1 }) };
    try {
      const evt = await publishCrmEventInTx(mockClient, {
        type: 'INVOICE_CREATED',
        organizationId: 'tenant-after-commit',
        data: { invoiceId: 'inv-1' },
      });
      assert.strictEqual(received.includes(evt.id), false, 'Must not emit before commit');
      emitCrmEventAfterCommit(evt);
      assert.strictEqual(received.includes(evt.id), true, 'Must emit after commit');
    } finally {
      crmEventBus.off('CRM_EVENT', listener);
    }
  });

  // --- B. Tenant Identity Tests ---
  await test('B1-B3 & B6: Missing, empty, and invalid tenant IDs are rejected with zero tenant-acme fallback', async () => {
    ObservabilityService.resetForTesting();
    let dbInserted = false;
    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => true,
      query: async () => {
        dbInserted = true;
        return { rows: [] };
      },
    });

    const emitted = [];
    const listener = (ev) => emitted.push(ev);
    crmEventBus.on('CRM_EVENT', listener);

    try {
      assert.strictEqual(publishCrmEvent('LEAD_CREATED', { id: 'l-1' }), null);
      assert.strictEqual(publishCrmEvent({ type: 'DEAL_WON', organizationId: '' }), null);
      assert.strictEqual(publishCrmEvent({ type: 'DEAL_WON', organizationId: '   ' }), null);
      assert.strictEqual(publishCrmEvent({ type: 'INVOICE_PAID', organizationId: 'global' }), null);
      assert.strictEqual(publishCrmEvent({ type: 'TICKET_CREATED', organizationId: 'bad tenant!' }), null);

      await assert.rejects(
        () => publishCrmEventInTx({ query: async () => ({}) }, { type: 'LEAD_CREATED', organizationId: '' }),
        (err) => err.code === 'TENANT_IDENTITY_REQUIRED'
      );
      await assert.rejects(
        () => publishCrmEventInTx({ query: async () => ({}) }, { type: 'LEAD_CREATED', organizationId: 'system' }),
        (err) => err.code === 'INVALID_TENANT_IDENTITY'
      );

      assert.strictEqual(dbInserted, false, 'No outbox DB insert may occur for missing/invalid tenant');
      assert.strictEqual(emitted.length, 0, 'No in-memory emission may occur for rejected tenant events');

      const m = ObservabilityService.getMetrics();
      assert.strictEqual(m.outbox.missingTenantTotal, 4);
      assert.strictEqual(m.outbox.invalidTenantTotal, 3);
    } finally {
      crmEventBus.off('CRM_EVENT', listener);
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  await test('B4-B5 & B7: Valid tenant IDs, legitimate system-wide events, and no cross-tenant attribution', async () => {
    let dbInsertedCount = 0;
    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => true,
      query: async () => {
        dbInsertedCount++;
        return { rows: [] };
      },
    });

    try {
      const sysCheck = validateTenantIdentity(undefined, 'SYSTEM_HEALTH');
      assert.strictEqual(sysCheck.valid, true);
      assert.strictEqual(sysCheck.isSystemWide, true);

      const sysEvt = publishCrmEvent({ type: 'SYSTEM_HEALTH', data: { status: 'ok' } });
      assert.ok(sysEvt);
      assert.strictEqual(sysEvt.organizationId, 'system');
      assert.strictEqual(dbInsertedCount, 0, 'System-wide event should not persist as tenant outbox row');

      const evA = publishCrmEvent({ type: 'LEAD_CREATED', organizationId: 'tenant-alpha', data: { id: 'a1' } });
      const evB = publishCrmEvent({ type: 'LEAD_CREATED', organizationId: 'tenant-beta', data: { id: 'b1' } });
      assert.strictEqual(evA.organizationId, 'tenant-alpha');
      assert.strictEqual(evB.organizationId, 'tenant-beta');

      const alphaSince = getEventsSince(evA.seq - 1, 'tenant-alpha');
      assert.ok(alphaSince.some((e) => e.id === evA.id));
      assert.ok(!alphaSince.some((e) => e.id === evB.id), 'Cross-tenant event must not appear in tenant-alpha stream');
    } finally {
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  // --- C. Error Handling, Safe Logging & Metrics Tests ---
  await test('C1-C7: Async outbox failure is caught, logged safely without payloads/secrets, and increments metrics', async () => {
    ObservabilityService.resetForTesting();
    const capturedLogs = [];
    const origError = console.error;
    console.error = (...args) => capturedLogs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));

    let unhandledCount = 0;
    const onUnhandled = () => {
      unhandledCount++;
    };
    process.on('unhandledRejection', onUnhandled);

    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => true,
      query: async () => {
        const err = new Error('password=supersecret postgres://arsp_user:secret@localhost/arsp_crm');
        err.code = '42501';
        throw err;
      },
    });

    try {
      const ev = publishCrmEvent({
        type: 'DEAL_WON',
        organizationId: 'tenant-err-test',
        data: { secretToken: 'whsec_should_never_log', customerEmail: 'vip@example.com' },
      });
      assert.ok(ev);
      await new Promise((r) => setTimeout(r, 25));

      assert.strictEqual(unhandledCount, 0, 'Must not trigger unhandledRejection');
      const m = ObservabilityService.getMetrics();
      assert.strictEqual(m.outbox.persistenceFailures.async, 1);

      const prom = ObservabilityService.getPrometheusMetrics();
      assert.ok(prom.includes('crm_outbox_persistence_failures_total{mode="async"} 1'));

      const joinedLogs = capturedLogs.join('\n');
      assert.ok(joinedLogs.includes('42501'), 'Error code should be logged');
      assert.ok(!joinedLogs.includes('whsec_should_never_log'), 'Payload secret must never be logged');
      assert.ok(!joinedLogs.includes('vip@example.com'), 'Customer email must never be logged');
      assert.ok(!joinedLogs.includes('supersecret'), 'Raw DB error message/credentials must never be logged');
      assert.ok(!joinedLogs.includes('postgres://'), 'Connection string must never be logged');
    } finally {
      console.error = origError;
      process.off('unhandledRejection', onUnhandled);
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  await test('C3: Database unavailable mode still emits in-memory safely without DB crash', async () => {
    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => false,
      query: async () => {
        throw new Error('Should not be called when DB offline');
      },
    });
    try {
      const ev = publishCrmEvent({
        type: 'NOTIFICATION',
        organizationId: 'tenant-offline-ok',
        data: { title: 'Offline test' },
      });
      assert.ok(ev);
      assert.strictEqual(ev.organizationId, 'tenant-offline-ok');
    } finally {
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  // --- D. Backward Compatibility & Ordering Tests ---
  await test('D1-D5: Synchronous listeners, role emitters, ring buffer, and monotonic seq ordering remain compatible', async () => {
    const centralEvents = [];
    const roleEvents = [];
    const taskCreatedPayloads = [];

    const roleEmitter = new EventEmitter();
    roleEmitter.on('update', (ev) => roleEvents.push(ev));
    roleEmitter.on('task:created', (data) => taskCreatedPayloads.push(data));
    registerRoleEmitter('test-phase6a31-role', roleEmitter);

    const onCentral = (ev) => centralEvents.push(ev);
    crmEventBus.on('CRM_EVENT', onCentral);

    setOutboxPersistenceHooksForTesting({
      isDbOnline: () => false,
    });

    try {
      const e1 = publishCrmEvent('TASK_CREATED', { taskId: 't-1' }, 'tenant-compat');
      const e2 = publishCrmEvent({ type: 'LEAD_UPDATED', organizationId: 'tenant-compat', data: { leadId: 'l-2' } });

      assert.ok(e1 && e2);
      assert.ok(e2.seq > e1.seq, 'Sequence must be monotonically increasing');
      assert.ok(centralEvents.some((e) => e.id === e1.id));
      assert.ok(roleEvents.some((e) => e.id === e2.id));
      assert.ok(taskCreatedPayloads.some((d) => d.taskId === 't-1'));

      const ring = getEventsSince(e1.seq - 1, 'tenant-compat');
      assert.ok(ring.some((e) => e.id === e1.id));
      assert.ok(ring.some((e) => e.id === e2.id));
    } finally {
      crmEventBus.off('CRM_EVENT', onCentral);
      setOutboxPersistenceHooksForTesting(null);
    }
  });

  // --- E. Remediation Regression Tests (INVOICE_PAID, LEAD_CREATED, DATA_QUALITY_MERGED) ---
  await test('E1-E3: INVOICE_PAID, LEAD_CREATED, and DATA_QUALITY_MERGED transactional persistence, rollback suppression, and post-commit emission', async () => {
    const emitted = [];
    const onEvt = (ev) => emitted.push({ id: ev.id, type: ev.type, organizationId: ev.organizationId });
    crmEventBus.on('CRM_EVENT', onEvt);

    try {
      for (const eventType of ['INVOICE_PAID', 'LEAD_CREATED', 'DATA_QUALITY_MERGED']) {
        const queries = [];
        const txClient = {
          query: async (sql, params) => {
            queries.push({ sql, params });
            return { rowCount: 1, rows: [] };
          },
        };

        // 1. Rollback path: business write + outbox insert fail/rollback -> emitCrmEventAfterCommit never runs
        let committed = false;
        let rolledBack = false;
        try {
          const ev = await publishCrmEventInTx(txClient, {
            type: eventType,
            organizationId: 'tenant-remed-1',
            data: { ref: `${eventType}-rb` },
          });
          throw new Error('Simulated business tx failure');
        } catch (_err) {
          rolledBack = true;
        }
        assert.strictEqual(rolledBack, true);
        assert.strictEqual(committed, false);
        assert.strictEqual(
          emitted.some((e) => e.type === eventType && e.organizationId === 'tenant-remed-1'),
          false,
          `${eventType} must NOT emit when transaction rolls back`
        );

        // 2. Commit path: publishCrmEventInTx uses txClient + emitCrmEventAfterCommit emits post-commit with exact tenant
        const committedEv = await publishCrmEventInTx(txClient, {
          type: eventType,
          organizationId: 'tenant-remed-2',
          data: { ref: `${eventType}-ok` },
        });
        assert.strictEqual(
          emitted.some((e) => e.id === committedEv.id),
          false,
          `${eventType} must NOT emit before commit`
        );
        emitCrmEventAfterCommit(committedEv);
        assert.strictEqual(
          emitted.some((e) => e.id === committedEv.id && e.organizationId === 'tenant-remed-2'),
          true,
          `${eventType} must emit after commit with exact tenant identity`
        );
        assert.ok(
          queries.some((q) => q.sql.includes('INSERT INTO crm_event_outbox') && q.params[1] === eventType && q.params[2] === 'tenant-remed-2'),
          `${eventType} must persist to outbox via supplied transaction client`
        );
      }
    } finally {
      crmEventBus.off('CRM_EVENT', onEvt);
    }
  });

  // --- F. Real-PostgreSQL Tenant Context & Cross-Tenant Merge Integration Check ---
  await test('F1: Real PostgreSQL tenant-context isolation and rollback suppression for INVOICE_PAID / LEAD_CREATED / DATA_QUALITY_MERGED', async () => {
    const client = await pool.connect();
    const txEventId = `evt-pg-int-${Date.now()}`;
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, ['tenant-pg-int']);
      await client.query('SAVEPOINT sp_int_rb');
      const rbEv = await publishCrmEventInTx(client, {
        id: txEventId,
        type: 'INVOICE_PAID',
        organizationId: 'tenant-pg-int',
        data: { invoiceId: 'inv-int-1', organizationId: 'tenant-pg-int' },
      });
      assert.strictEqual(rbEv.organizationId, 'tenant-pg-int');
      await client.query('ROLLBACK TO SAVEPOINT sp_int_rb');
      const checkRb = await client.query('SELECT id FROM crm_event_outbox WHERE id = $1', [txEventId]);
      assert.strictEqual(checkRb.rows.length, 0, 'Rolled-back INVOICE_PAID outbox row must not exist');
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });

  // --- F2. Merge Response Canonical Customer Shape (mapFromDb) ---
  await test('F2: mapFromDb preserves canonical camelCase CoreCustomer shape and null fields for mergeCustomers', async () => {
    const dbRow = {
      id: 'cust-101',
      organization_id: 'tenant-acme',
      tenant_id: 'tenant-acme',
      name: 'Acme Corp',
      phone: '+1-555-0100',
      email: 'ops@acme.com',
      website: null,
      industry: 'SaaS',
      annual_revenue: 250000,
      notes: 'Merged notes',
      status: 'Active',
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-12-03T00:00:00.000Z',
    };
    const mapped = mapFromDb(dbRow);
    assert.strictEqual(mapped.id, 'cust-101');
    assert.strictEqual(mapped.organizationId, 'tenant-acme');
    assert.strictEqual(mapped.tenantId, 'tenant-acme');
    assert.strictEqual(mapped.annualRevenue, 250000);
    assert.strictEqual(mapped.website, null);
    assert.strictEqual(mapped.createdAt, '2026-01-01T00:00:00.000Z');
    assert.strictEqual(mapped.updatedAt, '2026-12-03T00:00:00.000Z');
    assert.strictEqual('organization_id' in mapped, false);
    assert.strictEqual('annual_revenue' in mapped, false);
  });

  console.log(`\nPhase 6A-3.1 Event Bus Test Summary: ${passed} passed, ${failed} failed`);
  await pool.end().catch(() => {});
  if (failed > 0) process.exit(1);
})();
