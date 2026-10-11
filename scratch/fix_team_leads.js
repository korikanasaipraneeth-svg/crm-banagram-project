const fs = require('fs');
let file = 'backend/src/team/teamService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /static async getLeadsAndOpportunities\(tenantId: string = 'tenant-acme'\) \{[\s\S]*?return \{[\s\S]*?\};\s*\}/g;

const replacement = `static async getLeadsAndOpportunities(tenantId: string = 'tenant-acme') {
    const { pool } = require('../db/client.js');
    const dealsRes = await pool.query('SELECT * FROM deals WHERE tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
    const leadsRes = await pool.query('SELECT * FROM leads WHERE tenant_id = $1 ORDER BY created_at DESC', [tenantId]);

    const squadDeals = dealsRes.rows.map(d => ({
      id: d.id, organizationId: d.organizationId, teamName: 'Alpha Velocity Team',
      title: d.title, customer: d.customer_name || 'Unknown', value: d.value,
      stage: d.stage, probability: 50, expectedClose: new Date().toISOString().split('T')[0],
      assignedRep: d.owner_name || 'Unassigned', assignedRepId: d.owner_id
    }));

    const squadLeads = leadsRes.rows.map(l => ({
      id: l.id, organizationId: l.organizationId, name: l.name,
      company: l.company, email: l.email, phone: l.phone,
      source: l.source || 'Website', status: l.status,
      assignedRep: l.owner_name || 'Unassigned', assignedRepId: l.owner_id,
      score: l.score || 50, notes: l.notes || ''
    }));

    return {
      deals: squadDeals,
      leads: squadLeads,
      funnelMetrics: {
        totalLeads: squadLeads.length,
        qualifiedLeads: squadLeads.filter(l => l.status === 'Qualified').length,
        opportunities: squadDeals.length,
        winRate: 35
      }
    };
  }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed getLeadsAndOpportunities');
