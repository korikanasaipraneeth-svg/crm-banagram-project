import crypto from 'crypto';
import { requireDbOnline } from '../db/client.js';
import { SecurityUserContext } from '../security/authorizationPolicy.js';
import { CustomFieldService } from '../customFields/customFieldService.js';
import { assertInternalCsUser, isCsManagerOrLead, withCsTenantTx } from './renewalService.js';

export type HealthCategory = 'HEALTHY' | 'NEEDS_ATTENTION' | 'AT_RISK' | 'INSUFFICIENT_DATA';
export type RiskCategory = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'INSUFFICIENT_DATA';
export type DataSufficiency = 'SUFFICIENT' | 'PARTIAL' | 'INSUFFICIENT_DATA';

export interface CustomerSignalSnapshot {
  customer: any;
  engagement: {
    lastMeaningfulInteractionAt: string | null;
    lastCompletedActivityAt: string | null;
    lastInboundCommunicationAt: string | null;
    lastHumanChatterAt: string | null;
    recent30dInteractions: number;
    prior30to60dInteractions: number;
    engagementDeclining: boolean;
    overdueActivitiesCount: number;
    totalActivitiesCount: number;
  };
  support: {
    totalTicketsCount: number;
    openTicketsCount: number;
    highPriorityOpenTicketsCount: number;
    latestTicketAt: string | null;
  };
  commerce: {
    ordersCount: number;
    totalOrdersAmount: number;
    invoicesCount: number;
    overdueInvoicesCount: number;
    overdueInvoicesAmount: number;
    openDealsCount: number;
  };
  renewals: {
    totalRenewalsCount: number;
    upcomingRenewalsCount: number;
    overdueRenewalsCount: number;
    atRiskRenewalsCount: number;
    nextRenewalDate: string | null;
  };
  domainsWithData: string[];
  missingInformation: string[];
  evidence: { signal: string; sourceTable: string; recordId?: string; timestamp: string | null; detail: string }[];
}

export class CustomerHealthService {
  private static async loadCustomerSignals(user: SecurityUserContext, customerId: string): Promise<CustomerSignalSnapshot> {
    return withCsTenantTx(user.tenantId, async (client) => {
      const custRes = await client.query(
        `SELECT id, tenant_id, organization_id, name, company, status, tier, industry, arr, owner_id, owner_name, created_at, updated_at
         FROM customers
         WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (custRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      }
      const customer = custRes.rows[0];
      if (!isCsManagerOrLead(user) && customer.owner_id && customer.owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'You can only inspect customer success data for accounts you own.' };
      }

      // Verify custom field permissions (never include HIDDEN fields in intelligence context)
      await CustomFieldService.getRecordCustomFields(user, 'customer', customerId).catch(() => ({ values: {} }));

      const [actRes, emailRes, chatterRes, ticketRes, orderRes, invRes, dealRes, renRes] = await Promise.all([
        client.query(
          `SELECT id, status, due_date, completed_at, created_at
           FROM crm_activities
           WHERE tenant_id = $1 AND entity_type = 'customer' AND entity_id = $2
           ORDER BY created_at DESC LIMIT 50`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, received_at
           FROM inbound_emails
           WHERE tenant_id = $1 AND entity_type = 'customer' AND entity_id = $2
           ORDER BY received_at DESC LIMIT 30`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, message_type, created_at
           FROM chatter_messages
           WHERE tenant_id = $1 AND entity_type = 'customer' AND entity_id = $2
             AND COALESCE(message_type, 'comment') NOT IN ('system', 'automation', 'notification')
           ORDER BY created_at DESC LIMIT 30`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, subject, status, priority, created_at, updated_at
           FROM tickets
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 50`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, total_amount, status, created_at
           FROM orders
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 50`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, amount, status, due_date, created_at
           FROM invoices
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 50`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, status, value FROM deals
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 30`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, renewal_name, status, renewal_date, contract_value
           FROM customer_renewals
           WHERE tenant_id = $1 AND customer_id = $2
           ORDER BY renewal_date ASC LIMIT 30`,
          [user.tenantId, customerId]
        ).catch((err: any) => (err?.code === '42P01' ? { rows: [] } : Promise.reject(err))),
      ]);

      const now = Date.now();
      const d30 = now - 30 * 86_400_000;
      const d60 = now - 60 * 86_400_000;

      const activities = actRes.rows;
      const completedActs = activities.filter((a) => a.status === 'completed' && a.completed_at);
      const overdueActs = activities.filter(
        (a) => a.status !== 'completed' && a.status !== 'cancelled' && a.due_date && new Date(a.due_date).getTime() < now
      );

      const lastCompletedActivityAt = completedActs[0]?.completed_at ? new Date(completedActs[0].completed_at).toISOString() : null;
      const lastInboundCommunicationAt = emailRes.rows[0]?.received_at ? new Date(emailRes.rows[0].received_at).toISOString() : null;
      const lastHumanChatterAt = chatterRes.rows[0]?.created_at ? new Date(chatterRes.rows[0].created_at).toISOString() : null;

      const interactionTimestamps = [
        ...completedActs.map((a) => new Date(a.completed_at).getTime()),
        ...emailRes.rows.map((e) => new Date(e.received_at).getTime()),
        ...chatterRes.rows.map((c) => new Date(c.created_at).getTime()),
      ].filter((ts) => Number.isFinite(ts));

      const lastMeaningfulInteractionAt =
        interactionTimestamps.length > 0 ? new Date(Math.max(...interactionTimestamps)).toISOString() : null;
      const recent30dInteractions = interactionTimestamps.filter((ts) => ts >= d30).length;
      const prior30to60dInteractions = interactionTimestamps.filter((ts) => ts >= d60 && ts < d30).length;
      const engagementDeclining = prior30to60dInteractions >= 2 && recent30dInteractions === 0;

      const tickets = ticketRes.rows;
      const openTickets = tickets.filter((t) => !['Resolved', 'Closed'].includes(String(t.status || '')));
      const highPriorityOpenTickets = openTickets.filter((t) => ['High', 'Urgent', 'Critical'].includes(String(t.priority || '')));

      const orders = orderRes.rows.filter((o) => String(o.status || '') !== 'Cancelled');
      const totalOrdersAmount = orders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
      const invoices = invRes.rows;
      const overdueInvoices = invoices.filter(
        (inv) => !['Paid', 'Cancelled'].includes(String(inv.status || '')) && inv.due_date && new Date(inv.due_date).getTime() < now
      );
      const overdueInvoicesAmount = overdueInvoices.reduce((acc, inv) => acc + Number(inv.amount || 0), 0);
      const openDeals = dealRes.rows.filter((d) => !['WON', 'LOST'].includes(String(d.status || '').toUpperCase()));

      const toIsoDate = (d: any) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));
      const renewals = renRes.rows;
      const activeRenewals = renewals.filter((r) => ['UPCOMING', 'IN_REVIEW', 'AT_RISK'].includes(r.status));
      const todayStr = new Date().toISOString().slice(0, 10);
      const overdueRenewals = activeRenewals.filter((r) => toIsoDate(r.renewal_date) < todayStr);
      const atRiskRenewals = activeRenewals.filter((r) => r.status === 'AT_RISK');
      const upcomingRenewals = activeRenewals.filter((r) => toIsoDate(r.renewal_date) >= todayStr);

      const domainsWithData: string[] = [];
      const missingInformation: string[] = [];
      const evidence: CustomerSignalSnapshot['evidence'] = [];

      if (activities.length > 0) domainsWithData.push('activities');
      else missingInformation.push('No account activities recorded');

      if (emailRes.rows.length > 0 || chatterRes.rows.length > 0) domainsWithData.push('communications');
      else missingInformation.push('No inbound emails or customer chatter recorded');

      if (tickets.length > 0) domainsWithData.push('support');
      else missingInformation.push('No support ticket history');

      if (orders.length > 0 || invoices.length > 0 || dealRes.rows.length > 0) domainsWithData.push('commerce');
      else missingInformation.push('No orders, invoices, or deals recorded');

      if (renewals.length > 0) domainsWithData.push('renewals');
      else missingInformation.push('No renewal milestones tracked');

      for (const t of highPriorityOpenTickets.slice(0, 5)) {
        evidence.push({
          signal: 'UNRESOLVED_HIGH_PRIORITY_TICKET',
          sourceTable: 'tickets',
          recordId: t.id,
          timestamp: t.created_at ? new Date(t.created_at).toISOString() : null,
          detail: `Open ${t.priority} ticket: ${t.subject}`,
        });
      }
      for (const a of overdueActs.slice(0, 5)) {
        evidence.push({
          signal: 'OVERDUE_ACTIVITY',
          sourceTable: 'crm_activities',
          recordId: a.id,
          timestamp: a.due_date ? new Date(a.due_date).toISOString() : null,
          detail: 'Overdue customer follow-up activity',
        });
      }
      for (const inv of overdueInvoices.slice(0, 5)) {
        evidence.push({
          signal: 'OVERDUE_INVOICE',
          sourceTable: 'invoices',
          recordId: inv.id,
          timestamp: inv.due_date ? new Date(inv.due_date).toISOString() : null,
          detail: `Overdue unpaid invoice ($${Number(inv.amount || 0).toLocaleString()})`,
        });
      }
      for (const r of overdueRenewals.slice(0, 5)) {
        evidence.push({
          signal: 'OVERDUE_RENEWAL',
          sourceTable: 'customer_renewals',
          recordId: r.id,
          timestamp: r.renewal_date ? String(r.renewal_date).slice(0, 10) : null,
          detail: `Overdue renewal milestone: ${r.renewal_name}`,
        });
      }
      if (engagementDeclining) {
        evidence.push({
          signal: 'DECLINING_ENGAGEMENT_BASELINE',
          sourceTable: 'crm_activities/inbound_emails/chatter_messages',
          timestamp: lastMeaningfulInteractionAt,
          detail: `Meaningful interactions dropped from ${prior30to60dInteractions} (30-60d ago) to 0 (last 30d)`,
        });
      }

      return {
        customer,
        engagement: {
          lastMeaningfulInteractionAt,
          lastCompletedActivityAt,
          lastInboundCommunicationAt,
          lastHumanChatterAt,
          recent30dInteractions,
          prior30to60dInteractions,
          engagementDeclining,
          overdueActivitiesCount: overdueActs.length,
          totalActivitiesCount: activities.length,
        },
        support: {
          totalTicketsCount: tickets.length,
          openTicketsCount: openTickets.length,
          highPriorityOpenTicketsCount: highPriorityOpenTickets.length,
          latestTicketAt: tickets[0]?.created_at ? new Date(tickets[0].created_at).toISOString() : null,
        },
        commerce: {
          ordersCount: orders.length,
          totalOrdersAmount: Number(totalOrdersAmount.toFixed(2)),
          invoicesCount: invoices.length,
          overdueInvoicesCount: overdueInvoices.length,
          overdueInvoicesAmount: Number(overdueInvoicesAmount.toFixed(2)),
          openDealsCount: openDeals.length,
        },
        renewals: {
          totalRenewalsCount: renewals.length,
          upcomingRenewalsCount: upcomingRenewals.length,
          overdueRenewalsCount: overdueRenewals.length,
          atRiskRenewalsCount: atRiskRenewals.length,
          nextRenewalDate: upcomingRenewals[0]?.renewal_date ? toIsoDate(upcomingRenewals[0].renewal_date) : null,
        },
        domainsWithData,
        missingInformation,
        evidence,
      };
    });
  }

  private static evaluateDeterministic(snap: CustomerSignalSnapshot) {
    const domainCount = snap.domainsWithData.length;
    const dataSufficiency: DataSufficiency =
      domainCount === 0 ? 'INSUFFICIENT_DATA' : domainCount === 1 ? 'PARTIAL' : 'SUFFICIENT';
    const confidenceLevel =
      domainCount === 0 ? 'INSUFFICIENT_DATA' : domainCount >= 4 ? 'HIGH' : domainCount >= 2 ? 'MEDIUM' : 'LOW';

    if (domainCount === 0) {
      return {
        assessmentStatus: 'INSUFFICIENT_DATA' as const,
        healthCategory: 'INSUFFICIENT_DATA' as HealthCategory,
        healthScore: null as number | null,
        riskCategory: 'INSUFFICIENT_DATA' as RiskCategory,
        confidenceLevel,
        dataSufficiency,
        deductions: [] as { reason: string; points: number }[],
        riskIndicators: [] as string[],
        explanation: 'Insufficient verified customer activity, support, commerce, or renewal data to assess health or retention risk.',
      };
    }

    let score = 100;
    const deductions: { reason: string; points: number }[] = [];
    let riskPoints = 0;
    const riskIndicators: string[] = [];

    if (snap.support.highPriorityOpenTicketsCount > 0) {
      const pts = Math.min(30, snap.support.highPriorityOpenTicketsCount * 15);
      score -= pts;
      deductions.push({ reason: `${snap.support.highPriorityOpenTicketsCount} unresolved high-priority support ticket(s)`, points: pts });
      riskPoints += pts;
      riskIndicators.push(`${snap.support.highPriorityOpenTicketsCount} unresolved high-priority ticket(s)`);
    }
    if (snap.support.openTicketsCount >= 2) {
      const pts = Math.min(15, (snap.support.openTicketsCount - 1) * 5);
      score -= pts;
      deductions.push({ reason: `${snap.support.openTicketsCount} total open support tickets`, points: pts });
      riskPoints += pts;
      riskIndicators.push(`${snap.support.openTicketsCount} open support tickets`);
    }
    if (snap.engagement.overdueActivitiesCount > 0) {
      const pts = Math.min(25, snap.engagement.overdueActivitiesCount * 10);
      score -= pts;
      deductions.push({ reason: `${snap.engagement.overdueActivitiesCount} overdue follow-up activity item(s)`, points: pts });
      riskPoints += pts;
      riskIndicators.push(`${snap.engagement.overdueActivitiesCount} overdue account activity item(s)`);
    }
    if (snap.commerce.overdueInvoicesCount > 0) {
      const pts = Math.min(30, snap.commerce.overdueInvoicesCount * 15);
      score -= pts;
      deductions.push({ reason: `${snap.commerce.overdueInvoicesCount} overdue unpaid invoice(s)`, points: pts });
      riskPoints += pts;
      riskIndicators.push(`${snap.commerce.overdueInvoicesCount} overdue unpaid invoice(s)`);
    }
    if (snap.renewals.overdueRenewalsCount > 0 || snap.renewals.atRiskRenewalsCount > 0) {
      const pts = Math.min(30, (snap.renewals.overdueRenewalsCount + snap.renewals.atRiskRenewalsCount) * 20);
      score -= pts;
      deductions.push({ reason: 'Overdue or AT_RISK renewal milestone(s)', points: pts });
      riskPoints += pts;
      riskIndicators.push('Overdue or AT_RISK renewal milestone(s)');
    }
    if (snap.engagement.engagementDeclining) {
      score -= 15;
      deductions.push({ reason: 'Declining meaningful engagement vs 30-60d customer baseline', points: 15 });
      riskPoints += 20;
      riskIndicators.push('Declining engagement relative to historical baseline');
    }

    const healthScore = Math.max(0, Math.min(100, score));
    const healthCategory: HealthCategory =
      healthScore >= 75 ? 'HEALTHY' : healthScore >= 45 ? 'NEEDS_ATTENTION' : 'AT_RISK';

    const riskCategory: RiskCategory =
      riskIndicators.length === 0
        ? 'LOW'
        : riskPoints >= 60
        ? 'CRITICAL'
        : riskPoints >= 40
        ? 'HIGH'
        : riskPoints >= 20
        ? 'MEDIUM'
        : 'LOW';

    const explanation =
      riskIndicators.length > 0
        ? `Deterministic health score ${healthScore}/100 (${healthCategory}); flagged indicators: ${riskIndicators.join('; ')}.`
        : `Deterministic health score ${healthScore}/100 (${healthCategory}); no negative operational or retention risk indicators detected across ${domainCount} data domain(s).`;

    return {
      assessmentStatus: 'READY' as const,
      healthCategory,
      healthScore,
      riskCategory,
      confidenceLevel,
      dataSufficiency,
      deductions,
      riskIndicators,
      explanation,
    };
  }

  static async getOverview(user: SecurityUserContext, customerId: string) {
    requireDbOnline('customerHealthService.getOverview');
    assertInternalCsUser(user);

    const snap = await this.loadCustomerSignals(user, customerId);
    const evalRes = this.evaluateDeterministic(snap);

    const latestSaved = await withCsTenantTx(user.tenantId, async (client) => {
      const r = await client.query(
        `SELECT id, insight_type, assessment_status, health_category, health_score, risk_category, confidence_level, data_sufficiency, generated_at
         FROM customer_ai_insights
         WHERE tenant_id = $1 AND customer_id = $2
         ORDER BY generated_at DESC LIMIT 5`,
        [user.tenantId, customerId]
      );
      return r.rows;
    });

    return {
      customerId: snap.customer.id,
      customerName: snap.customer.name || snap.customer.company,
      health: {
        category: evalRes.healthCategory,
        score: evalRes.healthScore,
        confidenceLevel: evalRes.confidenceLevel,
        dataSufficiency: evalRes.dataSufficiency,
        deductions: evalRes.deductions,
        explanation: evalRes.explanation,
      },
      retentionRisk: {
        category: evalRes.riskCategory,
        indicators: evalRes.riskIndicators,
        evidence: snap.evidence,
      },
      engagement: snap.engagement,
      support: snap.support,
      commerce: snap.commerce,
      renewals: snap.renewals,
      missingInformation: snap.missingInformation,
      persistedAssessments: latestSaved,
      assessedAt: new Date().toISOString(),
    };
  }

  static async assessAndPersistHealth(user: SecurityUserContext, customerId: string) {
    requireDbOnline('customerHealthService.assessAndPersistHealth');
    assertInternalCsUser(user);

    const snap = await this.loadCustomerSignals(user, customerId);
    const evalRes = this.evaluateDeterministic(snap);
    const insightId = `cins-${crypto.randomUUID().slice(0, 12)}`;

    return withCsTenantTx(user.tenantId, async (client) => {
      const ins = await client.query(
        `INSERT INTO customer_ai_insights
          (id, tenant_id, customer_id, insight_type, assessment_status, health_category, health_score, risk_category, confidence_level, data_sufficiency, evidence, deterministic_breakdown, generated_by)
         VALUES ($1,$2,$3,'HEALTH_ASSESSMENT',$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12)
         RETURNING *`,
        [
          insightId,
          user.tenantId,
          customerId,
          evalRes.assessmentStatus,
          evalRes.healthCategory,
          evalRes.healthScore,
          evalRes.riskCategory,
          evalRes.confidenceLevel,
          evalRes.dataSufficiency,
          JSON.stringify(snap.evidence),
          JSON.stringify({
            deductions: evalRes.deductions,
            riskIndicators: evalRes.riskIndicators,
            domainsWithData: snap.domainsWithData,
            missingInformation: snap.missingInformation,
            explanation: evalRes.explanation,
          }),
          user.id,
        ]
      );
      return ins.rows[0];
    });
  }

  static async getRetentionRisk(user: SecurityUserContext, customerId: string) {
    requireDbOnline('customerHealthService.getRetentionRisk');
    assertInternalCsUser(user);

    const snap = await this.loadCustomerSignals(user, customerId);
    const evalRes = this.evaluateDeterministic(snap);
    return {
      customerId: snap.customer.id,
      riskCategory: evalRes.riskCategory,
      dataSufficiency: evalRes.dataSufficiency,
      confidenceLevel: evalRes.confidenceLevel,
      indicators: evalRes.riskIndicators,
      evidence: snap.evidence,
      missingInformation: snap.missingInformation,
      explanation: evalRes.explanation,
      assessedAt: new Date().toISOString(),
    };
  }

  static async getPortfolioRisk(user: SecurityUserContext, query: any) {
    requireDbOnline('customerHealthService.getPortfolioRisk');
    assertInternalCsUser(user);
    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let ownerFilter = '';
      if (!isCsManagerOrLead(user)) {
        params.push(user.id);
        ownerFilter = ` AND (c.owner_id = $${params.length} OR c.owner_id IS NULL)`;
      }

      const itemsRes = await client.query(
        `SELECT c.id, c.name, c.company, c.status, c.tier, c.arr, c.owner_id, c.owner_name,
                (SELECT count(*)::int FROM tickets t WHERE (t.tenant_id = $1 OR t.organization_id = $1) AND t.customer_id = c.id AND t.status NOT IN ('Resolved','Closed')) AS open_tickets,
                (SELECT count(*)::int FROM crm_activities a WHERE a.tenant_id = $1 AND a.entity_type = 'customer' AND a.entity_id = c.id AND a.status NOT IN ('completed','cancelled') AND a.due_date < NOW()) AS overdue_activities,
                (SELECT count(*)::int FROM invoices i WHERE (i.tenant_id = $1 OR i.organization_id = $1) AND i.customer_id = c.id AND i.status NOT IN ('Paid','Cancelled') AND i.due_date < NOW()) AS overdue_invoices,
                (SELECT count(*)::int FROM customer_renewals r WHERE r.tenant_id = $1 AND r.customer_id = c.id AND r.status IN ('UPCOMING','IN_REVIEW','AT_RISK') AND r.renewal_date < CURRENT_DATE) AS overdue_renewals
         FROM customers c
         WHERE (c.tenant_id = $1 OR c.organization_id = $1)
           ${ownerFilter}
         ORDER BY c.updated_at DESC NULLS LAST, c.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      );

      const countRes = await client.query(
        `SELECT count(*)::int AS total FROM customers c WHERE (c.tenant_id = $1 OR c.organization_id = $1) ${ownerFilter}`,
        params
      );

      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }
}
