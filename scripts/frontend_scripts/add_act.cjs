const fs = require('fs');
const file = 'src/components/navigation/RoleSidebar.tsx';
let content = fs.readFileSync(file, 'utf8');

const target = "          path: '/app/customer-360?tab=details',\n          icon: <Building2 className=\"w-4 h-4 text-cyan-400\" />,\n        },";
const replacement = "          path: '/app/customer-360?tab=details',\n          icon: <Building2 className=\"w-4 h-4 text-cyan-400\" />,\n        },\n        {\n          name: 'Activities & Tasks',\n          path: '/app/customer-360?tab=activities',\n          icon: <CheckSquare className=\"w-4 h-4 text-amber-400\" />,\n        },";

content = content.replace(target, replacement);
fs.writeFileSync(file, content);
