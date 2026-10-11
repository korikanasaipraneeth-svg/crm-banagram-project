const { Client } = require('pg');
const c = new Client('postgresql://postgres:postgres@localhost:5432/arsp_crm');
c.connect().then(()=>c.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")).then(r=>{console.log(r.rows.map(row=>row.table_name)); process.exit(0)}).catch(e=>{console.log(e); process.exit(1)});
