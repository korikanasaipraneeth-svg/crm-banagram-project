const http = require('http');

function post(path, body, method = 'POST') {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost', port: 5000, path, method: method,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer demo-sales-exec-token' }
    }, (res) => {
      let data = ''; res.on('data', d => data += d);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    });
    req.write(JSON.stringify(body)); req.end();
  });
}

(async () => {
  const deal = await post('/api/v1/executive/deals/deal-core-1/stage', { stage: 'Closed Won' }, 'PATCH');
  console.log('Deal:', deal.status, deal.data);
})();
