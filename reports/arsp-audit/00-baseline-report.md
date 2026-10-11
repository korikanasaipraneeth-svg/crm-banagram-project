# ARSP CRM — Baseline System & Environment Audit Report
**Document ID**: `reports/arsp-audit/00-baseline-report.md`  
**Date**: October 11, 2026  
**Auditor**: Principal Enterprise Reliability & Security Engineer  
**Audit Scope**: Repository Discovery, Environment Baseline, Initial Defect Inventory  

---

## 1. Executive Summary

This baseline report captures the initial discovery, architectural mapping, environment status, and defect baseline for the **ARSP CRM (Advanced Real-Time Sales & Performance Customer Relationship Management)** enterprise platform. 

The application is an enterprise multi-tenant CRM powering 8 distinct user roles across Sales, Operations, Departmental Management, Regional Administration, Executive Leadership, and Customer Portals.

---

## 2. Repository & Workspace Topology

- **Workspace Path**: `c:\Users\korik\OneDrive\Desktop\ARSP-CRM`
- **Active Git Branch**: `remediation-audit`
- **Working Tree State**: Clean working directory with sequential phase progression committed
- **Repository Architecture**: Decoupled Full-Stack Monorepo
  - `frontend/`: React 19 Single Page Application built with Vite 8, Tailwind CSS, Lucide Icons, and React Router 7.
  - `backend/`: Node.js 24 + Express 5 Enterprise API Gateway built with TypeScript 5.8, PostgreSQL client (`pg`), and SSE real-time streaming.
  - `scripts/`: Automated Node.js verification and regression suites (`test_phase*.cjs`, `run_all_remediation_tests.cjs`).

### Framework & Dependency Manifests
| Layer | Core Framework | Key Dependencies & Versions | Runtime Engine |
|:---|:---|:---|:---|
| **Frontend** | React `19.2.0`, Vite `8.3.1` | `react-router-dom` `7.1.3`, `tailwindcss` `3.4.17`, `lucide-react` `1.16.0`, `recharts` `3.0.0` | Browser (Modern ES2022) |
| **Backend** | Express `5.0.1`, TypeScript `5.8.2` | `pg` `8.13.1`, `jsonwebtoken` `9.0.2`, `bcryptjs` `3.0.2`, `helmet` `8.0.0`, `cors` `2.8.5` | Node.js `v24.15.0` |
| **Database** | PostgreSQL | PostgreSQL 16 (Local instance: `localhost:5432/arsp_crm`) | Relational DB Engine |

---

## 3. Environment & Service Connectivity Verification

Before initiating code remediation, connectivity to all infrastructure dependencies was validated:

1. **PostgreSQL Database**:
   - Connection URL: `postgresql://postgres:****@localhost:5432/arsp_crm`
   - Connection Status: **ONLINE & REACHABLE**
   - Verification Query: `SELECT NOW() as current_time;` passed with sub-millisecond response.
   - Schema Drift Constraint: **Zero Schema Alterations** strictly enforced.

2. **Backend API Daemon**:
   - Port: `5000` (`http://localhost:5000`)
   - Health Probes: `/health`, `/health/live`, `/health/ready` verified.

3. **Frontend SPA Server**:
   - Port: `3000` (`http://localhost:3000`)
   - Reverse Proxy: Configured in `vite.config.ts` forwarding `/api/*` to `http://127.0.0.1:5000`.

---

## 4. Initial Defect Register Baseline (33 Issues Identified)

A comprehensive repository scan discovered **33 distinct audit defects** spanning 8 enterprise risk categories:

| Category | Defect IDs | Primary Impact |
|:---|:---|:---|
| **Authentication & RBAC** | ISS-01, ISS-02 | Mock tokens in production, loose role escalation |
| **Multi-Tenancy & Data Scoping** | ISS-03, ISS-04 | Cross-tenant data leaks, unpartitioned SSE events |
| **Data Resilience & Persistence** | ISS-05, ISS-06 | Hardcoded mock fallbacks masking database failures |
| **Routing & Dashboard Sync** | ISS-07, ISS-08 | 404 on direct page reload, desynchronized metrics |
| **Documents & Alerts Outbox** | ISS-09, ISS-10 | Broken download endpoints, unpersisted notifications |
| **Error Handling & Idempotency** | ISS-11, ISS-12, ISS-13 | Non-standard error bodies, unvalidated forms, double charges |
| **Core CRM Entities (CRUD)** | ISS-14, ISS-15, ISS-16, ISS-17, ISS-18, ISS-19 | Leads, accounts, opportunities, tasks & pipeline drift |
| **Reporting & Real-Time Sync** | ISS-20, ISS-21, ISS-22, ISS-23 | CSV timeout crashes, dropped SSE connections, exposed tokens |
| **Search, Pagination & UI/UX** | ISS-24, ISS-25, ISS-26, ISS-27 | SQL injection risk, unbounded queries, unwrapped tables, modal traps |
| **Performance & Redaction** | ISS-28, ISS-29, ISS-30 | 2.7MB monolithic bundle, slow queries, credentials in logs |
| **Governance & Final Quality** | ISS-31, ISS-32, ISS-33 | Documentation drift, missing master runner, unverified deploy |

---

## 5. Baseline Constraints & Non-Negotiable Rules

1. **Strict Preservation of Database Schema**: Zero database migrations or DDL modifications allowed against the PostgreSQL database.
2. **Preservation of Design Aesthetic & Workflows**: Preserve existing UI layouts, colors, responsive classes, role boundaries, and business rules.
3. **Evidence-Based Remediation**: Every defect must be accompanied by a dedicated automated test suite confirming the fix.
