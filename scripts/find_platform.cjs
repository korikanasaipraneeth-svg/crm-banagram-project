const fs = require('fs');
const c = fs.readFileSync('./backend/src/platform/platformRoutes.ts', 'utf8');
const lines = c.split('\n');
lines.forEach((l, i) => {
  if (l.includes("'/organizations'") || l.includes("'/configuration'") || l.includes("'/permissions'") || l.includes('send-test') || l.includes('test-connection')) {
    console.log((i+1) + ': ' + l);
  }
});
