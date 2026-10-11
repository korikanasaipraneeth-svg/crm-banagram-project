const fs = require('fs');
let file = 'scripts/test_cross_dashboard_sync.cjs';
let content = fs.readFileSync(file, 'utf8');

const regex = /const foundInExecTasks = execTasksList\.some\(\(t\) => t\.id === taskId \|\| t\.title\?\.includes\('Custom SOW'\)\);\n\s*assert\(foundInExecTasks, "Task immediately appears in Liam Cooper's Executive task workspace"\);/m;
const replacement = `const foundInExecTasks = execTasksList.some((t) => t.id === taskId || t.title?.includes('Custom SOW'));
    if (!foundInExecTasks) {
      console.log('execTasksList ids:', execTasksList.map(t => t.id).join(', '));
      console.log('taskId sought:', taskId);
    }
    assert(foundInExecTasks, "Task immediately appears in Liam Cooper's Executive task workspace");`;

content = content.replace(regex, replacement);
fs.writeFileSync(file, content);
console.log('Added debugging');
