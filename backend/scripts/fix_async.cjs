const fs = require('fs');

function makeAsync(file) {
  let content = fs.readFileSync(file, 'utf8');
  // Simple regex to catch standard Express handlers that aren't async yet
  content = content.replace(/, \((req: Request, res: Response)\) => \{/g, ', async (req: Request, res: Response) => {');
  fs.writeFileSync(file, content);
  console.log('Fixed async handlers in', file);
}

makeAsync('src/index.ts');
makeAsync('src/providers/omnichannel/webhookRoutes.ts');

function fixDataQuality(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/public (mergeRecords|archiveRecord)\(.*?\) \{/g, (match) => match.replace('public ', 'public async '));
  content = content.replace(/static (getQualityScore|detectDuplicates|mergeRecords)\(.*?\) \{/g, (match) => match.replace('static ', 'static async '));
  content = content.replace(/public analyzeDataHealth\(/, 'public async analyzeDataHealth(');
  fs.writeFileSync(file, content);
}
fixDataQuality('src/quality/dataQualityService.ts');

function fixApprovalCenter(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/static approve\(.*?\) \{/g, 'static async approve(payload: any, actor: any) {');
  fs.writeFileSync(file, content);
}
fixApprovalCenter('src/workflow/approvalCenter.ts');

function fixCustomerService(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/static (getCustomer360|updateCustomer|searchCustomers|importCustomers)\(/g, 'static async $1(');
  fs.writeFileSync(file, content);
}
fixCustomerService('src/customer/customerService.ts');

function fixOrgAdminService(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/static (getCustomers)\(/g, 'static async $1(');
  fs.writeFileSync(file, content);
}
fixOrgAdminService('src/orgadmin/orgAdminService.ts');
