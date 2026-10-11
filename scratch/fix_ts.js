const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/const assigneeId = data\.assignedToId \|\| data\.assigneeId \|\| "u-liam";/g, 'const assigneeId = data.assignedToId || (data as any).assigneeId || "u-liam";');
content = content.replace(/const assigneeName = data\.assignedTo \|\| data\.assigneeName \|\| actorName \|\| "Unassigned";/g, 'const assigneeName = data.assignedTo || (data as any).assigneeName || actorName || "Unassigned";');
content = content.replace(/const status = 'Pending';/g, "const status: 'Pending' = 'Pending';");

fs.writeFileSync(file, content);
console.log('Fixed typescript in teamService');
