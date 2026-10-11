const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// Fix amount
cp = cp.replace(/\(inv.amount \|\| 0\)/g, "(inv.totalAmount || 0)");

// Fix industry
cp = cp.replace(/customer\?\.industry \|\| 'Technology'/g, "customer?.city || 'Global HQ'");
cp = cp.replace(/<label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Industry<\/label>/g, '<label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Location / HQ</label>');

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Fixed TS Errors for amount and industry');
