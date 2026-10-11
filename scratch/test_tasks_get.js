const http = require('http');

function get(path, token) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost', port: 5000, path, method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    }, (res) => {
      let data = ''; res.on('data', d => data += d);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    });
    req.end();
  });
}

(async () => {
  const t = await get('/api/v1/executive/tasks', 'demo-sales-exec-token');
  console.log('Tasks:', t.status, t.data);
})();
