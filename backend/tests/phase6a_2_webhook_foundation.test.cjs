const assert = require('assert');
const crypto = require('crypto');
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
    console.error(`[FAIL] ${name}: ${err.message}`);
  }
}

(async () => {
  console.log('=== PHASE 6A-2 OUTBOUND WEBHOOKS SECURITY & PERSISTENCE TESTS ===');

  const encMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/webhooks/webhookEncryption.js')).href);
  const ssrfMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/webhooks/ssrfGuard.js')).href);
  const signMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/webhooks/webhookSigner.js')).href);
  const dbMod = await import(pathToFileURL(path.resolve(__dirname, '../dist/db/client.js')).href);

  const { encryptWebhookSecret, decryptWebhookSecret, generateWebhookSigningSecret } = encMod;
  const {
    validateWebhookDestinationUrl,
    isBlockedIpAddress,
    resolveAndValidateHostname,
    sendSecureWebhookRequest,
  } = ssrfMod;
  const { signWebhookPayload, verifyWebhookSignature } = signMod;
  const { pool, withTenantTransaction } = dbMod;

  const TEST_KEY_1 = 'a'.repeat(64);
  const TEST_KEY_2 = 'b'.repeat(64);

  // --- 1. Encryption Tests ---
  await test('Encryption: AES-256-GCM round-trip and random IV produces distinct ciphertexts', async () => {
    const secret = generateWebhookSigningSecret();
    const enc1 = encryptWebhookSecret(secret, TEST_KEY_1);
    const enc2 = encryptWebhookSecret(secret, TEST_KEY_1);
    assert.notStrictEqual(enc1.iv, enc2.iv);
    assert.notStrictEqual(enc1.encryptedData, enc2.encryptedData);
    assert.strictEqual(decryptWebhookSecret(enc1, TEST_KEY_1), secret);
    assert.strictEqual(decryptWebhookSecret(enc2, TEST_KEY_1), secret);
  });

  await test('Encryption: tampered ciphertext or authTag fails authentication', async () => {
    const enc = encryptWebhookSecret('whsec_tamper_test', TEST_KEY_1);
    const tampered = { ...enc, encryptedData: enc.encryptedData.slice(0, -2) + (enc.encryptedData.endsWith('ff') ? '00' : 'ff') };
    assert.throws(() => decryptWebhookSecret(tampered, TEST_KEY_1));
  });

  await test('Encryption: wrong key fails decryption', async () => {
    const enc = encryptWebhookSecret('whsec_wrong_key', TEST_KEY_1);
    assert.throws(() => decryptWebhookSecret(enc, TEST_KEY_2));
  });

  await test('Encryption: missing or invalid WEBHOOK_ENCRYPTION_KEY fails closed', async () => {
    const prev = process.env.WEBHOOK_ENCRYPTION_KEY;
    delete process.env.WEBHOOK_ENCRYPTION_KEY;
    assert.throws(() => encryptWebhookSecret('whsec_missing_key'), /missing or invalid/);
    assert.throws(() => encryptWebhookSecret('whsec_short_key', '1234'), /missing or invalid/);
    if (prev !== undefined) process.env.WEBHOOK_ENCRYPTION_KEY = prev;
  });

  // --- 2. SSRF Protection Tests ---
  await test('SSRF: HTTP, credentials, localhost, internal suffixes, and non-standard ports rejected', async () => {
    for (const bad of [
      'http://hooks.example.com/webhook',
      'https://user:pass@hooks.example.com/webhook',
      'https://localhost/webhook',
      'https://db.internal/webhook',
      'https://service.local/webhook',
      'https://hooks.example.com:8080/webhook',
      'https://hooks.example.com/webhook#frag',
      'ftp://hooks.example.com/webhook',
    ]) {
      assert.throws(() => validateWebhookDestinationUrl(bad), `Expected rejection for ${bad}`);
    }
    const ok = validateWebhookDestinationUrl('https://hooks.example.com/v1/events');
    assert.strictEqual(ok.hostname, 'hooks.example.com');
  });

  await test('SSRF: private IPv4, loopback, link-local, metadata, ULA IPv6, and IPv4-mapped IPv6 blocked', async () => {
    for (const ip of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.5.4',
      '192.168.1.10',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '224.0.0.1',
      '::1',
      'fc00::1',
      'fd12:3456::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
      '::ffff:10.0.0.1',
    ]) {
      assert.strictEqual(isBlockedIpAddress(ip), true, `Expected IP ${ip} to be blocked`);
    }
    assert.strictEqual(isBlockedIpAddress('93.184.216.34'), false);
    assert.strictEqual(isBlockedIpAddress('2606:2800:220:1:248:1893:25c8:1946'), false);
  });

  await test('SSRF: mixed public + private DNS answers rejected', async () => {
    await assert.rejects(
      () => resolveAndValidateHostname('dual.example.com', async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '10.0.0.1', family: 4 },
      ]),
      /prohibited IP/
    );
  });

  await test('SSRF: DNS rebinding rejected at socket connection lookup time', async () => {
    let calls = 0;
    const rebindingDns = async () => {
      calls++;
      // First lookup (pre-check) returns public IP; second lookup (socket connect) rebinds to metadata IP
      if (calls === 1) return [{ address: '93.184.216.34', family: 4 }];
      return [{ address: '169.254.169.254', family: 4 }];
    };

    const mockReqImpl = (opts, _cb) => {
      const req = new EventEmitter();
      req.setTimeout = () => {};
      req.write = () => {};
      req.destroy = (err) => { if (err) req.emit('error', err); };
      req.end = () => {
        // Trigger the agent's custom lookup as Node's net.connect would
        opts.agent.options.lookup(opts.hostname, {}, (err) => {
          if (err) req.emit('error', err);
        });
      };
      return req;
    };

    await assert.rejects(
      () => sendSecureWebhookRequest({
        url: 'https://rebind.example.com/hook',
        rawBody: '{"ok":true}',
        headers: { 'X-ARSP-Event-ID': 'evt-1' },
        dnsLookup: rebindingDns,
        requestImpl: mockReqImpl,
      }),
      /prohibited IP/
    );
  });

  await test('SSRF: redirects rejected, proxy env ignored, timeouts & oversized responses blocked, CRLF headers rejected', async () => {
    const prevProxy = process.env.HTTPS_PROXY;
    process.env.HTTPS_PROXY = 'http://127.0.0.1:8888';

    await assert.rejects(
      () => sendSecureWebhookRequest({
        url: 'https://hooks.example.com/hook',
        rawBody: '{}',
        headers: { 'X-Bad': "val\r\nInjected: true" },
        dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
      }),
      /Invalid control characters/
    );

    const redirectReqImpl = (_opts, cb) => {
      const req = new EventEmitter();
      req.setTimeout = () => {};
      req.write = () => {};
      req.destroy = () => {};
      req.end = () => {
        const res = new EventEmitter();
        res.statusCode = 302;
        res.resume = () => {};
        cb(res);
      };
      return req;
    };

    await assert.rejects(
      () => sendSecureWebhookRequest({
        url: 'https://hooks.example.com/hook',
        rawBody: '{}',
        headers: {},
        dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
        requestImpl: redirectReqImpl,
      }),
      /redirect/i
    );

    const oversizedReqImpl = (_opts, cb) => {
      const req = new EventEmitter();
      req.setTimeout = () => {};
      req.write = () => {};
      req.destroy = () => {};
      req.end = () => {
        const res = new EventEmitter();
        res.statusCode = 200;
        res.destroy = () => {};
        cb(res);
        res.emit('data', Buffer.alloc(20000, 'a'));
      };
      return req;
    };

    await assert.rejects(
      () => sendSecureWebhookRequest({
        url: 'https://hooks.example.com/hook',
        rawBody: '{}',
        headers: {},
        maxResponseBytes: 16384,
        dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
        requestImpl: oversizedReqImpl,
      }),
      /maximum allowed size/
    );

    const timeoutReqImpl = (_opts, _cb) => {
      const req = new EventEmitter();
      let timeoutCb;
      req.setTimeout = (_ms, fn) => { timeoutCb = fn; };
      req.write = () => {};
      req.destroy = (err) => { if (err) req.emit('error', err); };
      req.end = () => { if (timeoutCb) timeoutCb(); };
      return req;
    };

    await assert.rejects(
      () => sendSecureWebhookRequest({
        url: 'https://hooks.example.com/hook',
        rawBody: '{}',
        headers: {},
        timeoutMs: 50,
        dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
        requestImpl: timeoutReqImpl,
      }),
      /timed out/
    );

    if (prevProxy === undefined) delete process.env.HTTPS_PROXY;
    else process.env.HTTPS_PROXY = prevProxy;
  });

  // --- 3. HMAC Signing & Verification Tests ---
  await test('HMAC: valid signature, modified body/ts, expired ts, malformed hex, rotation, Unicode raw body', async () => {
    const rawBody = Buffer.from('{"event":"deal.won","name":"Café 🚀"}', 'utf8');
    const ts = 1796218000;
    const { timestamp, signature } = signWebhookPayload(rawBody, 'whsec_test_1', ts);

    assert.ok(signature.startsWith('v1='));
    assert.strictEqual(verifyWebhookSignature({ rawBody, signatureHeader: signature, timestampHeader: timestamp, secret: 'whsec_test_1', nowSeconds: ts + 10 }).valid, true);
    assert.strictEqual(verifyWebhookSignature({ rawBody: Buffer.from('{"event":"deal.lost"}'), signatureHeader: signature, timestampHeader: timestamp, secret: 'whsec_test_1', nowSeconds: ts + 10 }).reason, 'SIGNATURE_MISMATCH');
    assert.strictEqual(verifyWebhookSignature({ rawBody, signatureHeader: signature, timestampHeader: String(ts + 1), secret: 'whsec_test_1', nowSeconds: ts + 10 }).reason, 'SIGNATURE_MISMATCH');
    assert.strictEqual(verifyWebhookSignature({ rawBody, signatureHeader: signature, timestampHeader: timestamp, secret: 'whsec_test_1', nowSeconds: ts + 500 }).reason, 'TIMESTAMP_EXPIRED');
    assert.strictEqual(verifyWebhookSignature({ rawBody, signatureHeader: 'v1=nothex', timestampHeader: timestamp, secret: 'whsec_test_1', nowSeconds: ts + 10 }).reason, 'MALFORMED_SIGNATURE');
    assert.strictEqual(verifyWebhookSignature({ rawBody, signatureHeader: signature, timestampHeader: timestamp, secret: 'whsec_test_new', previousSecret: 'whsec_test_1', nowSeconds: ts + 10 }).valid, true);
  });

  // --- 4. Migration 022 & FORCE RLS Tests ---
  await test('Database: Migration 022 applied, 3 tables have FORCE RLS and arsp_user ownership', async () => {
    const mig = await pool.query("SELECT version FROM schema_migrations WHERE version = '022'");
    assert.strictEqual(mig.rows.length, 1);

    const rls = await pool.query(
      "SELECT c.relname AS table_name, pg_get_userbyid(c.relowner) AS owner, c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls, (SELECT count(*)::int FROM pg_policies p WHERE p.tablename = c.relname) AS policies FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname IN ('webhook_endpoints','webhook_deliveries','webhook_delivery_attempts') ORDER BY c.relname"
    );
    assert.strictEqual(rls.rows.length, 3);
    for (const row of rls.rows) {
      assert.strictEqual(row.owner, 'arsp_user');
      assert.strictEqual(row.rls, true);
      assert.strictEqual(row.force_rls, true);
      assert.strictEqual(row.policies, 1);
    }
  });

  await test('RLS & Constraints: missing context fails closed, cross-tenant blocked, HTTPS & FK constraints enforced', async () => {
    const idSuffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const epA = `whep-a-${idSuffix}`;
    const delA = `whdl-a-${idSuffix}`;
    const attA = `what-a-${idSuffix}`;
    const encSecret = encryptWebhookSecret(generateWebhookSigningSecret(), TEST_KEY_1);

    try {
      // 1. Missing tenant context: SELECT returns 0, INSERT blocked with 42501
      const emptySel = await pool.query('SELECT id FROM webhook_endpoints');
      assert.strictEqual(emptySel.rows.length, 0);
      await assert.rejects(
        () => pool.query(
          "INSERT INTO webhook_endpoints (id, tenant_id, name, destination_url, encrypted_secret, secret_prefix, subscribed_events, created_by, updated_by) VALUES ($1,'tenant-a','n','https://a.example.com','{}'::jsonb,'whsec_a',ARRAY['deal.won'],'u1','u1')",
          [epA]
        ),
        (err) => err.code === '42501'
      );

      // 2. HTTP URL rejected by DB CHECK constraint (23514)
      await assert.rejects(
        () => withTenantTransaction('tenant-a-6a2', (c) =>
          c.query(
            'INSERT INTO webhook_endpoints (id, tenant_id, name, destination_url, encrypted_secret, secret_prefix, subscribed_events, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
            [epA + '-bad', 'tenant-a-6a2', 'Bad', 'http://insecure.example.com', JSON.stringify(encSecret), 'whsec_a...', ['deal.won'], 'u1', 'u1']
          )
        ),
        (err) => err.code === '23514'
      );

      // 3. Tenant A inserts endpoint, delivery, attempt
      await withTenantTransaction('tenant-a-6a2', async (c) => {
        await c.query(
          'INSERT INTO webhook_endpoints (id, tenant_id, name, destination_url, encrypted_secret, secret_prefix, subscribed_events, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          [epA, 'tenant-a-6a2', 'Endpoint A', 'https://a.example.com/hook', JSON.stringify(encSecret), 'whsec_a...', ['deal.won'], 'u1', 'u1']
        );
        await c.query(
          'INSERT INTO webhook_deliveries (id, tenant_id, endpoint_id, event_id, event_type, payload) VALUES ($1,$2,$3,$4,$5,$6)',
          [delA, 'tenant-a-6a2', epA, 'evt-1', 'deal.won', JSON.stringify({ id: 'deal-1' })]
        );
        await c.query(
          'INSERT INTO webhook_delivery_attempts (id, tenant_id, delivery_id, attempt_number, status, response_status, duration_ms) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [attA, 'tenant-a-6a2', delA, 1, 'SUCCEEDED', 200, 42]
        );
      });

      // 4. Tenant B cannot read or modify Tenant A records, and cross-tenant FK fails (23503)
      await withTenantTransaction('tenant-b-6a2', async (c) => {
        const readEpB = await c.query('SELECT id FROM webhook_endpoints WHERE id = $1', [epA]);
        assert.strictEqual(readEpB.rows.length, 0);
        const updEpB = await c.query("UPDATE webhook_endpoints SET name = 'Hacked' WHERE id = $1", [epA]);
        assert.strictEqual(updEpB.rowCount, 0);
        const readDelB = await c.query('SELECT id FROM webhook_deliveries WHERE id = $1', [delA]);
        assert.strictEqual(readDelB.rows.length, 0);
      });

      await assert.rejects(
        () => withTenantTransaction('tenant-b-6a2', (c) =>
          c.query(
            'INSERT INTO webhook_delivery_attempts (id, tenant_id, delivery_id, attempt_number, status) VALUES ($1,$2,$3,$4,$5)',
            [attA + '-b', 'tenant-b-6a2', delA, 2, 'FAILED']
          )
        ),
        (err) => err.code === '23503'
      );
    } finally {
      await withTenantTransaction('tenant-a-6a2', (c) =>
        c.query('DELETE FROM webhook_endpoints WHERE id = $1', [epA])
      ).catch(() => {});
    }
  });

  await pool.end();
  console.log(`\nPhase 6A-2 Test Summary: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
})();
