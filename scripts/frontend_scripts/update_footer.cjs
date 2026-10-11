const fs = require('fs');

let lpData = fs.readFileSync('src/pages/LandingPage.tsx', 'utf8');

// Replace the footer dead links with actual Link components
// Current text:
/*
<div className="hover:text-brand-blue cursor-pointer">About ARSP</div>
<div className="hover:text-brand-blue cursor-pointer">Careers</div>
<div className="hover:text-brand-blue cursor-pointer">Privacy & Terms</div>
<div className="hover:text-brand-blue cursor-pointer">Support Desk</div>
*/

const newLinks = `
                <Link to="/about" className="hover:text-brand-blue block cursor-pointer transition-colors">About ARSP</Link>
                <Link to="/careers" className="hover:text-brand-blue block cursor-pointer transition-colors">Careers</Link>
                <Link to="/privacy" className="hover:text-brand-blue block cursor-pointer transition-colors">Privacy & Terms</Link>
                <Link to="/support-desk" className="hover:text-brand-blue block cursor-pointer transition-colors">Support Desk</Link>
`;

// It's safer to just replace them one by one
lpData = lpData.replace('<div className="hover:text-brand-blue cursor-pointer">About ARSP</div>', '<Link to="/about" className="hover:text-brand-blue block transition-colors">About ARSP</Link>');
lpData = lpData.replace('<div className="hover:text-brand-blue cursor-pointer">Careers</div>', '<Link to="/careers" className="hover:text-brand-blue block transition-colors">Careers</Link>');
lpData = lpData.replace('<div className="hover:text-brand-blue cursor-pointer">Privacy & Terms</div>', '<Link to="/privacy" className="hover:text-brand-blue block transition-colors">Privacy & Terms</Link>');
lpData = lpData.replace('<div className="hover:text-brand-blue cursor-pointer">Support Desk</div>', '<Link to="/support-desk" className="hover:text-brand-blue block transition-colors">Support Desk</Link>');

fs.writeFileSync('src/pages/LandingPage.tsx', lpData);
console.log('Updated LandingPage.tsx with Link components');
