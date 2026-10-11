import http from 'http';
process.env.NODE_ENV = 'test';
import { app } from './dist/index.js';

const server = app.listen(5099, async () => {
  console.log('Test server running on port 5099');

  const headers = {
    'Authorization': 'Bearer offline-demo-token',
    'x-tenant-id': 'tenant-acme',
    'x-admin-role': 'Organization Admin',
    'x-user-role': 'Platform Admin',
  };

  const testEndpoints = [
    // Health & Observability
    { path: '/health', method: 'GET' },
    { path: '/api/health', method: 'GET' },
    { path: '/api/v1/observability/metrics', method: 'GET' },

    // Auth
    { path: '/api/v1/auth/me', method: 'GET' },
    
    // Platform Admin
    { path: '/api/v1/platform-admin/dashboard/overview', method: 'GET' },
    { path: '/api/v1/platform-admin/organizations', method: 'GET' },
    { path: '/api/v1/platform-admin/users', method: 'GET' },
    { path: '/api/v1/platform-admin/security', method: 'GET' },
    { path: '/api/v1/platform-admin/audit', method: 'GET' },
    { path: '/api/v1/platform-admin/configuration', method: 'GET' },
    { path: '/api/v1/platform-admin/monitoring', method: 'GET' },
    { path: '/api/v1/platform-admin/crm', method: 'GET' },
    { path: '/api/v1/platform-admin/application-functionality', method: 'GET' },
    { path: '/api/v1/platform-admin/application-creator', method: 'GET' },
    { path: '/api/v1/platform-admin/tickets', method: 'GET' },
    { path: '/api/v1/platform-admin/permissions', method: 'GET' },
    { path: '/api/v1/platform-admin/backend/health', method: 'GET' },
    { path: '/api/v1/platform-admin/ai/status', method: 'GET' },

    // Org Admin
    { path: '/api/v1/organization-admin/dashboard/overview', method: 'GET' },
    { path: '/api/v1/organization-admin/profile', method: 'GET' },
    { path: '/api/v1/organization-admin/users', method: 'GET' },
    { path: '/api/v1/organization-admin/departments', method: 'GET' },
    { path: '/api/v1/organization-admin/roles', method: 'GET' },
    { path: '/api/v1/organization-admin/crm-config', method: 'GET' },
    { path: '/api/v1/organization-admin/sales-analytics', method: 'GET' },
    { path: '/api/v1/organization-admin/security', method: 'GET' },
    { path: '/api/v1/organization-admin/audit', method: 'GET' },
    { path: '/api/v1/organization-admin/integrations', method: 'GET' },
    { path: '/api/v1/organization-admin/workflows', method: 'GET' },
    { path: '/api/v1/organization-admin/governance', method: 'GET' },
    { path: '/api/v1/organization-admin/support', method: 'GET' },
    { path: '/api/v1/organization-admin/workforce', method: 'GET' },
    { path: '/api/v1/organization-admin/customers', method: 'GET' },
    { path: '/api/v1/organization-admin/leads-sales', method: 'GET' },
    { path: '/api/v1/organization-admin/tasks', method: 'GET' },
    { path: '/api/v1/organization-admin/products', method: 'GET' },
    { path: '/api/v1/organization-admin/orders', method: 'GET' },
    { path: '/api/v1/organization-admin/finance', method: 'GET' },
    { path: '/api/v1/organization-admin/profit-commission', method: 'GET' },
    { path: '/api/v1/organization-admin/reports', method: 'GET' },
    { path: '/api/v1/organization-admin/realtime', method: 'GET' },
    { path: '/api/v1/organization-admin/documents', method: 'GET' },

    // Department
    { path: '/api/v1/department/dashboard', method: 'GET' },
    { path: '/api/v1/department/workforce', method: 'GET' },
    { path: '/api/v1/department/resource-allocation', method: 'GET' },
    { path: '/api/v1/department/sla-performance', method: 'GET' },
    { path: '/api/v1/department/tasks', method: 'GET' },
    { path: '/api/v1/department/approvals', method: 'GET' },
    { path: '/api/v1/department/budget', method: 'GET' },
    { path: '/api/v1/department/operations', method: 'GET' },

    // Regional
    { path: '/api/v1/regional/overview', method: 'GET' },
    { path: '/api/v1/regional/sales-customers', method: 'GET' },
    { path: '/api/v1/regional/branches', method: 'GET' },
    { path: '/api/v1/regional/territories', method: 'GET' },
    { path: '/api/v1/regional/targets', method: 'GET' },
    { path: '/api/v1/regional/teams-performance', method: 'GET' },
    { path: '/api/v1/regional/workforce', method: 'GET' },
    { path: '/api/v1/regional/tickets', method: 'GET' },
    { path: '/api/v1/regional/approvals', method: 'GET' },
    { path: '/api/v1/regional/operations', method: 'GET' },

    // Sales
    { path: '/api/v1/sales/overview', method: 'GET' },
    { path: '/api/v1/sales/leads', method: 'GET' },
    { path: '/api/v1/sales/opportunities', method: 'GET' },
    { path: '/api/v1/sales/deals', method: 'GET' },
    { path: '/api/v1/deals/deal-001/ai-rescue', method: 'POST' },
    { path: '/api/v1/sales/customers', method: 'GET' },
    { path: '/api/v1/sales/teams', method: 'GET' },
    { path: '/api/v1/sales/targets', method: 'GET' },
    { path: '/api/v1/sales/pipeline', method: 'GET' },
    { path: '/api/v1/sales/performance', method: 'GET' },

    // Team
    { path: '/api/v1/team/overview', method: 'GET' },
    { path: '/api/v1/team/tasks', method: 'GET' },
    { path: '/api/v1/team/leads-opportunities', method: 'GET' },
    { path: '/api/v1/team/customers-followups', method: 'GET' },
    { path: '/api/v1/team/performance-targets', method: 'GET' },

    // Executive
    { path: '/api/v1/executive/overview', method: 'GET' },
    { path: '/api/v1/executive/leads', method: 'GET' },
    { path: '/api/v1/executive/deals', method: 'GET' },
    { path: '/api/v1/executive/customers', method: 'GET' },
    { path: '/api/v1/executive/tasks', method: 'GET' },

    // Customer Account
    { path: '/api/v1/customer-account/profile', method: 'GET' },
    { path: '/api/v1/customer-account/dashboard', method: 'GET' },

    // Direct endpoints called in crmStorage.ts
    { path: '/api/v1/leads', method: 'GET' },
    { path: '/api/v1/deals', method: 'GET' },
    { path: '/api/v1/products', method: 'GET' },
    { path: '/api/v1/orders', method: 'GET' },
    { path: '/api/v1/invoices', method: 'GET' },
    { path: '/api/v1/tickets', method: 'GET' },
    { path: '/api/v1/activities', method: 'GET' },
  ];

  let errorsCount = 0;

  for (const ep of testEndpoints) {
    await new Promise((resolve) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: 5099,
          path: ep.path,
          method: ep.method,
          headers,
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            if (res.statusCode >= 400) {
              console.error(`❌ [${res.statusCode}] ${ep.method} ${ep.path} -> ${body.slice(0, 150)}`);
              errorsCount++;
            } else {
              console.log(`✅ [${res.statusCode}] ${ep.method} ${ep.path}`);
            }
            resolve();
          });
        }
      );
      req.on('error', (err) => {
        console.error(`💥 ERROR calling ${ep.path}: ${err.message}`);
        errorsCount++;
        resolve();
      });
      req.end();
    });
  }

  console.log(`\n=== VERIFICATION FINISHED: ${errorsCount} ERRORS FOUND ===`);
  server.close();
  process.exit(0);
});
