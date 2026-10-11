const fs = require('fs');
const file = 'src/pages/auth/ProfilePage.tsx';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('const [email, setEmail] = useState')) {
  content = content.replace(
    /const \[profilePicture, setProfilePicture\] = useState\(currentUser\?\.profilePicture \|\| ''\);/,
    "const [profilePicture, setProfilePicture] = useState(currentUser?.profilePicture || '');\n  const [email, setEmail] = useState(currentUser?.email || '');"
  );
  fs.writeFileSync(file, content);
  console.log('Fixed useState');
}
