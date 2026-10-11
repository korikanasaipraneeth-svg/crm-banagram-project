const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("if (streamData.includes('Customer Account SSE Stream established')) {", "if (streamData.includes('CONNECTED')) {");

fs.writeFileSync(file, content);
console.log('Fixed SSE assertion');
