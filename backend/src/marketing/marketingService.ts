import { EventEmitter } from 'events';
import { isDbOnline, pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

export const marketingEventEmitter = new EventEmitter();
marketingEventEmitter.setMaxListeners(100);

const memoryWhatsAppMessages: any[] = [];
const memoryWhatsAppConfigs = new Map<string, any>();

function normalizePhoneDigits(phone: string): string {
  return String(phone || '').replace(/[^\d]/g, '');
}

/**
 * Ported from wacrm phone-utils: normalize arbitrary phone inputs to E.164 digits (+XXXXXXXXXXX).
 */
export function sanitizePhoneForMeta(phone: string): string {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  return digits.startsWith('+') ? digits : `+${digits}`;
}

export function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{6,14}$/.test(phone);
}

function buildWaUrl(phone: string, body: string): string | null {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

async function resolveWhatsAppCredentials(client: any | null, tenantId: string): Promise<{
  source: 'tenant' | 'env' | 'none';
  phoneNumberId: string;
  wabaId: string;
  accessToken: string;
  verifyToken: string;
  displayPhone: string;
  status: string;
}> {
  if (client) {
    const cfgRes = await client.query(
      `SELECT waba_id, phone_number_id, access_token, verify_token, display_phone, status FROM whatsapp_config WHERE tenant_id = $1 LIMIT 1`,
      [tenantId]
    ).catch(() => ({ rows: [] }));
    if (cfgRes.rows.length > 0 && cfgRes.rows[0].phone_number_id && cfgRes.rows[0].access_token) {
      const r = cfgRes.rows[0];
      return {
        source: 'tenant',
        phoneNumberId: r.phone_number_id,
        wabaId: r.waba_id || '',
        accessToken: r.access_token,
        verifyToken: r.verify_token || '',
        displayPhone: r.display_phone || '',
        status: r.status || 'CONNECTED',
      };
    }
  } else {
    const memCfg = memoryWhatsAppConfigs.get(tenantId);
    if (memCfg?.phone_number_id && memCfg?.access_token) {
      return {
        source: 'tenant',
        phoneNumberId: memCfg.phone_number_id,
        wabaId: memCfg.waba_id || '',
        accessToken: memCfg.access_token,
        verifyToken: memCfg.verify_token || '',
        displayPhone: memCfg.display_phone || '',
        status: memCfg.status || 'CONNECTED',
      };
    }
  }
  const envToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
  const envPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  if (envToken && envPhoneId) {
    return {
      source: 'env',
      phoneNumberId: envPhoneId,
      wabaId: process.env.WHATSAPP_WABA_ID || '',
      accessToken: envToken,
      verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
      displayPhone: '',
      status: 'CONNECTED',
    };
  }
  return {
    source: 'none',
    phoneNumberId: '',
    wabaId: '',
    accessToken: '',
    verifyToken: '',
    displayPhone: '',
    status: 'NOT_CONFIGURED',
  };
}

export class MarketingService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (normalizeRole(user.role) === UserRole.CUSTOMER) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access marketing or WhatsApp console.' };
    }
  }

  static async listWhatsAppMessages(user: SecurityUserContext) {
    this.assertInternalUser(user);
    if (!isDbOnline()) {
      return memoryWhatsAppMessages
        .filter((m) => m.tenant_id === user.tenantId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 200);
    }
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

  static async getWhatsAppConfig(user: SecurityUserContext) {
    this.assertInternalUser(user);
    if (!isDbOnline()) {
      const creds = await resolveWhatsAppCredentials(null, user.tenantId);
      return {
        configured: creds.source !== 'none',
        source: creds.source,
        phoneNumberId: creds.phoneNumberId,
        wabaId: creds.wabaId,
        displayPhone: creds.displayPhone,
        verifyToken: creds.verifyToken,
        hasAccessToken: Boolean(creds.accessToken),
        status: creds.status,
      };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const creds = await resolveWhatsAppCredentials(client, user.tenantId);
      return {
        configured: creds.source !== 'none',
        source: creds.source,
        phoneNumberId: creds.phoneNumberId,
        wabaId: creds.wabaId,
        displayPhone: creds.displayPhone,
        verifyToken: creds.verifyToken,
        hasAccessToken: Boolean(creds.accessToken),
        status: creds.status,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async saveWhatsAppConfig(
    user: SecurityUserContext,
    input: { phoneNumberId: string; accessToken: string; wabaId?: string; verifyToken?: string; testConnection?: boolean }
  ) {
    this.assertInternalUser(user);
    const phoneNumberId = String(input.phoneNumberId || '').trim();
    const accessToken = String(input.accessToken || '').trim();
    const wabaId = String(input.wabaId || '').trim();
    const verifyToken = String(input.verifyToken || '').trim();

    if (!phoneNumberId || !accessToken) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'phoneNumberId and accessToken are required.' };
    }
    if (!/^\d{6,30}$/.test(phoneNumberId)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Phone Number ID must be a numeric Meta Phone Number ID (not an email address).' };
    }

    let displayPhone = '';
    let status = 'CONNECTED';
    let lastError: string | null = null;

    if (input.testConnection !== false) {
      try {
        const resp = await fetch(
          `https://graph.facebook.com/v19.0/${encodeURIComponent(phoneNumberId)}?fields=display_phone_number,verified_name`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const json: any = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          throw {
            status: 400,
            code: 'META_API_ERROR',
            message: json?.error?.message || `Meta Graph API returned HTTP ${resp.status}`,
          };
        }
        displayPhone = json?.display_phone_number || '';
      } catch (err: any) {
        if (err?.code === 'META_API_ERROR') throw err;
        status = 'ERROR';
        lastError = err?.message || 'Unable to reach Meta Graph API.';
        throw { status: 502, code: 'META_API_UNREACHABLE', message: lastError };
      }
    }

    if (!isDbOnline()) {
      const id = `wacfg-${user.tenantId.slice(0, 24)}`;
      memoryWhatsAppConfigs.set(user.tenantId, {
        id,
        tenant_id: user.tenantId,
        waba_id: wabaId || null,
        phone_number_id: phoneNumberId,
        access_token: accessToken,
        verify_token: verifyToken || null,
        display_phone: displayPhone || null,
        status,
        last_error: lastError,
        updated_by: user.name,
        updated_at: new Date().toISOString(),
      });
      return { configured: true, source: 'tenant', phoneNumberId, wabaId, displayPhone, verifyToken, hasAccessToken: true, status };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `wacfg-${user.tenantId.slice(0, 24)}`;
      await client.query(
        `INSERT INTO whatsapp_config (id, tenant_id, waba_id, phone_number_id, access_token, verify_token, display_phone, status, last_error, updated_by, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id) DO UPDATE SET
           waba_id = EXCLUDED.waba_id,
           phone_number_id = EXCLUDED.phone_number_id,
           access_token = EXCLUDED.access_token,
           verify_token = EXCLUDED.verify_token,
           display_phone = EXCLUDED.display_phone,
           status = EXCLUDED.status,
           last_error = EXCLUDED.last_error,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP`,
        [id, user.tenantId, wabaId || null, phoneNumberId, accessToken, verifyToken || null, displayPhone || null, status, lastError, user.name]
      );
      return { configured: true, source: 'tenant', phoneNumberId, wabaId, displayPhone, verifyToken, hasAccessToken: true, status };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteWhatsAppConfig(user: SecurityUserContext) {
    this.assertInternalUser(user);
    if (!isDbOnline()) {
      memoryWhatsAppConfigs.delete(user.tenantId);
      return { success: true };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      await client.query(`DELETE FROM whatsapp_config WHERE tenant_id = $1`, [user.tenantId]);
      return { success: true };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async broadcastWhatsAppTemplate(
    user: SecurityUserContext,
    input: {
      recipients: Array<{ customerId?: string; contactName?: string; phoneNumber: string }>;
      templateName?: string;
      body: string;
    }
  ) {
    this.assertInternalUser(user);
    const recipients = Array.isArray(input.recipients) ? input.recipients : [];
    const body = String(input.body || '').trim();
    if (recipients.length === 0 || !body) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'recipients and body are required.' };
    }
    const results: Array<{ phoneNumber: string; contactName: string; status: 'sent' | 'failed'; error?: string }> = [];
    let sentCount = 0;
    let failedCount = 0;

    for (const r of recipients) {
      const sanitized = sanitizePhoneForMeta(r.phoneNumber);
      const contactName = r.contactName?.trim() || r.phoneNumber;
      if (!isValidE164(sanitized)) {
        results.push({ phoneNumber: r.phoneNumber, contactName, status: 'failed', error: 'Invalid E.164 phone format' });
        failedCount++;
        continue;
      }
      try {
        await this.sendWhatsAppMessage(user, {
          customerId: r.customerId,
          contactName,
          phoneNumber: sanitized,
          templateName: input.templateName,
          body,
        });
        results.push({ phoneNumber: sanitized, contactName, status: 'sent' });
        sentCount++;
      } catch (err: any) {
        results.push({ phoneNumber: sanitized, contactName, status: 'failed', error: err?.message || 'Send failed' });
        failedCount++;
      }
    }

    return { total: recipients.length, sent: sentCount, failed: failedCount, results };
  }

  static async sendWhatsAppMessage(
    user: SecurityUserContext,
    input: { customerId?: string; contactName: string; phoneNumber: string; templateName?: string; body: string }
  ) {
    this.assertInternalUser(user);
    if (!input.phoneNumber?.trim() || !input.body?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'phoneNumber and body are required.' };
    }
    const dbOnline = isDbOnline();
    const client = dbOnline ? await pool.connect() : null;
    try {
      if (client) {
        await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      }
      const creds = await resolveWhatsAppCredentials(client, user.tenantId);
      let externalId = `wa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      let metaDelivered = false;
      let metaError: string | null = null;

      if (creds.source !== 'none') {
        const sanitizedTo = sanitizePhoneForMeta(input.phoneNumber).replace(/^\+/, '');
        try {
          const payload: any = input.templateName
            ? {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: sanitizedTo,
                type: 'template',
                template: {
                  name: input.templateName.trim(),
                  language: { code: 'en_US' },
                },
              }
            : {
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: sanitizedTo,
                type: 'text',
                text: { preview_url: false, body: input.body.trim() },
              };
          const metaResp = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(creds.phoneNumberId)}/messages`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${creds.accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });
          const metaJson: any = await metaResp.json().catch(() => ({}));
          if (metaResp.ok && metaJson?.messages?.[0]?.id) {
            externalId = metaJson.messages[0].id;
            metaDelivered = true;
          } else {
            metaError = metaJson?.error?.message || `Meta API HTTP ${metaResp.status}`;
          }
        } catch (err: any) {
          metaError = err?.message || 'Meta Graph API request failed';
        }
      }

      const initialStatus = creds.source !== 'none' && !metaDelivered ? 'FAILED' : 'SENT';
      let row: any;
      if (client) {
        const res = await client.query(
          `INSERT INTO whatsapp_messages (
            id, tenant_id, customer_id, contact_name, phone_number, direction, template_name, body, status, sent_by
          ) VALUES ($1,$2,$3,$4,$5,'OUTBOUND',$6,$7,$8,$9) RETURNING *`,
          [
            externalId,
            user.tenantId,
            input.customerId || null,
            input.contactName?.trim() || input.phoneNumber.trim(),
            input.phoneNumber.trim(),
            input.templateName || null,
            input.body.trim(),
            initialStatus,
            user.name,
          ]
        );
        row = res.rows[0];
      } else {
        row = {
          id: externalId,
          tenant_id: user.tenantId,
          customer_id: input.customerId || null,
          contact_name: input.contactName?.trim() || input.phoneNumber.trim(),
          phone_number: input.phoneNumber.trim(),
          direction: 'OUTBOUND',
          template_name: input.templateName || null,
          body: input.body.trim(),
          status: initialStatus,
          sent_by: user.name,
          created_at: new Date().toISOString(),
        };
        memoryWhatsAppMessages.unshift(row);
      }
      const waUrl = buildWaUrl(input.phoneNumber.trim(), input.body.trim());
      marketingEventEmitter.emit('update', {
        type: 'WHATSAPP_MESSAGE_CREATED',
        organizationId: user.tenantId,
        message: row,
      });
      return { ...row, waUrl, metaDelivered, metaError };
    } finally {
      if (client) {
        await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        client.release();
      }
    }
  }

  static async recordInboundWhatsApp(
    tenantId: string,
    input: { contactName?: string; phoneNumber: string; body: string; externalId?: string; customerId?: string }
  ) {
    if (!input.phoneNumber?.trim() || !input.body?.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'phoneNumber and body are required.' };
    }
    const id = input.externalId?.trim() || `wa-in-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    if (!isDbOnline()) {
      if (memoryWhatsAppMessages.some((m) => m.id === id)) return null;
      const row = {
        id,
        tenant_id: tenantId,
        customer_id: input.customerId || null,
        contact_name: input.contactName?.trim() || input.phoneNumber.trim(),
        phone_number: input.phoneNumber.trim(),
        direction: 'INBOUND',
        template_name: null,
        body: input.body.trim(),
        status: 'RECEIVED',
        sent_by: 'WhatsApp Customer',
        created_at: new Date().toISOString(),
      };
      memoryWhatsAppMessages.unshift(row);
      marketingEventEmitter.emit('update', {
        type: 'WHATSAPP_MESSAGE_CREATED',
        organizationId: tenantId,
        message: row,
      });
      return row;
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
      const res = await client.query(
        `INSERT INTO whatsapp_messages (
          id, tenant_id, customer_id, contact_name, phone_number, direction, template_name, body, status, sent_by
        ) VALUES ($1,$2,$3,$4,$5,'INBOUND',NULL,$6,'RECEIVED',$7)
        ON CONFLICT (id) DO NOTHING
        RETURNING *`,
        [
          id,
          tenantId,
          input.customerId || null,
          input.contactName?.trim() || input.phoneNumber.trim(),
          input.phoneNumber.trim(),
          input.body.trim(),
          'WhatsApp Customer',
        ]
      );
      const row = res.rows[0];
      if (row) {
        marketingEventEmitter.emit('update', {
          type: 'WHATSAPP_MESSAGE_CREATED',
          organizationId: tenantId,
          message: row,
        });
      }
      return row || null;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async updateWhatsAppStatus(tenantId: string, id: string, status: string) {
    const normalized = String(status || '').trim().toUpperCase();
    if (!['SENT', 'DELIVERED', 'READ', 'FAILED', 'RECEIVED'].includes(normalized)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Invalid WhatsApp message status.' };
    }
    if (!isDbOnline()) {
      const idx = memoryWhatsAppMessages.findIndex((m) => m.id === id && m.tenant_id === tenantId);
      if (idx === -1) return null;
      memoryWhatsAppMessages[idx] = { ...memoryWhatsAppMessages[idx], status: normalized };
      const row = memoryWhatsAppMessages[idx];
      marketingEventEmitter.emit('update', {
        type: 'WHATSAPP_MESSAGE_STATUS',
        organizationId: tenantId,
        message: row,
      });
      return row;
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
      const res = await client.query(
        `UPDATE whatsapp_messages SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
        [normalized, id, tenantId]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      marketingEventEmitter.emit('update', {
        type: 'WHATSAPP_MESSAGE_STATUS',
        organizationId: tenantId,
        message: row,
      });
      return row;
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
        seg === 'CUSTOMERS_AND_CLIENTS'
          ? `SELECT COUNT(DISTINCT LOWER(email))::int AS cnt FROM (
               SELECT email FROM customers WHERE tenant_id = $1 AND email IS NOT NULL AND email <> ''
               UNION
               SELECT email FROM leads WHERE tenant_id = $1 AND email IS NOT NULL AND email <> ''
             ) combined`
          : seg === 'CUSTOMERS'
          ? `SELECT COUNT(DISTINCT LOWER(email))::int AS cnt FROM customers WHERE tenant_id = $1 AND email IS NOT NULL AND email <> ''`
          : `SELECT COUNT(DISTINCT LOWER(email))::int AS cnt FROM leads WHERE tenant_id = $1 AND email IS NOT NULL AND email <> ''`;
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

  static async verifyMetaWebhookChallenge(mode?: string, token?: string, challenge?: string): Promise<string | null> {
    if (mode !== 'subscribe' || !token || !challenge) return null;
    if (process.env.WHATSAPP_VERIFY_TOKEN && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      return challenge;
    }
    for (const cfg of memoryWhatsAppConfigs.values()) {
      if (cfg?.verify_token === token) return challenge;
    }
    if (!isDbOnline()) return null;
    try {
      const res = await pool.query(`SELECT 1 FROM whatsapp_config WHERE verify_token = $1 LIMIT 1`, [token]);
      if (res.rows.length > 0) return challenge;
    } catch {}
    return null;
  }

  static async processMetaWebhookPayload(payload: any): Promise<{ processed: number }> {
    const entries = Array.isArray(payload?.entry) ? payload.entry : [];
    let processed = 0;

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value;
        if (!value) continue;
        const phoneNumberId = value?.metadata?.phone_number_id;
        let tenantId = 'tenant-acme';
        if (phoneNumberId) {
          for (const [tid, cfg] of memoryWhatsAppConfigs.entries()) {
            if (cfg?.phone_number_id === phoneNumberId) {
              tenantId = tid;
              break;
            }
          }
          if (isDbOnline()) {
            const cfg = await pool
              .query(`SELECT tenant_id FROM whatsapp_config WHERE phone_number_id = $1 LIMIT 1`, [phoneNumberId])
              .catch(() => ({ rows: [] as any[] }));
            if (cfg.rows[0]?.tenant_id) tenantId = cfg.rows[0].tenant_id;
          }
        }

        const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
        const inboundMsgs = Array.isArray(value?.messages) ? value.messages : [];
        for (const m of inboundMsgs) {
          const fromPhone = sanitizePhoneForMeta(m?.from || '');
          const bodyText =
            m?.text?.body ||
            m?.button?.text ||
            m?.interactive?.button_reply?.title ||
            m?.interactive?.list_reply?.title ||
            (m?.type ? `[${m.type} message]` : '');
          if (!fromPhone || !bodyText) continue;
          const contact = contacts.find((c: any) => c?.wa_id === m?.from);
          const contactName = contact?.profile?.name || fromPhone;
          await this.recordInboundWhatsApp(tenantId, {
            contactName,
            phoneNumber: fromPhone,
            body: bodyText,
            externalId: m?.id,
          }).catch(() => {});
          processed++;
        }

        const statuses = Array.isArray(value?.statuses) ? value.statuses : [];
        for (const s of statuses) {
          if (!s?.id || !s?.status) continue;
          const mapped = String(s.status).toUpperCase();
          if (['SENT', 'DELIVERED', 'READ', 'FAILED'].includes(mapped)) {
            await this.updateWhatsAppStatus(tenantId, s.id, mapped).catch(() => {});
            processed++;
          }
        }
      }
    }

    return { processed };
  }
}
