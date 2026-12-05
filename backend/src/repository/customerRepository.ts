import { pool } from '../db/client.js';

export interface CustomerData {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  status?: string;
}

export class CustomerRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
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

  static async createCustomer(tenantId: string, ownerId: string | null, data: CustomerData) {
    return this.executeWithTenant(tenantId, async (client) => {
      const id = data.id || `customer-${Date.now()}`;
      const status = data.status || 'active';
      
      const res = await client.query(
        `INSERT INTO customers (id, tenant_id, name, email, phone, company, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [id, tenantId, data.name, data.email || null, data.phone || null, data.company || null, status, ownerId]
      );
      return res.rows[0];
    });
  }

  static async getCustomers(tenantId: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      const res = await client.query(`SELECT * FROM customers WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 500`, [tenantId]);
      return res.rows;
    });
  }

  static async getCustomerById(tenantId: string, customerId: string) {
    return this.executeWithTenant(tenantId, async (client) => {
      const res = await client.query(`SELECT * FROM customers WHERE id = $1 AND tenant_id = $2`, [customerId, tenantId]);
      return res.rows[0] || null;
    });
  }

  static async updateCustomer(tenantId: string, customerId: string, updates: Partial<CustomerData>) {
    return this.executeWithTenant(tenantId, async (client) => {
      const fields: string[] = [];
      const values: any[] = [];
      let paramIdx = 1;

      if (updates.name !== undefined) { fields.push(`name = $${paramIdx++}`); values.push(updates.name); }
      if (updates.email !== undefined) { fields.push(`email = $${paramIdx++}`); values.push(updates.email); }
      if (updates.phone !== undefined) { fields.push(`phone = $${paramIdx++}`); values.push(updates.phone); }
      if (updates.company !== undefined) { fields.push(`company = $${paramIdx++}`); values.push(updates.company); }
      if (updates.status !== undefined) { fields.push(`status = $${paramIdx++}`); values.push(updates.status); }

      if (fields.length === 0) return this.getCustomerById(tenantId, customerId);

      fields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(customerId); 

      const res = await client.query(
        `UPDATE customers SET ${fields.join(', ')} WHERE id = $${paramIdx} AND tenant_id = $${paramIdx + 1} RETURNING *`,
        [...values, tenantId] // Pass tenantId securely to prevent IDOR bypassing via single parameter
      );
      return res.rows[0] || null;
    });
  }
}
