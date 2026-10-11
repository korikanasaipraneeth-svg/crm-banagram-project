const fs = require('fs');
const path = require('path');

const repoDir = 'C:/Users/korik/OneDrive/Desktop/ARSP-CRM/backend/src/repository';

const templates = {
  TicketRepository: `import { pool } from '../db/client.js';
export class TicketRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect(); try { await client.query('BEGIN'); await client.query(\`SELECT set_config('app.tenant_id', $1, true)\`, [tenantId]); const result = await queryFn(client); await client.query('COMMIT'); return result; } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  }
  static async getTickets(tenantId: string, userId?: string | null) {
    return this.executeWithTenant(tenantId, async (client) => {
      const q = userId ? \`SELECT * FROM tickets WHERE tenant_id = $1 AND owner_id = $2 ORDER BY created_at DESC\` : \`SELECT * FROM tickets WHERE tenant_id = $1 ORDER BY created_at DESC\`;
      const p = userId ? [tenantId, userId] : [tenantId];
      const res = await client.query(q, p); return res.rows;
    });
  }
}`,

  OrderRepository: `import { pool } from '../db/client.js';
export class OrderRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect(); try { await client.query('BEGIN'); await client.query(\`SELECT set_config('app.tenant_id', $1, true)\`, [tenantId]); const result = await queryFn(client); await client.query('COMMIT'); return result; } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  }
  static async getOrders(tenantId: string, userId?: string | null) {
    return this.executeWithTenant(tenantId, async (client) => {
      const q = userId ? \`SELECT * FROM orders WHERE tenant_id = $1 AND owner_id = $2 ORDER BY created_at DESC\` : \`SELECT * FROM orders WHERE tenant_id = $1 ORDER BY created_at DESC\`;
      const p = userId ? [tenantId, userId] : [tenantId];
      const res = await client.query(q, p); return res.rows;
    });
  }
}`,

  InvoiceRepository: `import { pool } from '../db/client.js';
export class InvoiceRepository {
  private static async executeWithTenant<T>(tenantId: string, queryFn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect(); try { await client.query('BEGIN'); await client.query(\`SELECT set_config('app.tenant_id', $1, true)\`, [tenantId]); const result = await queryFn(client); await client.query('COMMIT'); return result; } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  }
  static async getInvoices(tenantId: string, userId?: string | null) {
    return this.executeWithTenant(tenantId, async (client) => {
      const q = userId ? \`SELECT * FROM invoices WHERE tenant_id = $1 AND owner_id = $2 ORDER BY created_at DESC\` : \`SELECT * FROM invoices WHERE tenant_id = $1 ORDER BY created_at DESC\`;
      const p = userId ? [tenantId, userId] : [tenantId];
      const res = await client.query(q, p); return res.rows;
    });
  }
}`
};

Object.keys(templates).forEach(name => {
  const file = path.join(repoDir, name.charAt(0).toLowerCase() + name.slice(1) + '.ts');
  fs.writeFileSync(file, templates[name]);
  console.log('Created:', file);
});
