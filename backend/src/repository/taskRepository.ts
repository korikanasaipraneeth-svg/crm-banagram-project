import { pool } from '../db/client.js';

export interface TaskData {
  id?: string;
  title: string;
  description?: string;
  due_date?: string;
  priority?: string;
  status?: string;
}

export class TaskRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
      const result = await queryFn(client);
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  static async createTask(tenantId: string, ownerId: string | null, data: TaskData) {
    return this.executeWithTenant(tenantId, async (client) => {
      const id = data.id || `task-${Date.now()}`;
      const res = await client.query(
        `INSERT INTO tasks (id, tenant_id, title, description, due_date, priority, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [id, tenantId, data.title, data.description || null, data.due_date || null, data.priority || 'Medium', data.status || 'Pending', ownerId]
      );
      return res.rows[0];
    });
  }

  static async getTasks(tenantId: string, userId?: string | null, filter?: { status?: string; priority?: string }) {
    let query = `SELECT * FROM tasks WHERE (tenant_id = $1 OR organization_id = $1)`;
    const params: any[] = [tenantId];
    let idx = 2;

    if (userId) {
      query += ` AND (owner_id = $${idx} OR assignee_id = $${idx})`;
      params.push(userId);
      idx++;
    }

    if (filter?.status) {
      query += ` AND status = $${idx}`;
      params.push(filter.status);
      idx++;
    }

    if (filter?.priority) {
      query += ` AND priority = $${idx}`;
      params.push(filter.priority);
      idx++;
    }

    query += ` ORDER BY created_at DESC`;
    const res = await pool.query(query, params);
    return res.rows;
  }

  static async updateTask(tenantId: string, taskId: string, ownerId: string | null, updates: Partial<TaskData>) {
    return this.executeWithTenant(tenantId, async (client) => {
      // IDOR constraint: Ensure the record belongs to the ownerId
      const check = await client.query(`SELECT * FROM tasks WHERE id = $1 AND tenant_id = $2`, [taskId, tenantId]);
      if (check.rows.length === 0) return null;
      if (ownerId && check.rows[0].owner_id !== ownerId) throw new Error("IDOR Protection: Not authorized to update this task.");

      const fields: string[] = [];
      const values: any[] = [];
      let paramIdx = 1;

      if (updates.title) { fields.push(`title = $${paramIdx++}`); values.push(updates.title); }
      if (updates.status) { fields.push(`status = $${paramIdx++}`); values.push(updates.status); }

      if (fields.length === 0) return check.rows[0];

      fields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(taskId, tenantId);

      const res = await client.query(
        `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${paramIdx} AND tenant_id = $${paramIdx+1} RETURNING *`,
        values
      );
      return res.rows[0];
    });
  }
}
