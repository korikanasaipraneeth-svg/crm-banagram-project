import { pool, getDbStatus } from '../db/client.js';

export class DynamicService {
  /**
   * Verifies database readiness without executing runtime DDL or seeding.
   * Schema changes must be applied via database/migrations/ and backend/src/db/migrator.ts.
   */
  static async initSchema() {
    const status = await getDbStatus();
    if (!status.connected) {
      console.warn('[DYNAMIC] Database offline during startup verification.');
      return;
    }
    console.log('[DYNAMIC] Database connection verified (migrations managed externally).');
  }

  static async dispatchAction(actionName: string, module: string, payload: any = {}) {
    const status = await getDbStatus();
    if (!status.connected) {
      throw { status: 503, message: 'Database service is currently unavailable.' };
    }

    try {
      const res = await pool.query(
        `INSERT INTO system_actions (action_name, module, payload) VALUES ($1, $2, $3) RETURNING id`,
        [actionName, module, JSON.stringify(payload)]
      );
      return { success: true, id: res.rows[0].id, message: `${actionName} executed successfully.` };
    } catch (err: any) {
      console.error('[DYNAMIC] Error inserting system action:', err);
      throw { status: 500, message: 'Database error executing action.' };
    }
  }
}
