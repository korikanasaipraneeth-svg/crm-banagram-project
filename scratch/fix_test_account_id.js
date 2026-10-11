const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("const testAccountId = 'cust-acme-1';", "const testAccountId = 'cust-core-1';");

fs.writeFileSync(file, content);
console.log('Fixed testAccountId');
