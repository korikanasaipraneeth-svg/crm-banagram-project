const fs = require('fs');
let file = 'backend/src/db/client.ts';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("INSERT INTO orders (id, account_id", "INSERT INTO orders (id, customer_id");
content = content.replace("INSERT INTO invoices (id, account_id", "INSERT INTO invoices (id, customer_id");

fs.writeFileSync(file, content);
console.log('Fixed column name in seed data');
