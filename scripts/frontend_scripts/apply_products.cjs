const fs = require('fs');

let cp = fs.readFileSync('src/pages/dashboards/CustomerPortal.tsx', 'utf8');

const startMarker = "{activeTab === 'products' && (";
const endMarker = "{/* Full-Screen Payment Checkout Gateway */}";

const startIndex = cp.indexOf(startMarker);
const endIndex = cp.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
    console.error("Markers not found");
    process.exit(1);
}

const newProductsTab = fs.readFileSync('new_products_tab.txt', 'utf8');

const updated = cp.substring(0, startIndex) + newProductsTab + "\n      " + cp.substring(endIndex);

fs.writeFileSync('src/pages/dashboards/CustomerPortal.tsx', updated);
console.log('Products Tab Entrepreneur UI Applied');
