const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

if (!cp.includes('User,')) {
    cp = cp.replace("Building2,", "User, Mail, MapPin, Briefcase, ShieldCheck, Bell, Building2,");
    fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
    console.log('Fixed imports by injecting before Building2');
} else {
    console.log('Already imported');
}
