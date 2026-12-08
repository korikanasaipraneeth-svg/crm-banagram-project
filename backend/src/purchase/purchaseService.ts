import crypto from 'crypto';
import { pool, requireDbOnline, withTransaction } from '../db/client.js';
import { SecurityUserContext, UserRole, normalizeRole } from '../security/authorizationPolicy.js';

export interface PurchaseOrderItemInput {
  productId?: string;
  productName: string;
  quantity: number;
  unitCost: number;
}

function assertInternalUser(user: SecurityUserContext) {
  if (normalizeRole(user.role) === UserRole.CUSTOMER) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access purchase orders or vendors.' };
  }
}

let purchaseSchemaPromise: Promise<void> | null = null;
async function ensurePurchaseSchema() {
  if (!purchaseSchemaPromise) {
    purchaseSchemaPromise = (async () => {
      const client = await pool.connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS vendors (
            id VARCHAR(128) PRIMARY KEY,
            tenant_id VARCHAR(128) NOT NULL,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255),
            phone VARCHAR(64),
            payment_terms VARCHAR(64) DEFAULT 'Net 30',
            status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
          CREATE TABLE IF NOT EXISTS purchase_orders (
            id VARCHAR(128) PRIMARY KEY,
            tenant_id VARCHAR(128) NOT NULL,
            po_number VARCHAR(64) NOT NULL,
            vendor_id VARCHAR(128),
            vendor_name VARCHAR(255) NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
            total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
            expected_date DATE,
            notes TEXT,
            created_by VARCHAR(255),
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
          CREATE TABLE IF NOT EXISTS purchase_order_items (
            id VARCHAR(128) PRIMARY KEY,
            tenant_id VARCHAR(128) NOT NULL,
            purchase_order_id VARCHAR(128),
            po_id VARCHAR(128),
            product_id VARCHAR(128),
            product_name VARCHAR(255) NOT NULL,
            quantity INTEGER NOT NULL DEFAULT 1,
            unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
            line_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
          ALTER TABLE purchase_order_items ADD COLUMN IF NOT EXISTS purchase_order_id VARCHAR(128);
          ALTER TABLE purchase_order_items ADD COLUMN IF NOT EXISTS line_total NUMERIC(12, 2) NOT NULL DEFAULT 0;
        `);
      } finally {
        client.release();
      }
    })().catch((err) => {
      purchaseSchemaPromise = null;
      throw err;
    });
  }
  return purchaseSchemaPromise;
}

export class PurchaseService {
  static async listVendors(user: SecurityUserContext, opts?: { activeOnly?: boolean }) {
    assertInternalUser(user);
    requireDbOnline('purchase.listVendors');
    await ensurePurchaseSchema();
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      let res = await client.query(
        `SELECT * FROM vendors WHERE tenant_id = $1 ORDER BY name ASC, created_at DESC`,
        [user.tenantId]
      );
      if (res.rows.length === 0) {
        const defaults = [
          { name: 'Apex Cloud Hardware Ltd', email: 'procurement@apexhardware.io', phone: '+1-415-890-2211', terms: 'Net 30' },
          { name: 'Nexus Office Supply Co', email: 'orders@nexusoffice.com', phone: '+1-312-440-1890', terms: 'Net 15' },
          { name: 'Global Logistics & Freight', email: 'billing@globallogistics.co', phone: '+44-20-7946-0912', terms: 'Net 45' },
        ];
        for (const d of defaults) {
          await client.query(
            `INSERT INTO vendors (id, tenant_id, name, email, phone, payment_terms, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE') ON CONFLICT DO NOTHING`,
            [`vnd-${crypto.randomUUID()}`, user.tenantId, d.name, d.email, d.phone, d.terms]
          );
        }
        res = await client.query(
          `SELECT * FROM vendors WHERE tenant_id = $1 ORDER BY name ASC, created_at DESC`,
          [user.tenantId]
        );
      }
      const rows = opts?.activeOnly
        ? res.rows.filter((v) => String(v.status || 'ACTIVE').toUpperCase() === 'ACTIVE')
        : res.rows;
      return rows.map((v) => ({
        id: v.id,
        tenantId: v.tenant_id,
        name: v.name,
        email: v.email || '',
        phone: v.phone || '',
        paymentTerms: v.payment_terms || 'Net 30',
        status: v.status,
        createdAt: v.created_at,
      }));
    });
  }

  static async createVendor(
    user: SecurityUserContext,
    input: { name: string; email?: string; phone?: string; paymentTerms?: string }
  ) {
    requireDbOnline('purchase.createVendor');
    assertInternalUser(user);
    const name = String(input.name || '').trim();
    if (!name) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Vendor name is required.' };
    }
    await ensurePurchaseSchema();
    const id = `vnd-${crypto.randomUUID()}`;
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO vendors (id, tenant_id, name, email, phone, payment_terms, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE') RETURNING *`,
        [
          id,
          user.tenantId,
          name,
          input.email?.trim() || null,
          input.phone?.trim() || null,
          input.paymentTerms?.trim() || 'Net 30',
        ]
      );
      const v = res.rows[0];
      return {
        id: v.id,
        tenantId: v.tenant_id,
        name: v.name,
        email: v.email || '',
        phone: v.phone || '',
        paymentTerms: v.payment_terms,
        status: v.status,
        createdAt: v.created_at,
      };
    });
  }

  static async listPurchaseOrders(user: SecurityUserContext) {
    requireDbOnline('purchase.listPurchaseOrders');
    assertInternalUser(user);
    await ensurePurchaseSchema();
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const poRes = await client.query(
        `SELECT * FROM purchase_orders WHERE tenant_id = $1 ORDER BY created_at DESC`,
        [user.tenantId]
      );
      const poIds = poRes.rows.map((r) => r.id);
      const itemsByPo = new Map<string, any[]>();

      if (poIds.length > 0) {
        const iRes = await client.query(
          `SELECT * FROM purchase_order_items WHERE tenant_id = $1 AND purchase_order_id = ANY($2::varchar[])`,
          [user.tenantId, poIds]
        );
        for (const it of iRes.rows) {
          const arr = itemsByPo.get(it.purchase_order_id) || [];
          arr.push({
            id: it.id,
            productId: it.product_id,
            productName: it.product_name,
            quantity: Number(it.quantity),
            unitCost: Number(it.unit_cost),
            lineTotal: Number(it.line_total),
          });
          itemsByPo.set(it.purchase_order_id, arr);
        }
      }

      return poRes.rows.map((po) => ({
        id: po.id,
        tenantId: po.tenant_id,
        poNumber: po.po_number,
        vendorId: po.vendor_id,
        vendorName: po.vendor_name,
        status: po.status,
        totalAmount: Number(po.total_amount),
        expectedDate: po.expected_date ? new Date(po.expected_date).toISOString().slice(0, 10) : '',
        notes: po.notes || '',
        items: itemsByPo.get(po.id) || [],
        createdAt: po.created_at,
      }));
    });
  }

  static async createPurchaseOrder(
    user: SecurityUserContext,
    input: { vendorId: string; expectedDate?: string; notes?: string; items: PurchaseOrderItemInput[] }
  ) {
    requireDbOnline('purchase.createPurchaseOrder');
    assertInternalUser(user);
    if (!input.vendorId || !Array.isArray(input.items) || input.items.length === 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Vendor and at least one line item are required.' };
    }
    let cleanExpectedDate: string | null = null;
    if (input.expectedDate && String(input.expectedDate).trim()) {
      const parsedDate = new Date(input.expectedDate);
      if (Number.isNaN(parsedDate.getTime())) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: 'Invalid expectedDate format.' };
      }
      cleanExpectedDate = parsedDate.toISOString().slice(0, 10);
    }

    await ensurePurchaseSchema();
    let totalAmount = 0;
    const computedItems = input.items.map((it) => {
      const qty = Number(it.quantity);
      const cost = Number(it.unitCost);
      if (!it.productName || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) {
        throw { status: 400, code: 'VALIDATION_ERROR', message: 'Each PO line requires productName, quantity > 0, and unitCost >= 0.' };
      }
      const lineTotal = Number((qty * cost).toFixed(2));
      totalAmount += lineTotal;
      return {
        productId: it.productId || null,
        productName: it.productName.trim(),
        quantity: qty,
        unitCost: cost,
        lineTotal,
      };
    });
    totalAmount = Number(totalAmount.toFixed(2));

    const poId = `po-${crypto.randomUUID()}`;
    const poNumber = `PO-${Math.floor(10000 + Math.random() * 90000)}`;

    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const vRes = await client.query(`SELECT id, name, status FROM vendors WHERE id = $1 AND tenant_id = $2`, [
        input.vendorId,
        user.tenantId,
      ]);
      if (vRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Vendor not found.' };
      }
      const vendor = vRes.rows[0];
      if (String(vendor.status || 'ACTIVE').toUpperCase() !== 'ACTIVE') {
        throw { status: 400, code: 'VENDOR_INACTIVE', message: 'Selected vendor is inactive.' };
      }

      const poRes = await client.query(
        `INSERT INTO purchase_orders (id, tenant_id, po_number, vendor_id, vendor_name, status, total_amount, expected_date, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, 'DRAFT', $6, $7, $8, $9) RETURNING *`,
        [
          poId,
          user.tenantId,
          poNumber,
          vendor.id,
          vendor.name,
          totalAmount,
          cleanExpectedDate,
          input.notes?.trim() || null,
          user.id,
        ]
      );

      for (const item of computedItems) {
        await client.query(
          `INSERT INTO purchase_order_items (id, tenant_id, purchase_order_id, product_id, product_name, quantity, unit_cost, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            `poi-${crypto.randomUUID()}`,
            user.tenantId,
            poId,
            item.productId,
            item.productName,
            item.quantity,
            item.unitCost,
            item.lineTotal,
          ]
        );
      }

      const po = poRes.rows[0];
      return {
        id: po.id,
        tenantId: po.tenant_id,
        poNumber: po.po_number,
        vendorId: po.vendor_id,
        vendorName: po.vendor_name,
        status: po.status,
        totalAmount: Number(po.total_amount),
        items: computedItems,
      };
    });
  }

  static async updatePurchaseOrderStatus(
    user: SecurityUserContext,
    poId: string,
    nextStatus: 'CONFIRMED' | 'RECEIVED' | 'CANCELLED'
  ) {
    requireDbOnline('purchase.updatePurchaseOrderStatus');
    assertInternalUser(user);

    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const poRes = await client.query(
        `SELECT * FROM purchase_orders WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
        [poId, user.tenantId]
      );
      if (poRes.rows.length === 0) {
        throw { status: 404, code: 'NOT_FOUND', message: 'Purchase order not found.' };
      }
      const po = poRes.rows[0];
      if (po.status === 'RECEIVED') {
        throw { status: 409, code: 'ALREADY_RECEIVED', message: 'Purchase order has already been received into inventory.' };
      }

      await client.query(
        `UPDATE purchase_orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`,
        [nextStatus, poId, user.tenantId]
      );

      let stockedItems = 0;
      if (nextStatus === 'RECEIVED') {
        const itemsRes = await client.query(
          `SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = $1 AND tenant_id = $2`,
          [poId, user.tenantId]
        );
        for (const it of itemsRes.rows) {
          if (!it.product_id) continue;
          const upd = await client.query(
            `UPDATE products
             SET available_quantity = COALESCE(available_quantity, 0) + $1,
                 stock = CASE WHEN COALESCE(available_quantity, 0) + $1 >= 15 THEN 'Available' ELSE 'Low Stock' END
             WHERE id = $2 AND organization_id = $3`,
            [Math.round(Number(it.quantity)), it.product_id, user.tenantId]
          );
          if ((upd.rowCount || 0) > 0) stockedItems++;
        }
      }

      return { id: poId, status: nextStatus, stockedItems };
    });
  }
}
