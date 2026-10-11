const fs = require('fs');

function fixCustomerService() {
  const file = 'src/customer/customerService.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/public static ([a-zA-Z0-9_]+)\(/g, 'public static async $1(');
  content = content.replace(/static ([a-zA-Z0-9_]+)\(/g, 'static async $1(');
  content = content.replace(/async async/g, 'async');
  content = content.replace(/public async async/g, 'public async');
  // Fix return types from Type to Promise<Type>
  content = content.replace(/: CustomerAuditLog\[\] \{/g, ': Promise<CustomerAuditLog[]> {');
  content = content.replace(/: CustomerTimelineEvent\[\] \{/g, ': Promise<CustomerTimelineEvent[]> {');
  fs.writeFileSync(file, content);
}
fixCustomerService();

function fixQualityService() {
  const file = 'src/quality/dataQualityService.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/public static ([a-zA-Z0-9_]+)\(/g, 'public static async $1(');
  content = content.replace(/static ([a-zA-Z0-9_]+)\(/g, 'static async $1(');
  content = content.replace(/public ([a-zA-Z0-9_]+)\(/g, 'public async $1(');
  content = content.replace(/async async/g, 'async');
  fs.writeFileSync(file, content);
}
fixQualityService();

function fixApprovalCenter() {
  const file = 'src/workflow/approvalCenter.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/static ([a-zA-Z0-9_]+)\(/g, 'static async $1(');
  content = content.replace(/async async/g, 'async');
  fs.writeFileSync(file, content);
}
fixApprovalCenter();

function fixOrgAdminService() {
  const file = 'src/orgadmin/orgAdminService.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/static ([a-zA-Z0-9_]+)\(/g, 'static async $1(');
  content = content.replace(/async async/g, 'async');
  fs.writeFileSync(file, content);
}
fixOrgAdminService();

function fixWebhook() {
  const file = 'src/providers/omnichannel/webhookRoutes.ts';
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/\(req, res\) => \{/g, 'async (req, res) => {');
  content = content.replace(/\(req: Request, res: Response\) => \{/g, 'async (req: Request, res: Response) => {');
  fs.writeFileSync(file, content);
}
fixWebhook();

