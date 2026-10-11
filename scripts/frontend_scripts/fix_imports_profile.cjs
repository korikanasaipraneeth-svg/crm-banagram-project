const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

if (!cp.includes('User,')) {
    // We'll replace the line that imports lucide-react entirely by just appending it to the end of the imports
    cp = cp.replace("import {\n", "import {\n  User, Mail, MapPin, Briefcase, ShieldCheck, Bell,\n");
}

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Fixed imports');
