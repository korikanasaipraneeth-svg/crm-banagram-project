# TENANTHRX CRM — AI-Native Enterprise Platform

[![Node.js Version](https://img.shields.io/badge/Node.js-22%20LTS-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9%20%7C%207.0-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169E1?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Docker Ready](https://img.shields.io/badge/Docker-Multi--Stage%20Ready-2496ED?style=flat-square&logo=docker)](https://www.docker.com/)
[![Security Status](https://img.shields.io/badge/Security-RLS%20%2B%20PBAC%20%2B%202FA-blueviolet?style=flat-square)](docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md)

**TENANTHRX CRM** (formerly ARSP CRM) is an enterprise-grade, multi-tenant Customer Relationship Management platform engineered for strict tenant isolation, real-time event streaming, Email OTP Two-Factor Authentication (2FA), and grounded AI assistance.

Operating on a production-hardened **Node.js 22 LTS**, **PostgreSQL 16 + pgvector**, and **React 19 + Vite 8** stack, TENANTHRX CRM enforces zero cross-tenant data leakage via transaction-scoped **Row-Level Security (RLS)** and **Policy-Based Access Control (PBAC)**, distributes real-time updates via **Server-Sent Events (SSE)** backed by a persistent PostgreSQL outbox, and safeguards AI operations through a grounded RAG gateway.

---

## 🌟 Key Capabilities & Architectural Pillars

- **Transaction-Scoped Row-Level Security (RLS)**: Enforced across core PostgreSQL tables using `withTenantTransaction` (`set_config('app.current_tenant_id', $1, true)`), automatically resetting tenant context on `COMMIT`/`ROLLBACK`.
- **9-Tier Role Normalization & PBAC Engine**: Canonical role normalization (`normalizeRole`) with deny-by-default permissions and `AbacPolicyEngine` (`requirePolicy(resource, action)`) evaluating tenant, ownership, department/region scope, classification clearance, and tiered discount approval limits.
- **Email OTP Two-Factor Authentication (2FA)**: Cryptographic 6-digit OTP login challenges (`email_otp_challenges`) with HMAC-SHA256 hashing, `crypto.timingSafeEqual`, 5-minute TTL, 5-attempt cap, 60-second resend cooldown, DB-backed rate limiting, and pooled Nodemailer SMTP transport (`SmtpEmailProvider.ts`).
- **Real-Time Streaming Bus & Persistent Outbox**: `crmEventBus` bridges 8 role emitters (`executive`, `sales`, `team`, `customer`, `department`, `regional`, `orgadmin`, `platform`) with SSE streams and persists domain events into PostgreSQL `crm_event_outbox`.
- **Workforce & Employee 360°**: Live PostgreSQL-backed workforce directory, attendance tracking (`department_attendance`), department rollups, and real-time SSE synchronization.
- **Grounded AI / RAG Gateway**: Retrieval-Augmented Generation (`aiGateway.ts`, `ragEngine.ts`) grounded in authoritative knowledge base documents with source citations and approval workflows.
- **Omnichannel Customer 360**: Unified account view uniting activity timelines, contact directories, support ticket queues, quotations/proposals, order fulfillment, and accounts receivable.
- **Automated Backup & Disaster Recovery**: SHA-256 checksummed database backups (`scripts/backup_database.cjs`), reversible SQL migrations (`001`–`013`), and documented Point-In-Time Recovery (PITR) runbooks.

---

## 🏗️ Repository Architecture

The monorepo is structured as an **NPM Workspaces** project:

```text
CRM/
├── backend/                  # Node.js 22 LTS, Express 4, TypeScript REST/SSE API Gateway
│   ├── src/
│   │   ├── ai/               # Grounded RAG Gateway, Vector Engine, Prompt Firewall
│   │   ├── auth/             # Scrypt hashing, JWT issuance, Email OTP 2FA, Session Revocation
│   │   ├── core/             # crmEventBus, PostgreSQL Outbox Buffer, Pagination
│   │   ├── db/               # PostgreSQL pool client, withTenantTransaction, Migrator
│   │   ├── executive/        # Sales Rep & BDE Controllers, SSE Stream Router
│   │   ├── orgadmin/         # Org Admin Controllers, Workforce & Department Services
│   │   ├── platform/         # Platform Admin Controllers, Tenant Provisioning
│   │   ├── providers/        # Pooled SMTP Email & SMS Providers
│   │   ├── regional/         # Regional Territory & Branch Controllers
│   │   ├── sales/            # Sales Manager Pipeline & Approval Controllers
│   │   ├── security/         # PBAC/ABAC Policies, Role Normalization, Redactor
│   │   └── workflow/         # Approval Center, HITL Actions, Stage FSM
│   ├── Dockerfile            # Multi-stage production container build (node:22-alpine)
│   └── package.json          # Backend workspace package definition
├── frontend/                 # React 19, Vite 8, Tailwind CSS v3 Single Page Application
│   ├── src/
│   │   ├── components/       # Accessible UI Components, EmailOtpVerification, Modals
│   │   ├── context/          # AuthContext (with 2FA OTP flow), DensityContext
│   │   ├── pages/            # Role-scoped views across all 9 Canonical Roles
│   │   ├── routes/           # Role-Guarded Route Hierarchy & Direct Redirects
│   │   └── services/         # API Clients, EventSource Manager, Search API
│   ├── Dockerfile            # Multi-stage production container build (nginx-unprivileged)
│   └── vite.config.ts        # Rollup code splitting & dev proxy (/api, /health, SSE)
├── database/                 # Relational Schemas, Constraints, Indexes & Migrations
│   ├── init.sql              # Authoritative PostgreSQL 16 schema & RLS policies
│   └── migrations/           # Reversible up/down SQL migrations (001 through 013)
├── docker/                   # NGINX Reverse Proxy configuration for container deployment
│   └── nginx.conf            # Non-root NGINX configuration with /api & SSE stream proxying
├── docs/                     # Enterprise Documentation, Architecture Blueprints, Runbooks
│   ├── ARCHITECTURE.md       # Pin-to-pin data flow, request lifecycle, component topology
│   ├── DATABASE_OPERATIONS_AND_BACKUP.md # Backup, WAL archiving, and PITR recovery runbook
│   ├── DEPLOYMENT_RUNBOOK.md # Production staging, zero-downtime cutover & rollback guide
│   ├── DISASTER_RECOVERY_AND_HA.md # High-availability clustering, failover, RTO/RPO metrics
│   ├── ENTERPRISE_REMEDIATION_GOLDEN_BASELINE.md # 10-pillar certified golden baseline spec
│   ├── INCIDENT_RESPONSE_AND_SECURITY_POLICY.md # Severity classification, escalation & post-mortem
│   ├── openapi.json          # Complete OpenAPI 3.0.3 contract specification
│   ├── PROMETHEUS_ALERT_RULES.yml # Production latency, error rate & pool saturation alert rules
│   └── SOC2_COMPLIANCE_AND_AUDIT_READINESS.md # Mapping to SOC2 Trust Services Criteria
├── scripts/                  # Automated Verification Suites, Migration & Maintenance Tools
│   ├── backup_database.cjs   # Automated SHA-256 checksummed database backup script
│   ├── verify_complete_hardening.cjs # PBAC, role normalization & security hardening suite
│   ├── test_email_2fa_suite.mjs # Email OTP 2FA integration & security test suite
│   ├── run_all_remediation_tests.cjs # Master runner for legacy remediation suites
│   └── scan_application_full_audit.mjs # Full-application route and API consistency auditor
├── docker-compose.yml        # Self-contained container orchestration (DB + API + Web)
└── package.json              # Monorepo root workspace definition
```

---

## ⚡ Quick Start (Local Development)

### 1. Prerequisites
- **Node.js**: `v20.x` or `v22.x LTS`
- **PostgreSQL**: `v16+` (with `pgvector` extension)
- **NPM**: `v10+`

### 2. Configure Environment
Create your `.env` configuration from the provided template:
```bash
cp .env.example .env
```
Ensure your PostgreSQL connection string, security secrets, and optional SMTP credentials (required for Email 2FA delivery) are configured in `.env` / `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/arsp_crm"
JWT_SECRET="replace-with-a-random-32-character-secret-in-production"
ENCRYPTION_SALT="replace-with-a-random-16-character-salt-in-production"
ENABLE_DEMO_AUTH="true"
PORT=8080
BACKEND_PORT=5000

# Optional SMTP settings for Email OTP 2FA delivery
# SMTP_HOST="smtp.mailtrap.io"
# SMTP_PORT=587
# SMTP_SECURE="false"
# SMTP_USER="your-smtp-username"
# SMTP_PASSWORD="your-smtp-password"
# SMTP_FROM_EMAIL="noreply@tenanthrx.io"
# SMTP_FROM_NAME="TENANTHRX CRM"
```
> **Note:** Core database and container identifiers (`arsp_crm`, `arsp-crm-*`, `diana.vance@arsp.internal`) are intentionally retained for backward compatibility with existing schemas, JWT claims, and active sessions.

### 3. Install Dependencies & Initialize Database
Install all workspace dependencies across the monorepo, then initialize the database schema and apply migrations:
```bash
npm install
psql -U postgres -d arsp_crm -f database/init.sql
npm run build:backend
npm run migrate:up --workspace=backend
```

### 4. Launch Full-Stack Development Servers
Start both the compiled Express backend API and Vite frontend development server concurrently:
```bash
npm run dev
```

| Service | Protocol / URL | Notes |
|:---|:---|:---|
| **Frontend Web App** | `http://localhost:3000` | Vite dev server with `/api` & `/health` proxy |
| **Backend REST API** | `http://localhost:5000` | Express 4 API Gateway |
| **API Health Probe** | `http://localhost:5000/health` | Also `/health/live` (`{ "status": "alive" }`) |
| **Prometheus Metrics** | `http://localhost:5000/metrics` | OpenMetrics formatted telemetry |

---

## 🐳 Docker Deployment & Container Orchestration

TENANTHRX CRM is fully containerized with lightweight, non-root, multi-stage Alpine Linux images.

### Build & Launch with Docker Compose
To build fresh images and spin up the entire self-contained stack (PostgreSQL with `pgvector`, Express Backend API, and NGINX Frontend SPA):

```bash
docker compose build
docker compose up -d
```
Or in a single step:
```bash
docker compose up -d --build
```

### Container Stack Topology

```text
+----------------------------------------------------------------------------------------------------+
|                                  DOCKER CONTAINER STACK TOPOLOGY                                   |
+---------------------+-------------------------------+-------------------+--------------------------+
| Container Name      | Service / Base Image          | Exposed Port      | Health Check Command     |
+---------------------+-------------------------------+-------------------+--------------------------+
| `arsp-crm-database` | `pgvector/pgvector:pg16`      | `5432:5432`       | `pg_isready -U postgres` |
| `arsp-crm-backend`  | `node:22-alpine` (non-root)   | `5000:5000`       | `wget http://.../health` |
| `arsp-crm-frontend` | `nginx-unprivileged:1.27`     | `8080:8080`       | `wget http://.../healthz`|
+---------------------+-------------------------------+-------------------+--------------------------+
```

### Accessing & Managing the Containerized Platform
- **Web Application**: Open `http://localhost:8080`. NGINX serves the React 19 SPA and proxies `/api` and real-time SSE streams to `arsp-crm-backend`.
- **Backend API Direct**: `http://localhost:5000`
- **Inspect Service Health**:
  ```bash
  docker compose ps
  ```
- **Stream Unified Logs**:
  ```bash
  docker compose logs -f
  ```
- **Graceful Teardown**:
  ```bash
  docker compose down
  ```

---

## 🧪 Automated Testing & Verification Suite

### 1. TypeScript Typecheck & Production Build
Validate strict type-safety and production builds across both `backend` and `frontend` workspaces:
```bash
npm run typecheck
npm run build
```

### 2. Security, PBAC & Hardening Verification
Validates role normalization, PBAC policy enforcement, vertical/horizontal privilege isolation, and hardened endpoints:
```bash
node scripts/verify_complete_hardening.cjs
```

### 3. Email OTP 2FA Suite
Validates 6-digit OTP generation, HMAC verification, resend cooldown, rate limiting, and session issuance:
```bash
node scripts/test_email_2fa_suite.mjs
```

### 4. Legacy Remediation & Route Audit Scripts
```bash
node scripts/run_all_remediation_tests.cjs
node scripts/scan_application_full_audit.mjs
```

---

## 🛡️ Security, Governance & Compliance Posture

- **Cryptographic Password Security**: User passwords are encrypted using Scrypt key-derivation (`salt:key`).
- **Email OTP 2FA**: Login issues an ephemeral OTP challenge before creating a session or issuing a JWT (`POST /api/v1/auth/otp/verify`, `POST /api/v1/auth/otp/resend`).
- **JWT Authentication**: High-entropy HMAC-SHA256 tokens validated on every request, with database-backed session revocation.
- **Single-Use SSE Tickets**: Streaming EventSource connections use ephemeral 60-second tickets (`POST /api/v1/auth/sse-ticket`), preventing bearer token leakage in server logs.
- **Sensitive Data Redaction**: `backend/src/security/redactor.ts` recursively scrubs passwords, auth tokens, credit cards, and PII from outgoing logs and error responses.
- **Defensive HTTP Headers**: Helmet-enforced Content Security Policy (CSP), strict CORS origin allowlists, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: SAMEORIGIN`.
- **SOC2 Trust Services Compliance**: Mapped against CC6.1, CC6.2, CC6.3, CC6.6, CC7.1, CC7.2, CC8.1, and A1.2. See [docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md](docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md).

---

## 📖 Key Documentation Index

1. [**Application Audit & Verification Report**](TENANTHRX_COMPLETE_APPLICATION_AUDIT_AND_VERIFICATION_REPORT.md) — Latest audit covering PBAC, workforce DB sync, migrations 007–013, SSE outbox, and latency benchmarks.
2. [**Rebranding Audit**](TENANTHRX_COMPLETE_REBRANDING_AUDIT.md) — Complete inventory of the TENANTHRX CRM rebranding and retained technical compatibility identifiers.
3. [**Email 2FA Implementation Report**](ARSP_CRM_EMAIL_2FA_IMPLEMENTATION_REPORT.md) — Architecture, schema, and SMTP configuration for Email OTP 2FA.
4. [**Golden Baseline Specification**](docs/ENTERPRISE_REMEDIATION_GOLDEN_BASELINE.md) — The 10-pillar enterprise production specification.
5. [**Architecture Blueprint**](docs/ARCHITECTURE.md) — Pin-to-pin data flow, request lifecycle, and component topology.
6. [**Deployment Runbook**](docs/DEPLOYMENT_RUNBOOK.md) — Zero-downtime production deployment, environment checklists, and rollback playbooks.
7. [**Database Operations & Backup Runbook**](docs/DATABASE_OPERATIONS_AND_BACKUP.md) — Automated SHA-256 checksummed backups, WAL archiving, and Point-In-Time Recovery.
8. [**Disaster Recovery & High Availability**](docs/DISASTER_RECOVERY_AND_HA.md) — Clustering, regional failover, RTO/RPO targets, and split-brain defenses.
9. [**Incident Response & Security Policy**](docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md) — Severity triage, incident command structure, and post-mortem protocols.
10. [**OpenAPI 3.0.3 Contract**](docs/openapi.json) — Full REST API contract specification.

---

## 🛠️ Recent Stability & Pipeline Fixes

- **Explainable AI Lead Score Modal (`LeadScoreModal.tsx` & `BDEDashboard.tsx`)**: Added null/undefined guards for `aiFactors`, `aiScore`, `aiConfidence`, and `aiScoreRationale` so inspecting leads without pre-computed AI factors renders cleanly without runtime errors.
- **Role-Based Route Access (`App.tsx`)**: Added `Business Development Executive` to the `Intelligence & Performance` (`/app/ai-command-center`, `/app/ai-agents`, `/app/rag-knowledge`, `/app/performance`) and `Finance & Proposals` (`/app/quotations`, `/app/orders`) route guards.
- **Executive Deal Pipeline Sync (`ExecutiveService.ts`)**: Updated `createDeal` to safely persist to PostgreSQL when online, update `memoryExecDeals`, and emit `executiveEventEmitter` updates; made `getPipeline` stage matching case-insensitive.
- **Customer 360° Profile (`ExecutiveCustomersPage.tsx`)**: Added optional chaining and fallback values for `selected360.customer` fields to prevent rendering crashes.

---

## 📄 License & Team

Developed and maintained by the **TENANTHRX Enterprise Architecture Team**.  
Licensed under the ISC License.
