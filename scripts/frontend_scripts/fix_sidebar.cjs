const fs = require('fs');
let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// Fix 'support' -> 'tickets'
cp = cp.replace("activeTab === 'support'", "activeTab === 'tickets'");

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Fixed tab ID in CustomerPortal');

// Now add Negotiations & Contracts to Sidebar
let sb = fs.readFileSync('src/components/navigation/RoleSidebar.tsx', 'utf8');

const productsMarker = "path: '/app/dashboard?tab=products',\n            icon: <Boxes className=\"w-4 h-4 text-emerald-400\" />,\n          },";
if (sb.includes("path: '/app/dashboard?tab=products'")) {
    const replacement = `path: '/app/dashboard?tab=products',
            icon: <Boxes className="w-4 h-4 text-emerald-400" />,
          },
          {
            name: 'Negotiations & Contracts',
            path: '/app/dashboard?tab=contracts',
            icon: <Handshake className="w-4 h-4 text-brand-gold" />,
          },`;
    
    // Simple string replace logic for safety
    const searchString = "name: 'Products & Subscriptions',\n            path: '/app/dashboard?tab=products',\n            icon: <Boxes className=\"w-4 h-4 text-emerald-400\" />,\n          },";
    if (sb.includes(searchString)) {
        sb = sb.replace(searchString, searchString + "\n          {\n            name: 'Negotiations & Contracts',\n            path: '/app/dashboard?tab=contracts',\n            icon: <Handshake className=\"w-4 h-4 text-brand-gold\" />,\n          },");
    } else {
        // Fallback regex
        sb = sb.replace(/name:\s*'Products & Subscriptions',\s*path:\s*'\/app\/dashboard\?tab=products',\s*icon:\s*<Boxes[^>]+>,\s*\},/g, match => match + "\n          {\n            name: 'Negotiations & Contracts',\n            path: '/app/dashboard?tab=contracts',\n            icon: <Handshake className=\"w-4 h-4 text-brand-gold\" />,\n          },");
    }
    
    // Add Handshake import if not there
    if (!sb.includes('Handshake')) {
        sb = sb.replace(/import\s*\{\s*/, "import { Handshake, ");
    }

    fs.writeFileSync('src/components/navigation/RoleSidebar.tsx', sb);
    console.log('Added Contracts to Sidebar');
}

