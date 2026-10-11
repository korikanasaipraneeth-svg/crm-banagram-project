const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/executive/leads/lead-1791557817070/convert',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer demo-sales-exec-token'
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', d => data += d);
  res.on('end', () => {
    console.log(res.statusCode, data);
  });
});

req.on('error', console.error);
req.write(JSON.stringify({
  dealTitle: 'Test Deal',
  dealValue: 100000
}));
req.end();
