import crypto from 'crypto';
import { pool, isDbOnline } from '../db/client.js';

const revokedHashes = new Set<string>();

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

export async function revokeToken(token: string, userId?: string, organizationId?: string): Promise<void> {
  const tokenHash = hashToken(token);
  revokedHashes.add(tokenHash);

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

export async function isTokenRevoked(token: string): Promise<boolean> {
  if (!token) return true;
  const tokenHash = hashToken(token);
  if (revokedHashes.has(tokenHash)) return true;

  if (isDbOnline()) {
    try {
      const res = await pool.query(
        'SELECT is_revoked FROM sessions WHERE token_hash = $1 AND is_revoked = TRUE LIMIT 1',
        [tokenHash]
      );
      if (res.rows.length > 0 && res.rows[0].is_revoked) {
        revokedHashes.add(tokenHash);
        return true;
      }
    } catch (_) {
      // In offline mode, rely on in-memory set
    }
  }

  return false;
}
