
const fs = require('fs');
const path = require('path');

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;

            // Replace \crmDataCore.\ with \wait crmDataCore.\ if not preceded by await
            const newContent = content.replace(/(?<!await\s+)(crmDataCore\.[a-zA-Z0-9_]+\()/g, 'await ');

            if (newContent !== content) {
                fs.writeFileSync(fullPath, newContent);
                console.log('Fixed ' + fullPath);
            }
        }
    }
}

processDir('src');

