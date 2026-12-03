import crypto from 'crypto';
import { PoolClient } from 'pg';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export const ALLOWED_RENEWAL_TYPES = ['SUBSCRIPTION', 'CONTRACT', 'MAINTENANCE', 'SERVICE', 'OTHER'] as const;
export const ALLOWED_RENEWAL_STATUSES = [
  'UPCOMING',
  'IN_REVIEW',
  'RENEWED',
  'AT_RISK',
  'CHURNED',
  'CANCELLED',
  'ARCHIVED',
] as const;

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  UPCOMING: ['IN_REVIEW', 'RENEWED', 'AT_RISK', 'CHURNED', 'CANCELLED', 'ARCHIVED'],
  IN_REVIEW: ['UPCOMING', 'RENEWED', 'AT_RISK', 'CHURNED', 'CANCELLED', 'ARCHIVED'],
  AT_RISK: ['IN_REVIEW', 'RENEWED', 'CHURNED', 'CANCELLED', 'ARCHIVED'],
  RENEWED: ['ARCHIVED'],
  CHURNED: ['ARCHIVED'],
  CANCELLED: ['ARCHIVED'],
  ARCHIVED: [],
};

export function assertInternalCsUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customer portal users cannot access internal customer success APIs.' };
  }
}

export function isCsManagerOrLead(user: SecurityUserContext): boolean {
  return (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.TEAM_LEAD];
}

export async function withCsTenantTx<T>(tenantId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantId]);
    const res = await fn(client);
    await client.query('COMMIT');
    return res;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

function toDateOnlyString(val: any): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function parseIsoDateOnly(val: any, fieldName: string): string {
  if (!val || typeof val !== 'string') {
    throw { status: 400, code: 'INVALID_DATE', message: `${fieldName} must be a valid YYYY-MM-DD date.` };
  }
  const m = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    throw { status: 400, code: 'INVALID_DATE', message: `${fieldName} must be formatted as YYYY-MM-DD.` };
  }
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== val.trim()) {
    throw { status: 400, code: 'INVALID_DATE', message: `${fieldName} is not a valid calendar date.` };
  }
  return val.trim();
}

function parsePagination(query: any) {
  const limit = Math.min(100, Math.max(1, Number(query?.limit || 25)));
  const offset = Math.max(0, Number(query?.offset || 0));
  if (!Number.isFinite(limit) || !Number.isFinite(offset)) {
    throw { status: 400, code: 'INVALID_PAGINATION', message: 'limit and offset must be valid numbers.' };
  }
  return { limit, offset };
}

export class RenewalService {
  static async createRenewal(user: SecurityUserContext, customerId: string, body: any) {
    requireDbOnline('renewalService.createRenewal');
    assertInternalCsUser(user);

    const renewalName = String(body?.renewalName || body?.renewal_name || '').trim();
    if (!renewalName || renewalName.length > 255) {
      throw { status: 400, code: 'INVALID_INPUT', message: 'renewalName is required (1-255 chars).' };
    }

    const renewalType = String(body?.renewalType || body?.renewal_type || 'SUBSCRIPTION').toUpperCase();
    if (!ALLOWED_RENEWAL_TYPES.includes(renewalType as any)) {
      throw { status: 400, code: 'INVALID_RENEWAL_TYPE', message: `renewalType must be one of ${ALLOWED_RENEWAL_TYPES.join(', ')}.` };
    }

    const status = String(body?.status || 'UPCOMING').toUpperCase();
    if (!ALLOWED_RENEWAL_STATUSES.includes(status as any)) {
      throw { status: 400, code: 'INVALID_STATUS', message: `status must be one of ${ALLOWED_RENEWAL_STATUSES.join(', ')}.` };
    }

    const renewalDate = parseIsoDateOnly(body?.renewalDate || body?.renewal_date, 'renewalDate');
    const startDateRaw = body?.startDate || body?.start_date;
    const startDate = startDateRaw ? parseIsoDateOnly(startDateRaw, 'startDate') : null;
    if (startDate && renewalDate < startDate) {
      throw { status: 400, code: 'INVALID_DATE_RANGE', message: 'renewalDate cannot be earlier than startDate.' };
    }

    const contractValue = Number(body?.contractValue ?? body?.contract_value ?? 0);
    if (!Number.isFinite(contractValue) || contractValue < 0) {
      throw { status: 400, code: 'INVALID_VALUE', message: 'contractValue must be a non-negative number.' };
    }

    const currency = String(body?.currency || 'USD').trim().toUpperCase().slice(0, 12);
    const notes = body?.notes !== undefined && body?.notes !== null ? String(body.notes).trim().slice(0, 2000) : null;
    const ownerUserId = body?.ownerUserId ? String(body.ownerUserId).slice(0, 64) : user.id;

    return withCsTenantTx(user.tenantId, async (client) => {
      const custRes = await client.query(
        `SELECT id, owner_id FROM customers WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (custRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      }
      if (!isCsManagerOrLead(user) && custRes.rows[0].owner_id && custRes.rows[0].owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only manage renewals for customers you own.' };
      }

      const id = `ren-${crypto.randomUUID().slice(0, 12)}`;
      const ins = await client.query(
        `INSERT INTO customer_renewals
          (id, tenant_id, customer_id, renewal_name, renewal_type, status, start_date, renewal_date, contract_value, currency, owner_user_id, notes, created_by, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)
         RETURNING *`,
        [id, user.tenantId, customerId, renewalName, renewalType, status, startDate, renewalDate, contractValue, currency, ownerUserId, notes, user.id]
      );
      return ins.rows[0];
    });
  }

  static async listCustomerRenewals(user: SecurityUserContext, customerId: string, query: any) {
    requireDbOnline('renewalService.listCustomerRenewals');
    assertInternalCsUser(user);
    const { limit, offset } = parsePagination(query);

    return withCsTenantTx(user.tenantId, async (client) => {
      const custRes = await client.query(
        `SELECT id, owner_id FROM customers WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (custRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      }
      if (!isCsManagerOrLead(user) && custRes.rows[0].owner_id && custRes.rows[0].owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only view renewals for customers you own.' };
      }

      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT * FROM customer_renewals
           WHERE tenant_id = $1 AND customer_id = $2
           ORDER BY renewal_date ASC, created_at DESC
           LIMIT $3 OFFSET $4`,
          [user.tenantId, customerId, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM customer_renewals WHERE tenant_id = $1 AND customer_id = $2`,
          [user.tenantId, customerId]
        ),
      ]);

      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }

  static async getRenewal(user: SecurityUserContext, renewalId: string) {
    requireDbOnline('renewalService.getRenewal');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const res = await client.query(
        `SELECT r.*, c.owner_id AS customer_owner_id
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.id = $1 AND r.tenant_id = $2`,
        [renewalId, user.tenantId]
      );
      if (res.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Renewal not found.' };
      }
      const row = res.rows[0];
      if (!isCsManagerOrLead(user) && row.customer_owner_id && row.customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only access renewals for customers you own.' };
      }
      return row;
    });
  }

  static async updateRenewal(user: SecurityUserContext, renewalId: string, body: any) {
    requireDbOnline('renewalService.updateRenewal');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const curRes = await client.query(
        `SELECT r.*, c.owner_id AS customer_owner_id
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.id = $1 AND r.tenant_id = $2`,
        [renewalId, user.tenantId]
      );
      if (curRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Renewal not found.' };
      }
      const cur = curRes.rows[0];
      if (!isCsManagerOrLead(user) && cur.customer_owner_id && cur.customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only update renewals for customers you own.' };
      }

      const nextStatus = body?.status ? String(body.status).toUpperCase() : cur.status;
      if (nextStatus !== cur.status) {
        if (!ALLOWED_RENEWAL_STATUSES.includes(nextStatus as any)) {
          throw { status: 400, code: 'INVALID_STATUS', message: 'Invalid renewal status.' };
        }
        const allowedNext = ALLOWED_TRANSITIONS[cur.status] || [];
        if (!allowedNext.includes(nextStatus)) {
          throw { status: 400, code: 'INVALID_STATUS_TRANSITION', message: `Cannot transition renewal from ${cur.status} to ${nextStatus}.` };
        }
      }

      const nextName = body?.renewalName !== undefined ? String(body.renewalName).trim() : cur.renewal_name;
      if (!nextName || nextName.length > 255) {
        throw { status: 400, code: 'INVALID_INPUT', message: 'renewalName must be 1-255 chars.' };
      }

      const nextRenewalDate = body?.renewalDate ? parseIsoDateOnly(body.renewalDate, 'renewalDate') : toDateOnlyString(cur.renewal_date);
      const nextStartDate = body?.startDate !== undefined
        ? (body.startDate ? parseIsoDateOnly(body.startDate, 'startDate') : null)
        : toDateOnlyString(cur.start_date);
      if (nextStartDate && nextRenewalDate && nextRenewalDate < nextStartDate) {
        throw { status: 400, code: 'INVALID_DATE_RANGE', message: 'renewalDate cannot be earlier than startDate.' };
      }

      const nextValue = body?.contractValue !== undefined ? Number(body.contractValue) : Number(cur.contract_value);
      if (!Number.isFinite(nextValue) || nextValue < 0) {
        throw { status: 400, code: 'INVALID_VALUE', message: 'contractValue must be a non-negative number.' };
      }

      const nextNotes = body?.notes !== undefined ? (body.notes ? String(body.notes).trim().slice(0, 2000) : null) : cur.notes;

      const upd = await client.query(
        `UPDATE customer_renewals
         SET renewal_name = $1, status = $2, start_date = $3, renewal_date = $4, contract_value = $5, notes = $6, updated_by = $7, updated_at = CURRENT_TIMESTAMP
         WHERE id = $8 AND tenant_id = $9
         RETURNING *`,
        [nextName, nextStatus, nextStartDate, nextRenewalDate, nextValue, nextNotes, user.id, renewalId, user.tenantId]
      );
      return upd.rows[0];
    });
  }

  static async cancelRenewal(user: SecurityUserContext, renewalId: string, notes?: string) {
    return this.updateRenewal(user, renewalId, {
      status: 'CANCELLED',
      ...(notes ? { notes } : {}),
    });
  }

  static async listUpcomingRenewals(user: SecurityUserContext, query: any) {
    requireDbOnline('renewalService.listUpcomingRenewals');
    assertInternalCsUser(user);
    const { limit, offset } = parsePagination(query);
    const days = Math.min(365, Math.max(1, Number(query?.days || 90)));

    return withCsTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId, days];
      let ownerFilter = '';
      if (!isCsManagerOrLead(user)) {
        params.push(user.id);
        ownerFilter = ` AND (c.owner_id = $${params.length} OR c.owner_id IS NULL)`;
      }

      const itemsRes = await client.query(
        `SELECT r.*, c.name AS customer_name
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.tenant_id = $1
           AND r.status IN ('UPCOMING', 'IN_REVIEW', 'AT_RISK')
           AND r.renewal_date >= CURRENT_DATE
           AND r.renewal_date <= CURRENT_DATE + ($2 || ' days')::interval
           ${ownerFilter}
         ORDER BY r.renewal_date ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      );

      const countRes = await client.query(
        `SELECT count(*)::int AS total
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.tenant_id = $1
           AND r.status IN ('UPCOMING', 'IN_REVIEW', 'AT_RISK')
           AND r.renewal_date >= CURRENT_DATE
           AND r.renewal_date <= CURRENT_DATE + ($2 || ' days')::interval
           ${ownerFilter}`,
        params
      );

      return { items: itemsRes.rows, total: countRes.rows[0].total, days, limit, offset };
    });
  }

  static async listOverdueRenewals(user: SecurityUserContext, query: any) {
    requireDbOnline('renewalService.listOverdueRenewals');
    assertInternalCsUser(user);
    const { limit, offset } = parsePagination(query);

    return withCsTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let ownerFilter = '';
      if (!isCsManagerOrLead(user)) {
        params.push(user.id);
        ownerFilter = ` AND (c.owner_id = $${params.length} OR c.owner_id IS NULL)`;
      }

      const itemsRes = await client.query(
        `SELECT r.*, c.name AS customer_name
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.tenant_id = $1
           AND r.status IN ('UPCOMING', 'IN_REVIEW', 'AT_RISK')
           AND r.renewal_date < CURRENT_DATE
           ${ownerFilter}
         ORDER BY r.renewal_date ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      );

      const countRes = await client.query(
        `SELECT count(*)::int AS total
         FROM customer_renewals r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.tenant_id = $1
           AND r.status IN ('UPCOMING', 'IN_REVIEW', 'AT_RISK')
           AND r.renewal_date < CURRENT_DATE
           ${ownerFilter}`,
        params
      );

      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }
}
