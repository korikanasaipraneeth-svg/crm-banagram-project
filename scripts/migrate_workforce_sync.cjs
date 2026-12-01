const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/arsp_crm',
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('1. Cleaning up leftover Audit Probe Entity test records in tenant-acme...');
    const delProbeUsers = await client.query(
      `DELETE FROM users
       WHERE organization_id = 'tenant-acme'
         AND (email LIKE 'probe-%@example.com' OR name = 'Audit Probe Entity')
       RETURNING id, email`
    );
    console.log(`   Removed ${delProbeUsers.rowCount} probe users.`);

    const delProbeDeptTasks = await client.query(
      `DELETE FROM department_tasks
       WHERE organization_id = 'tenant-acme'
         AND assignee_name = 'Audit Probe Entity'
       RETURNING id`
    );
    console.log(`   Removed ${delProbeDeptTasks.rowCount} probe department_tasks.`);

    console.log('2. Creating and seeding departments table for tenant-acme...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS departments (
        id VARCHAR(64) PRIMARY KEY,
        organization_id VARCHAR(64) NOT NULL,
        name VARCHAR(150) NOT NULL,
        code VARCHAR(32) NOT NULL,
        description TEXT,
        head_id VARCHAR(64),
        head_name VARCHAR(150),
        head_email VARCHAR(150),
        budget NUMERIC(14,2) DEFAULT 0,
        currency VARCHAR(16) DEFAULT 'USD',
        status VARCHAR(32) DEFAULT 'ACTIVE',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    const realDepartments = [
      {
        id: 'dept-exec-gov',
        name: 'Executive Governance',
        code: 'EXEC',
        description: 'Organization governance, security policies, and enterprise oversight.',
        head_id: 'user-lokesh-gsi',
        head_name: 'Ashapu Lokesh',
        head_email: 'lokeshashapu@gmail.com',
        budget: 450000,
      },
      {
        id: 'dept-ent-sales-rev',
        name: 'Enterprise Sales & Revenue',
        code: 'REV',
        description: 'Revenue operations, enterprise pipeline execution, and department leadership.',
        head_id: 'usr-dept-mrteddy',
        head_name: 'Teddy Operations',
        head_email: 'mrteddy11012007@gmail.com',
        budget: 650000,
      },
      {
        id: 'dept-ent-sales',
        name: 'Enterprise Sales',
        code: 'SLS',
        description: 'Direct enterprise deal closing, account execution, and team leadership.',
        head_id: 'usr-salesmgr-lohith',
        head_name: 'Lohith Budidha',
        head_email: 'lohithbudidha@gmail.com',
        budget: 520000,
      },
      {
        id: 'dept-inbound-bde',
        name: 'Inbound Lead Generation',
        code: 'BDE',
        description: 'Outbound & inbound lead qualification, discovery, and pipeline generation.',
        head_id: 'usr-bde-ashapumohan',
        head_name: 'Mohan Ashapu',
        head_email: 'ashapulokeshmohan@gmail.com',
        budget: 280000,
      },
      {
        id: 'dept-reg-ops',
        name: 'Commercial Regional Operations',
        code: 'REG',
        description: 'Regional branch coordination, territory targets, and commercial operations.',
        head_id: 'usr-reg-anu',
        head_name: 'Anu Regional',
        head_email: 'anu11012008@gmail.com',
        budget: 390000,
      },
    ];

    for (const d of realDepartments) {
      await client.query(
        `INSERT INTO departments (id, organization_id, name, code, description, head_id, head_name, head_email, budget, currency, status)
         VALUES ($1, 'tenant-acme', $2, $3, $4, $5, $6, $7, $8, 'USD', 'ACTIVE')
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           code = EXCLUDED.code,
           description = EXCLUDED.description,
           head_id = EXCLUDED.head_id,
           head_name = EXCLUDED.head_name,
           head_email = EXCLUDED.head_email,
           budget = EXCLUDED.budget`,
        [d.id, d.name, d.code, d.description, d.head_id, d.head_name, d.head_email, d.budget]
      );
    }

    console.log('3. Migrating leads to real tenant-acme users...');
    await client.query(`
      UPDATE leads SET assigned_to = 'user-lokesh-gsi', owner_id = 'user-lokesh-gsi'
      WHERE organization_id = 'tenant-acme' AND assigned_to IN ('u-2', 'u-1', 'Arthur Pendelton')
    `);
    await client.query(`
      UPDATE leads SET assigned_to = 'usr-exec-ashapu32', owner_id = 'usr-exec-ashapu32'
      WHERE organization_id = 'tenant-acme' AND assigned_to IN ('u-liam', 'Liam Cooper', 'u-sales-exec', 'Alex Vance')
    `);
    await client.query(`
      UPDATE leads SET assigned_to = 'usr-bde-ashapumohan', owner_id = 'usr-bde-ashapumohan'
      WHERE organization_id = 'tenant-acme' AND assigned_to IN ('user-bde', 'u-8', 'Nisha Patel')
    `);
    await client.query(`
      UPDATE leads SET assigned_to = 'usr-tl-23w61a0506', owner_id = 'usr-tl-23w61a0506'
      WHERE organization_id = 'tenant-acme' AND assigned_to IN ('u-cust-1')
    `);
    // Distribute a portion of unassigned leads to Sales Manager & Dept Heads so workloads are balanced
    await client.query(`
      WITH unassigned AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) AS rn
        FROM leads
        WHERE organization_id = 'tenant-acme' AND assigned_to IS NULL
        LIMIT 60
      )
      UPDATE leads l
      SET
        assigned_to = CASE
          WHEN u.rn <= 20 THEN 'usr-salesmgr-lohith'
          WHEN u.rn <= 35 THEN 'usr-tl-23w61a0506'
          WHEN u.rn <= 48 THEN 'usr-bde-ashapumohan'
          ELSE 'usr-dept-mrteddy'
        END,
        owner_id = CASE
          WHEN u.rn <= 20 THEN 'usr-salesmgr-lohith'
          WHEN u.rn <= 35 THEN 'usr-tl-23w61a0506'
          WHEN u.rn <= 48 THEN 'usr-bde-ashapumohan'
          ELSE 'usr-dept-mrteddy'
        END
      FROM unassigned u
      WHERE l.id = u.id
    `);

    console.log('4. Migrating tasks & department_tasks to real tenant-acme users...');
    await client.query(`
      UPDATE tasks SET assignee_id = 'usr-exec-ashapu32', assignee_name = 'Lokesh Executive', owner_id = 'usr-exec-ashapu32'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Liam Cooper'
    `);
    await client.query(`
      UPDATE tasks SET assignee_id = 'usr-salesmgr-lohith', assignee_name = 'Lohith Budidha', owner_id = 'usr-salesmgr-lohith'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Diana Vance'
    `);
    await client.query(`
      UPDATE tasks SET assignee_id = 'usr-bde-ashapumohan', assignee_name = 'Mohan Ashapu', owner_id = 'usr-bde-ashapumohan'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Nisha Patel'
    `);
    await client.query(`
      UPDATE tasks SET assignee_id = 'user-lokesh-gsi', assignee_name = 'Ashapu Lokesh', owner_id = 'user-lokesh-gsi'
      WHERE organization_id = 'tenant-acme' AND assignee_name IS NULL
    `);
    // Rebalance a portion of Lokesh Executive's 353 migrated tasks across Team Lead, Dept Heads, Regional Managers, and Lokesh Admin
    await client.query(`
      WITH exec_tasks AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) AS rn
        FROM tasks
        WHERE organization_id = 'tenant-acme' AND assignee_id = 'usr-exec-ashapu32'
      )
      UPDATE tasks t
      SET
        assignee_id = CASE
          WHEN e.rn <= 18 THEN 'usr-tl-23w61a0506'
          WHEN e.rn <= 30 THEN 'usr-dept-mrteddy'
          WHEN e.rn <= 40 THEN 'usr-dept-techlokesh'
          WHEN e.rn <= 50 THEN 'usr-reg-anu'
          WHEN e.rn <= 58 THEN 'usr-reg-teamconverge'
          WHEN e.rn <= 66 THEN 'usr-org-lokesh506'
          WHEN e.rn <= 76 THEN 'user-lokesh-gsi'
          WHEN e.rn <= 95 THEN 'usr-bde-ashapumohan'
          ELSE 'usr-exec-ashapu32'
        END,
        assignee_name = CASE
          WHEN e.rn <= 18 THEN 'Team Lead'
          WHEN e.rn <= 30 THEN 'Teddy Operations'
          WHEN e.rn <= 40 THEN 'Tech Lokesh'
          WHEN e.rn <= 50 THEN 'Anu Regional'
          WHEN e.rn <= 58 THEN 'Team Converge'
          WHEN e.rn <= 66 THEN 'Lokesh Admin'
          WHEN e.rn <= 76 THEN 'Ashapu Lokesh'
          WHEN e.rn <= 95 THEN 'Mohan Ashapu'
          ELSE 'Lokesh Executive'
        END,
        owner_id = CASE
          WHEN e.rn <= 18 THEN 'usr-tl-23w61a0506'
          WHEN e.rn <= 30 THEN 'usr-dept-mrteddy'
          WHEN e.rn <= 40 THEN 'usr-dept-techlokesh'
          WHEN e.rn <= 50 THEN 'usr-reg-anu'
          WHEN e.rn <= 58 THEN 'usr-reg-teamconverge'
          WHEN e.rn <= 66 THEN 'usr-org-lokesh506'
          WHEN e.rn <= 76 THEN 'user-lokesh-gsi'
          WHEN e.rn <= 95 THEN 'usr-bde-ashapumohan'
          ELSE 'usr-exec-ashapu32'
        END
      FROM exec_tasks e
      WHERE t.id = e.id
    `);

    await client.query(`
      UPDATE department_tasks SET assignee_id = 'usr-reg-anu', assignee_name = 'Anu Regional'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Sophia Chen'
    `);
    await client.query(`
      UPDATE department_tasks SET assignee_id = 'usr-salesmgr-lohith', assignee_name = 'Lohith Budidha'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Marcus Sterling'
    `);
    await client.query(`
      UPDATE department_tasks SET assignee_id = 'usr-bde-ashapumohan', assignee_name = 'Mohan Ashapu'
      WHERE organization_id = 'tenant-acme' AND assignee_name = 'Nisha Patel'
    `);

    console.log('5. Migrating deals to real tenant-acme users...');
    await client.query(`
      UPDATE deals SET owner_id = 'user-lokesh-gsi', owner_name = 'Ashapu Lokesh'
      WHERE organization_id = 'tenant-acme' AND owner_name = 'Arthur Pendelton'
    `);
    await client.query(`
      UPDATE deals SET owner_id = 'usr-exec-ashapu32', owner_name = 'Lokesh Executive'
      WHERE organization_id = 'tenant-acme' AND owner_name IN ('Liam Cooper', 'Alex Vance')
    `);
    await client.query(`
      UPDATE deals SET owner_id = 'usr-salesmgr-lohith', owner_name = 'Lohith Budidha'
      WHERE organization_id = 'tenant-acme' AND owner_name = 'Diana Vance'
    `);
    await client.query(`
      UPDATE deals SET owner_id = 'usr-bde-ashapumohan', owner_name = 'Mohan Ashapu'
      WHERE organization_id = 'tenant-acme' AND owner_name = 'David Kim'
    `);
    await client.query(`
      UPDATE deals SET owner_id = 'usr-tl-23w61a0506', owner_name = 'Team Lead'
      WHERE organization_id = 'tenant-acme' AND owner_name = 'Rachel Green'
    `);
    // Assign unowned deals across other real team members for realistic target attainment
    await client.query(`
      WITH unowned_deals AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) AS rn
        FROM deals
        WHERE organization_id = 'tenant-acme' AND owner_name IS NULL
      )
      UPDATE deals d
      SET
        owner_id = CASE
          WHEN u.rn % 6 = 0 THEN 'usr-dept-mrteddy'
          WHEN u.rn % 6 = 1 THEN 'usr-dept-techlokesh'
          WHEN u.rn % 6 = 2 THEN 'usr-reg-anu'
          WHEN u.rn % 6 = 3 THEN 'usr-reg-teamconverge'
          WHEN u.rn % 6 = 4 THEN 'usr-org-lokesh506'
          ELSE 'usr-salesmgr-lohith'
        END,
        owner_name = CASE
          WHEN u.rn % 6 = 0 THEN 'Teddy Operations'
          WHEN u.rn % 6 = 1 THEN 'Tech Lokesh'
          WHEN u.rn % 6 = 2 THEN 'Anu Regional'
          WHEN u.rn % 6 = 3 THEN 'Team Converge'
          WHEN u.rn % 6 = 4 THEN 'Lokesh Admin'
          ELSE 'Lohith Budidha'
        END
      FROM unowned_deals u
      WHERE d.id = u.id
    `);

    console.log('6. Migrating documents uploaded_by to real tenant-acme users...');
    await client.query(`
      UPDATE documents SET uploaded_by = 'Ashapu Lokesh'
      WHERE organization_id = 'tenant-acme' AND uploaded_by = 'Arthur Pendelton'
    `);
    await client.query(`
      UPDATE documents SET uploaded_by = 'Lohith Budidha'
      WHERE organization_id = 'tenant-acme' AND uploaded_by = 'Diana Vance'
    `);
    await client.query(`
      UPDATE documents SET uploaded_by = 'Teddy Operations'
      WHERE organization_id = 'tenant-acme' AND uploaded_by = 'Marcus Sterling'
    `);

    console.log('7. Seeding real department_attendance records for tenant-acme employees...');
    const empRes = await client.query(
      `SELECT id, name, department
       FROM users
       WHERE organization_id = 'tenant-acme'
         AND role NOT IN ('Customer / Client', 'Platform Admin')
       ORDER BY created_at`
    );

    // Clear existing attendance for clean re-seed
    await client.query(`DELETE FROM department_attendance WHERE organization_id = 'tenant-acme'`);

    // Generate last 20 business days of attendance with realistic per-employee patterns
    const today = new Date();
    const dates = [];
    let d = new Date(today);
    while (dates.length < 20) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) {
        dates.push(d.toISOString().slice(0, 10));
      }
      d.setDate(d.getDate() - 1);
    }

    for (let idx = 0; idx < empRes.rows.length; idx++) {
      const emp = empRes.rows[idx];
      for (let dayIdx = 0; dayIdx < dates.length; dayIdx++) {
        // Deterministic realistic variation per employee (between 85% and 100%)
        let status = 'Present';
        if ((idx + dayIdx) % 19 === 0 && idx % 2 === 1) {
          status = 'On Leave';
        } else if ((idx * 3 + dayIdx) % 17 === 0) {
          status = 'Late';
        } else if (idx % 4 === 3 && dayIdx === 14) {
          status = 'Absent';
        }
        const attId = `att-${emp.id.slice(0, 12)}-${dates[dayIdx]}`;
        await client.query(
          `INSERT INTO department_attendance (id, organization_id, department, employee_id, employee_name, date, check_in_time, check_out_time, break_minutes, status)
           VALUES ($1, 'tenant-acme', $2, $3, $4, $5, $6, $7, 45, $8)
           ON CONFLICT (id) DO NOTHING`,
          [
            attId,
            emp.department || 'General',
            emp.id,
            emp.name,
            dates[dayIdx],
            status === 'Absent' || status === 'On Leave' ? null : (status === 'Late' ? '09:42:00' : '09:02:00'),
            status === 'Absent' || status === 'On Leave' ? null : '18:10:00',
            status,
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
