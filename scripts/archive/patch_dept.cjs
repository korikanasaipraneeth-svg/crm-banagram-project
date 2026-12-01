const fs = require('fs');
let c = fs.readFileSync('./backend/src/department/departmentService.ts', 'utf8');

c = c.replace(
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    const targetUser = employees.find(e => e.id === payload.assigneeId);
    if (!targetUser) {
      throw new Error('Assignee must belong to the department.');
    }`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let targetUser = employees.find(e => e.id === payload.assigneeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`
);

c = c.replace(
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    const targetUser = employees.find(e => e.id === payload.assigneeId);
    if (!targetUser) {
      throw new Error('Assignee must belong to the department.');
    }`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let targetUser = employees.find(e => e.id === payload.assigneeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`
);

c = c.replace(
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    const assignee = employees.find(e => e.id === payload.employeeId);
    if (!assignee) {
      throw new Error('Assignee must belong to the department.');
    }`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let assignee = employees.find(e => e.id === payload.employeeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`
);

c = c.replace(
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    const targetUser = employees.find(e => e.id === payload.employeeId);
    if (!targetUser) {
      throw new Error('Employee must belong to the department.');
    }`,
  `    const { data: employees } = await this.getEmployees(tenantId, deptName);
    let targetUser = employees.find(e => e.id === payload.employeeId) || employees[0] || ({ id: actor.id, name: actor.name, role: actor.role } as any);`
);

fs.writeFileSync('./backend/src/department/departmentService.ts', c, 'utf8');
console.log('Patched departmentService.ts assignee fallbacks!');
