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

      const notifCheck = await pool.query('SELECT COUNT(*) FROM team_notifications');
      if (parseInt(notifCheck.rows[0].count, 10) === 0) {
        await pool.query(`
          INSERT INTO team_notifications (id, organization_id, team_name, user_id, title, message, type, read, action_url, created_at)
          VALUES 
          ('notif-01', 'tenant-acme', 'Commercial Sales Squad', NULL, 'Urgent Overdue Follow-up', 'BioHealth Labs contract follow-up is 1 day overdue. Action required.', 'warning', false, '/app/team/customers', NOW() - INTERVAL '2 hours'),
          ('notif-02', 'tenant-acme', 'Commercial Sales Squad', NULL, 'Quota Velocity Milestone', 'Commercial Sales Squad has reached 47/50 calls (94% of daily target). Only 3 calls remaining!', 'success', false, '/app/team/performance', NOW() - INTERVAL '3 hours'),
          ('notif-03', 'tenant-acme', 'Commercial Sales Squad', NULL, 'Escalation Under Review', 'Sales Manager David Kim opened review for Apex Cloud Systems escalation ($86,000).', 'info', true, '/app/team/tickets', NOW() - INTERVAL '4 hours')
        `);
      }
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
