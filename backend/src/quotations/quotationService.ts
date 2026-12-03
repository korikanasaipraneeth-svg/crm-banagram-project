import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export interface QuotationLineItemInput {
  productId?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPct?: number;
  taxPct?: number;
}

export interface CreateQuotationInput {
  id?: string;
  opportunityId?: string;
  dealId?: string;
  customerId: string;
  customerName: string;
  contactId?: string;
  discountPct?: number;
  taxPct?: number;
  validityDate: string;
  status?: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  terms?: string;
  items: QuotationLineItemInput[];
}

function isCustomerRole(role: string): boolean {
  return role === UserRole.CUSTOMER || role === 'Customer / Client' || role === 'Customer Account';
}

export function getMaxDiscountPctForRole(role: string): number {
  if (role === UserRole.PLATFORM_ADMIN) return 100;
  if (role === UserRole.ORG_ADMIN) return 30;
  if ((ROLE_HIERARCHY[role] || 0) >= ROLE_HIERARCHY[UserRole.SALES_MANAGER]) return 15;
  if (role === UserRole.TEAM_LEAD) return 10;
  if ((ROLE_HIERARCHY[role] || 0) >= ROLE_HIERARCHY[UserRole.BDE]) return 5;
  return 0;
}

function calculateQuoteTotals(items: QuotationLineItemInput[], overallDiscountPct = 0, defaultTaxPct = 18) {
  if (!Array.isArray(items) || items.length === 0) {
    throw { status: 400, code: 'VALIDATION_ERROR', message: 'At least one quotation line item is required.' };
  }
  let subtotal = 0;
  const computedItems = items.map((item) => {
    const qty = Number(item.quantity);
    const price = Number(item.unitPrice);
    if (!item.productName || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Each line item requires productName, quantity > 0, and unitPrice >= 0.' };
    }
    const lineDisc = Number(item.discountPct ?? overallDiscountPct ?? 0);
    const lineTax = Number(item.taxPct ?? defaultTaxPct ?? 18);
    const rawLine = qty * price;
    subtotal += rawLine;
    const afterDisc = rawLine * (1 - lineDisc / 100);
    const lineTotal = Number((afterDisc * (1 + lineTax / 100)).toFixed(2));
    return {
      productId: item.productId || null,
      productName: item.productName.trim(),
      quantity: qty,
      unitPrice: price,
      discountPct: lineDisc,
      taxPct: lineTax,
      lineTotal,
    };
  });

  const discPct = Number(overallDiscountPct || 0);
  const taxPct = Number(defaultTaxPct ?? 18);
  const discountAmount = Number((subtotal * (discPct / 100)).toFixed(2));
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number((taxable * (taxPct / 100)).toFixed(2));
  const finalAmount = Number((taxable + taxAmount).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountPct: discPct,
    discountAmount,
    taxPct,
    taxAmount,
    finalAmount,
    items: computedItems,
  };
}

export class QuotationService {
  static async listQuotations(user: SecurityUserContext) {
    requireDbOnline('quotations.listQuotations');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      let sql = `SELECT * FROM crm_quotations WHERE tenant_id = $1`;
      const params: any[] = [user.tenantId];
      if (isCustomerRole(user.role)) {
        sql += ` AND status IN ('SENT', 'ACCEPTED')`;
        if (user.customerId) {
          sql += ` AND customer_id = $2`;
          params.push(user.customerId);
        }
      }
      sql += ` ORDER BY created_at DESC`;
      const qRes = await client.query(sql, params);
      const quoteIds = qRes.rows.map((r) => r.id);

      const itemsByQuote = new Map<string, any[]>();
      if (quoteIds.length > 0) {
        const iRes = await client.query(
          `SELECT * FROM crm_quotation_items WHERE tenant_id = $1 AND quotation_id = ANY($2::varchar[])`,
          [user.tenantId, quoteIds]
        );
        for (const it of iRes.rows) {
          const arr = itemsByQuote.get(it.quotation_id) || [];
          arr.push({
            id: it.id,
            productId: it.product_id,
            productName: it.product_name,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unit_price),
            discount: Number(it.discount_pct),
            tax: Number(it.tax_pct),
            total: Number(it.line_total),
          });
          itemsByQuote.set(it.quotation_id, arr);
        }
      }

      return qRes.rows.map((q) => ({
        id: q.id,
        tenantId: q.tenant_id,
        quoteNumber: q.quote_number,
        opportunityId: q.opportunity_id,
        dealId: q.deal_id,
        customerId: q.customer_id,
        customerName: q.customer_name,
        contactId: q.contact_id,
        subtotal: Number(q.subtotal),
        discountPct: Number(q.discount_pct),
        discountAmount: Number(q.discount_amount),
        taxPct: Number(q.tax_pct),
        taxAmount: Number(q.tax_amount),
        finalAmount: Number(q.final_amount),
        validityDate: q.validity_date ? new Date(q.validity_date).toISOString().split('T')[0] : '',
        status: q.status,
        terms: q.terms || '',
        ownerId: q.owner_id,
        ownerName: q.owner_name,
        items: itemsByQuote.get(q.id) || [],
        createdAt: q.created_at,
        updatedAt: q.updated_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createQuotation(user: SecurityUserContext, input: CreateQuotationInput) {
    requireDbOnline('quotations.createQuotation');
    if (isCustomerRole(user.role)) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot create commercial quotations.' };
    }
    if (!input.customerId || !input.customerName || !input.validityDate) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'customerId, customerName, and validityDate are required.' };
    }

    const discPct = Number(input.discountPct ?? 0);
    const maxAllowed = getMaxDiscountPctForRole(user.role);
    if (discPct > maxAllowed) {
      throw {
        status: 403,
        code: 'ABAC_DISCOUNT_LIMIT_EXCEEDED',
        message: `Role '${user.role}' cannot issue discounts above ${maxAllowed}% (requested ${discPct}%).`,
      };
    }

    const calc = calculateQuoteTotals(input.items, discPct, input.taxPct ?? 18);
    const id = input.id || `QT-${Date.now().toString(36).toUpperCase()}`;
    const quoteNumber = id;

    const created = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const qRes = await client.query(
        `INSERT INTO crm_quotations (
          id, tenant_id, quote_number, opportunity_id, deal_id, customer_id, customer_name, contact_id,
          subtotal, discount_pct, discount_amount, tax_pct, tax_amount, final_amount,
          validity_date, status, terms, owner_id, owner_name
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
        RETURNING *`,
        [
          id,
          user.tenantId,
          quoteNumber,
          input.opportunityId || null,
          input.dealId || null,
          input.customerId,
          input.customerName,
          input.contactId || null,
          calc.subtotal,
          calc.discountPct,
          calc.discountAmount,
          calc.taxPct,
          calc.taxAmount,
          calc.finalAmount,
          input.validityDate,
          input.status || 'SENT',
          input.terms || 'Standard enterprise terms: payment net 30 days.',
          user.id,
          user.name,
        ]
      );

      const savedItems: any[] = [];
      for (const it of calc.items) {
        const iRes = await client.query(
          `INSERT INTO crm_quotation_items (
            quotation_id, tenant_id, product_id, product_name, quantity, unit_price, discount_pct, tax_pct, line_total
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
          [id, user.tenantId, it.productId, it.productName, it.quantity, it.unitPrice, it.discountPct, it.taxPct, it.lineTotal]
        );
        const r = iRes.rows[0];
        savedItems.push({
          id: r.id,
          productId: r.product_id,
          productName: r.product_name,
          quantity: Number(r.quantity),
          unitPrice: Number(r.unit_price),
          discount: Number(r.discount_pct),
          tax: Number(r.tax_pct),
          total: Number(r.line_total),
        });
      }

      await client.query(
        `INSERT INTO crm_quotation_audit_history (quotation_id, tenant_id, action, actor_id, actor_name, changes)
         VALUES ($1,$2,'CREATE',$3,$4,$5)`,
        [id, user.tenantId, user.id, user.name, JSON.stringify({ finalAmount: calc.finalAmount, discountPct: calc.discountPct })]
      );

      const q = qRes.rows[0];
      const createdPayload = {
        id: q.id,
        tenantId: q.tenant_id,
        quoteNumber: q.quote_number,
        opportunityId: q.opportunity_id,
        dealId: q.deal_id,
        customerId: q.customer_id,
        customerName: q.customer_name,
        contactId: q.contact_id,
        subtotal: Number(q.subtotal),
        discountPct: Number(q.discount_pct),
        discountAmount: Number(q.discount_amount),
        taxPct: Number(q.tax_pct),
        taxAmount: Number(q.tax_amount),
        finalAmount: Number(q.final_amount),
        validityDate: new Date(q.validity_date).toISOString().split('T')[0],
        status: q.status,
        terms: q.terms,
        ownerId: q.owner_id,
        ownerName: q.owner_name,
        items: savedItems,
        createdAt: q.created_at,
      };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'QUOTATION_CREATED',
        organizationId: user.tenantId,
        data: createdPayload,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { createdPayload, outboxEvent };
    });

    emitCrmEventAfterCommit(created.outboxEvent);

    return created.createdPayload;
  }

  static async updateQuotation(
    user: SecurityUserContext,
    id: string,
    patch: { discountPct?: number; status?: string; terms?: string }
  ) {
    requireDbOnline('quotations.updateQuotation');
    if (isCustomerRole(user.role)) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot modify quotations.' };
    }

    if (patch.discountPct !== undefined) {
      const maxAllowed = getMaxDiscountPctForRole(user.role);
      if (Number(patch.discountPct) > maxAllowed) {
        throw {
          status: 403,
          code: 'ABAC_DISCOUNT_LIMIT_EXCEEDED',
          message: `Role '${user.role}' cannot issue discounts above ${maxAllowed}%.`,
        };
      }
    }

    const updated = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const found = await client.query(`SELECT * FROM crm_quotations WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        id,
        user.tenantId,
      ]);
      if (found.rows.length === 0) {
        throw { status: 404, message: 'Quotation not found.' };
      }
      const q = found.rows[0];
      const discPct = patch.discountPct !== undefined ? Number(patch.discountPct) : Number(q.discount_pct);
      const subtotal = Number(q.subtotal);
      const discountAmount = Number((subtotal * (discPct / 100)).toFixed(2));
      const taxable = Math.max(0, subtotal - discountAmount);
      const taxAmount = Number((taxable * (Number(q.tax_pct) / 100)).toFixed(2));
      const finalAmount = Number((taxable + taxAmount).toFixed(2));

      const res = await client.query(
        `UPDATE crm_quotations
         SET discount_pct = $1,
             discount_amount = $2,
             tax_amount = $3,
             final_amount = $4,
             status = COALESCE($5, status),
             terms = COALESCE($6, terms),
             updated_at = NOW()
         WHERE id = $7 AND tenant_id = $8
         RETURNING *`,
        [discPct, discountAmount, taxAmount, finalAmount, patch.status || null, patch.terms || null, id, user.tenantId]
      );

      await client.query(
        `INSERT INTO crm_quotation_audit_history (quotation_id, tenant_id, action, actor_id, actor_name, changes)
         VALUES ($1,$2,'UPDATE',$3,$4,$5)`,
        [id, user.tenantId, user.id, user.name, JSON.stringify(patch)]
      );

      const updatedRow = res.rows[0];
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'QUOTATION_UPDATED',
        organizationId: user.tenantId,
        data: updatedRow,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { updatedRow, outboxEvent };
    });

    emitCrmEventAfterCommit(updated.outboxEvent);

    return updated.updatedRow;
  }

  static async deleteQuotation(user: SecurityUserContext, id: string) {
    requireDbOnline('quotations.deleteQuotation');
    if (isCustomerRole(user.role)) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot delete quotations.' };
    }
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(`DELETE FROM crm_quotations WHERE id = $1 AND tenant_id = $2 RETURNING id`, [
        id,
        user.tenantId,
      ]);
      if (res.rows.length === 0) throw { status: 404, message: 'Quotation not found.' };
      return { deleted: true, id };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listProposals(user: SecurityUserContext) {
    requireDbOnline('quotations.listProposals');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM crm_proposals WHERE tenant_id = $1 ORDER BY created_at DESC`,
        [user.tenantId]
      );
      return res.rows.map((p) => ({
        id: p.id,
        proposalNumber: p.proposal_number,
        quotationId: p.quotation_id,
        customerId: p.customer_id,
        customerName: p.customer_name,
        proposedSolution: p.proposed_solution,
        deliveryTimeline: p.delivery_timeline,
        pricingTotal: Number(p.pricing_total),
        status: p.status,
        createdAt: p.created_at,
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createProposal(
    user: SecurityUserContext,
    input: {
      quotationId?: string;
      customerId?: string;
      customerName: string;
      proposedSolution: string;
      deliveryTimeline: string;
      pricingTotal: number;
      status?: string;
    }
  ) {
    requireDbOnline('quotations.createProposal');
    if (isCustomerRole(user.role)) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot create proposals.' };
    }
    if (!input.customerName || !input.proposedSolution || !input.deliveryTimeline) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'customerName, proposedSolution, and deliveryTimeline are required.' };
    }
    const id = `prop-${Date.now().toString(36)}`;
    const proposalNumber = `PROP-${Math.floor(1000 + Math.random() * 9000)}`;
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO crm_proposals (
          id, tenant_id, proposal_number, quotation_id, customer_id, customer_name,
          proposed_solution, delivery_timeline, pricing_total, status, owner_id
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [
          id,
          user.tenantId,
          proposalNumber,
          input.quotationId || null,
          input.customerId || null,
          input.customerName,
          input.proposedSolution,
          input.deliveryTimeline,
          Number(input.pricingTotal || 0),
          input.status || 'SENT',
          user.id,
        ]
      );
      const p = res.rows[0];
      return {
        id: p.id,
        proposalNumber: p.proposal_number,
        quotationId: p.quotation_id,
        customerId: p.customer_id,
        customerName: p.customer_name,
        proposedSolution: p.proposed_solution,
        deliveryTimeline: p.delivery_timeline,
        pricingTotal: Number(p.pricing_total),
        status: p.status,
        createdAt: p.created_at,
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async importLegacyQuotations(user: SecurityUserContext, legacyQuotes: CreateQuotationInput[]) {
    requireDbOnline('quotations.importLegacyQuotations');
    if (isCustomerRole(user.role)) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot import quotations.' };
    }
    if (!Array.isArray(legacyQuotes) || legacyQuotes.length === 0) {
      return { imported: 0, skipped: 0 };
    }

    let imported = 0;
    let skipped = 0;
    for (const q of legacyQuotes) {
      try {
        await this.createQuotation(user, q);
        imported++;
      } catch (err: any) {
        if (err?.code === '23505') skipped++;
        else throw err;
      }
    }
    return { imported, skipped };
  }

  static async getAuditHistory(user: SecurityUserContext, quotationId: string) {
    requireDbOnline('quotations.getAuditHistory');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM crm_quotation_audit_history WHERE quotation_id = $1 AND tenant_id = $2 ORDER BY created_at ASC`,
        [quotationId, user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }
}
