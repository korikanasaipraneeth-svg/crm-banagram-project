const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /INSERT INTO tasks \(id, tenant_id, organization_id, title, description, priority, status, assignee_id, assignee_name, due_date\)\n       VALUES \(\$1, \$2, \$3, \$4, \$5, \$6, \$7, \$8, \$9, \$10\)/g;

const replacement = `INSERT INTO tasks (id, tenant_id, organization_id, title, description, priority, status, assignee_id, assignee_name, due_date, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $8)`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed owner_id in createTask');
