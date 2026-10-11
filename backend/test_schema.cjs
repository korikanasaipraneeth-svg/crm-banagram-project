const { Client } = require('pg');
const c = new Client({ connectionString: "postgresql://postgres:postgres@localhost:5432/arsp_crm" });
c.connect().then(()=>c.query("SELECT column_name, column_default, data_type FROM information_schema.columns WHERE table_name='customers'"))
.then(r => {
    console.log(r.rows);
})
.finally(()=>c.end());
