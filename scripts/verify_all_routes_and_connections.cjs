const http = require('http');

const BASE_URL = 'http://localhost:5000';

const demoHeaders = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-token-executive-liam',
  'x-tenant-id': 'tenant-acme',
  'x-admin-role': 'Platform Admin'
};

const adminHeaders = {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer demo-platform-token',
  'x-tenant-id': 'tenant-acme',
  'x-admin-role': 'Platform Admin'
};

const endpointsToTest = [
  // Health & Core System
  { path: '/health', method: 'GET', headers: demoHeaders },
  { path: '/api/health', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/observability/metrics', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/core/sync-status', method: 'GET', headers: demoHeaders },

  // Auth
  { path: '/api/v1/auth/me', method: 'GET', headers: demoHeaders },

  // Core CRM Entities
  { path: '/api/v1/leads', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/deals', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/products', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/orders', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/invoices', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/tickets', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/activities', method: 'GET', headers: demoHeaders },

  // Platform Admin
  { path: '/api/v1/platform-admin/dashboard/overview', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/platform-admin/organizations', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/platform-admin/users', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/platform-admin/security', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/platform-admin/audit', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/platform-admin/configuration', method: 'GET', headers: adminHeaders },

  // Organization Admin
  { path: '/api/v1/organization-admin/dashboard', method: 'GET', headers: adminHeaders },
  { path: '/api/v1/organization-admin/users', method: 'GET', headers: adminHeaders },

  // Department Management
  { path: '/api/v1/department/dashboard', method: 'GET', headers: adminHeaders },

  // Regional Management
  { path: '/api/v1/regional/dashboard', method: 'GET', headers: adminHeaders },

  // Sales Management
  { path: '/api/v1/sales/dashboard', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/sales/pipeline', method: 'GET', headers: demoHeaders },

  // Team Lead
  { path: '/api/v1/team/dashboard', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/team/members', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/team/tasks', method: 'GET', headers: demoHeaders },

  // Executive
  { path: '/api/v1/executive/dashboard', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/executive/my-leads', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/executive/my-deals', method: 'GET', headers: demoHeaders },

  // Customer Account
  { path: '/api/v1/customer-account/dashboard', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/customer-account/profile', method: 'GET', headers: demoHeaders },

  // Security & AI
  { path: '/api/v1/security/masking-demo', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/ai/audit-logs', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/ai/rag/search?q=enterprise', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/approvals', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/data-quality/health', method: 'GET', headers: demoHeaders },
  { path: '/api/v1/data-quality/duplicates', method: 'GET', headers: demoHeaders },
];

function makeRequest(endpoint) {
  return new Promise((resolve) => {
    const url = new URL(endpoint.path, BASE_URL);
    const options = {
      method: endpoint.method,
      headers: endpoint.headers || {},
    };

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let isJson = false;
        let parsed = null;
        try {
          parsed = JSON.parse(data);
          isJson = true;
        } catch (e) {}

        resolve({
          path: endpoint.path,
          status: res.statusCode,
          isJson,
          success: res.statusCode >= 200 && res.statusCode < 300 && (isJson ? parsed.success !== false : true),
          dataSnippet: isJson ? JSON.stringify(parsed).substring(0, 100) : data.substring(0, 100),
        });
      });
    });

    req.on('error', (err) => {
      resolve({
        path: endpoint.path,
        status: 'ERROR',
        isJson: false,
        success: false,
        dataSnippet: err.message,
      });
    });

    if (endpoint.body) {
      req.write(JSON.stringify(endpoint.body));
    }

    req.end();
  });
}

async function runAudit() {
  console.log('================================================================');
  console.log('🚀 Executing Full Route & Connection Verification Audit');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  for (const ep of endpointsToTest) {
    const result = await makeRequest(ep);
    const mark = result.success ? '✅ PASSED' : '❌ FAILED';
    if (result.success) passed++;
    else failed++;

    console.log(`${mark} [${result.status}] ${ep.method} ${ep.path}`);
    if (!result.success) {
      console.log(`   --> Response: ${result.dataSnippet}`);
    }
  }

  console.log('\n================================================================');
  console.log(`📊 Audit Summary: ${passed} / ${endpointsToTest.length} Routes Passed (${failed} Failed)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAudit();
