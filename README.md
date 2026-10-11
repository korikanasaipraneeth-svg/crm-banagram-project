# ARSP CRM — Enterprise Application Platform

**ARSP CRM** is an AI-native, multi-tenant Customer Relationship Management platform engineered for extreme data isolation, high performance, and rapid developer iteration.

Built on a modern TypeScript full-stack monorepo, ARSP CRM enforces strict enterprise security boundaries using PostgreSQL Row-Level Security (RLS), comprehensive JWT authentication, and rigorous Zod schema validation.

---

## 🚀 Key Features

*   **True Multi-Tenancy:** Hardened tenant isolation via PostgreSQL Row-Level Security (RLS). Cross-tenant data leakage is cryptographically and architecturally blocked at the database engine level.
*   **Fail-Closed Security:** Strict RBAC (Role-Based Access Control) and BOLA (Broken Object Level Authorization) resource ownership enforced on every database transaction.
*   **Real-Time Subsystem:** Tenant-isolated Server-Sent Events (SSE) provide instant dashboard updates, notifications, and activity tracking without WebSocket overhead.
*   **Input Validation:** 100% of mutating API requests are sanitized and validated against rigid `Zod` schemas to prevent Mass Assignment and injection payloads.
*   **Rate Limited Pipelines:** Segregated, multi-tier rate limiting protecting Authentication, AI Assistant, and General API routes from abuse.

---

## 🏗️ Monorepo Architecture

This project is structured as a strict NPM Workspace monorepo, cleanly separating presentation, application, and infrastructure layers:

```text
ARSP-CRM/
├── frontend/             # React 18, Vite, Tailwind CSS, Lucide UI
├── backend/              # Node.js, Express, Zod, PostgreSQL Repositories
├── database/             # PostgreSQL schemas, init scripts, RLS policies
├── docker/               # Containerization & NGINX Reverse Proxy setups
├── docs/                 # Architectural blueprints & design systems
├── audits/               # Security matrices and compliance reports
├── scripts/              # Utility, patching, and migration scripts
├── docker-compose.yml    # Production container orchestration
└── package.json          # Monorepo Workspace configuration
```

---

## 📚 Comprehensive Documentation

1.  [**75 Defect Remediation & Production Hardening Report**](docs/ARSP_75_DEFECT_REMEDIATION_FINAL_REPORT.md) — 100% remediation audit verification matrix across all 75 platform defects.
2.  [**Architecture Blueprint**](docs/ARCHITECTURE.md) — Pin-to-pin data flow, request lifecycle gauntlet, and topology diagrams.
3.  [**Design System**](docs/DESIGN_SYSTEM.md) — Frontend styling conventions, semantic color usage, typography, and accessibility (a11y) rules.
4.  [**Production Guide**](docs/PRODUCTION_DOCUMENTATION.md) — Deployment requirements, environment variable configurations, and backup strategies.

---

## 🛠️ Quick Start (Local Development)

### Prerequisites
*   Node.js (v18+)
*   PostgreSQL (v15+) or Docker

### 1. Environment Setup
Copy the example environment file and populate it with your local database credentials:
```bash
cp .env.example .env
```

### 2. Install Dependencies
Install all workspace dependencies from the root directory:
```bash
npm install
```

### 3. Start Development Servers
Spin up both the React Frontend (Vite) and the Node Backend (Nodemon) simultaneously using concurrently:
```bash
npm run dev
```
*   **Frontend:** `http://localhost:5173`
*   **Backend API:** `http://localhost:3000`

---

## 🐳 Docker Deployment

To spin up the entire cluster (Frontend NGINX, Backend API, and PostgreSQL Database) in an isolated containerized environment:

```bash
docker-compose -f docker-compose.yml up -d --build
```

---

## 🛡️ Security Auditing

This platform has undergone extensive automated and manual red-team security hardening. Detailed CSV and Markdown audit reports covering IDOR, RLS bypass attempts, Zod coverage, and mass-assignment vulnerabilities are archived in the `/audits` directory for compliance review.
