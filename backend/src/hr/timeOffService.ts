import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

const MANAGER_ROLES = new Set([
  'Platform Admin',
  'Organization Admin',
  'Department Head',
  'Regional Manager',
  'Sales Manager',
  'Team Lead',
  'Team Manager',
]);

export class TimeOffService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (normalizeRole(user.role) === UserRole.CUSTOMER) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access HR time off.' };
    }
  }

  static computeDaysCount(startDate: string, endDate: string): number {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid startDate and endDate are required.' };
    }
    if (end < start) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'endDate cannot be earlier than startDate.' };
    }
    const diffDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
    return diffDays;
  }

  static async listRequests(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('hr.listTimeOff');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM hr_time_off_requests WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 200`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createRequest(
    user: SecurityUserContext,
    input: { leaveType?: string; startDate: string; endDate: string; reason?: string }
  ) {
    this.assertInternalUser(user);
    requireDbOnline('hr.createTimeOff');
    const daysCount = this.computeDaysCount(input.startDate, input.endDate);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `to-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO hr_time_off_requests (
          id, tenant_id, employee_id, employee_name, leave_type, start_date, end_date, days_count, reason, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING') RETURNING *`,
        [
          id,
          user.tenantId,
          user.id,
          user.name,
          input.leaveType?.trim() || 'Paid Time Off',
          input.startDate,
          input.endDate,
          daysCount,
          input.reason?.trim() || null,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async reviewRequest(user: SecurityUserContext, id: string, decision: 'APPROVED' | 'REFUSED') {
    this.assertInternalUser(user);
    if (!MANAGER_ROLES.has(String(user.role))) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only managers or admins can approve or refuse time off.' };
    }
    requireDbOnline('hr.reviewTimeOff');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE hr_time_off_requests
         SET status = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND tenant_id = $4
         RETURNING *`,
        [decision, user.name, id, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Time off request not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteRequest(user: SecurityUserContext, id: string) {
    this.assertInternalUser(user);
    requireDbOnline('hr.deleteTimeOff');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const isManager = MANAGER_ROLES.has(String(normalizeRole(user.role) || '')) || MANAGER_ROLES.has(String(user.role));
      const res = await client.query(
        `DELETE FROM hr_time_off_requests WHERE id = $1 AND tenant_id = $2 AND ($3::boolean OR employee_id = $4) RETURNING id`,
        [id, user.tenantId, isManager, user.id]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Time off request not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
