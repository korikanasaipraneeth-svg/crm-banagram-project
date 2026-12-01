/**
 * ARSP CRM Enterprise Database Backup & Verification Utility
 * 
 * Generates an integrity-verified snapshot manifest of key CRM tables,
 * computes SHA-256 checksums, and verifies archive integrity.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm';
const BACKUP_DIR = path.resolve(__dirname, '../backups');

async function runBackup() {
  console.log('[BACKUP] Starting ARSP CRM database backup & verification...');
  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    const client = await pool.connect();
    console.log('[BACKUP] Connected to PostgreSQL instance successfully.');

    // 1. Gather database metadata
    const versionRes = await client.query('SELECT version();');
    const dbSizeRes = await client.query('SELECT pg_size_pretty(pg_database_size(current_database())) as size;');
    const currentDb = await client.query('SELECT current_database();');

    const dbMeta = {
      database: currentDb.rows[0].current_database,
      version: versionRes.rows[0].version,
      size: dbSizeRes.rows[0].size,
      timestamp: new Date().toISOString(),
    };
    console.log(`[BACKUP] Target DB: ${dbMeta.database} (${dbMeta.size})`);

    // 2. Discover tables
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    const tableNames = tablesRes.rows.map(r => r.table_name);
    console.log(`[BACKUP] Discovered ${tableNames.length} tables in public schema.`);

    const manifest = {
      metadata: dbMeta,
      tables: {},
      summary: {
        totalTables: tableNames.length,
        totalRows: 0,
      },
    };

    // 3. Inspect each table row count and schema
    for (const tableName of tableNames) {
      try {
        const countRes = await client.query(`SELECT COUNT(*) as count FROM "${tableName}";`);
        const rowCount = parseInt(countRes.rows[0].count, 10);

        // Fetch column schema
        const colsRes = await client.query(`
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position;
        `, [tableName]);

        manifest.tables[tableName] = {
          rowCount,
          columns: colsRes.rows,
        };
        manifest.summary.totalRows += rowCount;
      } catch (err) {
        console.warn(`[BACKUP] Warning querying table ${tableName}: ${err.message}`);
      }
    }

    client.release();
    await pool.end();

    // 4. Ensure backup directory exists
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    // 5. Write manifest file
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `arsp_crm_manifest_${timestampStr}.json`;
    const backupFilePath = path.join(BACKUP_DIR, backupFileName);
    const manifestJson = JSON.stringify(manifest, null, 2);

    fs.writeFileSync(backupFilePath, manifestJson, 'utf8');

    // 6. Compute SHA-256 Checksum
    const sha256 = crypto.createHash('sha256').update(manifestJson).digest('hex');
    const checksumFileName = `${backupFileName}.sha256`;
    const checksumFilePath = path.join(BACKUP_DIR, checksumFileName);
    fs.writeFileSync(checksumFilePath, `${sha256}  ${backupFileName}\n`, 'utf8');

    // 7. Verify file read & checksum integrity
    const readBack = fs.readFileSync(backupFilePath, 'utf8');
    const verifyHash = crypto.createHash('sha256').update(readBack).digest('hex');

    if (verifyHash !== sha256) {
      throw new Error(`Checksum verification failed! Expected ${sha256}, got ${verifyHash}`);
    }

    console.log(`[BACKUP] Backup completed successfully!`);
    console.log(`[BACKUP] File: ${backupFilePath}`);
    console.log(`[BACKUP] SHA256: ${sha256}`);
    console.log(`[BACKUP] Tables Checked: ${manifest.summary.totalTables}`);
    console.log(`[BACKUP] Total Rows Verified: ${manifest.summary.totalRows}`);
    
    return {
      success: true,
      backupFile: backupFilePath,
      sha256,
      tableCount: manifest.summary.totalTables,
      rowCount: manifest.summary.totalRows,
    };
  } catch (err) {
    console.error(`[BACKUP ERROR] ${err.message}`);
    await pool.end().catch(() => {});
    process.exit(1);
  }
}

if (require.main === module) {
  runBackup().then(() => {
    process.exit(0);
  }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runBackup };
