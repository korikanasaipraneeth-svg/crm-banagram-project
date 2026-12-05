import { pool } from '../db/client.js';

export interface LeadData {
  id?: string;
  name: string;
  email: string;
  company: string;
  status?: string;
  phone?: string;
}

export class LeadRepository {
  /**
   * Executes a query securely isolated to the provided tenantId using PostgreSQL RLS.
   */
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Set the local transaction variable for RLS using set_config to allow parameterization
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`, [tenantId]);
      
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

  static async createLead(tenantId: string, ownerId: string | null, data: LeadData) {
    return this.executeWithTenant(tenantId, async (client) => {
      const id = data.id || `lead-${Date.now()}`;
      const status = data.status || 'New';
      
      const res = await client.query(
        `INSERT INTO leads (id, tenant_id, name, email, company, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [id, tenantId, data.name, data.email || null, data.company, status, ownerId]
      );
      return res.rows[0];
    });
  }

  static async getLeads(tenantId: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      // Fail-safe: Explicit WHERE clause to mitigate superuser BYPASSRLS if misconfigured
      const res = await client.query(`SELECT * FROM leads WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 500`, [tenantId]);
      return res.rows;
    });
  }

  static async getLeadById(tenantId: string, leadId: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      const res = await client.query(`SELECT * FROM leads WHERE id = $1 AND tenant_id = $2`, [leadId, tenantId]);
      return res.rows[0] || null;
    });
  }

  static async updateLead(tenantId: string, leadId: string, updates: Partial<LeadData>) {
    return this.executeWithTenant(tenantId, async (client) => {
      const fields: string[] = [];
      const values: any[] = [];
      let paramIdx = 1;

      if (updates.name) { fields.push(`name = $${paramIdx++}`); values.push(updates.name); }
      if (updates.email) { fields.push(`email = $${paramIdx++}`); values.push(updates.email); }
      if (updates.company) { fields.push(`company = $${paramIdx++}`); values.push(updates.company); }
      if (updates.status) { fields.push(`status = $${paramIdx++}`); values.push(updates.status); }

      if (fields.length === 0) return this.getLeadById(tenantId, leadId);

      fields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(leadId);
      values.push(tenantId);

      const res = await client.query(
        `UPDATE leads SET ${fields.join(', ')} WHERE id = $${paramIdx} AND tenant_id = $${paramIdx + 1} RETURNING *`,
        values
      );
      return res.rows[0] || null;
    });
  }
}
