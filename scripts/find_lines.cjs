const fs = require('fs');
const c = fs.readFileSync('./backend/src/index.ts', 'utf8');
const lines = c.split('\n');
lines.forEach((l, i) => {
  if (l.includes("api/v1/leads/:id") || (l.includes('/leads/:id') && l.includes('app.'))) {
    console.log((i+1) + ': ' + l);
    console.log(lines.slice(i, i+15).join('\n'));
  }
});
