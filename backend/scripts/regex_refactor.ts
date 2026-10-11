import * as fs from 'fs';
import * as path from 'path';

function walkSync(dir: string, filelist: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      walkSync(dirFile, filelist);
    } else {
      if (dirFile.endsWith('.ts')) {
        filelist.push(dirFile);
      }
    }
  }
  return filelist;
}

const files = walkSync('./src');
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  // Change crmDataCore.getXXX(...) to await crmDataCore.getXXX(...)
  const newContent = content.replace(/([^\w\.])crmDataCore\.(get(Deals|Leads|Customers|Tickets|Tasks|Orders|Invoices|Activities|Products))\(/g, '$1await crmDataCore.$2(');
  if (newContent !== content) {
    // Avoid double await
    content = newContent.replace(/await\s+await/g, 'await');
    changed = true;
  }

  // Also replace crmDataCore.createXXX, updateXXX, convertXXX
  const newContent2 = content.replace(/([^\w\.])crmDataCore\.(create|update|convert|delete|complete|log|schedule|mark)(Lead|Deal|Customer|Ticket|Task|Activity|Quotation|Order|Invoice|Product|DealStage|TaskStatus)/g, '$1await crmDataCore.$2$3');
  if (newContent2 !== content) {
    content = newContent2.replace(/await\s+await/g, 'await');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated', file);
  }
}
