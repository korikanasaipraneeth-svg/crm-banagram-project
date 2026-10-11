import http from 'http';
process.env.NODE_ENV = 'test';
import { app } from './dist/index.js';
import { generateToken } from './dist/auth/crypto.js';

const PORT = 5098;

const server = app.listen(PORT, async () => {
  console.log(`\n==================================================`);
  console.log(`🚀 ARSP CRM — SALES MANAGER ALL ENDPOINTS TEST SUITE`);
  console.log(`==================================================\n`);

  let testPassed = 0;
  let testFailed = 0;

  function logPass(name, detail = '') {
    console.log(`✅ [PASS] ${name} ${detail ? '— ' + detail : ''}`);
    testPassed++;
  }

  function logFail(name, detail = '') {
    console.error(`❌ [FAIL] ${name} ${detail ? '— ' + detail : ''}`);
    testFailed++;
  }

  const token = generateToken({ sub: 'user-sales-mgr', role: 'Sales Manager', tenantId: 'tenant-acme', department: 'Enterprise Sales' });

  function makeRequest(path, options = {}) {
    return new Promise((resolve, reject) => {
      const reqOpts = {
        hostname: 'localhost',
        port: PORT,
        path,
        method: options.method || 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-tenant-id': 'tenant-acme',
          'x-department-name': 'Enterprise Sales',
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      };

      const req = http.request(reqOpts, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch (_) {
            parsed = data;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      });

      req.on('error', (err) => reject(err));
      if (options.body) {
        req.write(typeof options.body === 'object' ? JSON.stringify(options.body) : options.body);
      }
      req.end();
    });
  }

  const routesToTest = [
    { name: '1. Overview Endpoint', path: '/api/v1/sales/overview' },
    { name: '2. Dashboard Endpoint', path: '/api/v1/sales/dashboard' },
    { name: '3. Leads Endpoint', path: '/api/v1/sales/leads' },
    { name: '4. Opportunities Endpoint', path: '/api/v1/sales/opportunities' },
    { name: '5. Deals Endpoint', path: '/api/v1/sales/deals' },
    { name: '6. Customers Endpoint', path: '/api/v1/sales/customers' },
    { name: '7. Customer 360 Endpoint', path: '/api/v1/sales/customers/cust-apex/360' },
    { name: '8. Teams Endpoint', path: '/api/v1/sales/teams' },
    { name: '9. Targets Endpoint', path: '/api/v1/sales/targets' },
    { name: '10. Pipeline Endpoint', path: '/api/v1/sales/pipeline' },
    { name: '11. Performance Endpoint', path: '/api/v1/sales/performance' },
    { name: '12. Approvals Endpoint', path: '/api/v1/sales/approvals' },
    { name: '13. Quotations Endpoint', path: '/api/v1/sales/quotations' },
    { name: '14. Followups Endpoint', path: '/api/v1/sales/followups' },
    { name: '15. Reports Endpoint', path: '/api/v1/sales/reports?period=30d' },
    { name: '16. Forecasting Endpoint', path: '/api/v1/sales/forecasting' },
    { name: '17. Escalations Endpoint', path: '/api/v1/sales/escalations' },
    { name: '18. Notifications Endpoint', path: '/api/v1/sales/notifications' },
    { name: '19. AI Insights Endpoint', path: '/api/v1/sales/ai-insights' },
    { name: '20. Permissions Matrix Endpoint', path: '/api/v1/sales/permissions' },
    { name: '21. Activities Stream Endpoint', path: '/api/v1/sales/activities' },
    { name: '22. Audit Trail Endpoint', path: '/api/v1/sales/audit' },
  ];

  try {
    for (const route of routesToTest) {
      const res = await makeRequest(route.path);
      if (res.status === 200 && (res.body.success === true || Array.isArray(res.body.data) || res.body.data)) {
        logPass(route.name, `HTTP 200 OK — Data returned cleanly`);
      } else {
        logFail(route.name, `HTTP ${res.status} — Response: ${JSON.stringify(res.body)}`);
      }
    }
  } catch (err) {
    console.error('Test suite error:', err);
    testFailed++;
  } finally {
    console.log(`\n==================================================`);
    console.log(`📊 FINAL SALES MANAGER TEST RESULTS: ${testPassed} PASSED, ${testFailed} FAILED`);
    console.log(`==================================================\n`);
    server.close(() => {
      process.exit(testFailed > 0 ? 1 : 0);
    });
  }
});
