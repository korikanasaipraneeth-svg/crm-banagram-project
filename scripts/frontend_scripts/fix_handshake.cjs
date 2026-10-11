const fs = require('fs');
let sb = fs.readFileSync('src/components/navigation/RoleSidebar.tsx', 'utf8');

if (!sb.includes('Handshake,')) {
    sb = sb.replace('import {', 'import {\n  Handshake,');
}

fs.writeFileSync('src/components/navigation/RoleSidebar.tsx', sb);
console.log('Fixed Handshake');
