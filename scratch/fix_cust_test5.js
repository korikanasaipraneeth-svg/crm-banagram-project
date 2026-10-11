const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("dueDate: new Date(Date.now(, authHeader('liam')) + 86400000 * 3).toISOString(),", "dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),");
content = content.replace("      });\n      assert(actRes.status === 201", "      }, authHeader('liam'));\n      assert(actRes.status === 201");

fs.writeFileSync(file, content);
console.log('Fixed syntax error manually for real');
