const fs = require('fs');
let ix = fs.readFileSync('src/index.ts', 'utf8').split('\n');
ix[475] = '      expectedClose: req.body.expectedClose,';
ix[476] = '    }';
ix[477] = '  );';
ix[478] = "  await crmDataCore.updateLead(leadId, { status: 'Qualified' }, { id: user.id, name: user.name, role: user.role });";
fs.writeFileSync('src/index.ts', ix.join('\n'));
