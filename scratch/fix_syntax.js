const fs = require('fs');
let file = 'backend/src/customer/customerService.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/organization_id =  AND customer_id = : CustomerOrder\[\] /g, 'organization_id = \\$1 AND customer_id = \\$2 ');
content = content.replace(/organization_id =  AND customer_id = : CustomerInvoice\[\] /g, 'organization_id = \\$1 AND customer_id = \\$2 ');

fs.writeFileSync(file, content);
console.log('Fixed syntax error');
