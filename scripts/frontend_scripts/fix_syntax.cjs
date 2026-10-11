const fs = require('fs');
const file = 'src/pages/customer/Customer360WorkspacePage.tsx';
let content = fs.readFileSync(file, 'utf8');
content = content.replace("icon: < className=\"w-4 h-4\" />", "icon: <HeartPulse className=\"w-4 h-4\" />");
fs.writeFileSync(file, content);
