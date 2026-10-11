const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/executive/leads',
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
  company: 'Quantum Dynamics Ltd',
  firstName: 'Elena',
  lastName: 'Rostova',
  email: 'elena@quantum.io',
  phone: '+1 555 889 0012',
  source: 'Inbound',
  estimatedValue: 125000
}));
req.end();
