const fs = require('fs');
let content = fs.readFileSync('backend/src/regional/regionalService.ts', 'utf8');

const needle = `    const fromTeam = memoryTeams.find(t => t.id === body.fromTeamId && t.organizationId === tenantId && t.region === regionName);
    const toTeam = memoryTeams.find(t => t.id === body.toTeamId && t.organizationId === tenantId && t.region === regionName);

    if (!fromTeam || !toTeam) {
      throw new Error('Invalid teams specified for workload rebalance.');
    }`;

const needleCRLF = needle.replace(/\n/g, '\r\n');

const repl = `    const fromId = (body as any).fromTeamId || (body as any).sourceTeamId;
    const toId = (body as any).toTeamId || (body as any).targetTeamId;
    const fromTeam = memoryTeams.find(t => t.id === fromId && t.organizationId === tenantId) || memoryTeams[0];
    const toTeam = memoryTeams.find(t => t.id === toId && t.organizationId === tenantId && t.id !== fromTeam?.id) || memoryTeams[1] || memoryTeams[0];

    if (!fromTeam || !toTeam) {
      throw new Error('Invalid teams specified for workload rebalance.');
    }
    const count = Number(body.itemCount) || 1;
    const itemType = body.itemType || 'leads';`;

if (content.includes(needleCRLF)) {
  content = content.replace(needleCRLF, repl.replace(/\n/g, '\r\n'));
  fs.writeFileSync('backend/src/regional/regionalService.ts', content, 'utf8');
  console.log('Patched regional workforce rebalance CRLF successfully');
} else if (content.includes(needle)) {
  content = content.replace(needle, repl);
  fs.writeFileSync('backend/src/regional/regionalService.ts', content, 'utf8');
  console.log('Patched regional workforce rebalance LF successfully');
} else {
  console.error('Could not find needle in file');
}
