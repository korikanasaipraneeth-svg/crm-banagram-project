const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, '../backend/src/index.ts');
let content = fs.readFileSync(indexPath, 'utf-8');

// We want to identify all app.patch, app.delete, app.post, app.put that take an :id parameter
// and modify them to verify tenant access.
const methodsToPatch = [
  { resource: 'Lead', getter: 'getLeadById' },
  { resource: 'Deal', getter: 'getDealById' },
  { resource: 'Customer', getter: 'getCustomerById' },
  { resource: 'Order', getter: 'getOrderById' },
  { resource: 'Invoice', getter: 'getInvoiceById' },
  { resource: 'Ticket', getter: 'getTicketById' },
];

let injectedCount = 0;

for (const { resource, getter } of methodsToPatch) {
  const lowerResource = resource.toLowerCase() + 's'; // e.g. leads
  const regex = new RegExp(`app\\.(patch|delete|post|put)\\(\\[['\`]/api/v1/${lowerResource}/:id.*?\\], \\(req: Request, res: Response\\) => \\{\\s*const user = requireAuthContext\\(req, res\\);\\s*if \\(!user\\) return;\\s*const \\w+Id = String\\(req\\.params\\.id\\);`, 'g');
  
  content = content.replace(regex, (match) => {
    // If it already contains the check (like forward does), skip
    // Wait, the match itself doesn't contain the body, so we just append to the match.
    // Let's check if the NEXT line is already checking.
    injectedCount++;
    const idVar = match.match(/const (\w+Id) = String/)[1];
    return `${match}
  
  // TENANT ISOLATION CHECK INJECTED BY SECURITY AUDIT
  const _existingResource = crmDataCore.${getter}(${idVar});
  if (!_existingResource) return res.status(404).json({ success: false, error: '${resource} not found' });
  if (user.role !== UserRole.PLATFORM_ADMIN && _existingResource.organizationId && _existingResource.organizationId !== user.tenantId) {
    return res.status(403).json({ success: false, error: 'Forbidden: Cross-tenant resource modification is strictly prohibited.' });
  }
`;
  });
}

fs.writeFileSync(indexPath, content);
console.log(`Injected tenant isolation checks into ${injectedCount} endpoints.`);
