const fs = require('fs');
let file = 'scripts/test_enterprise_architecture.cjs';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("TOKENS[key] = res.body.token;", "console.log('Got token for', key); TOKENS[key] = res.body.token;");
content = content.replace("} catch (e) {}", "} catch (e) { console.error('Auth error for', key, e); }");

fs.writeFileSync(file, content);
