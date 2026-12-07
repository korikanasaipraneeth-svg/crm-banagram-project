import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

const MANAGER_ROLES = new Set<string>([
  UserRole.PLATFORM_ADMIN,
  UserRole.ORG_ADMIN,
  UserRole.REGIONAL_MANAGER,
  UserRole.SALES_MANAGER,
  UserRole.TEAM_LEAD,
  'Department Head',
  'Team Manager',
]);

let timesheetSchemaReady = false;
async function ensureTimesheetSchema(client: any) {
  if (timesheetSchemaReady) return;
  await client.query(`
    CREATE TABLE IF NOT EXISTS hr_timesheets (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      employee_id VARCHAR(128) NOT NULL,
      employee_name VARCHAR(255) NOT NULL,
      task_id VARCHAR(128),
      task_title VARCHAR(255),
      work_date DATE NOT NULL DEFAULT CURRENT_DATE,
      hours NUMERIC(5, 2) NOT NULL,
      billable BOOLEAN NOT NULL DEFAULT TRUE,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS hr_attendance_logs (
      id VARCHAR(128) PRIMARY KEY,
      tenant_id VARCHAR(128) NOT NULL,
      employee_id VARCHAR(128) NOT NULL,
      employee_name VARCHAR(255) NOT NULL,
      check_in TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      check_out TIMESTAMPTZ,
      worked_hours NUMERIC(5, 2),
      status VARCHAR(32) NOT NULL DEFAULT 'CHECKED_IN'
    );
  `);
  timesheetSchemaReady = true;
}

export class TimesheetService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (normalizeRole(user.role) === UserRole.CUSTOMER) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customer role cannot access HR timesheets or attendance.' };
    }
  }

  static async listTimesheets(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('hr.listTimesheets');
    const client = await pool.connect();
    try {
      await ensureTimesheetSchema(client);
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM hr_timesheets WHERE tenant_id = $1 ORDER BY work_date DESC, created_at DESC LIMIT 200`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async logTimesheet(
    user: SecurityUserContext,
    input: { taskId?: string; taskTitle?: string; workDate?: string; hours: number; billable?: boolean; description?: string }
  ) {
    this.assertInternalUser(user);
    requireDbOnline('hr.logTimesheet');
    const hours = Number(input.hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Hours must be between 0.01 and 24.' };
    }

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const id = `ts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const workDate = input.workDate || new Date().toISOString().slice(0, 10);
      const res = await client.query(
        `INSERT INTO hr_timesheets (
          id, tenant_id, employee_id, employee_name, task_id, task_title, work_date, hours, billable, description
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [
          id,
          user.tenantId,
          user.id,
          user.name,
          input.taskId || null,
          input.taskTitle?.trim() || 'General Work',
          workDate,
          hours,
          input.billable !== false,
          input.description?.trim() || null,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteTimesheet(user: SecurityUserContext, id: string) {
    this.assertInternalUser(user);
    requireDbOnline('hr.deleteTimesheet');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const isManager = MANAGER_ROLES.has(String(normalizeRole(user.role) || '')) || MANAGER_ROLES.has(String(user.role));
      const res = await client.query(
        `DELETE FROM hr_timesheets WHERE id = $1 AND tenant_id = $2 AND ($3::boolean OR employee_id = $4) RETURNING id`,
        [id, user.tenantId, isManager, user.id]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Timesheet entry not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listAttendance(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('hr.listAttendance');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM hr_attendance_logs WHERE tenant_id = $1 ORDER BY check_in DESC LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async checkIn(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('hr.checkIn');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const openShift = await client.query(
        `SELECT id FROM hr_attendance_logs WHERE tenant_id = $1 AND employee_id = $2 AND check_out IS NULL LIMIT 1`,
        [user.tenantId, user.id]
      );
      if (openShift.rows.length > 0) {
        throw { status: 409, code: 'ALREADY_CHECKED_IN', message: 'You already have an active check-in.' };
      }
      const id = `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const res = await client.query(
        `INSERT INTO hr_attendance_logs (id, tenant_id, employee_id, employee_name) VALUES ($1,$2,$3,$4) RETURNING *`,
        [id, user.tenantId, user.id, user.name]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async checkOut(user: SecurityUserContext) {
    this.assertInternalUser(user);
    requireDbOnline('hr.checkOut');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE hr_attendance_logs
         SET check_out = CURRENT_TIMESTAMP,
             worked_hours = ROUND((EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - check_in)) / 3600.0)::numeric, 2)
         WHERE id = (
           SELECT id FROM hr_attendance_logs
           WHERE tenant_id = $1 AND employee_id = $2 AND check_out IS NULL
           ORDER BY check_in DESC LIMIT 1
         ) AND tenant_id = $1
         RETURNING *`,
        [user.tenantId, user.id]
      );
      if (res.rows.length === 0) {
        throw { status: 404, code: 'NOT_CHECKED_IN', message: 'No active check-in found.' };
      }
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
