const http = require('http');

const endpoints = [
  '/api/v1/department/overview',
  '/api/v1/department/employees',
  '/api/v1/department/hierarchy',
  '/api/v1/department/assignments',
  '/api/v1/department/leads-sales',
  '/api/v1/department/customers',
  '/api/v1/department/commerce',
  '/api/v1/department/performance',
  '/api/v1/department/tickets',
  '/api/v1/department/reports',
  '/api/v1/department/finance',
  '/api/v1/department/documents',
  '/api/v1/department/audit',
];

async function checkEndpoint(path) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'GET',
      headers: {
        'Authorization': 'Bearer demo-switched-token',
        'x-tenant-id': 'tenant-acme',
        'x-department-name': 'Enterprise Sales & Revenue',
        'x-user-role': 'Department Head',
      },
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({ path, status: res.statusCode, body });
      });
    });
    req.on('error', (err) => resolve({ path, status: 500, error: err.message }));
    req.end();
  });
}

async function run() {
  console.log('Testing Department API endpoints with demo-switched-token...\n');
  let pass = 0, fail = 0;
  for (const ep of endpoints) {
    const res = await checkEndpoint(ep);
    if (res.status === 200) {
      console.log(`[PASS 200] ${ep}`);
      pass++;
    } else {
      console.error(`[FAIL ${res.status}] ${ep}: ${res.body || res.error}`);
      fail++;
    }
  }
  console.log(`\nResults: ${pass} passed, ${fail} failed.`);
  process.exit(fail > 0 ? 1 : 0);
}

run();
