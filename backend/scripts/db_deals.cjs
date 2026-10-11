const fs = require('fs');

let content = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

const getDealsReplacement = `
  public async getDeals(filter?: { organizationId?: string; ownerId?: string; customerId?: string; stage?: string; status?: string; team?: string }): Promise<CoreDeal[]> {
    const orgId = filter?.organizationId === 'platform' ? null : filter?.organizationId;
    let query = 'SELECT * FROM deals WHERE 1=1';
    let values = [];
    let i = 1;
    if (orgId) { query += \` AND (organization_id = $\${i} OR tenant_id = $\${i})\`; values.push(orgId); i++; }
    if (filter?.ownerId) { query += \` AND owner_id = $\${i}\`; values.push(filter.ownerId); i++; }
    if (filter?.customerId) { query += \` AND customer_id = $\${i}\`; values.push(filter.customerId); i++; }
    if (filter?.stage) { query += \` AND stage = $\${i}\`; values.push(filter.stage); i++; }
    if (filter?.status) { query += \` AND status = $\${i}\`; values.push(filter.status); i++; }
    
    query += ' ORDER BY created_at DESC';
    const res = await pool.query(query, values);
    return res.rows.map(r => ({
      id: r.id,
      dealNumber: r.deal_number || r.id,
      organizationId: r.organization_id || r.tenant_id,
      title: r.title,
      customer: r.customer_name || 'Customer',
      customerId: r.customer_id,
      value: r.value,
      stage: r.stage,
      status: r.status,
      expectedClose: r.expected_close || new Date().toISOString(),
      winProbability: r.win_probability || 50,
      ownerId: r.owner_id,
      ownerName: r.owner_id,
      team: r.team || 'Sales',
      branch: 'Main',
      department: 'Sales',
      products: [],
      discountPct: r.discount_pct || 0,
      riskScore: 10,
      riskLevel: 'LOW',
      health: 'HEALTHY',
      daysInStage: 0,
      lastActivity: r.updated_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
  }`;

content = content.replace(/public async getDeals\([^\{]*\{[\s\S]*?return result;\n  \}/, getDealsReplacement.trim());
fs.writeFileSync('src/core/crmDataCore.ts', content);
console.log('Replaced getDeals');
