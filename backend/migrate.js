import fs from 'fs';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm';

async function run() {
  const pool = new Pool({ connectionString });
  try {
    let sqlPath = path.join(process.cwd(), 'database', 'init.sql');
    if (!fs.existsSync(sqlPath)) {
      sqlPath = path.resolve(__dirname, '../database/init.sql');
    }
    if (!fs.existsSync(sqlPath)) {
      sqlPath = path.resolve(__dirname, 'database/init.sql');
    }

    console.log(`Executing migration from: ${sqlPath}`);
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    await pool.query(sql);
    console.log('Successfully ran init.sql. Database migrated and seeded!');
  } catch (err) {
    console.error('Error running init.sql:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
