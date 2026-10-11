const { Client } = require('pg');
const c = new Client('postgresql://postgres:postgres@localhost:5432/arsp_crm');
c.connect().then(()=>c.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers'")).then(r=>{console.log(r.rows); process.exit(0)}).catch(e=>{console.log(e); process.exit(1)});
