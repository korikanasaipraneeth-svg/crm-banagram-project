import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole } from '../security/authorizationPolicy.js';

export class OperationsService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (user.role === UserRole.CUSTOMER || String(user.role).toLowerCase() === 'customer') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access internal operations.' };
    }
  }

  static async listDocSigns(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('operations.listDocSigns');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM doc_signature_requests WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createDocSign(
    user: SecurityUserContext,
    input: { documentTitle: string; signerName: string; signerEmail: string; relatedEntity?: string }
  ) {
    this.assertInternalUser(user);
    if (!input.documentTitle?.trim() || !input.signerName?.trim() || !input.signerEmail?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'documentTitle, signerName, and signerEmail are required.' };
    }
    requireDbOnline('operations.createDocSign');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `sig-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO doc_signature_requests (
          id, tenant_id, document_title, signer_name, signer_email, related_entity, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7) RETURNING *`,
        [
          id,
          user.tenantId,
          input.documentTitle.trim(),
          input.signerName.trim(),
          input.signerEmail.trim(),
          input.relatedEntity?.trim() || null,
          user.name,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async signDocument(user: SecurityUserContext, id: string, signatureText: string) {
    this.assertInternalUser(user);
    if (!signatureText?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Signature text is required.' };
    }
    requireDbOnline('operations.signDocument');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE doc_signature_requests
         SET status = 'SIGNED', signature_text = $1, signed_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND tenant_id = $3
         RETURNING *`,
        [signatureText.trim(), id, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Signature request not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listPlanning(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('operations.listPlanning');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM planning_slots WHERE tenant_id = $1 ORDER BY start_date ASC, created_at DESC LIMIT 200`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createPlanningSlot(
    user: SecurityUserContext,
    input: { title: string; assigneeName: string; planType?: string; startDate: string; endDate: string; allocatedHours?: number; notes?: string }
  ) {
    this.assertInternalUser(user);
    if (!input.title?.trim() || !input.startDate || !input.endDate) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'title, startDate, and endDate are required.' };
    }
    if (new Date(`${input.endDate}T00:00:00Z`) < new Date(`${input.startDate}T00:00:00Z`)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'endDate cannot be before startDate.' };
    }
    requireDbOnline('operations.createPlanningSlot');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `pln-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO planning_slots (
          id, tenant_id, title, assignee_name, plan_type, start_date, end_date, allocated_hours, status, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PLANNED',$9) RETURNING *`,
        [
          id,
          user.tenantId,
          input.title.trim(),
          input.assigneeName?.trim() || user.name,
          input.planType || 'Feature Plan',
          input.startDate,
          input.endDate,
          Number(input.allocatedHours ?? 8),
          input.notes?.trim() || null,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async updatePlanningStatus(user: SecurityUserContext, id: string, status: string) {
    this.assertInternalUser(user);
    requireDbOnline('operations.updatePlanningStatus');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE planning_slots SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
        [status, id, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Planning slot not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async getUnifiedAnalytics(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('operations.getUnifiedAnalytics');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const [leadsRes, dealsRes, custRes, invRes, tktRes, taskRes, prodRes] = await Promise.all([
        client.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'Converted')::int AS converted FROM leads WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total, COALESCE(SUM(value), 0)::numeric AS pipeline_value, COALESCE(SUM(value) FILTER (WHERE status = 'WON'), 0)::numeric AS won_value FROM deals WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total FROM customers WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total, COALESCE(SUM(amount) FILTER (WHERE UPPER(status) = 'PAID'), 0)::numeric AS paid_revenue FROM invoices WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE UPPER(status) IN ('OPEN', 'IN_PROGRESS'))::int AS open_tickets FROM tickets WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed FROM tasks WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT COUNT(*)::int AS total FROM products WHERE tenant_id = $1`, [user.tenantId]),
      ]);
      return {
        leads: leadsRes.rows[0],
        deals: dealsRes.rows[0],
        customers: custRes.rows[0],
        invoices: invRes.rows[0],
        tickets: tktRes.rows[0],
        tasks: taskRes.rows[0],
        products: prodRes.rows[0],
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
