import crypto from 'crypto';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export type ReportDataset = 'deals' | 'leads';
export type ReportGroupBy =
  | 'pipeline_stage'
  | 'salesperson'
  | 'sales_team'
  | 'lead_source'
  | 'creation_month'
  | 'closing_month'
  | 'lost_reason'
  | 'deal_status'
  | 'revenue_range';

export interface ReportFilters {
  dateFrom?: string;
  dateTo?: string;
  stage?: string;
  ownerId?: string;
  salesTeam?: string;
  leadSource?: string;
  dealStatus?: string;
  lostReason?: string;
  minRevenue?: number;
  maxRevenue?: number;
}

const DEAL_GROUP_EXPRESSIONS: Record<ReportGroupBy, string> = {
  pipeline_stage: `COALESCE(d.stage, 'Unspecified')`,
  salesperson: `COALESCE(d.owner_name, 'Unassigned')`,
  sales_team: `COALESCE(dpm.sales_team, 'Unassigned Team')`,
  lead_source: `COALESCE(l.source, 'Direct / Unknown')`,
  creation_month: `TO_CHAR(DATE_TRUNC('month', d.created_at), 'YYYY-MM')`,
  closing_month: `COALESCE(TO_CHAR(DATE_TRUNC('month', d.expected_close), 'YYYY-MM'), 'No Close Date')`,
  lost_reason: `COALESCE(lr.label, dpm.lost_reason_text, 'None')`,
  deal_status: `COALESCE(d.status, 'Open')`,
  revenue_range: `CASE
    WHEN COALESCE(d.value, 0) < 10000 THEN 'Under $10k'
    WHEN COALESCE(d.value, 0) < 50000 THEN '$10k - $50k'
    WHEN COALESCE(d.value, 0) < 100000 THEN '$50k - $100k'
    ELSE '$100k+'
  END`,
};

const LEAD_GROUP_EXPRESSIONS: Record<ReportGroupBy, string> = {
  pipeline_stage: `COALESCE(l.status, 'New')`,
  salesperson: `COALESCE(l.assigned_to, 'Unassigned')`,
  sales_team: `COALESCE(st.name, 'Unassigned Team')`,
  lead_source: `COALESCE(l.source, 'Direct')`,
  creation_month: `TO_CHAR(DATE_TRUNC('month', l.created_at), 'YYYY-MM')`,
  closing_month: `TO_CHAR(DATE_TRUNC('month', l.updated_at), 'YYYY-MM')`,
  lost_reason: `CASE WHEN l.status = 'Disqualified' THEN 'Disqualified' ELSE 'Active / Converted' END`,
  deal_status: `COALESCE(l.status, 'New')`,
  revenue_range: `CASE
    WHEN COALESCE(l.score, 0) >= 70 THEN 'High Priority (70+)'
    WHEN COALESCE(l.score, 0) >= 40 THEN 'Medium Priority (40-69)'
    ELSE 'Low Priority (<40)'
  END`,
};

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal CRM reports.' };
  }
}

export function sanitizeCsvCell(val: any): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export class ReportingService {
  static async runPivotReport(
    user: SecurityUserContext,
    input: {
      dataset?: ReportDataset;
      groupBy?: ReportGroupBy;
      filters?: ReportFilters;
      page?: number;
      limit?: number;
    }
  ) {
    requireDbOnline('reporting.runPivotReport');
    assertInternalUser(user);

    const dataset: ReportDataset = input.dataset === 'leads' ? 'leads' : 'deals';
    const groupBy: ReportGroupBy = input.groupBy || 'pipeline_stage';
    const exprMap = dataset === 'leads' ? LEAD_GROUP_EXPRESSIONS : DEAL_GROUP_EXPRESSIONS;
    const groupExpr = exprMap[groupBy];
    if (!groupExpr) {
      throw { status: 400, code: 'INVALID_GROUP_BY', message: `Unsupported groupBy dimension: ${groupBy}` };
    }

    const filters = input.filters || {};
    const page = Math.max(1, Number(input.page || 1));
    const limit = Math.min(100, Math.max(1, Number(input.limit || 25)));
    const offset = (page - 1) * limit;

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);

      const params: any[] = [user.tenantId];
      const where: string[] = [];

      if (dataset === 'deals') {
        where.push(`d.tenant_id = $1`);
        if (filters.dateFrom) { params.push(filters.dateFrom); where.push(`d.created_at >= $${params.length}::timestamptz`); }
        if (filters.dateTo) { params.push(filters.dateTo); where.push(`d.created_at <= $${params.length}::timestamptz`); }
        if (filters.stage) { params.push(filters.stage); where.push(`d.stage = $${params.length}`); }
        if (filters.ownerId) { params.push(filters.ownerId); where.push(`d.owner_id = $${params.length}`); }
        if (filters.salesTeam) { params.push(filters.salesTeam); where.push(`dpm.sales_team = $${params.length}`); }
        if (filters.dealStatus) { params.push(filters.dealStatus); where.push(`d.status = $${params.length}`); }
        if (filters.leadSource) { params.push(filters.leadSource); where.push(`l.source = $${params.length}`); }
        if (filters.lostReason) { params.push(filters.lostReason); where.push(`COALESCE(lr.label, dpm.lost_reason_text) = $${params.length}`); }
        if (filters.minRevenue !== undefined && filters.minRevenue !== null && String(filters.minRevenue) !== '') {
          params.push(Number(filters.minRevenue)); where.push(`COALESCE(d.value, 0) >= $${params.length}`);
        }
        if (filters.maxRevenue !== undefined && filters.maxRevenue !== null && String(filters.maxRevenue) !== '') {
          params.push(Number(filters.maxRevenue)); where.push(`COALESCE(d.value, 0) <= $${params.length}`);
        }

        const baseJoin = `
          FROM deals d
          LEFT JOIN deal_pipeline_metadata dpm ON dpm.deal_id = d.id AND dpm.tenant_id = d.tenant_id
          LEFT JOIN lost_reasons lr ON lr.id = dpm.lost_reason_id
          LEFT JOIN pipeline_stages ps ON ps.tenant_id = d.tenant_id AND LOWER(ps.name) = LOWER(d.stage)
          LEFT JOIN lead_conversion_history lch ON lch.deal_id = d.id AND lch.tenant_id = d.tenant_id
          LEFT JOIN leads l ON l.id = lch.lead_id AND l.tenant_id = d.tenant_id
          WHERE ${where.join(' AND ')}
        `;

        const aggSql = `
          SELECT ${groupExpr} AS group_key,
                 COUNT(DISTINCT d.id)::int AS record_count,
                 COALESCE(SUM(d.value), 0)::numeric(15,2) AS total_revenue,
                 COALESCE(SUM(d.value * (COALESCE(dpm.probability_override, ps.default_probability, d.win_probability, 0)::numeric / 100.0)), 0)::numeric(15,2) AS weighted_revenue,
                 COALESCE(AVG(d.value), 0)::numeric(15,2) AS avg_revenue
          ${baseJoin}
          GROUP BY 1
          ORDER BY total_revenue DESC, group_key ASC
        `;

        const [allGroupsRes, detailCountRes, detailRowsRes] = await Promise.all([
          client.query(aggSql, params),
          client.query(`SELECT COUNT(DISTINCT d.id)::int AS cnt ${baseJoin}`, params),
          client.query(
            `SELECT DISTINCT d.id, d.title, d.customer_name, d.stage, d.status, d.value::numeric(15,2) AS value,
                    COALESCE(dpm.probability_override, ps.default_probability, d.win_probability, 0) AS probability,
                    d.owner_name, COALESCE(dpm.sales_team, 'Unassigned') AS sales_team,
                    d.expected_close, d.created_at
             ${baseJoin}
             ORDER BY d.created_at DESC
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, offset]
          ),
        ]);

        const groups = allGroupsRes.rows.map((r) => ({
          groupKey: r.group_key,
          recordCount: Number(r.record_count),
          totalRevenue: Number(r.total_revenue),
          weightedRevenue: Number(r.weighted_revenue),
          avgRevenue: Number(r.avg_revenue),
        }));

        const totals = groups.reduce(
          (acc, g) => ({
            recordCount: acc.recordCount + g.recordCount,
            totalRevenue: Number((acc.totalRevenue + g.totalRevenue).toFixed(2)),
            weightedRevenue: Number((acc.weightedRevenue + g.weightedRevenue).toFixed(2)),
          }),
          { recordCount: 0, totalRevenue: 0, weightedRevenue: 0 }
        );

        const totalRows = Number(detailCountRes.rows[0]?.cnt || 0);
        return {
          dataset,
          groupBy,
          groups,
          totals,
          rows: detailRowsRes.rows,
          pagination: { page, limit, totalRows: groups.length, totalPages: Math.max(1, Math.ceil(groups.length / limit)) },
        };
      } else {
        where.push(`l.tenant_id = $1`);
        if (filters.dateFrom) { params.push(filters.dateFrom); where.push(`l.created_at >= $${params.length}::timestamptz`); }
        if (filters.dateTo) { params.push(filters.dateTo); where.push(`l.created_at <= $${params.length}::timestamptz`); }
        if (filters.ownerId) { params.push(filters.ownerId); where.push(`l.owner_id = $${params.length}`); }
        if (filters.leadSource) { params.push(filters.leadSource); where.push(`l.source = $${params.length}`); }
        if (filters.dealStatus) { params.push(filters.dealStatus); where.push(`l.status = $${params.length}`); }

        const baseJoin = `
          FROM leads l
          LEFT JOIN lead_team_assignments lta ON lta.lead_id = l.id AND lta.tenant_id = l.tenant_id
          LEFT JOIN sales_teams st ON st.id = lta.team_id AND st.tenant_id = l.tenant_id
          WHERE ${where.join(' AND ')}
        `;

        const aggSql = `
          SELECT ${groupExpr} AS group_key,
                 COUNT(l.id)::int AS record_count,
                 COALESCE(AVG(l.score), 0)::numeric(10,1) AS avg_score,
                 COUNT(*) FILTER (WHERE l.status = 'Converted')::int AS converted_count
          ${baseJoin}
          GROUP BY 1
          ORDER BY record_count DESC, group_key ASC
        `;

        const [allGroupsRes, detailCountRes, detailRowsRes] = await Promise.all([
          client.query(aggSql, params),
          client.query(`SELECT COUNT(l.id)::int AS cnt ${baseJoin}`, params),
          client.query(
            `SELECT l.id, l.name, l.company, l.email, l.source, l.status, l.score,
                    COALESCE(l.assigned_to, 'Unassigned') AS owner_name,
                    COALESCE(st.name, 'Unassigned') AS sales_team, l.created_at
             ${baseJoin}
             ORDER BY l.created_at DESC
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, offset]
          ),
        ]);

        const groups = allGroupsRes.rows.map((r) => ({
          groupKey: r.group_key,
          recordCount: Number(r.record_count),
          avgScore: Number(r.avg_score),
          convertedCount: Number(r.converted_count),
          totalRevenue: 0,
          weightedRevenue: 0,
        }));

        const totalRows = Number(detailCountRes.rows[0]?.cnt || 0);
        return {
          dataset,
          groupBy,
          groups,
          totals: { recordCount: totalRows, totalRevenue: 0, weightedRevenue: 0 },
          rows: detailRowsRes.rows,
          pagination: { page, limit, totalRows: groups.length, totalPages: Math.max(1, Math.ceil(groups.length / limit)) },
        };
      }
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async exportCsv(user: SecurityUserContext, input: { dataset?: ReportDataset; groupBy?: ReportGroupBy; filters?: ReportFilters }) {
    const result = await this.runPivotReport(user, { ...input, page: 1, limit: 100 });
    const lines: string[] = [];
    if (result.dataset === 'deals') {
      lines.push(['Group', 'Record Count', 'Total Revenue ($)', 'Weighted Revenue ($)', 'Avg Deal ($)'].map(sanitizeCsvCell).join(','));
      for (const g of result.groups) {
        lines.push([g.groupKey, g.recordCount, g.totalRevenue, g.weightedRevenue, (g as any).avgRevenue || 0].map(sanitizeCsvCell).join(','));
      }
    } else {
      lines.push(['Group', 'Lead Count', 'Avg Score', 'Converted'].map(sanitizeCsvCell).join(','));
      for (const g of result.groups) {
        lines.push([g.groupKey, g.recordCount, (g as any).avgScore || 0, (g as any).convertedCount || 0].map(sanitizeCsvCell).join(','));
      }
    }
    return lines.join('\r\n');
  }

  static async listSavedReports(user: SecurityUserContext) {
    requireDbOnline('reporting.listSavedReports');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM saved_reports WHERE tenant_id = $1 ORDER BY created_at DESC`,
        [user.tenantId]
      );
      const isManager = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.SALES_MANAGER];
      return res.rows.filter((r) => {
        if (r.owner_id === user.id || isManager) return true;
        if (!r.is_shared) return false;
        const roles: string[] = r.shared_roles || [];
        return roles.length === 0 || roles.includes(user.role);
      });
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async saveReport(
    user: SecurityUserContext,
    input: { name: string; description?: string; dataset?: ReportDataset; groupBy: ReportGroupBy; filters?: ReportFilters; isShared?: boolean; sharedRoles?: string[] }
  ) {
    requireDbOnline('reporting.saveReport');
    assertInternalUser(user);
    if (!input.name?.trim() || !DEAL_GROUP_EXPRESSIONS[input.groupBy]) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid report name and allowlisted groupBy are required.' };
    }
    if (input.isShared && (ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only Team Leads or Managers can share reports tenant-wide.' };
    }
    const id = `rpt-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO saved_reports (id, tenant_id, name, description, dataset, group_by, filters, is_shared, shared_roles, owner_id, owner_name)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.description || '',
          input.dataset === 'leads' ? 'leads' : 'deals',
          input.groupBy,
          JSON.stringify(input.filters || {}),
          Boolean(input.isShared),
          JSON.stringify(input.sharedRoles || []),
          user.id,
          user.name,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async deleteSavedReport(user: SecurityUserContext, reportId: string) {
    requireDbOnline('reporting.deleteSavedReport');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const cur = await client.query(`SELECT owner_id FROM saved_reports WHERE id = $1 AND tenant_id = $2`, [reportId, user.tenantId]);
      if (cur.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Saved report not found.' };
      const isManager = (ROLE_HIERARCHY[user.role] || 0) >= ROLE_HIERARCHY[UserRole.SALES_MANAGER];
      if (cur.rows[0].owner_id !== user.id && !isManager) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Cannot delete another user’s saved report.' };
      }
      await client.query(`DELETE FROM saved_reports WHERE id = $1 AND tenant_id = $2`, [reportId, user.tenantId]);
      return { deleted: true, id: reportId };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
