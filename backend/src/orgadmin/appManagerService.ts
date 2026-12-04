import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole } from '../security/authorizationPolicy.js';

const CORE_LOCKED_APPS = new Set(['crm', 'settings']);

export class AppManagerService {
  static assertAdmin(user: SecurityUserContext) {
    const role = String(user.role);
    if (role !== UserRole.PLATFORM_ADMIN && role !== UserRole.ORG_ADMIN && role !== 'Platform Admin' && role !== 'Organization Admin') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only Organization or Platform Admins can manage workspace apps.' };
    }
  }

  static async listAppsState(user: SecurityUserContext): Promise<Record<string, boolean>> {
    if (user.role === UserRole.CUSTOMER || String(user.role).toLowerCase() === 'customer') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access workspace app settings.' };
    }
    requireDbOnline('apps.listAppsState');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT app_id, enabled FROM tenant_app_modules WHERE tenant_id = $1`,
        [user.tenantId]
      );
      const state: Record<string, boolean> = {};
      for (const row of res.rows) {
        state[row.app_id] = Boolean(row.enabled);
      }
      return state;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async setAppEnabled(user: SecurityUserContext, appId: string, enabled: boolean) {
    this.assertAdmin(user);
    const cleanAppId = String(appId || '').trim().toLowerCase();
    if (!cleanAppId) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid appId is required.' };
    }
    if (!enabled && CORE_LOCKED_APPS.has(cleanAppId)) {
      throw { status: 400, code: 'CORE_APP_LOCKED', message: `Core app "${cleanAppId}" cannot be disabled.` };
    }
    requireDbOnline('apps.setAppEnabled');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO tenant_app_modules (tenant_id, app_id, enabled, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, app_id)
         DO UPDATE SET enabled = EXCLUDED.enabled, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP
         RETURNING app_id, enabled, updated_by, updated_at`,
        [user.tenantId, cleanAppId, Boolean(enabled), user.name]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
