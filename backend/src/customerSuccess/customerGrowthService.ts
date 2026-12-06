import crypto from 'crypto';
import { requireDbOnline } from '../db/client.js';
import { SecurityUserContext } from '../security/authorizationPolicy.js';
import { sanitizeAiString } from '../ai/leadIntelligence/aiProvider.js';
import { assertInternalCsUser, isCsManagerOrLead, withCsTenantTx } from './renewalService.js';
import { ALLOWED_REC_STATUSES } from './customerRetentionActionService.js';

const GROWTH_TRANSITIONS: Record<string, string[]> = {
  OPEN: ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'EXPIRED', 'SUPERSEDED'],
  ACCEPTED: ['IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'SUPERSEDED'],
  IN_PROGRESS: ['COMPLETED', 'DISMISSED', 'SUPERSEDED'],
  COMPLETED: [],
  DISMISSED: [],
  EXPIRED: [],
  SUPERSEDED: [],
};

export class CustomerGrowthService {
  static async assessGrowthOpportunities(user: SecurityUserContext, customerId: string) {
    requireDbOnline('customerGrowthService.assessGrowthOpportunities');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const custRes = await client.query(
        `SELECT id, name, owner_id FROM customers WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (custRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      if (!isCsManagerOrLead(user) && custRes.rows[0].owner_id && custRes.rows[0].owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      const [prodRes, orderRes, quoteItemRes, dealRes, renRes] = await Promise.all([
        client.query(
          `SELECT id, name, category, price, status FROM products
           WHERE (tenant_id = $1 OR organization_id = $1) AND UPPER(COALESCE(status, 'ACTIVE')) = 'ACTIVE'
           ORDER BY price DESC NULLS LAST LIMIT 50`,
          [user.tenantId]
        ),
        client.query(
          `SELECT id, total_amount, status, created_at FROM orders
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2 AND COALESCE(status,'') != 'Cancelled'
           ORDER BY created_at DESC LIMIT 30`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT qi.product_id, qi.product_name, qi.unit_price, q.id AS quotation_id
           FROM crm_quotation_items qi
           JOIN crm_quotations q ON q.id = qi.quotation_id
           WHERE q.tenant_id = $1 AND q.customer_id = $2
           LIMIT 30`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, title, value, status, products FROM deals
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 20`,
          [user.tenantId, customerId]
        ),
        client.query(
          `SELECT id, renewal_name, renewal_date, contract_value, status FROM customer_renewals
           WHERE tenant_id = $1 AND customer_id = $2 AND status IN ('UPCOMING', 'IN_REVIEW')
           ORDER BY renewal_date ASC LIMIT 10`,
          [user.tenantId, customerId]
        ).catch((err: any) => (err?.code === '42P01' ? { rows: [] } : Promise.reject(err))),
      ]);

      const products = prodRes.rows;
      const orders = orderRes.rows;
      const quoteItems = quoteItemRes.rows;
      const deals = dealRes.rows;
      const upcomingRenewals = renRes.rows;

      const hasCommercialHistory = orders.length > 0 || quoteItems.length > 0 || deals.length > 0 || upcomingRenewals.length > 0;
      if (!hasCommercialHistory || products.length === 0) {
        const existing = await client.query(
          `SELECT * FROM customer_growth_opportunities WHERE tenant_id = $1 AND customer_id = $2 ORDER BY created_at DESC LIMIT 50`,
          [user.tenantId, customerId]
        ).catch((err: any) => (err?.code === '42P01' ? { rows: [] } : Promise.reject(err)));
        return {
          created: [],
          items: existing.rows,
          insufficientEvidence: true,
          message: 'Insufficient purchase, quotation, renewal, or catalog data to identify grounded growth opportunities.',
        };
      }

      const ownedProductIds = new Set<string>(quoteItems.map((q) => String(q.product_id)).filter(Boolean));
      for (const d of deals) {
        if (Array.isArray(d.products)) {
          for (const p of d.products) {
            if (p?.productId || p?.id) ownedProductIds.add(String(p.productId || p.id));
          }
        }
      }

      const candidates: {
        type: 'UPSELL' | 'CROSS_SELL' | 'RENEWAL_EXPANSION' | 'REPEAT_PURCHASE';
        productId: string | null;
        productName: string | null;
        potentialValue: number | null;
        explanation: string;
        evidenceRefs: any[];
        priority: 'HIGH' | 'MEDIUM' | 'LOW';
        confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
        dedupe: string;
      }[] = [];

      // 1. UPSELL: Higher-priced product in same category as an owned/quoted product
      for (const ownedId of ownedProductIds) {
        const ownedProd = products.find((p) => p.id === ownedId);
        if (!ownedProd || !ownedProd.category) continue;
        const ownedPrice = Number(ownedProd.price || 0);
        const tierUp = products.find(
          (p) => p.id !== ownedId && p.category === ownedProd.category && Number(p.price || 0) > ownedPrice
        );
        if (tierUp) {
          const pVal = tierUp.price !== null && Number(tierUp.price) > 0 ? Number(tierUp.price) : null;
          candidates.push({
            type: 'UPSELL',
            productId: tierUp.id,
            productName: tierUp.name,
            potentialValue: pVal,
            explanation: `Customer uses ${ownedProd.name} (${ownedProd.category}); ${tierUp.name} is an active higher-tier offering in the same category.`,
            evidenceRefs: [{ sourceTable: 'products', recordId: ownedProd.id }, { sourceTable: 'products', recordId: tierUp.id }],
            priority: 'HIGH',
            confidenceLevel: 'HIGH',
            dedupe: `${customerId}:UPSELL:${tierUp.id}`,
          });
          break;
        }
      }

      // 2. CROSS_SELL: Complementary product in a different category when customer has active orders/deals
      if (orders.length > 0 || deals.length > 0) {
        const ownedCats = new Set(
          [...ownedProductIds].map((id) => products.find((p) => p.id === id)?.category).filter(Boolean)
        );
        const comp = products.find((p) => !ownedProductIds.has(p.id) && (!p.category || !ownedCats.has(p.category)));
        if (comp) {
          const pVal = comp.price !== null && Number(comp.price) > 0 ? Number(comp.price) : null;
          candidates.push({
            type: 'CROSS_SELL',
            productId: comp.id,
            productName: comp.name,
            potentialValue: pVal,
            explanation: `Customer has ${orders.length} order(s) and ${deals.length} deal(s); ${comp.name} is an unpurchased active catalog offering.`,
            evidenceRefs: [
              ...(orders[0] ? [{ sourceTable: 'orders', recordId: orders[0].id }] : []),
              { sourceTable: 'products', recordId: comp.id },
            ],
            priority: 'MEDIUM',
            confidenceLevel: 'MEDIUM',
            dedupe: `${customerId}:CROSS_SELL:${comp.id}`,
          });
        }
      }

      // 3. REPEAT_PURCHASE: Customer has >= 2 completed/non-cancelled orders
      if (orders.length >= 2) {
        candidates.push({
          type: 'REPEAT_PURCHASE',
          productId: null,
          productName: null,
          potentialValue: null,
          explanation: `Customer has ${orders.length} recorded orders indicating an established repeat purchasing pattern.`,
          evidenceRefs: orders.slice(0, 3).map((o) => ({ sourceTable: 'orders', recordId: o.id })),
          priority: 'MEDIUM',
          confidenceLevel: 'HIGH',
          dedupe: `${customerId}:REPEAT_PURCHASE`,
        });
      }

      // 4. RENEWAL_EXPANSION: Upcoming renewal + established commercial relationship
      if (upcomingRenewals.length > 0 && (orders.length > 0 || ownedProductIds.size > 0)) {
        const ren = upcomingRenewals[0];
        candidates.push({
          type: 'RENEWAL_EXPANSION',
          productId: null,
          productName: ren.renewal_name,
          potentialValue: null,
          explanation: `Upcoming renewal (${ren.renewal_name}) on ${String(ren.renewal_date).slice(0, 10)} provides an expansion discussion window.`,
          evidenceRefs: [{ sourceTable: 'customer_renewals', recordId: ren.id }],
          priority: 'MEDIUM',
          confidenceLevel: 'MEDIUM',
          dedupe: `${customerId}:RENEWAL_EXPANSION:${ren.id}`,
        });
      }

      const existing = await client.query(
        `SELECT dedupe_key FROM customer_growth_opportunities
         WHERE tenant_id = $1 AND customer_id = $2 AND status IN ('OPEN', 'ACCEPTED', 'IN_PROGRESS')`,
        [user.tenantId, customerId]
      );
      const seen = new Set(existing.rows.map((r) => r.dedupe_key));
      const created: any[] = [];

      for (const c of candidates) {
        if (seen.has(c.dedupe)) continue;
        const id = `gopp-${crypto.randomUUID().slice(0, 12)}`;
        const ins = await client.query(
          `INSERT INTO customer_growth_opportunities
            (id, tenant_id, customer_id, opportunity_type, product_id, product_name, potential_value, explanation, evidence_refs, priority, confidence_level, status, dedupe_key, created_by, updated_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,'OPEN',$12,$13,$13)
           RETURNING *`,
          [
            id,
            user.tenantId,
            customerId,
            c.type,
            c.productId,
            c.productName,
            c.potentialValue,
            c.explanation,
            JSON.stringify(c.evidenceRefs),
            c.priority,
            c.confidenceLevel,
            c.dedupe,
            user.id,
          ]
        );
        created.push(ins.rows[0]);
      }

      const allRes = await client.query(
        `SELECT * FROM customer_growth_opportunities WHERE tenant_id = $1 AND customer_id = $2 ORDER BY created_at DESC LIMIT 50`,
        [user.tenantId, customerId]
      );
      return { created, items: allRes.rows, insufficientEvidence: false };
    });
  }

  static async listGrowthOpportunities(user: SecurityUserContext, customerId: string, query: any) {
    requireDbOnline('customerGrowthService.listGrowthOpportunities');
    assertInternalCsUser(user);
    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const custRes = await client.query(
        `SELECT id, owner_id FROM customers WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (custRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      if (!isCsManagerOrLead(user) && custRes.rows[0].owner_id && custRes.rows[0].owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT * FROM customer_growth_opportunities WHERE tenant_id = $1 AND customer_id = $2 ORDER BY created_at DESC LIMIT $3 OFFSET $4`,
          [user.tenantId, customerId, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM customer_growth_opportunities WHERE tenant_id = $1 AND customer_id = $2`,
          [user.tenantId, customerId]
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }

  static async getGrowthOpportunity(user: SecurityUserContext, opportunityId: string) {
    requireDbOnline('customerGrowthService.getGrowthOpportunity');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const res = await client.query(
        `SELECT g.*, c.owner_id AS customer_owner_id
         FROM customer_growth_opportunities g
         JOIN customers c ON c.id = g.customer_id
         WHERE g.id = $1 AND g.tenant_id = $2`,
        [opportunityId, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Growth opportunity not found.' };
      if (!isCsManagerOrLead(user) && res.rows[0].customer_owner_id && res.rows[0].customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }
      return res.rows[0];
    });
  }

  static async updateGrowthOpportunity(user: SecurityUserContext, opportunityId: string, body: any) {
    requireDbOnline('customerGrowthService.updateGrowthOpportunity');
    assertInternalCsUser(user);

    const nextStatus = String(body?.status || '').toUpperCase();
    if (!ALLOWED_REC_STATUSES.includes(nextStatus as any)) {
      throw { status: 400, code: 'INVALID_STATUS', message: 'Invalid status.' };
    }
    const dismissReason = body?.dismissReason ? sanitizeAiString(String(body.dismissReason)).slice(0, 500) : null;

    return withCsTenantTx(user.tenantId, async (client) => {
      const curRes = await client.query(
        `SELECT g.*, c.owner_id AS customer_owner_id
         FROM customer_growth_opportunities g
         JOIN customers c ON c.id = g.customer_id
         WHERE g.id = $1 AND g.tenant_id = $2`,
        [opportunityId, user.tenantId]
      );
      if (curRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Growth opportunity not found.' };
      const cur = curRes.rows[0];
      if (!isCsManagerOrLead(user) && cur.customer_owner_id && cur.customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      const allowed = GROWTH_TRANSITIONS[cur.status] || [];
      if (nextStatus !== cur.status && !allowed.includes(nextStatus)) {
        throw { status: 400, code: 'INVALID_STATUS_TRANSITION', message: `Cannot transition from ${cur.status} to ${nextStatus}.` };
      }

      const upd = await client.query(
        `UPDATE customer_growth_opportunities
         SET status = $1, dismiss_reason = COALESCE($2, dismiss_reason), updated_by = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND tenant_id = $5
         RETURNING *`,
        [nextStatus, dismissReason, user.id, opportunityId, user.tenantId]
      );
      return upd.rows[0];
    });
  }

  static async listPortfolioGrowthOpportunities(user: SecurityUserContext, query: any) {
    requireDbOnline('customerGrowthService.listPortfolioGrowthOpportunities');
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
      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT g.*, c.name AS customer_name
           FROM customer_growth_opportunities g
           JOIN customers c ON c.id = g.customer_id
           WHERE g.tenant_id = $1 ${ownerFilter}
           ORDER BY g.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM customer_growth_opportunities g JOIN customers c ON c.id = g.customer_id WHERE g.tenant_id = $1 ${ownerFilter}`,
          params
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }
}
