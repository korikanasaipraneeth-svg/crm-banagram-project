const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async getDeals\([\s\S]*?static async getCustomers/m;

const restored = `static async getDeals(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await pool.query('SELECT * FROM deals WHERE tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
    return res.rows;
  }

  static async createDeal(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const dealId = \`deal-\${Date.now()}\`;
    const res = await pool.query(
      \`INSERT INTO deals (id, tenant_id, organization_id, customer_id, customer_name, title, value, stage, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *\`,
      [dealId, tenantId, tenantId, data.customerId || '', data.customerName || 'Unknown', data.title || 'New Deal', data.value || 0, data.stage || 'Discovery', userId]
    );
    return res.rows[0];
  }

  static async updateDealStage(dealId: string, stage: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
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
    executiveEventEmitter.emit('update', { type: 'DEAL_STAGE_UPDATED', dealId, stage: normalizedStage });
    return res.rows[0];
  }

  static async getCustomers`;

content = content.replace(regex, restored);
fs.writeFileSync(file, content);
console.log('Restored missing functions');
