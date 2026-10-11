const fs = require('fs');
let file = 'backend/src/repository/taskRepository.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async getTasks\(tenantId: string, userId\?: string \| null\) \{[\s\S]*?\}\n    const res = await pool\.query\([\s\S]*?return res\.rows;\n  \}/m;
const replacement = `static async getTasks(tenantId: string, userId?: string | null) {
    console.log('TaskRepository.getTasks called', { tenantId, userId });
    if (userId) {
       const res = await pool.query(\`SELECT * FROM tasks WHERE tenant_id = $1 AND owner_id = $2 ORDER BY created_at DESC\`, [tenantId, userId]);
       console.log('TaskRepository.getTasks returned rows:', res.rows.length);
       return res.rows;
    }
    const res = await pool.query(\`SELECT * FROM tasks WHERE tenant_id = $1 ORDER BY created_at DESC\`, [tenantId]);
    return res.rows;
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Added logging to TaskRepository');
