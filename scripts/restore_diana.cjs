const { pool } = require('../backend/dist/db/client.js');
async function run() {
  await pool.query(`
    UPDATE users 
    SET email = 'diana.vance@arsp.internal', 
        name = 'Diana Vance', 
        first_name = 'Diana', 
        last_name = 'Vance',
        role = 'Platform Admin',
        organization_id = 'tenant-acme',
        tenant_id = 'tenant-acme'
    WHERE id = 'u-1'
  `);
  console.log('Restored Diana Vance u-1 email to diana.vance@arsp.internal in DB');
  await pool.end();
}
run();
