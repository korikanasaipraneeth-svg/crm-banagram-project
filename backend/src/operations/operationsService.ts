import { EventEmitter } from 'events';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

export const operationsEventEmitter = new EventEmitter();
operationsEventEmitter.setMaxListeners(100);

export class OperationsService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (normalizeRole(user.role) === UserRole.CUSTOMER) {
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

  static async listSubscriptions(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('operations.listSubscriptions');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM subscriptions WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 200`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createSubscription(
    user: SecurityUserContext,
    input: { customerId?: string; customerName: string; planName: string; billingCycle?: string; amount: number; nextBillingDate?: string }
  ) {
    this.assertInternalUser(user);
    if (!input.customerName?.trim() || !input.planName?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'customerName and planName are required.' };
    }
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'amount must be a valid non-negative number.' };
    }
    const cycle = ['MONTHLY', 'QUARTERLY', 'ANNUAL'].includes(String(input.billingCycle || '').toUpperCase())
      ? String(input.billingCycle).toUpperCase()
      : 'MONTHLY';
    requireDbOnline('operations.createSubscription');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const nextDate = input.nextBillingDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      const res = await client.query(
        `INSERT INTO subscriptions (
          id, tenant_id, customer_id, customer_name, plan_name, billing_cycle, amount, status, next_billing_date, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8,$9) RETURNING *`,
        [id, user.tenantId, input.customerId || null, input.customerName.trim(), input.planName.trim(), cycle, amount, nextDate, user.name]
      );
      const row = res.rows[0];
      operationsEventEmitter.emit('update', { type: 'SUBSCRIPTION_UPDATED', organizationId: user.tenantId, subscription: row });
      return row;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async updateSubscriptionStatus(user: SecurityUserContext, id: string, status: string) {
    this.assertInternalUser(user);
    const normalized = String(status || '').trim().toUpperCase();
    if (!['ACTIVE', 'PAUSED', 'CANCELLED', 'RENEWED'].includes(normalized)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Invalid subscription status.' };
    }
    requireDbOnline('operations.updateSubscriptionStatus');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const nextStatus = normalized === 'RENEWED' ? 'ACTIVE' : normalized;
      const res = await client.query(
        `UPDATE subscriptions
         SET status = $1,
             next_billing_date = CASE WHEN $2 = 'RENEWED' THEN (next_billing_date + INTERVAL '30 days')::date ELSE next_billing_date END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND tenant_id = $4 RETURNING *`,
        [nextStatus, normalized, id, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Subscription not found.' };
      const row = res.rows[0];
      operationsEventEmitter.emit('update', { type: 'SUBSCRIPTION_UPDATED', organizationId: user.tenantId, subscription: row });
      return row;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listOrgRooms(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('operations.listOrgRooms');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      let res = await client.query(
        `SELECT * FROM org_chat_rooms WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 100`,
        [user.tenantId]
      );
      if (res.rows.length === 0) {
        await client.query(
          `INSERT INTO org_chat_rooms (id, tenant_id, name, room_type, members, created_by)
           VALUES ($1, $2, '#general', 'CHANNEL', $3::jsonb, $4),
                  ($5, $2, '#org-updates', 'CHANNEL', $3::jsonb, $4)
           ON CONFLICT (id) DO NOTHING`,
          [`room-gen-${user.tenantId}`, user.tenantId, JSON.stringify([user.name]), user.name, `room-upd-${user.tenantId}`]
        );
        res = await client.query(
          `SELECT * FROM org_chat_rooms WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 100`,
          [user.tenantId]
        );
      }
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createOrgRoom(user: SecurityUserContext, input: { name: string; roomType?: string; members?: string[] }) {
    this.assertInternalUser(user);
    if (!input.name?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Room name is required.' };
    }
    requireDbOnline('operations.createOrgRoom');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const roomType = input.roomType === 'DIRECT' ? 'DIRECT' : 'CHANNEL';
      const members = Array.from(new Set([user.name, ...(Array.isArray(input.members) ? input.members : [])]));
      const res = await client.query(
        `INSERT INTO org_chat_rooms (id, tenant_id, name, room_type, members, created_by)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6) RETURNING *`,
        [id, user.tenantId, input.name.trim(), roomType, JSON.stringify(members), user.name]
      );
      const row = res.rows[0];
      operationsEventEmitter.emit('update', { type: 'ORG_CHAT_ROOM_CREATED', organizationId: user.tenantId, room: row });
      return row;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listOrgRoomMessages(user: SecurityUserContext, roomId: string) {
    this.assertInternalUser(user);
    requireDbOnline('operations.listOrgRoomMessages');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM org_chat_messages WHERE tenant_id = $1 AND room_id = $2 ORDER BY created_at ASC LIMIT 200`,
        [user.tenantId, roomId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async postOrgRoomMessage(user: SecurityUserContext, roomId: string, body: string) {
    this.assertInternalUser(user);
    if (!body?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Message body is required.' };
    }
    requireDbOnline('operations.postOrgRoomMessage');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `omsg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO org_chat_messages (id, tenant_id, room_id, sender_id, sender_name, body)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [id, user.tenantId, roomId, user.id, user.name, body.trim()]
      );
      const row = res.rows[0];
      operationsEventEmitter.emit('update', {
        type: 'ORG_CHAT_MESSAGE_CREATED',
        organizationId: user.tenantId,
        roomId,
        message: row,
      });
      return row;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
