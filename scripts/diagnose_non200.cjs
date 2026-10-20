process.env.NODE_ENV = 'test';
const fs = require('fs');
const path = require('path');

// Ensure env loaded from backend/.env
if (!process.env.DATABASE_URL) {
  try {
    const envContent = fs.readFileSync(path.join(__dirname, '../backend/.env'), 'utf-8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const idx = trimmed.indexOf('=');
        const k = trimmed.substring(0, idx).trim();
        const v = trimmed.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    }
  } catch (e) {}
}

const { generateToken } = require('../backend/dist/auth/crypto.js');
const { pool } = require('../backend/dist/db/client.js');

async function main() {
  const auditResults = JSON.parse(fs.readFileSync('./scripts/route_status_audit_results.json', 'utf8'));
  const non200 = auditResults.results.endpointAudit.filter(e => e.status < 200 || e.status >= 300);

  console.log(`Diagnosing ${non200.length} non-200 endpoints...`);

  // Authoritative JWT token
  const token = generateToken({
    sub: 'u-1',
    userId: 'u-1',
    id: 'u-1',
    email: 'diana.vance@arsp.internal',
    name: 'Diana Vance',
    role: 'Platform Admin',
    tenantId: 'tenant-acme',
    organizationId: 'tenant-acme',
    nonce: Date.now().toString()
  });

  const BASE_URL = 'http://localhost:5000';
  const detailed = [];

  for (const item of non200) {
    const url = `${BASE_URL}${item.resolved}`;
    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'X-Tenant-ID': 'tenant-acme',
      'Authorization': `Bearer ${token}`
    };

    let body = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(item.method)) {
      body = JSON.stringify({
        name: 'Audit Probe Entity',
        title: 'Audit Probe Entity',
        description: 'Audit Probe Test Description',
        organizationId: 'tenant-acme',
        tenantId: 'tenant-acme',
        status: 'active',
        email: `probe-${Date.now()}@example.com`,
        query: 'test audit query',
        type: 'standard',
        amount: 5000,
        value: 5000,
        stage: 'Qualified',
        password: 'Password123!',
        company: 'Acme Test Corp',
        role: 'Sales Executive'
      });
    }

    try {
      const res = await fetch(url, {
        method: item.method,
        headers,
        body
      });
      const text = await res.text();
      let parsed = text;
      try { parsed = JSON.parse(text); } catch (e) {}

      detailed.push({
        method: item.method,
        path: item.path,
        resolved: item.resolved,
        originalStatus: item.status,
        newStatus: res.status,
        response: parsed
      });
    } catch (err) {
      detailed.push({
        method: item.method,
        path: item.path,
        resolved: item.resolved,
        originalStatus: item.status,
        newStatus: 'FETCH_ERROR',
        error: err.message
      });
    }
  }

  fs.writeFileSync('./scripts/diagnose_details.json', JSON.stringify(detailed, null, 2));
  console.log('Saved detailed diagnostics to scripts/diagnose_details.json');

  // Summary by newStatus
  const counts = {};
  detailed.forEach(d => {
    counts[d.newStatus] = (counts[d.newStatus] || 0) + 1;
  });
  console.log('Diagnostic re-probe counts:', counts);
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
