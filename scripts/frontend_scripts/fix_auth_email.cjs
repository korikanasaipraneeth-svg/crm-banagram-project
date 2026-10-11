const fs = require('fs');
const file = 'src/context/AuthContext.tsx';
let content = fs.readFileSync(file, 'utf8');

// Update the updateProfile signature in the context type
content = content.replace(
  /updateProfile: \(data: \{ firstName\?: string; lastName\?: string; profilePicture\?: string \}\) => Promise<\{ success: boolean; error\?: string \}>;/g,
  'updateProfile: (data: { firstName?: string; lastName?: string; email?: string; profilePicture?: string }) => Promise<{ success: boolean; error?: string }>;'
);

// Update the updateProfile function definition
content = content.replace(
  /const updateProfile = async \(data: \{ firstName\?: string; lastName\?: string; profilePicture\?: string \}\) => \{/g,
  'const updateProfile = async (data: { firstName?: string; lastName?: string; email?: string; profilePicture?: string }) => {'
);

fs.writeFileSync(file, content);
console.log('Updated AuthContext');
