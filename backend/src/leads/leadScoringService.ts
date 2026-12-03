import crypto from 'crypto';
import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export type LeadPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ScoreBreakdownItem {
  ruleId: string;
  ruleName: string;
  category: string;
  points: number;
  matchedReason: string;
}

const DEFAULT_RULES = [
  { name: 'Inbound Email Inquiry', category: 'source', fieldName: 'source', operator: 'equals', matchValue: 'Inbound Email', points: 20 },
  { name: 'Referral / Partner Lead', category: 'source', fieldName: 'source', operator: 'contains', matchValue: 'Referral', points: 25 },
  { name: 'Website Inbound Lead', category: 'source', fieldName: 'source', operator: 'contains', matchValue: 'Web', points: 15 },
  { name: 'Company Profile Provided', category: 'company', fieldName: 'company', operator: 'not_empty', matchValue: '', points: 10 },
  { name: 'Email Thread Engagement (1+)', category: 'email_engagement', fieldName: 'email_count', operator: 'gte', matchValue: '1', points: 15 },
  { name: 'Sales Activity Logged (1+)', category: 'activity', fieldName: 'activity_count', operator: 'gte', matchValue: '1', points: 15 },
  { name: 'Chatter Discussion (1+)', category: 'chatter', fieldName: 'chatter_count', operator: 'gte', matchValue: '1', points: 10 },
  { name: 'Strong BANT Budget (>= 15)', category: 'qualification', fieldName: 'budget_factor', operator: 'gte', matchValue: '15', points: 15 },
];

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal lead scoring.' };
  }
}

function assertManagerOrLead(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Team Lead, Sales Manager, or Admin role required.' };
  }
}

export function classifyPriority(score: number, highThreshold: number, mediumThreshold: number): LeadPriority {
  if (score >= highThreshold) return 'HIGH';
  if (score >= mediumThreshold) return 'MEDIUM';
  return 'LOW';
}

export class LeadScoringService {
  private static async ensureDefaults(client: any, tenantId: string) {
    await client.query(
      `INSERT INTO lead_scoring_configs (tenant_id, high_threshold, medium_threshold, max_score)
       VALUES ($1, 70, 40, 100)
       ON CONFLICT (tenant_id) DO NOTHING`,
      [tenantId]
    );
    const ruleCount = await client.query(
      `SELECT COUNT(*)::int AS cnt FROM lead_scoring_rules WHERE tenant_id = $1`,
      [tenantId]
    );
    if (ruleCount.rows[0].cnt === 0) {
      for (const r of DEFAULT_RULES) {
        const rid = `srule-${crypto.randomBytes(4).toString('hex')}`;
        await client.query(
          `INSERT INTO lead_scoring_rules (id, tenant_id, name, category, field_name, operator, match_value, points, is_active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true)`,
          [rid, tenantId, r.name, r.category, r.fieldName, r.operator, r.matchValue, r.points]
        );
      }
    }
  }

  static async getConfigAndRules(user: SecurityUserContext) {
    requireDbOnline('scoring.getConfigAndRules');
    assertInternalUser(user);
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      await this.ensureDefaults(client, user.tenantId);

      const cfgRes = await client.query(`SELECT * FROM lead_scoring_configs WHERE tenant_id = $1`, [user.tenantId]);
      const rulesRes = await client.query(
        `SELECT * FROM lead_scoring_rules WHERE tenant_id = $1 ORDER BY created_at ASC`,
        [user.tenantId]
      );
      const cfg = cfgRes.rows[0];
      return {
        config: {
          highThreshold: cfg.high_threshold,
          mediumThreshold: cfg.medium_threshold,
          maxScore: cfg.max_score,
        },
        rules: rulesRes.rows.map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          fieldName: r.field_name,
          operator: r.operator,
          matchValue: r.match_value,
          points: r.points,
          isActive: r.is_active,
        })),
      };
    });
  }

  static async updateConfig(
    user: SecurityUserContext,
    input: { highThreshold?: number; mediumThreshold?: number; maxScore?: number }
  ) {
    requireDbOnline('scoring.updateConfig');
    assertManagerOrLead(user);
    const high = Number(input.highThreshold ?? 70);
    const med = Number(input.mediumThreshold ?? 40);
    const maxScore = Number(input.maxScore ?? 100);
    if (med >= high || med < 0 || high > maxScore) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Require 0 <= mediumThreshold < highThreshold <= maxScore.' };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO lead_scoring_configs (tenant_id, high_threshold, medium_threshold, max_score, updated_by, updated_at)
         VALUES ($1,$2,$3,$4,$5,CURRENT_TIMESTAMP)
         ON CONFLICT (tenant_id) DO UPDATE SET
           high_threshold = EXCLUDED.high_threshold,
           medium_threshold = EXCLUDED.medium_threshold,
           max_score = EXCLUDED.max_score,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [user.tenantId, high, med, maxScore, user.id]
      );
      return {
        highThreshold: res.rows[0].high_threshold,
        mediumThreshold: res.rows[0].medium_threshold,
        maxScore: res.rows[0].max_score,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createRule(
    user: SecurityUserContext,
    input: {
      name: string;
      category: 'source' | 'company' | 'email_engagement' | 'activity' | 'qualification' | 'chatter';
      fieldName: string;
      operator: 'equals' | 'contains' | 'gte' | 'not_empty';
      matchValue?: string;
      points: number;
    }
  ) {
    requireDbOnline('scoring.createRule');
    assertManagerOrLead(user);
    if (!input.name?.trim() || !input.fieldName?.trim() || !Number.isFinite(Number(input.points))) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'name, fieldName, and numeric points are required.' };
    }
    const id = `srule-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO lead_scoring_rules (id, tenant_id, name, category, field_name, operator, match_value, points, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.category,
          input.fieldName.trim(),
          input.operator,
          input.matchValue ?? '',
          Math.trunc(Number(input.points)),
        ]
      );
      const r = res.rows[0];
      return {
        id: r.id,
        name: r.name,
        category: r.category,
        fieldName: r.field_name,
        operator: r.operator,
        matchValue: r.match_value,
        points: r.points,
        isActive: r.is_active,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async toggleRule(user: SecurityUserContext, ruleId: string, isActive: boolean) {
    requireDbOnline('scoring.toggleRule');
    assertManagerOrLead(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE lead_scoring_rules SET is_active = $1 WHERE id = $2 AND tenant_id = $3 RETURNING id, is_active`,
        [Boolean(isActive), ruleId, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Scoring rule not found.' };
      return res.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async calculateLeadScore(user: SecurityUserContext, leadId: string) {
    requireDbOnline('scoring.calculateLeadScore');
    assertInternalUser(user);

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      await this.ensureDefaults(client, user.tenantId);

      const leadRes = await client.query(
        `SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [leadId, user.tenantId]
      );
      if (leadRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };
      }
      const lead = leadRes.rows[0];

      const [emailCntRes, actCntRes, chatterCntRes, cfgRes, rulesRes] = await Promise.all([
        client.query(`SELECT COUNT(*)::int AS cnt FROM inbound_emails WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2`, [user.tenantId, leadId]),
        client.query(`SELECT COUNT(*)::int AS cnt FROM crm_activities WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2`, [user.tenantId, leadId]),
        client.query(`SELECT COUNT(*)::int AS cnt FROM chatter_messages WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2`, [user.tenantId, leadId]),
        client.query(`SELECT * FROM lead_scoring_configs WHERE tenant_id = $1`, [user.tenantId]),
        client.query(`SELECT * FROM lead_scoring_rules WHERE tenant_id = $1 AND is_active = true ORDER BY created_at ASC`, [user.tenantId]),
      ]);

      const signals: Record<string, any> = {
        source: lead.source || '',
        company: lead.company || '',
        email: lead.email || '',
        phone: lead.phone || '',
        status: lead.status || '',
        budget_factor: Number(lead.budget_factor || 0),
        need_factor: Number(lead.need_factor || 0),
        timeline_factor: Number(lead.timeline_factor || 0),
        engagement_factor: Number(lead.engagement_factor || 0),
        authority_factor: Number(lead.authority_factor || 0),
        email_count: emailCntRes.rows[0].cnt,
        activity_count: actCntRes.rows[0].cnt,
        chatter_count: chatterCntRes.rows[0].cnt,
      };

      const cfg = cfgRes.rows[0];
      const breakdown: ScoreBreakdownItem[] = [];
      let rawTotal = 0;

      for (const rule of rulesRes.rows) {
        const val = signals[rule.field_name];
        let matched = false;
        const valStr = String(val ?? '').trim();
        const matchStr = String(rule.match_value ?? '').trim();

        if (rule.operator === 'equals') {
          matched = valStr.toLowerCase() === matchStr.toLowerCase();
        } else if (rule.operator === 'contains') {
          matched = matchStr.length > 0 && valStr.toLowerCase().includes(matchStr.toLowerCase());
        } else if (rule.operator === 'not_empty') {
          matched = valStr.length > 0;
        } else if (rule.operator === 'gte') {
          matched = Number(val ?? 0) >= Number(matchStr || 0);
        }

        if (matched) {
          rawTotal += Number(rule.points);
          breakdown.push({
            ruleId: rule.id,
            ruleName: rule.name,
            category: rule.category,
            points: Number(rule.points),
            matchedReason: `${rule.field_name} (${valStr || 0}) matched ${rule.operator} '${matchStr}'`,
          });
        }
      }

      const newScore = Math.max(0, Math.min(Number(cfg.max_score || 100), rawTotal));
      const priority = classifyPriority(newScore, cfg.high_threshold, cfg.medium_threshold);
      const previousScore = Number(lead.score || 0);

      await client.query(
        `UPDATE leads SET score = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`,
        [newScore, leadId, user.tenantId]
      );

      await client.query(
        `INSERT INTO lead_score_history (
          tenant_id, lead_id, previous_score, new_score, priority, calculation_mode, breakdown, actor_id, actor_name
        ) VALUES ($1,$2,$3,$4,$5,'auto_rules',$6,$7,$8)`,
        [user.tenantId, leadId, previousScore, newScore, priority, JSON.stringify(breakdown), user.id, user.name]
      );

      const scorePayload = {
        leadId,
        leadName: lead.name,
        previousScore,
        score: newScore,
        priority,
        thresholds: { high: cfg.high_threshold, medium: cfg.medium_threshold, max: cfg.max_score },
        breakdown,
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'LEAD_SCORE_UPDATED',
        organizationId: user.tenantId,
        actor: { id: user.id, name: user.name, role: user.role },
        entity: { type: 'lead', id: leadId, name: lead.name },
        data: scorePayload,
        message: `Lead ${lead.name} scored ${newScore} (${priority})`,
      });
      return { scorePayload, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.scorePayload;
  }

  static async overrideLeadScore(
    user: SecurityUserContext,
    leadId: string,
    score: number,
    reason: string
  ) {
    requireDbOnline('scoring.overrideLeadScore');
    assertManagerOrLead(user);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Score must be between 0 and 100.' };
    }
    if (!reason || !reason.trim()) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'An override reason is required for audit history.' };
    }

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      await this.ensureDefaults(client, user.tenantId);

      const leadRes = await client.query(`SELECT id, name, score FROM leads WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [leadId, user.tenantId]);
      if (leadRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };
      const lead = leadRes.rows[0];
      const cfg = (await client.query(`SELECT * FROM lead_scoring_configs WHERE tenant_id = $1`, [user.tenantId])).rows[0];

      const newScore = Math.trunc(score);
      const priority = classifyPriority(newScore, cfg.high_threshold, cfg.medium_threshold);

      await client.query(`UPDATE leads SET score = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`, [newScore, leadId, user.tenantId]);
      await client.query(
        `INSERT INTO lead_score_history (
          tenant_id, lead_id, previous_score, new_score, priority, calculation_mode, breakdown, actor_id, actor_name, override_reason
        ) VALUES ($1,$2,$3,$4,$5,'manual_override',$6,$7,$8,$9)`,
        [
          user.tenantId,
          leadId,
          Number(lead.score || 0),
          newScore,
          priority,
          JSON.stringify([{ ruleId: 'manual', ruleName: 'Manual Override', category: 'qualification', points: newScore, matchedReason: reason.trim() }]),
          user.id,
          user.name,
          reason.trim(),
        ]
      );

      const overridePayload = { leadId, leadName: lead.name, previousScore: Number(lead.score || 0), score: newScore, priority, overrideReason: reason.trim() };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'LEAD_SCORE_UPDATED',
        organizationId: user.tenantId,
        actor: { id: user.id, name: user.name, role: user.role },
        entity: { type: 'lead', id: leadId, name: lead.name },
        data: overridePayload,
        message: `Lead ${lead.name} score manually overridden to ${newScore} (${priority})`,
      });
      return { overridePayload, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.overridePayload;
  }

  static async getLeadScoreDetail(user: SecurityUserContext, leadId: string) {
    requireDbOnline('scoring.getLeadScoreDetail');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const leadRes = await client.query(`SELECT id, name, score FROM leads WHERE id = $1 AND tenant_id = $2`, [leadId, user.tenantId]);
      if (leadRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };
      const cfgRes = await client.query(`SELECT * FROM lead_scoring_configs WHERE tenant_id = $1`, [user.tenantId]);
      const cfg = cfgRes.rows[0] || { high_threshold: 70, medium_threshold: 40, max_score: 100 };
      const histRes = await client.query(
        `SELECT * FROM lead_score_history WHERE lead_id = $1 AND tenant_id = $2 ORDER BY created_at DESC LIMIT 20`,
        [leadId, user.tenantId]
      );
      const currentScore = Number(leadRes.rows[0].score || 0);
      return {
        leadId,
        leadName: leadRes.rows[0].name,
        score: currentScore,
        priority: classifyPriority(currentScore, cfg.high_threshold, cfg.medium_threshold),
        thresholds: { high: cfg.high_threshold, medium: cfg.medium_threshold, max: cfg.max_score },
        latestBreakdown: histRes.rows[0]?.breakdown || [],
        history: histRes.rows,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  /**
   * Odoo 20 style Naive Bayes predictive win probability with +0.1 Laplace smoothing.
   */
  static computeBayesianProbability(
    leadAttrs: { source?: string | null; utm_source?: string | null; utm_campaign?: string | null; department?: string | null },
    historicalRows: Array<{
      source?: string | null;
      utm_source?: string | null;
      utm_campaign?: string | null;
      department?: string | null;
      isWon: boolean;
    }>
  ) {
    let totalWon = 0;
    let totalLost = 0;
    for (const row of historicalRows) {
      if (row.isWon) totalWon += 1;
      else totalLost += 1;
    }

    const sampleSize = totalWon + totalLost;
    const confidence: 'High' | 'Medium' | 'Low' = sampleSize >= 20 ? 'High' : sampleSize >= 5 ? 'Medium' : 'Low';

    if (sampleSize === 0) {
      return {
        probability: 50,
        confidence: 'Low' as const,
        sampleSize: 0,
        totalWon: 0,
        totalLost: 0,
        factors: [] as Array<{ variable: string; value: string; wonCount: number; lostCount: number; winRatePct: number; impact: 'positive' | 'negative' | 'neutral' }>,
      };
    }

    let odds = (totalWon + 0.1) / (totalLost + 0.1);
    const baselineWinRate = totalWon / sampleSize;
    const factors: Array<{ variable: string; value: string; wonCount: number; lostCount: number; winRatePct: number; impact: 'positive' | 'negative' | 'neutral' }> = [];

    const dims: Array<keyof typeof leadAttrs> = ['source', 'utm_source', 'utm_campaign', 'department'];
    for (const dim of dims) {
      const targetVal = String(leadAttrs[dim] || '').trim();
      if (!targetVal) continue;
      const targetLower = targetVal.toLowerCase();

      let dimWon = 0;
      let dimLost = 0;
      for (const row of historicalRows) {
        const rowVal = String(row[dim] || '').trim().toLowerCase();
        if (rowVal === targetLower) {
          if (row.isWon) dimWon += 1;
          else dimLost += 1;
        }
      }

      if (dimWon + dimLost === 0) continue;

      const pValGivenWin = (dimWon + 0.1) / (totalWon + 0.2);
      const pValGivenLost = (dimLost + 0.1) / (totalLost + 0.2);
      odds *= pValGivenWin / pValGivenLost;

      const dimWinRate = dimWon / (dimWon + dimLost);
      const impact: 'positive' | 'negative' | 'neutral' =
        dimWinRate > baselineWinRate + 0.05 ? 'positive' : dimWinRate < baselineWinRate - 0.05 ? 'negative' : 'neutral';

      factors.push({
        variable: dim,
        value: targetVal,
        wonCount: dimWon,
        lostCount: dimLost,
        winRatePct: Number((dimWinRate * 100).toFixed(1)),
        impact,
      });
    }

    const probability = Math.max(0, Math.min(100, Number(((odds / (1 + odds)) * 100).toFixed(1))));
    return { probability, confidence, sampleSize, totalWon, totalLost, factors };
  }

  static async getPredictiveLeadScore(user: SecurityUserContext, leadId: string) {
    requireDbOnline('scoring.getPredictiveLeadScore');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const leadRes = await client.query(
        `SELECT id, name, source, utm_source, utm_campaign, department FROM leads WHERE id = $1 AND tenant_id = $2`,
        [leadId, user.tenantId]
      );
      if (leadRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };

      const [histLeadsRes, histDealsRes] = await Promise.all([
        client.query(
          `SELECT source, utm_source, utm_campaign, department, (status = 'Converted') AS is_won
           FROM leads
           WHERE tenant_id = $1 AND status IN ('Converted', 'Disqualified') AND id <> $2`,
          [user.tenantId, leadId]
        ),
        client.query(
          `SELECT NULL::text AS source, utm_source, utm_campaign, department, (status = 'WON') AS is_won
           FROM deals
           WHERE tenant_id = $1 AND status IN ('WON', 'LOST')`,
          [user.tenantId]
        ),
      ]);

      const historicalRows = [...histLeadsRes.rows, ...histDealsRes.rows].map((r) => ({
        source: r.source,
        utm_source: r.utm_source,
        utm_campaign: r.utm_campaign,
        department: r.department,
        isWon: Boolean(r.is_won),
      }));

      const prediction = this.computeBayesianProbability(leadRes.rows[0], historicalRows);
      return {
        leadId,
        leadName: leadRes.rows[0].name,
        ...prediction,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
