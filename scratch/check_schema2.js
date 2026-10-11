const { Pool } = require('pg');
const pool = new Pool({ connectionString: 'postgresql://postgres:password@localhost:5432/arsp_crm' });

async function check() {
  const res1 = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'activities'
  `);
  console.log('activities', res1.rows);
  
  const res2 = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'tasks'
  `);
  console.log('tasks', res2.rows);
  process.exit(0);
}
check();
