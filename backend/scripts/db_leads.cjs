const fs = require('fs');

let content = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

const getLeadsReplacement = `
  public async getLeads(filter?: { organizationId?: string; assignedToId?: string; team?: string; status?: string }): Promise<CoreLead[]> {
    const orgId = filter?.organizationId === 'platform' ? null : filter?.organizationId;
    let query = 'SELECT * FROM leads WHERE 1=1';
    let values = [];
    let i = 1;
    if (orgId) { query += \` AND (organization_id = $\${i} OR tenant_id = $\${i})\`; values.push(orgId); i++; }
    if (filter?.assignedToId) { query += \` AND assigned_to = $\${i}\`; values.push(filter.assignedToId); i++; }
    if (filter?.status) { query += \` AND status = $\${i}\`; values.push(filter.status); i++; }
    
    query += ' ORDER BY created_at DESC';
    const res = await pool.query(query, values);
    return res.rows.map(r => ({
      id: r.id,
      organizationId: r.organization_id || r.tenant_id,
      company: r.company || 'Unknown',
      name: r.name || 'Unknown',
      firstName: r.contact_person ? r.contact_person.split(' ')[0] : '',
      lastName: r.contact_person ? r.contact_person.split(' ').slice(1).join(' ') : '',
      email: r.email || '',
      phone: r.phone || '',
      source: r.source || 'Website',
      status: r.status || 'New',
      aiScore: r.score || 50,
      assignedToId: r.assigned_to || r.owner_id,
      assignedToName: r.assigned_to || r.owner_id,
      team: 'Sales',
      branch: 'Main',
      department: 'Sales',
      estimatedValue: 0,
      notes: r.notes || '',
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
  }`;

content = content.replace(/public async getLeads\([^\{]*\{[\s\S]*?return result;\n  \}/, getLeadsReplacement.trim());
fs.writeFileSync('src/core/crmDataCore.ts', content);
console.log('Replaced getLeads');
