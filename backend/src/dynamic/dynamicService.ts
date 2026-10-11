import { pool, getDbStatus } from '../db/client.js';

export class DynamicService {
  static async initSchema() {
    const status = await getDbStatus();
    if (!status.connected) return;

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS system_actions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          action_name VARCHAR(128) NOT NULL,
          module VARCHAR(128) NOT NULL,
          payload JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("[DYNAMIC] Schema initialized.");
    } catch (err) {
      console.error("[DYNAMIC] Schema init error:", err);
    }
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
