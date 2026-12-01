const fs = require('fs');
const db = JSON.parse(fs.readFileSync('QA_AUDIT_REPORT/evidence/database_audit.json', 'utf8'));
console.log('Connection:', db.connection);
console.log('Tables (' + db.tables.length + '):', db.tables.map(t => `${t.table_name}=${t.row_count}`).join(', '));
console.log('RLS Enabled Tables:', db.tableRlsFlags.filter(t => t.rls_enabled).map(t => `${t.table_name}(owner=${t.owner},forced=${t.rls_forced})`));
console.log('Orphan Checks:', db.orphanChecks);
console.log('Duplicate Checks:', db.duplicateChecks);
console.log('Explain Plans:', db.explainPlans);
