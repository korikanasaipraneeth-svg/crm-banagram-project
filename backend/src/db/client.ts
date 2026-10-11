import pg from 'pg';
const { Pool } = pg;

const connectionString = process.env.DATABASE_URL; if (!connectionString) throw new Error('CRITICAL: DATABASE_URL environment variable is missing. Halting startup.');

export const pool = new Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
});

let isDatabaseConnected = false;
let lastCheckTime = 0;
let lastCheckResult = { connected: false, message: 'Offline (Database host unreachable). Operating in resilient memory mode.' };

// Attempt initial database verification with graceful degradation
pool.connect()
  .then((client) => {
    isDatabaseConnected = true;
    console.log('[DB] Connected successfully to PostgreSQL database:', connectionString.replace(/:[^:]*@/, ':****@'));
    client.release();
  })
  .catch((err) => {
    isDatabaseConnected = false;
    console.warn('[DB] PostgreSQL connection unavailable. Operating in resilient in-memory mode:', err.message);
  });

export const isDbOnline = () => isDatabaseConnected;

export const getDbStatus = async (): Promise<{ connected: boolean; message: string }> => {
  const now = Date.now();
  if (now - lastCheckTime < 15000) {
    return lastCheckResult;
  }
  lastCheckTime = now;

  try {
    const res = await pool.query('SELECT NOW() as current_time');
    isDatabaseConnected = true;
    lastCheckResult = { connected: true, message: `Connected (server time: ${res.rows[0].current_time})` };
    return lastCheckResult;
  } catch (err: any) {
    isDatabaseConnected = false;
    lastCheckResult = { connected: false, message: `Offline (Database host unreachable or query failed: ${err.message})` };
    return lastCheckResult;
  }
};
