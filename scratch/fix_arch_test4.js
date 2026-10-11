const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("salesManager: { email: 'sales.manager@acme.com'", "salesManager: { email: 'sales.mgr@acme.com'");
content = content.replace("orgAdmin: { email: 'org.admin@acme.com'", "orgAdmin: { email: 'arthur.p@acme.com'");

fs.writeFileSync(file, content);
console.log('Fixed auth credentials in arch test');
