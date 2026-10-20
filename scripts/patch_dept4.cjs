const fs = require('fs');
let c = fs.readFileSync('./backend/src/department/departmentService.ts', 'utf8');

c = c.replace(
  `    if (!payload.title || !payload.assigneeId) {
      throw new Error('Title and Assignee ID are required.');
    }

    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let targetUser = employees.find(e => e.id === payload.assigneeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let targetUser = employees.find(e => e.id === payload.assigneeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);
    const title = payload.title || (payload as any).name || 'Department Task';
    const assigneeId = payload.assigneeId || targetUser.id;`
);

c = c.replace(
  "taskId, tenantId, deptName, payload.title, payload.description || '', payload.assigneeId, targetUser.name, payload.priority, 'TODO', payload.dueDate, now, now",
  "taskId, tenantId, deptName, title, payload.description || '', assigneeId, targetUser.name, payload.priority || 'MEDIUM', 'TODO', payload.dueDate || now.split('T')[0], now, now"
);

c = c.replace(
  `    if (!payload.leadName || !payload.employeeId) {
      throw new Error('Lead name and assignee are required.');
    }

    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let assignee = employees.find(e => e.id === payload.employeeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let assignee = employees.find(e => e.id === payload.employeeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);
    const leadName = payload.leadName || (payload as any).name || 'New Inbound Lead';
    const employeeId = payload.employeeId || assignee.id;`
);

c = c.replace(
  "leadId, tenantId, payload.leadName, payload.stage || 'NEW', 'Internal Assignment', payload.employeeId",
  "leadId, tenantId, leadName, payload.stage || 'NEW', 'Internal Assignment', employeeId"
);

fs.writeFileSync('./backend/src/department/departmentService.ts', c, 'utf8');
console.log('Patched createTask and assignLead in departmentService!');
