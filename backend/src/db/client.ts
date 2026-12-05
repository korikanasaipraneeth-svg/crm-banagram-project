import pg from 'pg';
import { AsyncLocalStorage } from 'async_hooks';
import { performance } from 'perf_hooks';
const { Pool } = pg;

export const tenantRequestContext = new AsyncLocalStorage<{ tenantId: string }>();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('CRITICAL: DATABASE_URL environment variable is missing. Halting startup.');
}

const isLocalDb = connectionString.includes('@localhost') || connectionString.includes('@127.0.0.1');
const dbSslEnv = process.env.DB_SSL;
const isProduction = process.env.NODE_ENV === 'production';

let sslConfig: boolean | { rejectUnauthorized: boolean; ca?: string } | undefined = undefined;

if (dbSslEnv === 'true') {
  sslConfig = {
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
    ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {}),
  };
} else if (dbSslEnv === 'false') {
  sslConfig = false;
} else if (!isLocalDb && (isProduction || connectionString.includes('sslmode=require') || connectionString.includes('ssl=true'))) {
  // Remote database in production or with ssl query parameter: enforce TLS encryption (M-05)
  sslConfig = {
    rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false' ? false : true,
    ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {}),
  };
}

const poolMax = process.env.DB_POOL_MAX ? parseInt(process.env.DB_POOL_MAX, 10) : 20;
const poolMin = process.env.DB_POOL_MIN ? parseInt(process.env.DB_POOL_MIN, 10) : 4;

export const pool = new Pool({
  connectionString,
  max: poolMax,
  min: poolMin,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  ...(sslConfig !== undefined ? { ssl: sslConfig } : {}),
});

// Guard against process crash from idle client disconnections (D-06)
pool.on('error', (err, _client) => {
  console.error('[DB POOL ERROR] Unexpected idle client error:', err.message);
});

const rawPoolQuery = pool.query.bind(pool);
const rawPoolConnect = pool.connect.bind(pool);
(pool as any).query = async (...args: any[]) => {
  const store = tenantRequestContext.getStore();
  if (!store?.tenantId) {
    return (rawPoolQuery as any)(...args);
  }
  const client = await rawPoolConnect();
  try {
    await client.query(
      `SELECT set_config('app.current_tenant_id', $1, false), set_config('app.tenant_id', $1, false)`,
      [store.tenantId]
    );
    return await (client.query as any)(...args);
  } finally {
    await client
      .query(`SELECT set_config('app.current_tenant_id', '', false), set_config('app.tenant_id', '', false)`)
      .catch(() => {});
    client.release();
  }
};

/**
 * Safely executes a transactional operation, ensuring the client is always released (D-06).
 */
export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const store = tenantRequestContext.getStore();
    if (store?.tenantId) {
      await client.query(
        `SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`,
        [store.tenantId]
      );
    }
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {}
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Executes a transaction with transaction-local PostgreSQL RLS tenant context (`is_local = true`).
 * Automatically resets `app.current_tenant_id` on COMMIT or ROLLBACK, preventing pool context leaks.
 */
export async function withTenantTransaction<T>(tenantId: string, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  return withTransaction(async (client) => {
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`, [tenantId]);
    return fn(client);
  });
}

export type DbQueryListener = (durationMs: number, querySnippet: string) => void;
let queryListener: DbQueryListener | null = null;
export const setDbQueryListener = (listener: DbQueryListener) => {
  queryListener = listener;
};

let isDatabaseConnected = false;
let lastCheckTime = 0;
let lastCheckResult: DbStatusReport = {
  connected: false,
  message: 'Offline (Database host unreachable). Operating in resilient memory mode.',
  latencyMs: 0,
  status: 'unhealthy',
  pool: { totalCount: 0, idleCount: 0, waitingCount: 0 },
};

export interface DbStatusReport {
  connected: boolean;
  message: string;
  latencyMs: number;
  status: 'healthy' | 'degraded' | 'unhealthy';
  pool: {
    totalCount: number;
    idleCount: number;
    waitingCount: number;
  };
}

// Attempt initial database verification with fail-safe enforcement
pool.connect()
  .then((client) => {
    isDatabaseConnected = true;
    console.log('[DB] Connected successfully to PostgreSQL database:', connectionString.replace(/:[^:]*@/, ':****@'));
    client.release();
  })
  .catch((err) => {
    isDatabaseConnected = false;
    console.error('[DB ERROR] PostgreSQL connection failed:', err.message);
    if (process.env.NODE_ENV === 'production') {
      console.error('[DB FATAL] Running in production mode: in-memory fallback is strictly prohibited. Halting process.');
      process.exit(1);
    } else {
      console.warn('[DB WARNING] Running in non-production mode: resilient in-memory fallback enabled for local development.');
    }
  });

export const isDbOnline = () => isDatabaseConnected;

/**
 * Explicit opt-in memory fallback for local/test only; strictly prohibited in production.
 */
export const isMemoryFallbackAllowed = (): boolean =>
  process.env.NODE_ENV !== 'production' && process.env.ALLOW_MEMORY_FALLBACK === 'true';

/**
 * Fail-closed guard for database operations.
 */
export function requireDbOnline(context = 'database operation'): void {
  if (!isDatabaseConnected && !isMemoryFallbackAllowed()) {
    const err: any = new Error(`Service unavailable: PostgreSQL connection is offline during ${context}.`);
    err.status = 503;
    err.code = 'DATABASE_UNAVAILABLE';
    throw err;
  }
}

/**
 * Executes a database query with performance instrumentation and slow-query notification (O7).
 */
export async function instrumentedQuery(text: string, params?: any[]): Promise<pg.QueryResult<any>> {
  const start = performance.now();
  try {
    const res = await pool.query(text, params);
    const duration = performance.now() - start;
    if (queryListener) {
      queryListener(duration, text);
    }
    return res;
  } catch (err) {
    const duration = performance.now() - start;
    if (queryListener) {
      queryListener(duration, text);
    }
    throw err;
  }
}

let inFlightDbCheck: Promise<DbStatusReport> | null = null;

/**
 * Deep database readiness check with latency measurement, in-flight coalescing, and bounded healthy-only cache (O3).
 */
export const getDbStatus = async (forceFresh = false, maxAgeMs = 10000): Promise<DbStatusReport> => {
  const now = Date.now();
  if (!forceFresh && maxAgeMs > 0 && lastCheckResult.connected && (now - lastCheckTime < maxAgeMs)) {
    return {
      ...lastCheckResult,
      pool: {
        totalCount: pool.totalCount,
        idleCount: pool.idleCount,
        waitingCount: pool.waitingCount,
      },
    };
  }

  if (inFlightDbCheck) {
    return inFlightDbCheck;
  }

  inFlightDbCheck = (async () => {
    const start = performance.now();
    try {
      const res = await pool.query('SELECT NOW() as current_time');
      const latencyMs = Number((performance.now() - start).toFixed(2));
      isDatabaseConnected = true;
      lastCheckTime = Date.now();

      const healthStatus: 'healthy' | 'degraded' = latencyMs > 250 ? 'degraded' : 'healthy';

      lastCheckResult = {
        connected: true,
        message: `Connected (server time: ${res.rows[0].current_time}, latency: ${latencyMs}ms)`,
        latencyMs,
        status: healthStatus,
        pool: {
          totalCount: pool.totalCount,
          idleCount: pool.idleCount,
          waitingCount: pool.waitingCount,
        },
      };
      return lastCheckResult;
    } catch (err: any) {
      const latencyMs = Number((performance.now() - start).toFixed(2));
      isDatabaseConnected = false;
      lastCheckTime = 0; // Never cache an unhealthy result as fresh
      lastCheckResult = {
        connected: false,
        message: `Offline (Database host unreachable or query failed: ${err.message})`,
        latencyMs,
        status: 'unhealthy',
        pool: {
          totalCount: pool.totalCount,
          idleCount: pool.idleCount,
          waitingCount: pool.waitingCount,
        },
      };
      return lastCheckResult;
    } finally {
      inFlightDbCheck = null;
    }
  })();

  return inFlightDbCheck;
};
