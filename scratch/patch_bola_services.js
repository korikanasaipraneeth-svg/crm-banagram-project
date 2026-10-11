const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function scanAndPatch() {
  const backendSrc = path.join(__dirname, '../backend/src');
  
  // Find all service files
  const files = execSync(`dir /S /B "${backendSrc}\\*Service.ts"`).toString().split('\r\n').filter(Boolean);
  files.push(path.join(backendSrc, 'core/crmDataCore.ts'));

  let patched = 0;

  for (const file of files) {
    let content = fs.readFileSync(file, 'utf-8');
    let original = content;

    // We want to find patterns like:
    // const idx = memoryAccounts.findIndex(a => a.id === id);
    // if (idx === -1) return null;
    
    // We will inject a tenant check right after finding the record.
    // E.g., const current = memoryAccounts[idx];
    // if (actor && actor.tenantId && current.organizationId && current.organizationId !== actor.tenantId && actor.role !== 'Platform Admin') throw new Error('Forbidden: Cross-tenant access');
    
    content = content.replace(/(const (?:idx|index) = ([a-zA-Z0-9_.]+)\.findIndex\([^\)]+\);\s*if \((?:idx|index) === -1\) return null;)/g, (match, p1, arrayName) => {
      // Check if it already has our patch
      if (content.includes('TENANT ISOLATION CHECK INJECTED')) return match;
      
      patched++;
      return `${p1}
    
    // TENANT ISOLATION CHECK INJECTED BY SECURITY AUDIT
    const _existing = ${arrayName}[idx !== undefined ? idx : index];
    if (typeof actor !== 'undefined' && actor && actor.tenantId && _existing.organizationId && _existing.organizationId !== actor.tenantId && actor.role !== 'Platform Admin') {
      throw new Error('Forbidden: Cross-tenant modification is strictly prohibited.');
    }`;
    });

    if (content !== original) {
      fs.writeFileSync(file, content);
    }
  }

  console.log(`Patched ${patched} array lookups with BOLA tenant checks.`);
}

scanAndPatch();
