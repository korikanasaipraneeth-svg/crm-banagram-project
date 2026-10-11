const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/const assigneeId = data\.assignedToId \|\| '';/g, 'const assigneeId = data.assignedToId || data.assigneeId || "u-liam";');
content = content.replace(/const assigneeName = data\.assignedTo \|\| actorName \|\| 'Unassigned';/g, 'const assigneeName = data.assignedTo || data.assigneeName || actorName || "Unassigned";');

fs.writeFileSync(file, content);
console.log('Fixed assignee fallback');
