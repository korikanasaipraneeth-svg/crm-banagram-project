import { pool, requireDbOnline, withTransaction } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

const CORE_LOCKED_APPS = new Set(['crm', 'settings']);
const VALID_DOCK_APP_IDS = new Set([
  'crm', 'leads', 'sales', 'project', 'helpdesk', 'employees', 'products', 'inventory',
  'purchase', 'accounting', 'calendar', 'discuss', 'todo', 'documents', 'timesheets',
  'timeoff', 'whatsapp', 'email', 'subscriptions', 'ecommerce', 'docsigns', 'planning',
  'analytics', 'ai', 'dashboard', 'settings',
]);

export class AppManagerService {
  static assertAdmin(user: SecurityUserContext) {
    const role = String(user.role);
    if (role !== UserRole.PLATFORM_ADMIN && role !== UserRole.ORG_ADMIN && role !== 'Platform Admin' && role !== 'Organization Admin') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only Organization or Platform Admins can manage workspace apps.' };
    }
  }

  static async listAppsState(user: SecurityUserContext): Promise<Record<string, boolean>> {
    if (normalizeRole(user.role) === UserRole.CUSTOMER) {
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

  static async getUserDock(user: SecurityUserContext): Promise<{ recentAppIds: string[]; clearedAt: string | null }> {
    requireDbOnline('apps.getUserDock');
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `SELECT recent_app_ids, cleared_at
         FROM user_dock_preferences
         WHERE tenant_id = $1 AND user_id = $2`,
        [user.tenantId, user.id]
      );
      if (res.rows.length === 0) {
        return { recentAppIds: [], clearedAt: null };
      }
      const row = res.rows[0];
      const rawIds = Array.isArray(row.recent_app_ids) ? row.recent_app_ids : [];
      const recentAppIds = rawIds.filter((id: unknown) => typeof id === 'string' && VALID_DOCK_APP_IDS.has(id));
      return {
        recentAppIds,
        clearedAt: row.cleared_at ? new Date(row.cleared_at).toISOString() : null,
      };
    });
  }

  static async recordDockVisit(user: SecurityUserContext, appId: string): Promise<{ recentAppIds: string[] }> {
    requireDbOnline('apps.recordDockVisit');
    const cleanId = String(appId || '').trim().toLowerCase();
    if (!VALID_DOCK_APP_IDS.has(cleanId)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Invalid dock application identifier.' };
    }
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const curRes = await client.query(
        `SELECT recent_app_ids
         FROM user_dock_preferences
         WHERE tenant_id = $1 AND user_id = $2
         FOR UPDATE`,
        [user.tenantId, user.id]
      );
      const existing: string[] = curRes.rows[0] && Array.isArray(curRes.rows[0].recent_app_ids)
        ? curRes.rows[0].recent_app_ids.filter((id: unknown) => typeof id === 'string' && VALID_DOCK_APP_IDS.has(id))
        : [];
      const next = existing.includes(cleanId) ? existing : [...existing, cleanId].slice(-26);
      await client.query(
        `INSERT INTO user_dock_preferences (tenant_id, user_id, recent_app_ids, cleared_at, updated_at)
         VALUES ($1, $2, $3::jsonb, NULL, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, user_id)
         DO UPDATE SET recent_app_ids = EXCLUDED.recent_app_ids, cleared_at = NULL, updated_at = CURRENT_TIMESTAMP`,
        [user.tenantId, user.id, JSON.stringify(next)]
      );
      return { recentAppIds: next };
    });
  }

  static async removeDockApp(user: SecurityUserContext, appId: string): Promise<{ recentAppIds: string[] }> {
    requireDbOnline('apps.removeDockApp');
    const cleanId = String(appId || '').trim().toLowerCase();
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const curRes = await client.query(
        `SELECT recent_app_ids
         FROM user_dock_preferences
         WHERE tenant_id = $1 AND user_id = $2
         FOR UPDATE`,
        [user.tenantId, user.id]
      );
      const existing: string[] = curRes.rows[0] && Array.isArray(curRes.rows[0].recent_app_ids)
        ? curRes.rows[0].recent_app_ids
        : [];
      const next = existing.filter((id) => id !== cleanId);
      await client.query(
        `INSERT INTO user_dock_preferences (tenant_id, user_id, recent_app_ids, updated_at)
         VALUES ($1, $2, $3::jsonb, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, user_id)
         DO UPDATE SET recent_app_ids = EXCLUDED.recent_app_ids, updated_at = CURRENT_TIMESTAMP`,
        [user.tenantId, user.id, JSON.stringify(next)]
      );
      return { recentAppIds: next };
    });
  }

  static async clearUserDock(user: SecurityUserContext): Promise<{ recentAppIds: string[]; clearedAt: string }> {
    requireDbOnline('apps.clearUserDock');
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO user_dock_preferences (tenant_id, user_id, recent_app_ids, cleared_at, updated_at)
         VALUES ($1, $2, '[]'::jsonb, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id, user_id)
         DO UPDATE SET recent_app_ids = '[]'::jsonb, cleared_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         RETURNING cleared_at`,
        [user.tenantId, user.id]
      );
      return {
        recentAppIds: [],
        clearedAt: res.rows[0]?.cleared_at
          ? new Date(res.rows[0].cleared_at).toISOString()
          : new Date().toISOString(),
      };
    });
  }
}
