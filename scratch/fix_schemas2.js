const fs = require('fs');
let file = 'backend/src/middleware/schemas.ts';
let content = fs.readFileSync(file, 'utf8');
content = content.replace(/name: z\.string\(\)\.min\(2\)\.max\(100\),/g, 'name: z.string().min(2).max(100).optional(),');
content = content.replace(/email: emailSchema,/g, 'email: emailSchema.optional(),');
fs.writeFileSync(file, content);
console.log('Fixed schemas required fields');
