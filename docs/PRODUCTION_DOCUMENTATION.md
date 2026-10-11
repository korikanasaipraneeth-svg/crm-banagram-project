# ARSP CRM — Production Operations & Deployment Guide

This document outlines the architecture, deployment strategies, and operational requirements for running the **ARSP CRM Enterprise Platform** in a production environment.

---

## 1. System Architecture

ARSP CRM operates on a **modern full-stack monorepo** architecture designed for multi-tenancy and strict data isolation.

*   **Frontend Workspace:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons.
*   **Backend Workspace:** Node.js, Express.js, TypeScript, Zod (Schema Validation).
*   **Database:** PostgreSQL 15+ (with Row-Level Security for tenant isolation).
*   **Infrastructure / DevOps:** Docker, Docker Compose, NGINX (Reverse Proxy & TLS termination), HAProxy.

---

## 2. Monorepo Directory Structure

The project has been strictly organized to enforce clean separation of concerns:

```text
/
├── frontend/             # Client-side React application and Vite configuration
├── backend/              # Server-side Express API and Business Logic Repositories
├── database/             # PostgreSQL initialization scripts and RLS schemas
├── docker/               # Container files (Dockerfile, nginx.conf)
├── audits/               # Security and compliance audit matrices
├── scripts/              # Migration, patching, and utility scripts
├── docs/                 # Operational and architectural documentation
├── docker-compose.yml    # Production container orchestration
├── package.json          # Monorepo Workspace configuration
└── .env                  # Environment Variables (DO NOT COMMIT)
```

---

## 3. Environment Variable Configuration (`.env`)

For a production deployment, the following environment variables MUST be provided. Copy `.env.example` to `.env` in the root directory.

### Core Configuration
```env
# Application Core
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://crm.yourcompany.com

# Database Connection (PostgreSQL)
DB_HOST=postgres
DB_PORT=5432
DB_USER=arsp_admin
DB_PASSWORD=SecureProductionPassword123!
DB_NAME=arsp_crm
DATABASE_URL=postgresql://arsp_admin:SecureProductionPassword123!@postgres:5432/arsp_crm

# Security & Authentication
JWT_SECRET=super_secure_random_string_min_64_chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=super_secure_random_refresh_string
```

> **SECURITY WARNING:** Never use `ENABLE_DEMO_AUTH=true` in production. This will bypass password validation and compromise the system.

---

## 4. Production Deployment (Docker Compose)

The easiest and most robust way to deploy the CRM is via Docker Compose, which handles the Node.js API, the Vite React static build, NGINX, and PostgreSQL automatically.

### Step-by-step Deployment:

1.  **Clone and Configure:**
    Ensure your `.env` file is fully populated.
2.  **Build the Containers:**
    ```bash
    docker-compose -f docker-compose.yml build
    ```
3.  **Start the Cluster:**
    ```bash
    docker-compose -f docker-compose.yml up -d
    ```
4.  **Database Initialization:**
    On the first run, PostgreSQL will automatically consume the SQL files located in `database/init.sql` to generate the schemas and apply Row-Level Security (RLS) policies.
5.  **Verify Services:**
    ```bash
    docker ps
    ```
    You should see:
    *   `arsp-frontend-nginx` (Port 80/443)
    *   `arsp-backend-api` (Port 3000)
    *   `arsp-postgres-db` (Port 5432)

---

## 5. Security & Isolation Controls

ARSP CRM implements a rigid multi-layer security matrix. Operations teams must ensure these are not disabled.

### A. Tenant Isolation (Row-Level Security)
Every PostgreSQL table containing business data (Leads, Customers, Tasks, Quotes) is enforced with `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`. 
The backend automatically injects `SET LOCAL app.tenant_id = '...'` during transactions.

### B. Rate Limiting
The backend implements split-tier rate limiting via `express-rate-limit`:
*   **Authentication Limits:** 10 requests / 15 mins (Brute-force protection).
*   **AI/RAG Limits:** 50 requests / 1 hour (Resource protection).
*   **General API Limits:** 200 requests / 1 min (DDoS protection).

### C. Validation Pipeline
Every mutating API (`POST`, `PATCH`, `PUT`) forces the request body through strict **Zod** schema validation to prevent Mass Assignment and NoSQL/SQL Injection payloads.

---

## 6. Local Development Operations

If you need to develop or debug the application locally (without Docker):

1.  **Install Monorepo Dependencies:**
    ```bash
    npm install
    ```
2.  **Start Local Database:**
    Ensure you have a local PostgreSQL instance running and matching the `DATABASE_URL` in your `.env`.
3.  **Run Concurrent Dev Servers (Hot Reload):**
    ```bash
    npm run dev
    ```
    *This command utilizes NPM workspaces to simultaneously boot the Vite React server (frontend) and the Nodemon Express server (backend).*

---

## 7. Backup & Restore Procedures

Because ARSP CRM is highly dependent on its relational data structure, regular Postgres backups are mandatory.

**Automated Daily Backup Script (Cron):**
```bash
docker exec -t arsp-postgres-db pg_dumpall -c -U arsp_admin > dump_$(date +%Y-%m-%d_%H_%M_%S).sql
```

**Restoring from a Backup:**
```bash
cat dump_file.sql | docker exec -i arsp-postgres-db psql -U arsp_admin
```

---

## 8. Continuous Integration / Delivery (CI/CD)

When pushing updates to production:
1.  Navigate to the server environment.
2.  Pull the latest repository updates.
3.  Rebuild the workspace assets:
    ```bash
    npm run build:all
    ```
4.  Restart the application seamlessly using a process manager like PM2 (if running bare-metal) or Docker rolling updates:
    ```bash
    docker-compose up -d --build
    ```
