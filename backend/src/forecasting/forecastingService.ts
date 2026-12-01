import crypto from 'crypto';
import { pool, requireDbOnline } from '../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal sales forecasting.' };
  }
}

function assertManagerOrLead(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Team Lead, Sales Manager, or Admin role required to manage targets.' };
  }
}

export class ForecastingService {
  static async getForecast(user: SecurityUserContext) {
    requireDbOnline('forecasting.getForecast');
    assertInternalUser(user);

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);

      const [dealsRes, targetsRes] = await Promise.all([
        client.query(
          `SELECT DISTINCT ON (d.id)
                  d.id, d.title, d.value::numeric(15,2) AS value, d.stage, d.status,
                  d.owner_id, COALESCE(d.owner_name, 'Unassigned') AS owner_name,
                  COALESCE(dpm.sales_team, 'Unassigned Team') AS sales_team,
                  COALESCE(dpm.probability_override, ps.default_probability, d.win_probability, 0) AS prob,
                  COALESCE(ps.is_won, false) AS stage_is_won,
                  COALESCE(ps.is_lost, false) AS stage_is_lost,
                  COALESCE(d.expected_close, d.created_at::date) AS close_date
           FROM deals d
           LEFT JOIN deal_pipeline_metadata dpm ON dpm.deal_id = d.id AND dpm.tenant_id = d.tenant_id
           LEFT JOIN pipeline_stages ps ON ps.tenant_id = d.tenant_id AND LOWER(ps.name) = LOWER(d.stage)
           WHERE d.tenant_id = $1
           ORDER BY d.id`,
          [user.tenantId]
        ),
        client.query(`SELECT * FROM sales_targets WHERE tenant_id = $1 ORDER BY period_key DESC`, [user.tenantId]),
      ]);

      let wonRevenue = 0;
      let lostRevenue = 0;
      let expectedRevenue = 0;
      let weightedPipelineRevenue = 0;

      const categories: Record<string, { category: string; dealCount: number; totalValue: number; weightedValue: number }> = {
        'Closed Won': { category: 'Closed Won', dealCount: 0, totalValue: 0, weightedValue: 0 },
        'Commit (75%+)': { category: 'Commit (75%+)', dealCount: 0, totalValue: 0, weightedValue: 0 },
        'Best Case (40-74%)': { category: 'Best Case (40-74%)', dealCount: 0, totalValue: 0, weightedValue: 0 },
        'Pipeline (<40%)': { category: 'Pipeline (<40%)', dealCount: 0, totalValue: 0, weightedValue: 0 },
        'Closed Lost': { category: 'Closed Lost', dealCount: 0, totalValue: 0, weightedValue: 0 },
      };

      const monthlyMap = new Map<string, any>();
      const quarterlyMap = new Map<string, any>();
      const repMap = new Map<string, any>();
      const teamMap = new Map<string, any>();

      for (const d of dealsRes.rows) {
        const val = Number(d.value || 0);
        const prob = Math.max(0, Math.min(100, Number(d.prob || 0)));
        const stageLower = String(d.stage || '').toLowerCase();
        const statusLower = String(d.status || '').toLowerCase();
        const isWon = Boolean(d.stage_is_won) || statusLower === 'won' || stageLower === 'closed won' || stageLower === 'won';
        const isLost = !isWon && (Boolean(d.stage_is_lost) || statusLower === 'lost' || stageLower === 'closed lost' || stageLower === 'lost');

        const weighted = isWon ? val : isLost ? 0 : Number(((val * prob) / 100).toFixed(2));
        if (isWon) wonRevenue += val;
        else if (isLost) lostRevenue += val;
        else {
          expectedRevenue += val;
          weightedPipelineRevenue += weighted;
        }

        const catKey = isWon
          ? 'Closed Won'
          : isLost
          ? 'Closed Lost'
          : prob >= 75
          ? 'Commit (75%+)'
          : prob >= 40
          ? 'Best Case (40-74%)'
          : 'Pipeline (<40%)';
        categories[catKey].dealCount += 1;
        categories[catKey].totalValue = Number((categories[catKey].totalValue + val).toFixed(2));
        categories[catKey].weightedValue = Number((categories[catKey].weightedValue + weighted).toFixed(2));

        const dt = new Date(d.close_date);
        const monthKey = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
        const qNum = Math.floor(dt.getUTCMonth() / 3) + 1;
        const quarterKey = `${dt.getUTCFullYear()}-Q${qNum}`;

        const addBucket = (map: Map<string, any>, key: string, labelObj: Record<string, any>) => {
          if (!map.has(key)) {
            map.set(key, { ...labelObj, dealCount: 0, wonRevenue: 0, lostRevenue: 0, expectedRevenue: 0, weightedPipelineRevenue: 0, totalForecast: 0 });
          }
          const b = map.get(key);
          b.dealCount += 1;
          if (isWon) b.wonRevenue = Number((b.wonRevenue + val).toFixed(2));
          else if (isLost) b.lostRevenue = Number((b.lostRevenue + val).toFixed(2));
          else {
            b.expectedRevenue = Number((b.expectedRevenue + val).toFixed(2));
            b.weightedPipelineRevenue = Number((b.weightedPipelineRevenue + weighted).toFixed(2));
          }
          b.totalForecast = Number((b.wonRevenue + b.weightedPipelineRevenue).toFixed(2));
        };

        addBucket(monthlyMap, monthKey, { periodKey: monthKey });
        addBucket(quarterlyMap, quarterKey, { periodKey: quarterKey });
        addBucket(repMap, d.owner_id || d.owner_name, { ownerId: d.owner_id || '', ownerName: d.owner_name });
        addBucket(teamMap, d.sales_team, { salesTeam: d.sales_team });
      }

      const targetList = targetsRes.rows.map((t) => ({
        id: t.id,
        periodType: t.period_type,
        periodKey: t.period_key,
        scopeType: t.scope_type,
        scopeId: t.scope_id,
        scopeName: t.scope_name,
        targetAmount: Number(t.target_amount),
      }));

      const totalForecast = Number((wonRevenue + weightedPipelineRevenue).toFixed(2));
      const tenantTarget = targetList.find((t) => t.scopeType === 'tenant')?.targetAmount || 0;

      // Attach targets to salesperson & team rows
      const bySalesperson = Array.from(repMap.values()).map((r) => {
        const tgt = targetList.find((t) => t.scopeType === 'user' && (t.scopeId === r.ownerId || t.scopeName === r.ownerName))?.targetAmount || 0;
        return { ...r, targetAmount: tgt, attainmentPct: tgt > 0 ? Math.round((r.totalForecast / tgt) * 100) : null };
      });
      const byTeam = Array.from(teamMap.values()).map((tm) => {
        const tgt = targetList.find((t) => t.scopeType === 'team' && (t.scopeId === tm.salesTeam || t.scopeName === tm.salesTeam))?.targetAmount || 0;
        return { ...tm, targetAmount: tgt, attainmentPct: tgt > 0 ? Math.round((tm.totalForecast / tgt) * 100) : null };
      });

      return {
        summary: {
          totalDealsAnalyzed: dealsRes.rows.length,
          wonRevenue: Number(wonRevenue.toFixed(2)),
          lostRevenue: Number(lostRevenue.toFixed(2)),
          expectedRevenue: Number(expectedRevenue.toFixed(2)),
          weightedPipelineRevenue: Number(weightedPipelineRevenue.toFixed(2)),
          totalForecast,
          tenantTarget,
          targetAttainmentPct: tenantTarget > 0 ? Math.round((totalForecast / tenantTarget) * 100) : null,
        },
        categories: Object.values(categories),
        monthly: Array.from(monthlyMap.values()).sort((a, b) => a.periodKey.localeCompare(b.periodKey)),
        quarterly: Array.from(quarterlyMap.values()).sort((a, b) => a.periodKey.localeCompare(b.periodKey)),
        bySalesperson,
        byTeam,
        targets: targetList,
        methodology: {
          deduplication: 'Evaluated once per unique deals.id (DISTINCT ON d.id); Closed Won and Closed Lost deals are excluded from open expected/weighted pipeline.',
          expectedRevenue: 'Sum of value across all open (non-Won, non-Lost) deals.',
          weightedPipelineRevenue: 'Sum of (deal.value * effective_probability / 100) across open deals, using probability_override -> stage.default_probability -> deal.win_probability.',
          totalForecast: 'wonRevenue + weightedPipelineRevenue.',
        },
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async upsertTarget(
    user: SecurityUserContext,
    input: {
      periodType: 'monthly' | 'quarterly';
      periodKey: string;
      scopeType: 'tenant' | 'team' | 'user';
      scopeId: string;
      scopeName: string;
      targetAmount: number;
    }
  ) {
    requireDbOnline('forecasting.upsertTarget');
    assertManagerOrLead(user);
    if (!input.periodKey?.trim() || !input.scopeId?.trim() || !Number.isFinite(Number(input.targetAmount)) || Number(input.targetAmount) < 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid periodKey, scopeId, and non-negative targetAmount are required.' };
    }
    const id = `tgt-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO sales_targets (id, tenant_id, period_type, period_key, scope_type, scope_id, scope_name, target_amount, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (tenant_id, period_type, period_key, scope_type, scope_id)
         DO UPDATE SET scope_name = EXCLUDED.scope_name, target_amount = EXCLUDED.target_amount, updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [
          id,
          user.tenantId,
          input.periodType,
          input.periodKey.trim(),
          input.scopeType,
          input.scopeId.trim(),
          input.scopeName?.trim() || input.scopeId.trim(),
          Number(input.targetAmount),
          user.id,
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
