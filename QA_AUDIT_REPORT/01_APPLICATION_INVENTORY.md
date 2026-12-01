# 01 — Complete Application Inventory

## 1. High-Level Architecture
- **Monorepo Structure:** NPM Workspaces (`frontend`, `backend`) defined in `package.json`.
- **Frontend Tier (`frontend/`):** React 19.3, Vite 8.3.1, TypeScript, Tailwind CSS v3.4, `react-router-dom` v7.18.4, `recharts`, `lucide-react`.
  - **142** `.tsx` page files across 12 directories (`auth`, `customer`, `dashboards`, `department`, `executive`, `modules`, `orgadmin`, `platform`, `public`, `regional`, `sales`, `team`).
  - **329** `<Route path="...">` declarations (**255** unique route paths) in `frontend/src/App.tsx`.
- **Backend Tier (`backend/`):** Node.js 24.21.0, Express 4.21.2, TypeScript 5.9.3, `pg` 8.13.3, `zod` 4.6.5, `helmet` 8.3.0, `express-rate-limit` 8.7.0, `cors` 2.8.5.
  - **14** mounted router modules in `backend/src/index.ts` plus inline routes (`leads`, `deals`, `products`, `orders`, `invoices`, `tickets`, `health`, `metrics`, `observability`, `docs`, `core/sync-status`, `ai`).
  - **86+** primary route handler definitions extracted via static scan (`QA_AUDIT_REPORT/evidence/backend_endpoints.json`), many mounted under multiple versioned/unversioned aliases (`/api/v1/*` and `/api/*`).
- **Database Tier (`database/init.sql`):** PostgreSQL 18.6 (WSL) with `36` base tables, `54` indexes, `12` RLS-enabled tables (`12` policies), and `plpgsql` + `uuid-ossp` extensions (`pgvector` skipped).
- **Container & Proxy Config:** `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `docker/nginx.conf`, `nginx/`, `haproxy/`.

---

## 2. Discovered Frontend Modules & Route Groups

| Module / Role Scope | Page Directory | Representative Routes | Audit Status |
|---|---|---|---|
| Public & Auth | `public/`, `auth/` | `/`, `/login`, `/signup`, `/about`, `/careers`, `/privacy`, `/support-desk`, `/app/profile` | **Tested** (Landing & Login in Playwright; API auth tested) |
| Core CRM Modules | `modules/` | `/app/dashboard`, `/app/leads`, `/app/customers`, `/app/customers/:id`, `/app/pipeline`, `/app/products`, `/app/quotations`, `/app/orders`, `/app/communications`, `/app/support`, `/app/documents`, `/app/workflows`, `/app/audit-logs`, `/app/performance` | **Partially Tested** (Dashboard, Leads, Pipeline in browser; Leads CRUD via API) |
| AI & RAG Center | `modules/` | `/app/ai-command-center`, `/app/ai-agents`, `/app/rag-knowledge` | **Discovered** (Not exercised end-to-end; `pgvector` absent) |
| Platform Admin | `platform/`, `dashboards/` | `/app/platform/*` (Functionality, Creator, Tickets, Permissions, Backend Connection, AI Connection, RealTime Monitoring, Health, Reports) | **Partially Tested** (Dashboard in browser; `/api/v1/platform-admin/tenants` returned `404`) |
| Organization Admin | `orgadmin/`, `dashboards/` | `/app/org/*` (Workforce, Roles/Permissions, Customer Dashboard, Leads/Sales, Tasks/Workflow, Products, Orders, Finance, Commission, Tickets, Reports, Realtime, Documents) | **Partially Tested** (`/api/v1/organization-admin/users` & `reports` verified `200`) |
| Department Head | `department/` | `/app/department/*` (15 module views: Employees, Hierarchy, Attendance, Assignments, Tasks, Leads/Sales, Customers, Orders/Products, Performance, Support, Reports, Finance, Documents, Audit) | **Discovered** (Login & API suite verified; UI not individually walked) |
| Regional Manager | `regional/` | `/app/regional/*` (15 module views: Sales/Customers, Intelligence, Branches/Territories, Targets, Teams, Workforce, Tickets, Approvals, Operations, Reports, AI Insights, Notifications, Audit, Admin) | **Discovered** (Login verified; UI not individually walked) |
| Sales Manager | `sales/` | `/app/sales/*` (20 module views: Leads, Opportunities, Deals, Customers, Teams, Targets, Pipeline, Performance, Approvals, Quotations, Followups, Reports, Forecasting, Escalations, Notifications, AI Insights, Permissions, Activities, Audit) | **Partially Tested** (Phase 8 pipeline API tests ran; UI not walked) |
| Team Lead | `team/` | `/app/team/*` (15 module views) | **Discovered** (Login verified; UI not individually walked) |
| Sales Exec & BDE | `executive/` | `/app/executive/*` | **Partially Tested** (API CRUD & RBAC tested) |
| Customer / Client | `customer/` | `/app/customer/*` | **Partially Tested** (Login & RBAC `403` isolation tested) |

---

## 3. Discovered Backend API Mounts (`backend/src/index.ts`)

- `/health`, `/health/live`, `/health/ready`
- `/metrics`, `/api/v1/observability/metrics`, `/api/v1/observability/alerts`, `/api/v1/observability/cache`
- `/api/docs`, `/api/docs/openapi.json`
- `/api/v1/auth` (`/api/auth`)
- `/api/v1/webhooks/omnichannel`
- `/api/v1/platform-admin` (`/api/platform-admin`, `/api/v1/platform`, `/api/platform`)
- `/api/v1/organization-admin` (`/api/organization-admin`, `/api/v1/orgadmin`, `/api/orgadmin`, `/api/v1/org`, `/api/org`)
- `/api/v1/department`, `/api/v1/regional`, `/api/v1/sales`, `/api/v1/team`, `/api/v1/executive`
- `/api/v1/dynamic`, `/api/v1/customer`, `/api/v1/customer-account`, `/api/v1/customers`, `/api/v1/search`

Full machine-readable inventory saved at `QA_AUDIT_REPORT/evidence/discovery_inventory.json` and `QA_AUDIT_REPORT/evidence/backend_endpoints.json`.
