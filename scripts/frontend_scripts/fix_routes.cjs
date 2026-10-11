const fs = require('fs');

let appData = fs.readFileSync('src/App.tsx', 'utf8');

const routesToAdd = `
      {/* Public Static Pages */}
      <Route path="/about" element={<AboutPage />} />
      <Route path="/careers" element={<CareersPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/support-desk" element={<SupportDeskPage />} />
`;

if (!appData.includes('path="/about"')) {
  appData = appData.replace(
    '<Route path="/" element={<LandingPage />} />',
    '<Route path="/" element={<LandingPage />} />\n' + routesToAdd
  );
  fs.writeFileSync('src/App.tsx', appData);
  console.log('Fixed routing in App.tsx');
} else {
  console.log('Routes already exist in App.tsx');
}
