import { Project, SyntaxKind } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: './tsconfig.json',
});

console.log('Project loaded. Modifying files...');

// 1. Refactor crmDataCore to be async
const coreFile = project.getSourceFile('src/core/crmDataCore.ts');
if (coreFile) {
  const coreClass = coreFile.getClass('CrmDataCore');
  if (coreClass) {
    const methods = coreClass.getMethods();
    for (const method of methods) {
      if (['getCustomers', 'getCustomerById', 'getLeads', 'getLeadById', 'getDeals', 'getDealById', 'getOrders', 'getTickets', 'getTasks', 'getActivities', 'getProducts'].includes(method.getName())) {
        method.setIsAsync(true);
        const returnType = method.getReturnTypeNode();
        if (returnType) {
          method.setReturnType(`Promise<${returnType.getText()}>`);
        } else {
          method.setReturnType('Promise<any>');
        }
      }
    }
  }
}

// 2. Find and await all crmDataCore calls
const sourceFiles = project.getSourceFiles();
let changes = 0;

for (const file of sourceFiles) {
  const callExpressions = file.getDescendantsOfKind(SyntaxKind.CallExpression);
  for (const call of callExpressions) {
    const expr = call.getExpression();
    if (expr.getKind() === SyntaxKind.PropertyAccessExpression) {
      const text = expr.getText();
      if (text.startsWith('crmDataCore.get')) {
        // Ensure it's not already awaited
        const parent = call.getParent();
        if (parent && parent.getKind() !== SyntaxKind.AwaitExpression) {
          call.replaceWithText(`await ${call.getText()}`);
          changes++;
        }
      }
    }
  }
}

console.log(`Made ${changes} await changes to crmDataCore calls.`);

// Save
project.saveSync();
console.log('Refactoring complete.');
