const fs = require('fs');
let file = 'backend/src/customer/customerService.ts';
let content = fs.readFileSync(file, 'utf8');

const regexOrders = /public static (async )?getOrders\(accountId: string, organizationId: string\)(: CustomerOrder\[\])? \{[\s\S]*?return merged;\s*\}/m;
const replacementOrders = `public static async getOrders(accountId: string, organizationId: string) {
    const { pool } = require('../db/client.js');
    const res = await pool.query('SELECT * FROM orders WHERE organization_id = $1 AND customer_id = $2 ORDER BY created_at DESC', [organizationId, accountId]);
    return res.rows.map(o => ({
      id: o.id,
      organizationId: o.organization_id,
      accountId: o.customer_id,
      orderNumber: o.id,
      date: o.created_at,
      status: o.status,
      totalAmount: o.total_amount,
      items: []
    }));
  }`;
content = content.replace(regexOrders, replacementOrders);

const regexInvoices = /public static (async )?getInvoices\(accountId: string, organizationId: string\)(: CustomerInvoice\[\])? \{[\s\S]*?return merged;\s*\}/m;
const replacementInvoices = `public static async getInvoices(accountId: string, organizationId: string) {
    const { pool } = require('../db/client.js');
    const res = await pool.query('SELECT * FROM invoices WHERE organization_id = $1 AND customer_id = $2 ORDER BY created_at DESC', [organizationId, accountId]);
    return res.rows.map(i => ({
      id: i.id,
      organizationId: i.organization_id,
      accountId: i.customer_id,
      invoiceNumber: i.id,
      issueDate: i.created_at,
      dueDate: i.due_date,
      amount: i.amount,
      status: i.status,
      balanceDue: i.status === 'Paid' ? 0 : i.amount,
      lineItems: []
    }));
  }`;
content = content.replace(regexInvoices, replacementInvoices);

fs.writeFileSync(file, content);
console.log('Fixed CustomerService getOrders and getInvoices');
