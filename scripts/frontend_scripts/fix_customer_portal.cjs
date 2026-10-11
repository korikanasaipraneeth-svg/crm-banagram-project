const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

// 1. Fix setSearchParams
cp = cp.replace("const [searchParams] = useSearchParams();", "const [searchParams, setSearchParams] = useSearchParams();");

// 2. Fix CLOSED_WON and CLOSED_LOST
cp = cp.replace("deal.stage === 'CLOSED_WON' ? 'success' : deal.stage === 'CLOSED_LOST' ? 'danger' : 'warning'", "deal.stage === 'WON' ? 'success' : deal.stage === 'LOST' ? 'danger' : 'warning'");

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Fixed CustomerPortal TS errors');
