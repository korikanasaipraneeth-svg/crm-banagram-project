const { Client } = require('pg');
const c = new Client({ connectionString: 'postgresql://postgres:postgres@localhost:5432/arsp_crm' });
c.connect().then(()=>c.query("SELECT * FROM leads WHERE email = 'testlead2@api.local'")).then(r=>console.log(r.rows)).finally(()=>c.end());
