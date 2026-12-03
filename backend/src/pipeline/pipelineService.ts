import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { computeMonthlyRecurringRevenue } from '../core/crmDataCore.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

const DEFAULT_STAGES = [
  { name: 'Discovery', sort_order: 1, default_probability: 15, is_won: false, is_lost: false, color: '#3B82F6' },
  { name: 'Qualification', sort_order: 2, default_probability: 30, is_won: false, is_lost: false, color: '#6366F1' },
  { name: 'Proposal', sort_order: 3, default_probability: 55, is_won: false, is_lost: false, color: '#8B5CF6' },
  { name: 'Negotiation', sort_order: 4, default_probability: 75, is_won: false, is_lost: false, color: '#D4A72C' },
  { name: 'Contract', sort_order: 5, default_probability: 90, is_won: false, is_lost: false, color: '#0F9D8A' },
  { name: 'Closed Won', sort_order: 6, default_probability: 100, is_won: true, is_lost: false, color: '#10B981' },
  { name: 'Closed Lost', sort_order: 7, default_probability: 0, is_won: false, is_lost: true, color: '#EF4444' },
];

const DEFAULT_LOST_REASONS = [
  { reason: 'Price / Budget', category: 'Commercial' },
  { reason: 'Competitor Selected', category: 'Competitive' },
  { reason: 'No Decision / Stalled', category: 'Timing' },
  { reason: 'Missing Required Feature', category: 'Product' },
  { reason: 'Project Cancelled', category: 'Internal' },
];

export class PipelineService {
  private static assertInternalUser(user: SecurityUserContext) {
    if (user.role === UserRole.CUSTOMER || user.role === 'Customer / Client' || user.role === 'Customer Account') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal sales pipeline.' };
    }
  }

  static async getStages(user: SecurityUserContext) {
    requireDbOnline('pipeline.getStages');
    this.assertInternalUser(user);

    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      let res = await client.query(
        `SELECT * FROM pipeline_stages WHERE tenant_id = $1 AND is_active = true ORDER BY sort_order ASC`,
        [user.tenantId]
      );
      if (res.rows.length === 0) {
        for (const s of DEFAULT_STAGES) {
          await client.query(
            `INSERT INTO pipeline_stages (tenant_id, name, sort_order, default_probability, is_won, is_lost, color)
             VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (tenant_id, name) DO NOTHING`,
            [user.tenantId, s.name, s.sort_order, s.default_probability, s.is_won, s.is_lost, s.color]
          );
        }
        res = await client.query(
          `SELECT * FROM pipeline_stages WHERE tenant_id = $1 AND is_active = true ORDER BY sort_order ASC`,
          [user.tenantId]
        );
      }
      return res.rows;
    });
  }

  static async upsertStage(
    user: SecurityUserContext,
    input: { name: string; sortOrder: number; defaultProbability: number; isWon?: boolean; isLost?: boolean; color?: string }
  ) {
    requireDbOnline('pipeline.upsertStage');
    if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.SALES_MANAGER]) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only Sales Managers and Admins can configure pipeline stages.' };
    }
    if (!input.name || input.defaultProbability < 0 || input.defaultProbability > 100) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid stage name and probability (0-100) are required.' };
    }

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO pipeline_stages (tenant_id, name, sort_order, default_probability, is_won, is_lost, color)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (tenant_id, name)
         DO UPDATE SET sort_order = EXCLUDED.sort_order,
                       default_probability = EXCLUDED.default_probability,
                       is_won = EXCLUDED.is_won,
                       is_lost = EXCLUDED.is_lost,
                       color = EXCLUDED.color,
                       is_active = true
         RETURNING *`,
        [
          user.tenantId,
          input.name.trim(),
          input.sortOrder ?? 1,
          input.defaultProbability,
          Boolean(input.isWon),
          Boolean(input.isLost),
          input.color || '#2563EB',
        ]
      );
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async getLostReasons(user: SecurityUserContext) {
    requireDbOnline('pipeline.getLostReasons');
    this.assertInternalUser(user);

    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      let res = await client.query(
        `SELECT * FROM lost_reasons WHERE tenant_id = $1 AND is_active = true ORDER BY reason ASC`,
        [user.tenantId]
      );
      if (res.rows.length === 0) {
        for (const r of DEFAULT_LOST_REASONS) {
          await client.query(
            `INSERT INTO lost_reasons (tenant_id, reason, category) VALUES ($1,$2,$3) ON CONFLICT (tenant_id, reason) DO NOTHING`,
            [user.tenantId, r.reason, r.category]
          );
        }
        res = await client.query(
          `SELECT * FROM lost_reasons WHERE tenant_id = $1 AND is_active = true ORDER BY reason ASC`,
          [user.tenantId]
        );
      }
      return res.rows;
    });
  }

  static async getKanbanBoard(
    user: SecurityUserContext,
    filter: { ownerId?: string; priority?: string; search?: string } = {}
  ) {
    requireDbOnline('pipeline.getKanbanBoard');
    this.assertInternalUser(user);

    const stages = await this.getStages(user);
    const stageMap = new Map(stages.map((s: any) => [s.name, s]));

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);

      const conditions = ['d.tenant_id = $1'];
      const params: any[] = [user.tenantId];
      let idx = 2;

      if (filter.ownerId) {
        conditions.push(`d.owner_id = $${idx++}`);
        params.push(filter.ownerId);
      }
      if (filter.search) {
        conditions.push(`(d.title ILIKE $${idx} OR d.customer_name ILIKE $${idx})`);
        params.push(`%${filter.search}%`);
        idx++;
      }

      const dealsRes = await client.query(
        `SELECT d.*, m.probability_override, m.priority, m.sales_team, m.lost_reason_id, m.lost_reason_text, COALESCE(m.version, 1) AS meta_version
         FROM deals d
         LEFT JOIN deal_pipeline_metadata m ON m.deal_id = d.id AND m.tenant_id = d.tenant_id
         WHERE ${conditions.join(' AND ')}
         ORDER BY d.updated_at DESC`,
        params
      );

      // Fetch open activities for deal indicators
      const actRes = await client.query(
        `SELECT entity_id, activity_type, summary, due_date, priority
         FROM crm_activities
         WHERE tenant_id = $1 AND entity_type IN ('deal', 'opportunity') AND status = 'planned'
         ORDER BY due_date ASC`,
        [user.tenantId]
      );

      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      const activitiesByDeal = new Map<string, any[]>();
      for (const a of actRes.rows) {
        const arr = activitiesByDeal.get(a.entity_id) || [];
        arr.push(a);
        activitiesByDeal.set(a.entity_id, arr);
      }

      const enrichedDeals = dealsRes.rows
        .map((d) => {
          const stageObj: any = stageMap.get(d.stage);
          const expectedRevenue = Number(d.value || 0);
          const effectiveProbability =
            d.probability_override !== null && d.probability_override !== undefined
              ? Number(d.probability_override)
              : d.win_probability !== null && d.win_probability !== undefined
                ? Number(d.win_probability)
                : Number(stageObj?.default_probability ?? 50);
          const weightedRevenue = Number(((expectedRevenue * effectiveProbability) / 100).toFixed(2));

          const acts = activitiesByDeal.get(d.id) || [];
          let overdueCount = 0;
          let todayCount = 0;
          let plannedCount = 0;
          for (const a of acts) {
            const due = new Date(a.due_date);
            if (due < startOfToday) overdueCount++;
            else if (due <= endOfToday) todayCount++;
            else plannedCount++;
          }

          return {
            id: d.id,
            dealNumber: d.deal_number,
            title: d.title,
            customerId: d.customer_id,
            customerName: d.customer_name,
            stage: d.stage,
            status: d.status,
            expectedRevenue,
            probability: effectiveProbability,
            weightedRevenue,
            ownerId: d.owner_id,
            ownerName: d.owner_name,
            salesTeam: d.sales_team || null,
            priority: d.priority || 'normal',
            expectedClose: d.expected_close,
            lostReasonId: d.lost_reason_id || null,
            lostReasonText: d.lost_reason_text || null,
            utmSource: d.utm_source || null,
            utmMedium: d.utm_medium || null,
            utmCampaign: d.utm_campaign || null,
            recurringRevenue: Number(d.recurring_revenue || 0),
            recurringPlanMonths: Number(d.recurring_plan_months || 0),
            mrr: computeMonthlyRecurringRevenue(d.recurring_revenue, d.recurring_plan_months),
            version: Number(d.meta_version || 1),
            nextActivity: acts[0] || null,
            activityIndicators: { overdueCount, todayCount, plannedCount },
          };
        })
        .filter((d) => !filter.priority || d.priority === filter.priority);

      const columns = stages.map((s: any) => {
        const cards = enrichedDeals.filter((d) => d.stage === s.name);
        return {
          stage: s.name,
          sortOrder: s.sort_order,
          defaultProbability: s.default_probability,
          isWon: s.is_won,
          isLost: s.is_lost,
          color: s.color,
          count: cards.length,
          totalExpectedRevenue: Number(cards.reduce((acc, c) => acc + c.expectedRevenue, 0).toFixed(2)),
          totalWeightedRevenue: Number(cards.reduce((acc, c) => acc + c.weightedRevenue, 0).toFixed(2)),
          cards,
        };
      });

      const summary = {
        totalDeals: enrichedDeals.length,
        totalExpectedRevenue: Number(enrichedDeals.reduce((acc, c) => acc + c.expectedRevenue, 0).toFixed(2)),
        totalWeightedRevenue: Number(enrichedDeals.reduce((acc, c) => acc + c.weightedRevenue, 0).toFixed(2)),
        wonRevenue: Number(
          enrichedDeals.filter((d) => d.status === 'WON').reduce((acc, c) => acc + c.expectedRevenue, 0).toFixed(2)
        ),
      };

      return { columns, summary };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async moveDealStage(
    user: SecurityUserContext,
    dealId: string,
    input: {
      targetStage: string;
      probabilityOverride?: number;
      lostReasonId?: string;
      lostReasonText?: string;
      expectedVersion?: number;
    }
  ) {
    requireDbOnline('pipeline.moveDealStage');
    this.assertInternalUser(user);

    const stages = await this.getStages(user);
    const targetStageObj: any = stages.find((s: any) => s.name === input.targetStage);
    if (!targetStageObj) {
      throw { status: 400, code: 'INVALID_STAGE', message: `Invalid pipeline stage: ${input.targetStage}` };
    }

    const updated = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const dealRes = await client.query(`SELECT * FROM deals WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        dealId,
        user.tenantId,
      ]);
      if (dealRes.rows.length === 0) {
        throw { status: 404, message: 'Deal not found.' };
      }
      const deal = dealRes.rows[0];

      const metaRes = await client.query(
        `SELECT version FROM deal_pipeline_metadata WHERE deal_id = $1 AND tenant_id = $2 FOR UPDATE`,
        [dealId, user.tenantId]
      );
      const currentVersion = metaRes.rows.length > 0 ? Number(metaRes.rows[0].version) : 1;
      if (input.expectedVersion !== undefined && input.expectedVersion !== currentVersion) {
        throw {
          status: 409,
          code: 'CONCURRENT_MODIFICATION',
          message: `Deal pipeline state changed concurrently (expected v${input.expectedVersion}, found v${currentVersion}).`,
        };
      }

      const effectiveProb =
        input.probabilityOverride !== undefined ? input.probabilityOverride : Number(targetStageObj.default_probability);
      const newStatus = targetStageObj.is_won ? 'WON' : targetStageObj.is_lost ? 'LOST' : 'ACTIVE';

      const updDeal = await client.query(
        `UPDATE deals
         SET stage = $1, win_probability = $2, status = $3, updated_at = NOW()
         WHERE id = $4 AND tenant_id = $5
         RETURNING *`,
        [targetStageObj.name, effectiveProb, newStatus, dealId, user.tenantId]
      );

      const newMeta = await client.query(
        `INSERT INTO deal_pipeline_metadata (
          deal_id, tenant_id, probability_override, lost_reason_id, lost_reason_text, version, updated_at
        ) VALUES ($1,$2,$3,$4,$5,2,NOW())
        ON CONFLICT (deal_id)
        DO UPDATE SET probability_override = COALESCE(EXCLUDED.probability_override, deal_pipeline_metadata.probability_override),
                      lost_reason_id = COALESCE(EXCLUDED.lost_reason_id, deal_pipeline_metadata.lost_reason_id),
                      lost_reason_text = COALESCE(EXCLUDED.lost_reason_text, deal_pipeline_metadata.lost_reason_text),
                      version = deal_pipeline_metadata.version + 1,
                      updated_at = NOW()
        RETURNING version`,
        [
          dealId,
          user.tenantId,
          input.probabilityOverride ?? null,
          input.lostReasonId || null,
          input.lostReasonText || null,
        ]
      );

      await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, metadata
        ) VALUES ($1,'deal',$2,$3,$4,$5,'system','internal',$6,$7)`,
        [
          user.tenantId,
          dealId,
          user.id,
          user.name,
          user.role,
          `Moved deal stage from "${deal.stage}" to "${targetStageObj.name}" (${effectiveProb}% probability).`,
          JSON.stringify({ fromStage: deal.stage, toStage: targetStageObj.name, probability: effectiveProb }),
        ]
      );

      const row = updDeal.rows[0];
      const expectedRevenue = Number(row.value || 0);
      const stagePayload = {
        id: row.id,
        title: row.title,
        stage: row.stage,
        status: row.status,
        expectedRevenue,
        probability: effectiveProb,
        weightedRevenue: Number(((expectedRevenue * effectiveProb) / 100).toFixed(2)),
        version: Number(newMeta.rows[0].version),
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'DEAL_STAGE_UPDATED',
        organizationId: user.tenantId,
        data: stagePayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { stagePayload, outboxEvent };
    });

    emitCrmEventAfterCommit(updated.outboxEvent);

    return updated.stagePayload;
  }
}
