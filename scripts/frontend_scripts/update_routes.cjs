const fs = require('fs');

let appData = fs.readFileSync('src/App.tsx', 'utf8');

// Ensure imports for public pages are added
const importsToAdd = `
import { AboutPage } from './pages/public/AboutPage';
import { CareersPage } from './pages/public/CareersPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { SupportDeskPage } from './pages/public/SupportDeskPage';
`;

if (!appData.includes('AboutPage')) {
  // Find a good place to inject imports, right after the last import
  const lastImportIndex = appData.lastIndexOf("import ");
  const endOfLastImport = appData.indexOf(";", lastImportIndex) + 1;
  appData = appData.slice(0, endOfLastImport) + importsToAdd + appData.slice(endOfLastImport);
}

// Add the routes in the top level <Routes> block before the protected routes begin.
// Right after <Route path="/signup" element={<SignupPage />} />

const routesToAdd = `
        <Route path="/about" element={<AboutPage />} />
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/support-desk" element={<SupportDeskPage />} />
`;

if (!appData.includes('path="/about"')) {
  appData = appData.replace(
    '<Route path="/signup" element={<SignupPage />} />',
    '<Route path="/signup" element={<SignupPage />} />\n' + routesToAdd
  );
}

fs.writeFileSync('src/App.tsx', appData);
console.log('Updated App.tsx with public routes');
