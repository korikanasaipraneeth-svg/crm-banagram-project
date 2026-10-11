const fs = require('fs');

function makeAsync(file) {
  let content = fs.readFileSync(file, 'utf8');
  // For standard routes
  content = content.replace(/, \((req: Request, res: Response)\) => \{/g, ', async (req: Request, res: Response) => {');
  // Fix dataQualityService
  content = content.replace(/public (analyzeDataHealth|mergeRecords|archiveRecord|getDuplicateCandidates)\(/g, 'public async $1(');
  content = content.replace(/static (getQualityScore|detectDuplicates|mergeRecords)\(/g, 'static async $1(');
  
  // Fix customerService
  content = content.replace(/static (getCustomer360|updateCustomer|searchCustomers|importCustomers|exportCustomers)\(/g, 'static async $1(');
  
  // Fix approvalCenter
  content = content.replace(/static (approve|reject)\(/g, 'static async $1(');
  
  // Fix orgAdminService
  content = content.replace(/static (getCustomers|getAuditLogs|getTimeline|getBilling|getPerformanceMetrics)\(/g, 'static async $1(');
  
  fs.writeFileSync(file, content);
}

makeAsync('src/providers/omnichannel/webhookRoutes.ts');
makeAsync('src/quality/dataQualityService.ts');
makeAsync('src/workflow/approvalCenter.ts');
makeAsync('src/customer/customerService.ts');
makeAsync('src/orgadmin/orgAdminService.ts');
