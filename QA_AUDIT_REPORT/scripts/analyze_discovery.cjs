const fs = require('fs');
const path = require('path');

function readAuto(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return buf.slice(2).toString('utf16le');
  }
  return buf.toString('utf8');
}

// 1. Summarize existing remediation test log
const log = readAuto('QA_AUDIT_REPORT/evidence/existing_remediation_tests.log');
const suites = [...log.matchAll(/Running \[([^\]]+)\]\.\.\. (PASSED|FAILED)/g)].map(m => ({ suite: m[1], status: m[2] }));
const fails = [...log.matchAll(/.*\[FAIL\].*/g)].map(m => m[0].trim());
const summary = {
  totalSuites: suites.length,
  passedSuites: suites.filter(s => s.status === 'PASSED').length,
  failedSuites: suites.filter(s => s.status === 'FAILED').length,
  suites,
  totalFailLines: fails.length,
  failLines: fails
};
fs.writeFileSync('QA_AUDIT_REPORT/evidence/remediation_summary.json', JSON.stringify(summary, null, 2));
console.log('Remediation Suites:', summary.passedSuites, '/', summary.totalSuites, 'passed,', summary.failedSuites, 'failed, [FAIL] lines:', fails.length);

// 2. Summarize npm audit
const audit = JSON.parse(readAuto('QA_AUDIT_REPORT/evidence/npm_audit.json'));
const vulns = Object.entries(audit.vulnerabilities || {}).map(([name, v]) => ({
  name,
  severity: v.severity,
  isDirect: v.isDirect,
  via: Array.isArray(v.via) ? v.via.map(x => typeof x === 'string' ? x : x.title).slice(0, 3) : []
}));
fs.writeFileSync('QA_AUDIT_REPORT/evidence/npm_audit_summary.json', JSON.stringify({
  metadata: audit.metadata?.vulnerabilities || {},
  vulnerabilities: vulns
}, null, 2));
console.log('npm audit:', JSON.stringify(audit.metadata?.vulnerabilities || {}));

// 3. Extract all backend route handlers
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.ts')) files.push(p);
  }
})('backend/src');

const eps = [];
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  const re = /(?:app|router)\.(get|post|put|patch|delete)\s*\(\s*(?:\[([^\]]+)\]|['"`]([^'"`]+)['"`])/g;
  let m;
  while ((m = re.exec(txt)) !== null) {
    const line = txt.slice(0, m.index).split('\n').length;
    eps.push({
      file: f.replace(/\\/g, '/'),
      line,
      method: m[1].toUpperCase(),
      path: (m[2] || m[3]).replace(/\s+/g, ' ')
    });
  }
}
fs.writeFileSync('QA_AUDIT_REPORT/evidence/backend_endpoints.json', JSON.stringify(eps, null, 2));
console.log('Total backend route handlers:', eps.length);
