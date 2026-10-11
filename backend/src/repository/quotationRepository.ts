import { pool } from '../db/client.js';

export interface QuotationData {
  id?: string;
  title: string;
  customer_id?: string;
  total_amount: number;
  discount_pct?: number;
  status?: string;
}

export class QuotationRepository {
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

  static async createQuotation(tenantId: string, ownerId: string | null, data: QuotationData) {
    return this.executeWithTenant(tenantId, async (client) => {
      const id = data.id || `quote-${Date.now()}`;
      const res = await client.query(
        `INSERT INTO quotations (id, tenant_id, title, customer_id, total_amount, discount_pct, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [id, tenantId, data.title, data.customer_id || null, data.total_amount, data.discount_pct || 0, data.status || 'Draft', ownerId]
      );
      return res.rows[0];
    });
  }

  static async getQuotations(tenantId: string, userId?: string | null) {
    return this.executeWithTenant(tenantId, async (client) => {
      if (userId) {
         const res = await client.query(`SELECT * FROM quotations WHERE tenant_id = $1 AND owner_id = $2 ORDER BY created_at DESC`, [tenantId, userId]);
         return res.rows;
      }
      const res = await client.query(`SELECT * FROM quotations WHERE tenant_id = $1 ORDER BY created_at DESC`, [tenantId]);
      return res.rows;
    });
  }
}
