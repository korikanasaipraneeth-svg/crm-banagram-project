const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /INSERT INTO deals \(id, tenant_id, organization_id, customer_id, title, value, stage, owner_id\)\s+VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7, \$8\)/g;

const replacement = `INSERT INTO deals (id, tenant_id, organization_id, customer_id, customer_name, title, value, stage, owner_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`;

content = content.replace(regex, replacement);

const regex2 = /\[dealId, tenantId, tenantId, customerId, payload\.dealTitle \|\| \(lead\.company \+ ' Deal'\), payload\.dealValue \|\| 0, 'Discovery', userId\]/g;
const replacement2 = `[dealId, tenantId, tenantId, customerId, lead.company, payload.dealTitle || (lead.company + ' Deal'), payload.dealValue || 0, 'Discovery', userId]`;

content = content.replace(regex2, replacement2);

fs.writeFileSync(file, content);
console.log('Fixed deal insert');
