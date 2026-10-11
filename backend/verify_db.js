import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

async function checkConnection() {
  console.log(`Testing connection using DATABASE_URL from .env...`);
  console.log(`URL: ${connectionString.replace(/:[^:]*@/, ':****@')}`);
  
  const pool = new Pool({ connectionString });
  
  try {
    const res = await pool.query('SELECT current_database(), current_user, version()');
    console.log('\n✅ Database connection successful!');
    console.log(`- Database Name: ${res.rows[0].current_database}`);
    console.log(`- Connected User: ${res.rows[0].current_user}`);
    console.log(`- PostgreSQL Version: ${res.rows[0].version}`);
    
    // Check some tables
    const tables = await pool.query(`
      SELECT count(*) as count FROM users;
    `);
    console.log(`\n✅ Query successful! Found ${tables.rows[0].count} users in the database.`);
    
    const deals = await pool.query(`
      SELECT count(*) as count FROM deals;
    `);
    console.log(`✅ Query successful! Found ${deals.rows[0].count} deals in the database.`);
    
  } catch (err) {
    console.error('\n❌ Database connection failed!', err.message);
  } finally {
    await pool.end();
  }
}

checkConnection();
