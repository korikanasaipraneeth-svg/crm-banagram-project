
const fs = require('fs');
let c = fs.readFileSync('src/core/crmDataCore.ts', 'utf8');

c = c.replace(/public async [A-Za-z0-9_]+\s*\((.*?)\)([\s\S]*?\{)([\s\S]*?)(return await genericInsert\(\\'([a-z]+)\\', (.*?)\);|await genericInsert\(\\'([a-z]+)\\', (.*?)\);|return await genericSelect\(\\'([a-z]+)\\', filter\);|const res = await genericSelect\(\\'([a-z]+)\\', \{ id \}\);|.*?await genericUpdate\(\\'([a-z]+)\\', id, (.*?)\);)/g, (match, args, beforeBrace, beforeBody, matchStr, ins1, insvar1, ins2, insvar2, sel, selById, upd, updvar) => {
    
    // figure out table and type
    let action = '';
    let table = '';
    if (sel) { action = 'get'; table = sel; }
    else if (selById) { action = 'getById'; table = selById; }
    else if (ins1 || ins2) { action = 'create'; table = ins1 || ins2; }
    else if (upd) { action = 'update'; table = upd; }

    if (!action || !table) return match; // skip

    let entityName = table.charAt(0).toUpperCase() + table.slice(1);
    if (entityName.endsWith('s')) entityName = entityName.slice(0, -1);
    // special cases
    if (table === 'activities') entityName = 'Activity';

    let methodName = '';
    if (action === 'get') methodName = 'get' + entityName + 's';
    if (action === 'getById') methodName = 'get' + entityName + 'ById';
    if (action === 'create') methodName = 'create' + entityName;
    if (action === 'update') methodName = 'update' + entityName;

    return 'public async ' + methodName + '(' + args + ')' + beforeBrace + beforeBody + matchStr;
});

fs.writeFileSync('src/core/crmDataCore.ts', c);
console.log('Fixed names based on body.');

