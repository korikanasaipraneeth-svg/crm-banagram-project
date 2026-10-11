const fs = require('fs');
const path = require('path');

function cleanFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  // Remove the injected block entirely
  const regex = /\s*\/\/\s*TENANT ISOLATION CHECK INJECTED BY SECURITY AUDIT\s*const _existing = [^;]+;\s*if \([^)]+\) \{\s*throw new Error\([^)]+\);\s*\}/g;
  content = content.replace(regex, '');
  
  // Remove the one from index.ts as well
  const regex2 = /\s*\/\/\s*TENANT ISOLATION CHECK INJECTED BY SECURITY AUDIT\s*const _existingResource = [^;]+;\s*if \(!_existingResource\) [^\n]+\n\s*if \([^)]+\) \{\s*return res\.status\(403\)[^\n]+\n\s*\}/g;
  content = content.replace(regex2, '');
  
  fs.writeFileSync(filePath, content);
}

const backendSrc = path.join(__dirname, '../backend/src');
cleanFile(path.join(backendSrc, 'core/crmDataCore.ts'));
cleanFile(path.join(backendSrc, 'customer/customerService.ts'));
cleanFile(path.join(backendSrc, 'index.ts'));

console.log('Cleaned TS files.');
