const fs = require('fs');
let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');
const newGateway = fs.readFileSync('new_gateway.txt', 'utf8');

const parts = cp.split('{/* Full-Screen Payment Checkout Gateway */}');
if (parts.length < 2) {
  console.log("Could not find checkout gateway string");
  process.exit(1);
}

const beforeGateway = parts[0];
cp = beforeGateway + newGateway;

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', cp);
console.log('Premium Unified Gateway Applied using txt file');
