const fs = require('fs');
let file = 'backend/src/db/client.ts';
let content = fs.readFileSync(file, 'utf8');

const seedScript = `
        const hasOrders = await client.query('SELECT count(*) FROM orders');
        if (parseInt(hasOrders.rows[0].count) === 0) {
          await client.query(\`
            INSERT INTO orders (id, account_id, organization_id, order_number, total_amount, status)
            VALUES ('ord-cust-101', 'cust-core-1', 'tenant-acme', 'ORD-2026-0941', 148000, 'Completed')
          \`);
        }
        const hasInvoices = await client.query('SELECT count(*) FROM invoices');
        if (parseInt(hasInvoices.rows[0].count) === 0) {
          await client.query(\`
            INSERT INTO invoices (id, account_id, organization_id, invoice_number, order_id, total_amount, paid_amount, balance_due, payment_status, status)
            VALUES ('inv-cust-101', 'cust-core-1', 'tenant-acme', 'INV-2026-0819', 'ord-cust-101', 148000, 0, 148000, 'Pending', 'Sent')
          \`);
        }
`;

content = content.replace("console.log('[DB] [DYNAMIC] Schema initialized.');", "console.log('[DB] [DYNAMIC] Schema initialized.');\n" + seedScript);

fs.writeFileSync(file, content);
console.log('Added order/invoice seeding to client.ts');
