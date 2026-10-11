const fs = require('fs');
let file = 'backend/src/executive/executiveService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /if \(isDbOnline\) \{[\s\S]*?executiveEventEmitter\.emit\('update', \{ type: 'DEAL_STAGE_UPDATED', dealId, stage: normalizedStage \}\);\s*return updated;/;

const replacement = `if (true) {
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
    }`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Fixed deal update');
