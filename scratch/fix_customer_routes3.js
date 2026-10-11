const fs = require('fs');
let file = 'backend/src/customer/customerRoutes.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/const handleGetOverview = \(req: Request, res: Response\) => \{/g, 'const handleGetOverview = async (req: Request, res: Response) => {');

fs.writeFileSync(file, content);
console.log('Fixed handleGetOverview async');
