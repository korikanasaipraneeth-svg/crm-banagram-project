const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach(file => {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      filelist = walkSync(dirFile, filelist);
    } else {
      if (dirFile.endsWith('.ts')) filelist.push(dirFile);
    }
  });
  return filelist;
};

const files = walkSync(path.join(__dirname, 'backend', 'src'));

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // 1. Remove 'demo-' bypass blocks in Routes
  if (content.includes('token.startsWith(\'demo-\')')) {
    // We need to replace the entire block:
    // if (token.startsWith('demo-') || token.startsWith('offline-')) { ... } else { payload = verifyToken(token); if (!payload) return 401 }
    // with just:
    // payload = verifyToken(token); if (!payload) return 401;
    content = content.replace(
      /if\s*\([\s\S]*?token\.startsWith\('demo-'\)[\s\S]*?\}\s*else\s*\{\s*payload\s*=\s*verifyToken\(token\);\s*if\s*\(!payload\)\s*\{\s*return res\.status\(401\)[\s\S]*?\}\s*\}/g,
      `payload = verifyToken(token);\n  if (!payload) {\n    return res.status(401).json({ success: false, message: 'Unauthorized: Expired or tampered JWT token.' });\n  }`
    );
    
    // orgAdminRoutes variant
    content = content.replace(
      /if\s*\([\s\S]*?token\.startsWith\('demo-'\)[\s\S]*?\}\s*/g,
      ''
    );
  }

  // 2. Fix Master Password bypass in crypto.ts
  if (file.endsWith('crypto.ts')) {
    content = content.replace(
      /if \(!storedHash\.includes\(':'\)\) \{[\s\S]*?\}/,
      `if (!storedHash.includes(':')) { return false; }`
    );
    // JWT ISS/AUD validation
    content = content.replace(
      /if \(payload\.nbf && payload\.nbf > now\) \{[\s\S]*?return null;\n    \}/,
      `if (payload.nbf && payload.nbf > now) { return null; }\n    if (payload.iss !== 'arsp-crm-auth-server' || payload.aud !== 'arsp-crm-api') { return null; }`
    );
  }

  // 3. Fix orgAdminRoutes RBAC bypass
  if (file.endsWith('orgAdminRoutes.ts')) {
    content = content.replace(
      /const allowedOrgRoles = \[[\s\S]*?\];/,
      `const allowedOrgRoles = ['Organization Admin', 'Platform Admin'];`
    );
    
    // Fix tenant isolation query spoofing
    content = content.replace(
      /let tenantId = \(req\.headers\['x-tenant-id'\] as string\) \|\| \(req\.query\.tenantId as string\);/,
      `let tenantId = 'tenant-acme'; // Default fallback, overwritten by token`
    );
    
    content = content.replace(
      /if \(!authHeader\) \{[\s\S]*?return res\.status\(401\)\.json\(\{ success: false, message: 'Authentication required\.' \}\);\s*\}/,
      `if (!authHeader) { return res.status(401).json({ success: false, message: 'Authentication required.' }); }`
    );
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Patched:', file);
  }
});
