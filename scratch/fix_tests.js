const fs = require('fs');

function fixScript(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/await request\('GET', '([^']+)'\);/g, "await request('GET', '$1', null, authHeader('liam'));");
  fs.writeFileSync(file, content);
}

['test_cross_dashboard_sync.cjs', 'test_customer_account_system.cjs', 'test_enterprise_architecture.cjs'].forEach(f => {
  const path = 'scripts/' + f;
  if(fs.existsSync(path)) fixScript(path);
});
console.log('Fixed');
