const fs = require('fs');
let sb = fs.readFileSync('src/components/navigation/RoleSidebar.tsx', 'utf8');

sb = sb.replace('import {\n  Handshake, useAuth } from', 'import { useAuth } from');
sb = sb.replace('import {\n  LayoutDashboard,', 'import {\n  Handshake,\n  LayoutDashboard,');

fs.writeFileSync('src/components/navigation/RoleSidebar.tsx', sb);
console.log('Fixed Handshake');
