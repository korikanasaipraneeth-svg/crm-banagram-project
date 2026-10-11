const fs = require('fs');
const file = 'backend/src/auth/authService.ts';
let content = fs.readFileSync(file, 'utf8');

const regex = /if \(payload\.profilePicture !== undefined\) user\.profilePicture = payload\.profilePicture;/;

if (content.includes('payload.profilePicture !== undefined')) {
  content = content.replace(regex, `if (payload.profilePicture !== undefined) user.profilePicture = payload.profilePicture;
    if (payload.email !== undefined) user.email = payload.email;`);
  
  // also add it to DB update if DB online
  content = content.replace(/if \(payload\.profilePicture !== undefined\) \{/, `if (payload.email !== undefined) {
          setClauses.push(\`email = $\${index++}\`);
          values.push(payload.email);
        }
        if (payload.profilePicture !== undefined) {`);
  fs.writeFileSync(file, content);
  console.log('Fixed backend authService email update');
}
