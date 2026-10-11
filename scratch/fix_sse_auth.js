const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("headers: { 'Accept': 'text/event-stream' },", "headers: { 'Accept': 'text/event-stream', ...authHeader('liam') },");

fs.writeFileSync(file, content);
console.log('Fixed SSE auth header');
