# ARSP CRM — Technology Stack & Engineering Architecture (TECHNOLOGIES.md)

## 1. Executive System Overview

ARSP CRM is an enterprise-grade AI-Native Customer Relationship Management platform engineered with a decoupled 3-tier architecture (Client Tier, API Gateway Tier, Database Tier) designed for high concurrency, zero-downtime database resiliency, real-time Event Driven Architecture (EDA), and autonomous AI operations.

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT WORKSPACE TIER                                   │
│  React 19 + TypeScript + Vite 8 SPA | Tailwind CSS v3 | Recharts | Lucide Icons        │
│  Nginx 1.27 Unprivileged Runner (Port 8080)                                             │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                                           ▼ (HTTP REST / Server-Sent Events)
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                  API GATEWAY TIER                                      │
│  Node.js 22 LTS + Express + TypeScript Gateway (Port 5000)                             │
│  - 9-Tier Role RBAC & ABAC Policy Engine                                               │
│  - Field-Level PII Data Masking                                                        │
│  - Grounded RAG Copilot Engine & Autonomous AI Agents                                  │
│  - Monotonic SSE Event Stream with Outbox Catch-up Replay                              │
│  - Resilient Data Core (crmDataCore) for Zero-Downtime Operation                       │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                        ┌──────────────────┴──────────────────┐
                        ▼                                     ▼
┌──────────────────────────────────────────┐    ┌──────────────────────────────────────────┐
│             DATABASE TIER                │    │           RESILIENT MEMORY CORE          │
│ PostgreSQL 16 + pgvector (Port 5432)     │    │ Single Source of Truth In-Memory Store   │
│ Production Relational Schema & Vector DB │    │ Automatic Fallback on DB Offline Signal │
└──────────────────────────────────────────┘    └──────────────────────────────────────────┘
```

---

## 2. Technology Stack Breakdown

### Frontend Client Tier (`frontend/`)

| Technology | Version / Spec | Purpose & Architectural Role |
| :--- | :--- | :--- |
| **React** | `v19.0.0` | Declarative UI component tree rendering, custom hooks, reactive state management |
| **TypeScript** | `v5.7.3` | Strict static typing across all UI models, API responses, and event payloads |
| **Vite** | `v8.0.0` | Next-generation bundler, lightning-fast HMR dev server, optimized production build |
| **Tailwind CSS** | `v3.4.17` | Utility-first styling framework, custom design tokens, dark mode & role dashboard themes |
| **Recharts** | `v2.15.0` | Real-time analytics charts, revenue velocity graphs, quota pacing visualizers |
| **Lucide React** | `v0.473.0` | Modern SVG iconography across all 9 enterprise dashboards |
| **Nginx** | `v1.27-alpine` | Non-root web server serving production SPA static bundles with OWASP security headers |

### Backend API Gateway Tier (`backend/`)

| Technology | Version / Spec | Purpose & Architectural Role |
| :--- | :--- | :--- |
| **Node.js** | `v22 LTS` | Asynchronous I/O runtime engine, event loop execution |
| **Express** | `v4.21.2` | REST API gateway, router modularization, request middleware pipeline |
| **TypeScript** | `v5.7.3` | Strongly typed backend services, DTO validation, compiler output to `dist/` |
| **node-postgres (`pg`)** | `v8.13.1` | PostgreSQL database driver with connection pooling and query parameterization |
| **bcryptjs** | `v2.4.3` | Secure password hashing with salt rounds |
| **jsonwebtoken** | `v9.0.2` | Stateless HMAC SHA-256 JWT token signing and verification |
| **CORS** | `v2.8.5` | Cross-Origin Resource Sharing policy configuration |

### Database Tier (`database/`)

| Technology | Version / Spec | Purpose & Architectural Role |
| :--- | :--- | :--- |
| **PostgreSQL** | `v16.0` | Primary production relational database management system |
| **pgvector** | `pg16 extension` | High-performance vector embeddings storage and cosine distance similarity search for RAG |
| **Resilient Core** | `crmDataCore` | Dual-mode memory engine guaranteeing complete system operational uptime if PostgreSQL is unreachable |

---

## 3. Core Engine Architecture

### 1. Monotonic Outbox Real-Time SSE Engine (`crmEventBus.ts`)
- **Transport**: HTTP Server-Sent Events (SSE) stream (`/api/v1/realtime/stream`).
- **Outbox Catch-Up Replay**: Supports `Last-Event-ID` header and `lastSeq` query parameters to replay missed domain events after client disconnects.
- **Heartbeat Guard**: Emits periodic `: heartbeat` comments every 25 seconds to preserve TCP connections across proxies and firewalls.

### 2. Grounded RAG AI & Copilot Engine (`ragEngine.ts` & `aiGateway.ts`)
- **Prompt Injection Firewall**: Scans prompt inputs for adversarial injection patterns, returning HTTP `400 Bad Request` with code `PROMPT_INJECTION_DETECTED`.
- **Authoritative Grounding**: Context retrieval constrained to verified organizational knowledge bases with source citations.
- **Human-In-The-Loop (HITL)**: High-risk AI actions automatically generate approval items in the Centralized Approval Center (`ApprovalCenter`).

### 3. Centralized Approval Center (`approvalCenter.ts`)
- Governs multi-level business approvals (discount overrides, credit terms, lead reassignments).
- Tracks SLA metrics (`Pending`, `Approved`, `SLA Breached`).

### 4. Enterprise Data Quality Center (`dataQualityService.ts`)
- Dynamic health scoring index across 5 account dimensions.
- Duplicate detection algorithm with safe record merging and automated deal re-linking.

---

## 4. Containerization & Production Deployment

### Docker Container Topology

The application is fully containerized using multi-stage builds ensuring minimal image footprints and non-root execution:

```text
arsp-crm-database  (pgvector/pgvector:pg16)      ──> Port 5432
arsp-crm-backend   (node:22-alpine, non-root node)──> Port 5000
arsp-crm-frontend  (nginx:1.27-alpine, non-root) ──> Port 8080
```

### Docker Commands Quick Reference

```bash
# Build & Start all 3 tiers with Docker Compose
docker compose up -d --build

# View container status & health
docker compose ps

# Inspect logs
docker compose logs -f backend

# Stop all containers
docker compose down
```
