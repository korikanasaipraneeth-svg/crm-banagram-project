const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async convertLead\(leadId: string, payload: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme'\) \{[\s\S]*?return \{ success: true, leadId, converted: true \};\s*\}/g;

const replacement = `static async convertLead(leadId: string, payload: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const { pool } = require('../db/client.js');
    const leadRes = await pool.query('UPDATE leads SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3 RETURNING *', ['Converted', leadId, tenantId]);
    const lead = leadRes.rows[0];
    if (!lead) throw new Error('Lead not found');

    const customerId = \`cust-\${Date.now()}\`;
    await pool.query(
      \`INSERT INTO customers (id, tenant_id, organization_id, name, email, phone, company, status, owner_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)\`,
      [customerId, tenantId, tenantId, lead.company, lead.email, lead.phone, lead.company, 'Active', userId]
    );

    const dealId = \`deal-\${Date.now()}\`;
    await pool.query(
      \`INSERT INTO deals (id, tenant_id, organization_id, customer_id, title, value, stage, owner_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)\`,
      [dealId, tenantId, tenantId, customerId, payload.dealTitle || (lead.company + ' Deal'), payload.dealValue || 0, 'Discovery', userId]
    );

    executiveEventEmitter.emit('update', lead);
    return { success: true, leadId, converted: true, customerAccountId: customerId, dealId: dealId };
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed convertLead');
