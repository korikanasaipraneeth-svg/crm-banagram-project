const http = require('http');

const DEMO_TOKEN = 'demo-sales-exec-token';

function request(method, path) {
  return new Promise((resolve, reject) => {
    const reqOptions = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Authorization': \`Bearer \${DEMO_TOKEN}\`,
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-acme',
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  const res = await request('GET', '/api/v1/customer-account/accounts/cust-core-1/orders');
  console.log('API RESPONSE:', JSON.stringify(res, null, 2));
})();
