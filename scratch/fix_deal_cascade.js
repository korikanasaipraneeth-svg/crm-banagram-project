const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async updateDealStage\(dealId: string, stage: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme'\) \{[\s\S]*?return res\.rows\[0\];\s*\}/m;

const replacement = `static async updateDealStage(dealId: string, stage: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const normalizedStage = stage === 'Prospecting' ? 'Discovery' : stage;
    const res = await pool.query(
      \`UPDATE deals 
       SET stage = $1, 
           status = $2, 
           updated_at = NOW()
       WHERE id = $3 AND (organization_id = $4 OR tenant_id = $4) RETURNING *\`,
      [
        normalizedStage,
        normalizedStage === 'Closed Won' ? 'WON' : normalizedStage === 'Closed Lost' ? 'LOST' : 'ACTIVE',
        dealId,
        tenantId
      ]
    );
    if (res.rows.length === 0) throw new Error('Deal not found');
    
    const deal = res.rows[0];
    if (normalizedStage === 'Closed Won') {
      const orderId = \`ord-\${Date.now()}\`;
      await pool.query(
        \`INSERT INTO orders (id, tenant_id, organization_id, customer_id, total_amount, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)\`,
        [orderId, tenantId, tenantId, deal.customer_id, deal.value || 0, 'Fulfilled', userId]
      );
      
      const invoiceId = \`inv-\${Date.now()}\`;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 30);
      await pool.query(
        \`INSERT INTO invoices (id, tenant_id, organization_id, customer_id, order_id, amount, due_date, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)\`,
        [invoiceId, tenantId, tenantId, deal.customer_id, orderId, deal.value || 0, dueDate.toISOString(), 'Unpaid', userId]
      );
    }
    
    executiveEventEmitter.emit('update', { type: 'DEAL_STAGE_UPDATED', dealId, stage: normalizedStage });
    return deal;
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed updateDealStage cascading');
