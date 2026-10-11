const http = require('http');

function post(path, body) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost', port: 5000, path, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer demo-sales-exec-token' }
    }, (res) => {
      let data = ''; res.on('data', d => data += d);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    });
    req.write(JSON.stringify(body)); req.end();
  });
}

(async () => {
  const lead = await post('/api/v1/executive/leads', { company: 'C1', name: 'N1' });
  const leadData = JSON.parse(lead.data);
  const leadId = leadData.data.id;
  const convert = await post('/api/v1/executive/leads/' + leadId + '/convert', { dealTitle: 'D1', dealValue: 100 });
  console.log('Convert:', convert.status, convert.data);
  const task = await post('/api/v1/team/tasks', { title: 'T1', assigneeId: 'u-liam' });
  console.log('Task:', task.status, task.data);
})();
