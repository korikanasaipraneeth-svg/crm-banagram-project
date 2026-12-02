import crypto from 'crypto';
import { pool, isDbOnline } from '../db/client.js';

const revokedHashes = new Set<string>();
const nonRevokedCache = new Map<string, number>();
const NON_REVOKED_CACHE_TTL_MS = 5000;
const NON_REVOKED_CACHE_MAX = 5000;

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

export async function revokeToken(token: string, userId?: string, organizationId?: string): Promise<void> {
  const tokenHash = hashToken(token);
  revokedHashes.add(tokenHash);
  nonRevokedCache.delete(tokenHash);

  if (isDbOnline()) {
    try {
      const sessionId = `sess-rev-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      await pool.query(
        `INSERT INTO sessions (id, user_id, organization_id, token_hash, expires_at, is_revoked)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP + INTERVAL '7 days', TRUE)
         ON CONFLICT (id) DO UPDATE SET is_revoked = TRUE`,
        [sessionId, userId || 'unknown', organizationId || 'tenant-acme', tokenHash]
      );
    } catch (err) {
      console.warn('[AUTH REVOCATION] Failed to persist revoked session to DB:', err);
    }
  }
}

export function isTokenRevokedSync(token: string): boolean {
  if (!token) return true;
  const tokenHash = hashToken(token);
  return revokedHashes.has(tokenHash);
}

export async function isTokenRevoked(token: string): Promise<boolean> {
  if (!token) return true;
  const tokenHash = hashToken(token);
  if (revokedHashes.has(tokenHash)) return true;

  const now = Date.now();
  const cachedExp = nonRevokedCache.get(tokenHash);
  if (cachedExp !== undefined && cachedExp > now) {
    return false;
  }

  if (isDbOnline()) {
    try {
      const res = await pool.query(
        'SELECT is_revoked FROM sessions WHERE token_hash = $1 AND is_revoked = TRUE LIMIT 1',
        [tokenHash]
      );
      if (res.rows.length > 0 && res.rows[0].is_revoked) {
        revokedHashes.add(tokenHash);
        nonRevokedCache.delete(tokenHash);
        return true;
      }
      if (nonRevokedCache.size >= NON_REVOKED_CACHE_MAX) {
        const oldestKey = nonRevokedCache.keys().next().value;
        if (oldestKey) nonRevokedCache.delete(oldestKey);
      }
      nonRevokedCache.set(tokenHash, now + NON_REVOKED_CACHE_TTL_MS);
    } catch (_) {
      // In offline mode, rely on in-memory set
    }
  }

  return false;
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  if (!userId) return;
  if (isDbOnline()) {
    try {
      const res = await pool.query(
        'UPDATE sessions SET is_revoked = TRUE WHERE user_id = $1 AND is_revoked = FALSE RETURNING token_hash',
        [userId]
      );
      for (const row of res.rows) {
        if (row.token_hash) {
          revokedHashes.add(row.token_hash);
          nonRevokedCache.delete(row.token_hash);
        }
      }
    } catch (err) {
      console.warn('[AUTH REVOCATION] Failed to revoke all sessions for user:', err);
    }
  }
}

export async function enforceConcurrentSessionLimit(userId: string, maxSessions = 5): Promise<void> {
  if (!userId || maxSessions < 1) return;
  if (isDbOnline()) {
    try {
      // Find active sessions beyond the allowed limit (oldest first)
      const res = await pool.query(
        `WITH active_sessions AS (
           SELECT id, token_hash,
                  ROW_NUMBER() OVER (ORDER BY created_at DESC) as rn
           FROM sessions
           WHERE user_id = $1 AND is_revoked = FALSE AND expires_at > CURRENT_TIMESTAMP
         )
         UPDATE sessions
         SET is_revoked = TRUE
         WHERE id IN (SELECT id FROM active_sessions WHERE rn > $2)
         RETURNING token_hash`,
        [userId, maxSessions]
      );
      for (const row of res.rows) {
        if (row.token_hash) {
          revokedHashes.add(row.token_hash);
          nonRevokedCache.delete(row.token_hash);
        }
      }
    } catch (err) {
      console.warn('[AUTH REVOCATION] Failed to enforce concurrent session limit:', err);
    }
  }
}

export async function getActiveSessionCount(userId: string): Promise<number> {
  if (!userId) return 0;
  if (isDbOnline()) {
    try {
      const res = await pool.query(
        'SELECT COUNT(*) as count FROM sessions WHERE user_id = $1 AND is_revoked = FALSE AND expires_at > CURRENT_TIMESTAMP',
        [userId]
      );
      return parseInt(res.rows[0]?.count || '0', 10);
    } catch (_) {
      return 0;
    }
  }
  return 0;
}

export async function initRevocationsFromDb(): Promise<void> {
  if (isDbOnline()) {
    try {
      const res = await pool.query('SELECT token_hash FROM sessions WHERE is_revoked = TRUE');
      for (const row of res.rows) {
        if (row.token_hash) {
          revokedHashes.add(row.token_hash);
          nonRevokedCache.delete(row.token_hash);
        }
      }
    } catch (_) {
      // Ignore if table not yet created
    }
  }
}

