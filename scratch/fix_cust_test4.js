const fs = require('fs');
let file = 'scripts/test_customer_account_system.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/dueDate: new Date\(Date\.now\(, authHeader\('liam'\)\) \+ 86400000 \* 3\)\.toISOString\(\),\n      \}\);/m, "dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),\n      }, authHeader('liam'));");

// also fix notes
content = content.replace(/\}, \{ 'x-user-role': 'Sales Executive' \}, authHeader\('liam'\)\);/m, "}, { 'x-user-role': 'Sales Executive', ...authHeader('liam') });");

fs.writeFileSync(file, content);
console.log('Fixed syntax error manually');
