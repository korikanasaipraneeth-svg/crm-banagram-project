const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async createTask\(tenantId: string, data: Partial<SquadTask>, actorName: string = 'Sarah Jenkins'\) \{[\s\S]*?return newTask;\s*\}/g;

const replacement = `static async createTask(tenantId: string, data: Partial<SquadTask>, actorName: string = 'Sarah Jenkins') {
    const { pool } = require('../db/client.js');
    const id = \`task-\${Date.now().toString(36)}\`;
    const title = data.title || 'Untitled Squad Task';
    const description = data.description || '';
    const priority = data.priority || 'Medium';
    const status = 'Pending';
    const dueDate = data.dueDate || new Date().toISOString();
    const assigneeId = data.assignedToId || '';
    const assigneeName = data.assignedTo || actorName || 'Unassigned';

    await pool.query(
      \`INSERT INTO tasks (id, tenant_id, organization_id, title, description, priority, status, assignee_id, assignee_name, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)\`,
      [id, tenantId, tenantId, title, description, priority, status, assigneeId, assigneeName, dueDate]
    );

    const newTask = {
      id, organizationId: tenantId, teamName: data.teamName || 'Commercial Sales Squad',
      title, description, assignedTo: assigneeName, assignedToId: assigneeId,
      priority, status, dueDate, category: data.category || 'Follow-up',
      dealRelated: data.dealRelated, checklist: data.checklist || [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    memorySquadTasks.unshift(newTask);
    this.logAudit(tenantId, actorName, 'TASK_CREATED', newTask.title, newTask.id, \`Created task assigned to \${newTask.assignedTo}\`);
    teamEventEmitter.emit('task:created', newTask);
    return newTask;
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed TeamService createTask');
