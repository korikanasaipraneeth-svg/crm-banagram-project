# ARSP CRM Developer Onboarding & Engineering Handbook

## 1. Welcome to ARSP CRM Engineering

Welcome to the **ARSP CRM** core engineering team. This handbook is designed to get you from clone to executing your first verified code change in under 15 minutes.

### Repository Topography:
```
ARSP-CRM/
├── backend/            # Express, TypeScript, Zod, pg, RAG Engine, Realtime SSE
│   ├── src/            # Business logic, routes, auth, middleware, services
│   └── tsconfig.json   # Strict TypeScript configuration
├── frontend/           # React 19, Vite, Tailwind CSS, Lucide Icons
│   ├── src/            # Pages, components, hooks, stores, services
│   └── tsconfig.json   # Strict TypeScript configuration
├── database/           # PostgreSQL schema DDL, triggers, and migrations
│   └── init.sql        # Idempotent database initialization script
├── docs/               # Enterprise documentation, runbooks, OpenAPI spec, ADRs
│   ├── adr/            # Architecture Decision Records (0001–0005)
│   └── openapi.json    # OpenAPI 3.0.3 machine-readable specification
└── scripts/            # Automated test suites, database backup utilities, verify tools
```

---

## 2. Prerequisites & Local Environment

Ensure you have the following installed locally:
- **Node.js**: `v20.x LTS` or higher (`node -v`)
- **Package Manager**: `npm v10.x` or higher (`npm -v`)
- **Database Engine**: **PostgreSQL 16** running locally on port `5432`
- **Git**: `2.40+`

---

## 3. 5-Minute Quickstart

### Step 1: Install Dependencies
From the monorepo root:
```bash
npm install
```

### Step 2: Initialize PostgreSQL Database
Ensure your local PostgreSQL daemon is running:
```bash
# Create database
psql -U postgres -c "CREATE DATABASE arsp_crm;"

# Execute idempotent schema initialization
psql -U postgres -d arsp_crm -f database/init.sql
```

### Step 3: Configure Environment
Copy the validated environment template:
```bash
cp .env.example .env
```
Ensure `.env` contains:
```ini
NODE_ENV="development"
PORT="5000"
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/arsp_crm"
JWT_SECRET="arsp-crm-enterprise-super-secure-jwt-secret-key-2026"
ENCRYPTION_SALT="arsp-crm-encryption-salt-2026"
ENABLE_DEMO_AUTH="true"
ALLOWED_ORIGINS="http://localhost:5173,http://localhost:3000,http://localhost:5000"
```

### Step 4: Start Development Servers
```bash
# Start both backend and frontend concurrently with hot-reloading
npm run dev
```
- **Backend API**: `http://localhost:5000`
- **Frontend App**: `http://localhost:5173`
- **Interactive Swagger Docs**: `http://localhost:5000/api/docs`
- **OpenAPI JSON Spec**: `http://localhost:5000/api/docs/openapi.json`

---

## 4. Default Seed Personas & Demo Accounts

The database includes seed accounts representing each tier of the 9-tier RBAC hierarchy (password for all demo accounts is `admin123`):

| Persona / Role | Email | Tenant ID | Access Tier |
| :--- | :--- | :--- | :--- |
| **Platform Admin** | `platform-admin@example.com` | `platform` | Full cross-tenant management & platform config |
| **Organization Admin** | `org-admin@example.com` | `tenant-acme` | Full tenant-wide administration & user provisioning |
| **Regional Admin** | `regional-admin@example.com` | `tenant-acme` | Regional branch visibility & executive reporting |
| **Sales Manager** | `sales-manager@example.com` | `tenant-acme` | Pipeline management, deal approval, quotas |
| **Team Lead** | `team-lead@example.com` | `tenant-acme` | Team-level lead routing and task assignment |
| **Sales Representative**| `sales-rep@example.com` | `tenant-acme` | Individual lead, account, and deal pipeline work |
| **Customer Contact** | `customer@example.com` | `tenant-acme` | Customer 360 portal, support tickets, invoices |

---

## 5. Development Commands & Workflow

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Launch frontend + backend concurrently in development mode |
| `npm run build:all` | Build both backend and frontend production bundles |
| `npm run typecheck` | Run strict TypeScript compiler assertions (`tsc --noEmit`) across both workspaces |
| `npm run test:remediation`| Execute master automated regression test suite |
| `node scripts/backup_database.cjs` | Run automated database snapshot & checksum verification |

---

## 6. Security & Engineering Guardrails

When contributing to ARSP CRM, you must observe these non-negotiable rules:

1. **Mandatory Tenant Scoping**:
   Every database query MUST filter by `tenant_id` or `organization_id` using parameterized queries (`$1, $2`). Never use string concatenation to construct SQL strings.
   ```typescript
   // CORRECT
   await pool.query('SELECT * FROM deals WHERE id = $1 AND tenant_id = $2', [id, tenantId]);

   // PROHIBITED (CWE-89 SQL Injection & IDOR)
   await pool.query(`SELECT * FROM deals WHERE id = '${id}'`);
   ```

2. **PII Masking**:
   Customer sensitive data (phone, email, SSN, bank credentials) must be sanitized before logging or returning to lower-tier roles via `maskPII()`.

3. **Human-In-The-Loop (HITL) for AI Actions**:
   Any AI Copilot capability that performs mutations (changing stages, creating discounts, sending emails) must return a Proposed Action Record requiring explicit human user approval.

4. **Zero-Regression Rule**:
   Before opening a pull request, run `npm run typecheck` and `npm run test:remediation`. All tests must pass with 0 errors.
