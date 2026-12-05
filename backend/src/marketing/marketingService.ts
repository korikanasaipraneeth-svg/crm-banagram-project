import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole } from '../security/authorizationPolicy.js';

export class MarketingService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (user.role === UserRole.CUSTOMER || String(user.role).toLowerCase() === 'customer') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access marketing or WhatsApp console.' };
    }
  }

  static async listWhatsAppMessages(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('marketing.listWhatsApp');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM whatsapp_messages WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 200`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async sendWhatsAppMessage(
    user: SecurityUserContext,
    input: { customerId?: string; contactName: string; phoneNumber: string; templateName?: string; body: string }
  ) {
    this.assertInternalUser(user);
    if (!input.phoneNumber?.trim() || !input.body?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'phoneNumber and body are required.' };
    }
    requireDbOnline('marketing.sendWhatsApp');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `wa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO whatsapp_messages (
          id, tenant_id, customer_id, contact_name, phone_number, direction, template_name, body, status, sent_by
        ) VALUES ($1,$2,$3,$4,$5,'OUTBOUND',$6,$7,'SENT',$8) RETURNING *`,
        [
          id,
          user.tenantId,
          input.customerId || null,
          input.contactName?.trim() || input.phoneNumber.trim(),
          input.phoneNumber.trim(),
          input.templateName || null,
          input.body.trim(),
          user.name,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listCampaigns(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('marketing.listCampaigns');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM email_campaigns WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createCampaign(
    user: SecurityUserContext,
    input: { name: string; subject: string; segment?: string; body: string }
  ) {
    this.assertInternalUser(user);
    if (!input.name?.trim() || !input.subject?.trim() || !input.body?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'name, subject, and body are required.' };
    }
    requireDbOnline('marketing.createCampaign');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `cmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO email_campaigns (
          id, tenant_id, name, subject, segment, body, status, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,'DRAFT',$7) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.subject.trim(),
          input.segment || 'ALL_LEADS',
          input.body.trim(),
          user.name,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async sendCampaign(user: SecurityUserContext, campaignId: string) {
    this.assertInternalUser(user);
    requireDbOnline('marketing.sendCampaign');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const cmpRes = await client.query(
        `SELECT * FROM email_campaigns WHERE id = $1 AND tenant_id = $2`,
        [campaignId, user.tenantId]
      );
      if (cmpRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Campaign not found.' };
      const seg = cmpRes.rows[0].segment;
      const countSql =
        seg === 'CUSTOMERS'
          ? `SELECT COUNT(*)::int AS cnt FROM customers WHERE tenant_id = $1 AND email IS NOT NULL`
          : `SELECT COUNT(*)::int AS cnt FROM leads WHERE tenant_id = $1 AND email IS NOT NULL`;
      const cntRes = await client.query(countSql, [user.tenantId]);
      const recipients = Number(cntRes.rows[0]?.cnt || 0);

      const upd = await client.query(
        `UPDATE email_campaigns
         SET status = 'SENT', recipients_count = $1, sent_count = $1, sent_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND tenant_id = $3
         RETURNING *`,
        [recipients, campaignId, user.tenantId]
      );
      return upd.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
