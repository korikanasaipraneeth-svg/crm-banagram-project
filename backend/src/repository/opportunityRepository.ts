import { pool } from '../db/client.js';

export interface OpportunityData {
  id?: string;
  customer_id?: string;
  title: string;
  value?: number;
  stage?: string;
}

export class OpportunityRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('app.tenant_id', $1, true)`, [tenantId]);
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

  static async createOpportunity(tenantId: string, data: OpportunityData) {
    return this.executeWithTenant(tenantId, async (client) => {
      const id = data.id || `opp-${Date.now()}`;
      const stage = data.stage || 'qualification';
      const value = data.value || 0;
      
      const res = await client.query(
        `INSERT INTO opportunities (id, tenant_id, customer_id, title, value, stage)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [id, tenantId, data.customer_id || null, data.title, value, stage]
      );
      return res.rows[0];
    });
  }

  static async getOpportunities(tenantId: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      const res = await client.query(`SELECT * FROM opportunities WHERE tenant_id = $1 ORDER BY created_at DESC`, [tenantId]);
      return res.rows;
    });
  }

  static async updateOpportunityStage(tenantId: string, oppId: string, stage: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      const res = await client.query(
        `UPDATE opportunities SET stage = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
        [stage, oppId, tenantId]
      );
      return res.rows[0] || null;
    });
  }
}
