const fs = require('fs');
let r = fs.readFileSync('backend/src/customer/customerRoutes.ts', 'utf8');

const routeInjection = `
customerRouter.post('/accounts/:id/tasks/:taskId/complete', (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const task = CustomerService.completeTask(getParam(req, 'id'), getParam(req, 'taskId'), user.tenantId, user);
    res.json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

`;

if (!r.includes('/tasks/:taskId/complete')) {
    r = r.replace("customerRouter.get('/directory',", routeInjection + "customerRouter.get('/directory',");
    fs.writeFileSync('backend/src/customer/customerRoutes.ts', r);
    console.log('Added route to backend');
} else {
    console.log('Route already exists');
}
