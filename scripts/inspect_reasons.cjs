const fs = require('fs');

async function inspectNon200() {
  const enhanced = JSON.parse(fs.readFileSync('./scripts/enhanced_status_audit_results.json'));
  const non200 = enhanced.results.non200Endpoints;

  const jwt = require('../backend/dist/auth/crypto.js');
  const token = jwt.generateToken({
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
  const out = [];

  for (const item of non200) {
    const url = `${BASE_URL}${item.resolved}`;
    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'X-Tenant-ID': 'tenant-acme',
      'Authorization': `Bearer ${token}`
    };

    try {
      const res = await fetch(url, {
        method: item.method,
        headers,
        body: ['POST', 'PUT', 'PATCH'].includes(item.method) ? JSON.stringify({
          name: 'Audit Entity',
          title: 'Audit Entity',
          status: 'Active',
          email: 'diana.vance@arsp.internal',
          password: 'Password123!',
          currentPassword: 'Password123!',
          newPassword: 'Password123!@#',
          token: 'mock-token',
          recipient: '+15551234567',
          channel: 'whatsapp'
        }) : undefined
      });

      const text = await res.text();
      let parsed = text;
      try { parsed = JSON.parse(text); } catch (e) {}

      out.push({
        method: item.method,
        path: item.path,
        resolved: item.resolved,
        status: res.status,
        body: parsed
      });
    } catch (e) {
      out.push({
        method: item.method,
        path: item.path,
        status: 'FETCH_ERROR',
        error: e.message
      });
    }
  }

  fs.writeFileSync('./scripts/non200_reasons.json', JSON.stringify(out, null, 2));
  console.log('Saved 66 non-200 reasons to scripts/non200_reasons.json');
}

inspectNon200().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
