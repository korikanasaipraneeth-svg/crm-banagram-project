const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function scanAndPatch() {
  const backendSrc = path.join(__dirname, '../backend/src');
  
  const files = execSync(`dir /S /B "${backendSrc}\\*Service.ts"`).toString().split('\r\n').filter(Boolean);
  files.push(path.join(backendSrc, 'core/crmDataCore.ts'));

  let patched = 0;

  for (const file of files) {
    let content = fs.readFileSync(file, 'utf-8');
    let original = content;
    
    // Split into lines
    const lines = content.split('\n');
    for (let i = 0; i < lines.length - 1; i++) {
      const line1 = lines[i];
      const line2 = lines[i+1];
      
      const match1 = line1.match(/const\s+(idx|index)\s*=\s*([a-zA-Z0-9_.]+)\.findIndex\(/);
      const match2 = line2.match(/if\s*\((idx|index)\s*===\s*-1\)\s*return\s+null/);
      
      if (match1 && match2) {
        // We found a match across two lines
        // Check if line 3 is already patched
        const line3 = lines[i+2] || '';
        if (!line3.includes('TENANT ISOLATION CHECK INJECTED')) {
          const varName = match1[1];
          const arrayName = match1[2];
          
          const patchLines = [
            `    // TENANT ISOLATION CHECK INJECTED BY SECURITY AUDIT`,
            `    const _existing = ${arrayName}[${varName}];`,
            `    if (typeof actor !== 'undefined' && actor && actor.tenantId && _existing && _existing.organizationId && _existing.organizationId !== actor.tenantId && actor.role !== 'Platform Admin') {`,
            `      throw new Error('Forbidden: Cross-tenant modification is strictly prohibited.');`,
            `    }`
          ];
          
          lines.splice(i + 2, 0, ...patchLines);
          patched++;
        }
      }
    }

    const newContent = lines.join('\n');
    if (newContent !== original) {
      fs.writeFileSync(file, newContent);
    }
  }

  console.log(`Patched ${patched} array lookups with BOLA tenant checks.`);
}

scanAndPatch();
