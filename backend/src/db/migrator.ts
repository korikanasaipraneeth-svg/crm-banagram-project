import dotenv from 'dotenv';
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

function normalizeMigrationName(name: string): string {
  return name.replace(/\.up\.sql$/, '');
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

export function listUpMigrations(migrationsDir: string = MIGRATIONS_DIR): { version: string; name: string; filePath: string }[] {
  if (!fs.existsSync(migrationsDir)) return [];
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.up.sql'))
    .sort();

  const seenVersions = new Set<string>();
  return files.map((f) => {
    const rawPrefix = f.split('_')[0];
    const name = normalizeMigrationName(f);
    // Disambiguate duplicate numeric prefixes (e.g., 013_email_otp_challenges vs 013_event_outbox)
    // while preserving the first prefix for backward compatibility with existing schema_migrations rows.
    const version = seenVersions.has(rawPrefix) ? name : rawPrefix;
    seenVersions.add(rawPrefix);
    return { version, name, filePath: path.join(migrationsDir, f) };
  });
}

export async function runMigrationsUp(
  pool: pg.Pool,
  migrationsDir: string = MIGRATIONS_DIR
): Promise<{ applied: string[]; skipped: string[] }> {
  await ensureMigrationsTable(pool);
  const existing = await pool.query<{ version: string; name: string; checksum: string }>(
    'SELECT version, name, checksum FROM schema_migrations ORDER BY applied_at, version'
  );
  const appliedByName = new Map(existing.rows.map((r) => [normalizeMigrationName(r.name), r]));
  const usedVersions = new Set(existing.rows.map((r) => r.version));

  const migrations = listUpMigrations(migrationsDir);
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const mig of migrations) {
    const sql = fs.readFileSync(mig.filePath, 'utf8');
    const rawChecksum = sha256(sql);
    const lfChecksum = sha256(sql.replace(/\r\n/g, '\n'));

    const prevRecord = appliedByName.get(mig.name);
    if (prevRecord) {
      if (prevRecord.checksum !== rawChecksum && prevRecord.checksum !== lfChecksum) {
        throw new Error(
          `Migration checksum mismatch for ${mig.name} (expected ${prevRecord.checksum}, got ${rawChecksum}). Refusing to proceed.`
        );
      }
      skipped.push(mig.name);
      continue;
    }

    const versionToStore = usedVersions.has(mig.version) ? mig.name : mig.version;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (version, name, checksum) VALUES ($1, $2, $3)',
        [versionToStore, mig.name, lfChecksum]
      );
      await client.query('COMMIT');
      usedVersions.add(versionToStore);
      appliedByName.set(mig.name, { version: versionToStore, name: mig.name, checksum: lfChecksum });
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

/**
 * Ensures all recent module tables (024-032) and users.phone exist on any connected PostgreSQL DB,
 * even on serverless cold starts where CLI migrate was not run manually.
 */
export async function ensureLatestModuleSchemas(pool: pg.Pool): Promise<void> {
  try {
    await runMigrationsUp(pool);
    return;
  } catch (err: any) {
    console.warn('[MIGRATOR] Full runMigrationsUp skipped/warn:', err?.message || err);
  }

  // Fallback: apply 024-032 migrations individually if earlier 001-023 tables were provisioned outside schema_migrations
  const recentPrefixes = ['024_', '025_', '026_', '027_', '028_', '029_', '030_', '031_', '032_'];
  const migrations = listUpMigrations().filter((m) =>
    recentPrefixes.some((p) => m.name.startsWith(p))
  );
  for (const mig of migrations) {
    try {
      const sql = fs.readFileSync(mig.filePath, 'utf8');
      await pool.query(sql);
    } catch (e: any) {
      console.warn(`[MIGRATOR] Idempotent ensure warning for ${mig.name}:`, e?.message || e);
    }
  }
}

export async function runMigrationDown(
  pool: pg.Pool,
  migrationsDir: string = MIGRATIONS_DIR
): Promise<string | null> {
  await ensureMigrationsTable(pool);
  const latest = await pool.query<{ version: string; name: string }>(
    'SELECT version, name FROM schema_migrations ORDER BY applied_at DESC, version DESC LIMIT 1'
  );
  if (latest.rows.length === 0) return null;

  const { version, name } = latest.rows[0];
  const baseName = normalizeMigrationName(name);
  const downPath = path.join(migrationsDir, `${baseName}.down.sql`);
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
    return baseName;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function getMigrationStatus(pool: pg.Pool, migrationsDir: string = MIGRATIONS_DIR) {
  await ensureMigrationsTable(pool);
  const applied = await pool.query<{ version: string; name: string; applied_at: string }>(
    'SELECT version, name, applied_at FROM schema_migrations ORDER BY applied_at, version'
  );
  const appliedByName = new Map(applied.rows.map((r) => [normalizeMigrationName(r.name), r]));
  const all = listUpMigrations(migrationsDir);
  return all.map((m) => {
    const rec = appliedByName.get(m.name);
    return {
      version: rec?.version || m.version,
      name: m.name,
      status: rec ? 'applied' : 'pending',
      appliedAt: rec?.applied_at || null,
    };
  });
}

export const DEFAULT_MIGRATION_ENV_FILE = path.resolve(__dirname, '../../.env.migration.local');

/**
 * Loads MIGRATION_DATABASE_URL exclusively from a migration-only env file (e.g., backend/.env.migration.local).
 * Never invoked by the API runtime process, and never overrides DATABASE_URL.
 */
export function loadMigrationOnlyEnv(
  envFilePath: string = DEFAULT_MIGRATION_ENV_FILE,
  targetEnv: Record<string, string | undefined> = process.env
): boolean {
  if (!fs.existsSync(envFilePath)) return false;
  const parsed = dotenv.parse(fs.readFileSync(envFilePath, 'utf8'));
  if (parsed.MIGRATION_DATABASE_URL && !targetEnv.MIGRATION_DATABASE_URL) {
    targetEnv.MIGRATION_DATABASE_URL = parsed.MIGRATION_DATABASE_URL;
    return true;
  }
  return false;
}

export function resolveMigrationConnection(rawEnv: Record<string, string | undefined> = process.env): {
  connectionString: string;
  source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL';
} {
  const migrationUrl = rawEnv.MIGRATION_DATABASE_URL?.trim();
  const runtimeUrl = rawEnv.DATABASE_URL?.trim();
  const source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL' = migrationUrl ? 'MIGRATION_DATABASE_URL' : 'DATABASE_URL';
  const connectionString = migrationUrl || runtimeUrl || '';

  if (!connectionString) {
    throw new Error(`Migration connection failed: ${source} is missing.`);
  }
  if (!connectionString.startsWith('postgres://') && !connectionString.startsWith('postgresql://')) {
    throw new Error(`Migration connection failed: ${source} must start with postgres:// or postgresql://.`);
  }
  return { connectionString, source };
}

// CLI entry point
const isDirect = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirect) {
  dotenv.config();
  loadMigrationOnlyEnv();
  const cmd = process.argv[2] || 'up';
  let resolved: { connectionString: string; source: 'MIGRATION_DATABASE_URL' | 'DATABASE_URL' };
  try {
    resolved = resolveMigrationConnection(process.env);
  } catch (err: any) {
    console.error(`CRITICAL: ${err.message}`);
    process.exit(1);
  }
  const { connectionString, source } = resolved;
  console.log(`[MIGRATOR] Using connection source: ${source}`);
  const isLocalDb = connectionString.includes('@localhost') || connectionString.includes('@127.0.0.1');
  const dbSslEnv = process.env.DB_SSL;
  const sslConfig =
    dbSslEnv === 'true' || (!isLocalDb && (process.env.NODE_ENV === 'production' || connectionString.includes('sslmode=require')))
      ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
      : undefined;
  const pool = new Pool({ connectionString, ...(sslConfig ? { ssl: sslConfig } : {}) });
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
