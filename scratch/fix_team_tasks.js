const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async getTasks\(tenantId: string = 'tenant-acme', filter\?: \{ assigneeId\?: string; priority\?: string; status\?: string \}\) \{[\s\S]*?return tasks;\s*\}/g;

const replacement = `static async getTasks(tenantId: string = 'tenant-acme', filter?: { assigneeId?: string; priority?: string; status?: string }) {
    const { pool } = require('../db/client.js');
    const res = await pool.query('SELECT * FROM tasks WHERE tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
    return res.rows.map(t => ({
      id: t.id,
      organizationId: t.organization_id,
      teamName: 'Commercial Sales Squad',
      title: t.title,
      description: t.description,
      assignedTo: t.assignee_name,
      assignedToId: t.assignee_id,
      priority: t.priority,
      status: t.status,
      dueDate: t.due_date,
      category: 'Follow-up',
      checklist: []
    }));
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed TeamService.getTasks');
