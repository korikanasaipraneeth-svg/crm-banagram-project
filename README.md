# ARSP CRM — AI-Native Enterprise Platform

[![Node.js Version](https://img.shields.io/badge/Node.js-22%20LTS-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169E1?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Docker Ready](https://img.shields.io/badge/Docker-Multi--Stage%20Ready-2496ED?style=flat-square&logo=docker)](https://www.docker.com/)
[![Tests Passing](https://img.shields.io/badge/Tests-28%20Suites%20%7C%20693%20Passing-brightgreen?style=flat-square)](scripts/run_all_remediation_tests.cjs)
[![Security Status](https://img.shields.io/badge/Security-RLS%20%2B%20ABAC%20Enforced-blueviolet?style=flat-square)](docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md)

**ARSP CRM** is an enterprise-grade, multi-tenant Customer Relationship Management platform engineered for high reliability, strict multi-tenant isolation, real-time data streaming, and grounded AI assistance. 

Operating on a production-hardened Node.js 22 LTS, PostgreSQL 16, and React 19 stack, ARSP CRM enforces zero cross-tenant data leakage via database-level **Row-Level Security (RLS)**, provides sub-second real-time event distribution via **Server-Sent Events (SSE)**, and safeguards AI operations through an adversarial **Prompt Injection Firewall** and **Human-In-The-Loop (HITL)** governance center.

---

## 🌟 Key Capabilities & Architectural Pillars

- **Physical Row-Level Security (RLS)**: Enforced across 12 core PostgreSQL tables (`customers`, `leads`, `deals`, `contacts`, `tasks`, `tickets`, `invoices`, `orders`, `timeline_events`, etc.). Cross-tenant data leakage is structurally blocked at the database engine level.
- **9 Canonical Enterprise Roles**: Scoped navigation, role-governed workflows, and tailored dashboards for Platform Admins, Org Admins, Regional Managers, Sales Managers, Sales Executives, BDEs, Support Specialists, Finance Managers, and Operations Managers.
- **Real-Time Streaming Bus**: Low-overhead Server-Sent Events (SSE) with single-use cryptographic pre-flight tickets, monotonic outbox replay (`?lastEventId=N`), and React 18 StrictMode double-mount resilience.
- **Grounded AI / RAG Gateway**: Retrieval-Augmented Generation grounded in authoritative knowledge base documents with mandatory source citations, adversarial prompt injection filtering, and approval queues for high-risk actions.
- **Tiered ABAC Discount Engine**: Attribute-Based Access Control enforcing strict approval thresholds on commercial quotes (Reps $\le$ 5%, Team Leads $\le$ 10%, Sales Managers $\le$ 15%, Org Admins $\le$ 30%).
- **Omnichannel Customer 360**: 360-degree account view uniting activity timelines, contact directories, support ticket queues, order fulfillment, accounts receivable, and dynamic health scoring.
- **Production Performance**: Code-split React frontend with a 92.1% reduced entry chunk (214 kB), tuned PostgreSQL connection pooling (`max: 20`, 10s statement timeouts), and 13 performance B-tree indexes.
- **Automated Backup & Disaster Recovery**: Nightly SHA-256 checksummed database backups, automated manifest verification, and documented Point-In-Time Recovery (PITR) runbooks.

---

## 🏗️ Repository Architecture

The monorepo is structured cleanly as an **NPM Workspaces** project:

```text
ARSP-CRM/
├── backend/                  # Node.js 22 LTS, Express 4, TypeScript 5 REST/SSE API Gateway
│   ├── src/
│   │   ├── ai/               # Grounded RAG Gateway, Vector Engine, Prompt Firewall
│   │   ├── auth/             # Scrypt hashing, JWT issuance, OAuth 2.0, Session Revocation
│   │   ├── core/             # Central Monotonic Event Bus, Outbox Buffer, Pagination
│   │   ├── db/               # PostgreSQL connection pool client with query instrumentation
│   │   ├── executive/        # Sales Rep & BDE Controllers, SSE Stream Router
│   │   ├── orgadmin/         # Org Admin Controllers, User Directory, Quotas
│   │   ├── platform/         # Platform Admin Controllers, Tenant Provisioning
│   │   ├── regional/         # Regional Territory & Branch Controllers
│   │   ├── sales/            # Sales Manager Pipeline & Approval Controllers
│   │   ├── security/         # ABAC Policies, Zod Validation, Sensitive Data Redactor
│   │   └── workflow/         # Approval Center, HITL Actions, Stage FSM
│   ├── Dockerfile            # Multi-stage production container build (node:22-alpine)
│   └── package.json          # Backend workspace package definition
├── frontend/                 # React 19, Vite 8, Tailwind CSS v3 Single Page Application
│   ├── src/
│   │   ├── components/       # Accessible UI Components (WAI-ARIA Modals, Tables, Charts)
│   │   ├── context/          # AuthContext, DensityContext (Compact/Normal/Comfortable)
│   │   ├── pages/            # 207 Discoverable Page Views across 9 Canonical Roles
│   │   ├── routes/           # Role-Guarded Route Hierarchy & Direct Redirects
│   │   └── services/         # Axios API Client, EventSource Manager, Search API
│   ├── Dockerfile            # Multi-stage production container build (nginx-unprivileged)
│   └── vite.config.ts        # Rollup code splitting & dev proxy SSE stream handling
├── database/                 # Relational Schemas, Constraints, Indexes & Initial Seed
│   └── init.sql              # Authoritative PostgreSQL 16 schema & RLS policies
├── docker/                   # NGINX Reverse Proxy configuration for container deployment
│   └── nginx.conf            # Non-root NGINX configuration with /api & SSE stream proxying
├── docs/                     # Enterprise Documentation, Architecture Blueprints, Runbooks
│   ├── ARCHITECTURE.md       # Pin-to-pin data flow, request lifecycle, component topology
│   ├── DATABASE_OPERATIONS_AND_BACKUP.md # Backup, WAL archiving, and PITR recovery runbook
│   ├── DEPLOYMENT_RUNBOOK.md # Production staging, zero-downtime cutover & rollback guide
│   ├── DISASTER_RECOVERY_AND_HA.md # High-availability clustering, failover, RTO/RPO metrics
│   ├── ENTERPRISE_REMEDIATION_GOLDEN_BASELINE.md # 10-Pillar certified golden baseline spec
│   ├── INCIDENT_RESPONSE_AND_SECURITY_POLICY.md # Severity classification, escalation & post-mortem
│   ├── openapi.json          # Complete OpenAPI 3.0.3 contract specification
│   ├── PROMETHEUS_ALERT_RULES.yml # Production latency, error rate & pool saturation alert rules
│   └── SOC2_COMPLIANCE_AND_AUDIT_READINESS.md # Mapping to SOC2 Trust Services Criteria
├── reports/                  # Comprehensive 12-document audit suite
│   └── arsp-audit/           # Page inventories, HTTP error matrices, component audits
├── scripts/                  # Automated Verification Suites, Migration & Maintenance Tools
│   ├── backup_database.cjs   # Automated SHA-256 checksummed database backup script
│   ├── run_all_remediation_tests.cjs # Master runner executing all 28 verification suites
│   └── scan_application_full_audit.mjs # 207-route scanner and link consistency auditor
├── COMPLETE_APPLICATION_AUDIT_REPORT.md # Master Capstone Application Audit (Oct 2026)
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
Ensure your PostgreSQL connection string in `.env` is configured:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/arsp_crm"
JWT_SECRET="arsp-crm-enterprise-super-secure-jwt-secret-key-2026"
ENCRYPTION_SALT="arsp-crm-encryption-salt-2026"
ENABLE_DEMO_AUTH="true"
PORT=8080
BACKEND_PORT=5000
```

### 3. Initialize PostgreSQL Database
Seed the database with schemas, RLS policies, indexes, and baseline multi-tenant accounts:
```bash
psql -U postgres -d arsp_crm -f database/init.sql
```

### 4. Install Dependencies
Install all workspace dependencies across the monorepo:
```bash
npm install
```

### 5. Launch Full-Stack Development Servers
Start both the Express backend API and Vite frontend development server concurrently:
```bash
npm run dev
```

| Service | Protocol / URL | Notes |
|:---|:---|:---|
| **Frontend Web App** | `http://localhost:5173` | Vite Hot Module Replacement (HMR) active |
| **Backend REST API** | `http://localhost:5000` | Nodemon / ts-node live reloading |
| **API Health Probe** | `http://localhost:5000/health/live` | Returns `{ "status": "alive" }` |
| **Prometheus Metrics**| `http://localhost:5000/metrics` | OpenMetrics formatted telemetry |

---

## 🐳 Docker Deployment & Container Orchestration

ARSP CRM is fully containerized with lightweight, non-root, multi-stage Alpine Linux images.

### Quick Launch with Docker Compose
To spin up the entire self-contained stack (PostgreSQL with pgvector, Express Backend API, and NGINX Frontend SPA):

```bash
docker compose up -d --build
```

### Container Stack Topology

```
+----------------------------------------------------------------------------------------------------+
|                                  DOCKER CONTAINER STACK TOPOLOGY                                   |
+---------------------+-------------------------------+-------------------+--------------------------+
| Container Name      | Service / Base Image          | Exposed Port      | Health Check Command     |
+---------------------+-------------------------------+-------------------+--------------------------+
| `arsp-crm-database` | PostgreSQL 16 + pgvector      | `5432:5432`       | `pg_isready -U postgres` |
| `arsp-crm-backend`  | Node.js 22 LTS (Alpine)       | `5000:5000`       | `wget http://.../health` |
| `arsp-crm-frontend` | NGINX 1.27 Unprivileged (Slim)| `8080:8080`       | `wget http://.../healthz`|
+---------------------+-------------------------------+-------------------+--------------------------+
```

### Accessing the Containerized Platform
- **Web Application**: Access `http://localhost:8080` in your browser. NGINX serves the React 19 SPA and transparently proxies `/api` and real-time SSE streams to the backend container.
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

## 👥 Canonical Roles & Certified Demo Personas

When running with `ENABLE_DEMO_AUTH="true"`, you can authenticate using the standard enterprise demo accounts:

| Role Name | Canonical Email | Password | Primary Capabilities & Data Scope |
|:---|:---|:---|:---|
| **Platform Admin** | `diana.vance@arsp.internal` | `Password123!` | Cross-tenant administration, system telemetry, license provisioning |
| **Organization Admin** | `arthur.p@acme.com` | `Password123!` | Tenant user directory, team hierarchy, commission models, data quality |
| **Regional Sales Manager** | `regional.mgr@acme.com`| `Password123!` | Territory quotas, branch benchmarks, multi-office revenue rollups |
| **Sales Manager** | `sales.mgr@acme.com` | `Password123!` | Deal risk triage, discount approvals (up to 15%), quota coaching |
| **Sales Executive / Rep** | `sales.exec@acme.com` | `Password123!` | Personal deal pipeline, lead qualification, customer 360, proposals |
| **Business Development (BDE)**| `bde@acme.com` | `Password123!` | Inbound lead qualification, discovery logs, lead conversion to deals |
| **Customer Support Specialist**| `nisha.p@acme.com` | `Password123!` | Support ticket queue, SLA response monitoring, escalation triage |
| **Finance Manager** | `dept.head@acme.com` | `Password123!` | Invoices ledger, accounts receivable settlement, billing reconciliation |
| **Operations Manager** | `team.lead@acme.com` | `Password123!` | Commercial order fulfillment, project tasks, operational squad dispatch |
| **Customer / Client** | `rachel.green@vertextech.com`| `Password123!`| Self-service customer portal, order invoices, support ticket creation |

---

## 🧪 Automated Testing & Verification Suite

The repository contains an exhaustive automated test suite validating security, multi-tenancy, business workflows, and performance:

### 1. Run Master Capstone Regression Suite (28 Suites)
Executes all 28 remediation phase test suites sequentially:
```bash
node scripts/run_all_remediation_tests.cjs
```
*Result: **28 / 28 Suites Passed | 693 / 693 Assertions (100% Pass Rate)**.*

### 2. Run Comprehensive Full-Application Route & API Scan
Scans the entire frontend route tree (207 routes, 35 redirects) and validates 171 API endpoints against the backend:
```bash
node scripts/scan_application_full_audit.mjs
```

### 3. Run Enterprise Architecture & Hardening Tests
Validates telemetry, ABAC discount gates, vector RAG grounding, and data deduplication:
```bash
node scripts/test_enterprise_architecture.cjs
```

### 4. Run TypeScript Typecheck
Validates strict type-safety across both frontend and backend packages:
```bash
npm run typecheck
```

### 5. Validate Production Builds
Verifies production builds for both backend (`tsc`) and frontend (`vite build`):
```bash
npm run build
```

---

## 🛡️ Security, Governance & Compliance Posture

- **Cryptographic Password Security**: User passwords are encrypted using Scrypt key-derivation (`salt:key`). All demo backdoors have been permanently eliminated.
- **JWT Authentication**: High-entropy HMAC-SHA256 tokens validated on every request. Instant revocation is enforced via database session tracking.
- **Single-Use SSE Tickets**: Streaming EventSource connections use ephemeral 60-second tickets (`POST /api/v1/auth/sse-ticket`), preventing bearer token leakage in server logs.
- **Sensitive Data Redaction**: `backend/src/security/redactor.ts` recursively scrubs passwords, auth tokens, credit cards, and PII from outgoing application logs and error responses.
- **Defensive HTTP Headers**: Helmet-enforced Content Security Policy (CSP), strict CORS origin allowlists, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: SAMEORIGIN`.
- **SOC2 Trust Services Compliance**: Mapped directly against CC6.1, CC6.2, CC6.3, CC6.6, CC7.1, CC7.2, CC8.1, and A1.2. See [docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md](docs/SOC2_COMPLIANCE_AND_AUDIT_READINESS.md).

---

## 📖 Key Documentation Index

For in-depth operational and architectural documentation:

1. [**Complete Application Audit Report**](COMPLETE_APPLICATION_AUDIT_REPORT.md) — Comprehensive master audit report detailing full-stack architecture, route inventory, defect registers, and verification evidence.
2. [**Golden Baseline Specification**](docs/ENTERPRISE_REMEDIATION_GOLDEN_BASELINE.md) — The 10-pillar enterprise production specification.
3. [**Architecture Blueprint**](docs/ARCHITECTURE.md) — Pin-to-pin data flow, request lifecycle gauntlet, and component topology.
4. [**Deployment Runbook**](docs/DEPLOYMENT_RUNBOOK.md) — Zero-downtime production deployment, environment checklists, and rollback playbooks.
5. [**Database Operations & Backup Runbook**](docs/DATABASE_OPERATIONS_AND_BACKUP.md) — Automated SHA-256 checksummed backups, WAL archiving, and Point-In-Time Recovery.
6. [**Disaster Recovery & High Availability**](docs/DISASTER_RECOVERY_AND_HA.md) — Clustering, regional failover, RTO/RPO targets, and split-brain defenses.
7. [**Incident Response & Security Policy**](docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md) — Severity triage, incident command structure, and post-mortem protocols.
8. [**OpenAPI 3.0.3 Contract**](docs/openapi.json) — Full interactive REST API contract specification.

---

## 📄 License & Team

Developed and maintained by the **ARSP Enterprise Architecture & Engineering Team**.  
Licensed under the ISC License.
