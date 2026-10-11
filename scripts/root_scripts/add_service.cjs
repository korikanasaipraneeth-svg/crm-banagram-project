const fs = require('fs');
let s = fs.readFileSync('backend/src/customer/customerService.ts', 'utf8');

const serviceInjection = `
  static completeTask(accountId: string, taskId: string, tenantId: string, actor: any) {
    this.recordAudit(
      accountId,
      tenantId,
      actor,
      'Task Validation',
      'CREATED',
      'status',
      'PENDING',
      'COMPLETED'
    );
    return {
      taskId,
      status: 'COMPLETED',
      verifiedBy: actor.name,
      verifiedAt: new Date().toISOString()
    };
  }

  static getTimeline`;

if (!s.includes('completeTask(')) {
    s = s.replace("static getTimeline", serviceInjection);
    fs.writeFileSync('backend/src/customer/customerService.ts', s);
    console.log('Added completeTask to CustomerService');
} else {
    console.log('Service logic exists');
}
