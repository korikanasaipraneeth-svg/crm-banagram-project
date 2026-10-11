
const fs = require('fs');

function fixSyntax(file) {
    if (!fs.existsSync(file)) return;
    let c = fs.readFileSync(file, 'utf8');
    
    // index.ts specific fixes
    if (file.includes('index.ts')) {
        c = c.replace(/const payments = await \);/g, 'const payments = await crmDataCore.getPayments();');
        c = c.replace(/const timeline = await \);/g, 'const timeline = await crmDataCore.getTimeline();');
        c = c.replace(/const auditLogs = await \);/g, 'const auditLogs = await crmDataCore.getAuditLogs();');
        c = c.replace(/const notifications = await \);/g, 'const notifications = await crmDataCore.getNotifications();');
        c = c.replace(/await leadId\);/g, 'await crmDataCore.getLeadById(leadId);');
        c = c.replace(/await dealId\);/g, 'await crmDataCore.getDealById(dealId);');
        c = c.replace(/await ticketId\);/g, 'await crmDataCore.getTicketById(ticketId);');
        c = c.replace(/await id\);/g, 'await crmDataCore.getCustomerById(id);');
        c = c.replace(/await id, req\.user\?\.tenantId\);/g, 'await crmDataCore.getCustomerById(id);');
        c = c.replace(/await req\.user\?\.tenantId\);/g, 'await crmDataCore.getTimeline(req.user?.tenantId);');
    }
    
    // regionalService.ts
    if (file.includes('regionalService.ts')) {
        c = c.replace(/await tenantId\)\.slice/g, '(await crmDataCore.getTimeline(tenantId)).slice');
    }

    fs.writeFileSync(file, c);
}

fixSyntax('src/index.ts');
fixSyntax('src/regional/regionalService.ts');
fixSyntax('src/customer/customerService.ts'); // handled by fix_syntax.cjs

