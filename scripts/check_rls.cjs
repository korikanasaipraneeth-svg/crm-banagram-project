const { Pool } = require('pg');

async function checkRls() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
  try {
    const res = await pool.query(`
      SELECT relname, relrowsecurity, relforcerowsecurity 
      FROM pg_class 
      JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace 
      WHERE pg_namespace.nspname = 'public' 
        AND relkind = 'r' 
      ORDER BY relname;
    `);

    console.log(`Discovered ${res.rows.length} base tables: ${res.rows.map(r => r.relname).join(', ')}`);
    const rlsEnabled = res.rows.filter(r => r.relrowsecurity);
    console.log(`RLS Enabled on ${rlsEnabled.length} tables: ${rlsEnabled.map(r => r.relname).join(', ')}`);

    // Fetch existing RLS policies
    const polRes = await pool.query(`
      SELECT policyname, tablename, cmd, roles 
      FROM pg_policies 
      WHERE schemaname = 'public';
    `);
    console.log(`\nDiscovered ${polRes.rows.length} RLS policies:`);
    polRes.rows.forEach(p => console.log(`  - Table "${p.tablename}": ${p.policyname} (${p.cmd})`));

    await pool.end();
  } catch (err) {
    console.error('Error checking RLS:', err.message);
    await pool.end();
  }
}

checkRls();
