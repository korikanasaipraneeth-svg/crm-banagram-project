const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

// I will just add a debug log inside authHeader
content = content.replace("return { 'Authorization': `Bearer ${TOKENS[userKey]}` };", "console.log('Token for', userKey, 'is', TOKENS[userKey] ? 'present' : 'missing'); return { 'Authorization': `Bearer ${TOKENS[userKey]}` };");

fs.writeFileSync(file, content);
