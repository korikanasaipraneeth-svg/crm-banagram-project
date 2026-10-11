const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async updateTaskStatus\(taskId: string, status: ExecTask\['status'\], userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme'\) \{[\s\S]*?return task;\s*\}/g;

const replacement = `static async updateTaskStatus(taskId: string, status: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const { pool } = require('../db/client.js');
    const res = await pool.query(
      'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3 RETURNING *',
      [status, taskId, tenantId]
    );
    if (!res.rows[0]) throw new Error('Task not found');
    executiveEventEmitter.emit('update', res.rows[0]);
    return res.rows[0];
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed updateTaskStatus');
