import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, '../../../database/migrations');

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

async function ensureMigrationsTable(pool: pg.Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function listUpMigrations(): { version: string; name: string; filePath: string }[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.up.sql'))
    .sort()
    .map((f) => {
      const version = f.split('_')[0];
      const name = f.replace(/\.up\.sql$/, '');
      return { version, name, filePath: path.join(MIGRATIONS_DIR, f) };
    });
}

export async function runMigrationsUp(pool: pg.Pool): Promise<{ applied: string[]; skipped: string[] }> {
  await ensureMigrationsTable(pool);
  const existing = await pool.query<{ version: string; checksum: string }>(
    'SELECT version, checksum FROM schema_migrations ORDER BY version'
  );
  const appliedMap = new Map(existing.rows.map((r) => [r.version, r.checksum]));

  const migrations = listUpMigrations();
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const mig of migrations) {
    const sql = fs.readFileSync(mig.filePath, 'utf8');
    const checksum = sha256(sql);
    const prevChecksum = appliedMap.get(mig.version);
    if (prevChecksum) {
      if (prevChecksum !== checksum) {
        throw new Error(
          `Migration checksum mismatch for ${mig.name} (expected ${prevChecksum}, got ${checksum}). Refusing to proceed.`
        );
      }
      skipped.push(mig.name);
      continue;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (version, name, checksum) VALUES ($1, $2, $3)',
        [mig.version, mig.name, checksum]
      );
      await client.query('COMMIT');
      applied.push(mig.name);
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  return { applied, skipped };
}

export async function runMigrationDown(pool: pg.Pool): Promise<string | null> {
  await ensureMigrationsTable(pool);
  const latest = await pool.query<{ version: string; name: string }>(
    'SELECT version, name FROM schema_migrations ORDER BY version DESC LIMIT 1'
  );
  if (latest.rows.length === 0) return null;

  const { version, name } = latest.rows[0];
  const downPath = path.join(MIGRATIONS_DIR, `${name}.down.sql`);
  if (!fs.existsSync(downPath)) {
    throw new Error(`Down migration file not found: ${downPath}`);
  }

  const sql = fs.readFileSync(downPath, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('DELETE FROM schema_migrations WHERE version = $1', [version]);
    await client.query('COMMIT');
    return name;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function getMigrationStatus(pool: pg.Pool) {
  await ensureMigrationsTable(pool);
  const applied = await pool.query<{ version: string; name: string; applied_at: string }>(
    'SELECT version, name, applied_at FROM schema_migrations ORDER BY version'
  );
  const appliedSet = new Set(applied.rows.map((r) => r.version));
  const all = listUpMigrations();
  return all.map((m) => ({
    version: m.version,
    name: m.name,
    status: appliedSet.has(m.version) ? 'applied' : 'pending',
    appliedAt: applied.rows.find((r) => r.version === m.version)?.applied_at || null,
  }));
}

// CLI entry point
const isDirect = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirect) {
  const cmd = process.argv[2] || 'up';
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('CRITICAL: DATABASE_URL is required to run migrations.');
    process.exit(1);
  }
  const pool = new Pool({ connectionString });
  (async () => {
    try {
      if (cmd === 'up') {
        const res = await runMigrationsUp(pool);
        console.log('[MIGRATOR] Up complete:', res);
      } else if (cmd === 'down') {
        const reverted = await runMigrationDown(pool);
        console.log('[MIGRATOR] Down complete:', reverted || 'No migrations to revert');
      } else if (cmd === 'status') {
        const status = await getMigrationStatus(pool);
        console.table(status);
      } else {
        console.error(`Unknown migration command: ${cmd}. Use up | down | status.`);
        process.exit(1);
      }
    } catch (err) {
      console.error('[MIGRATOR] Error:', err);
      process.exit(1);
    } finally {
      await pool.end();
    }
  })();
}
