# TENANTHRX CRM — ENTIRE APPLICATION COMPLETE END-TO-END FLOW

**Generated:** 2026-12-09  
**Format:** Downloadable Markdown Document (`ENTIRE_APPLICATION_COMPLETE_FLOW.md`)

---

## 1. High-Level System Architecture

```
Browser (React 19 + Vite 8 + Tailwind CSS)
  │
  ├── Public Pages (/, /about, /careers, /privacy, /support-desk, /login)
  │
  └── Authenticated App Shell (/app/*)
        ├── TopNavbar (Global Search, LiveUpdateBadge, Org/Role Scope, Notifications, Theme)
        ├── RoleSidebar (Role-scoped navigation)
        └── RoleGuardLayout (RBAC route protection)
              ├── /app/dashboard -> DashboardDispatcher (routes by user.role)
              ├── Shared CRM Modules (/app/leads, /app/customers, /app/pipeline, /app/products, /app/inventory, /app/calendar, /app/documents, ...)
              └── Role Dashboards (/app/platform/*, /app/org/*, /app/department/*, /app/regional/*, /app/sales/*, /app/team/*, /app/executive/*, /app/customer-portal/*)
                    │
                    ▼  HTTPS / REST (/api/v1/*) + SSE
Backend API Gateway (Node.js 22 + Express 4 + TypeScript)
  ├── Security Middleware: Helmet, CORS, Rate Limiters, requestId, idempotency
  ├── Auth & Tenant Middleware: authenticateToken -> requireTenantIsolation -> requireRoles
  ├── Domain Routers: auth, platform, orgadmin, department, regional, sales, team, executive, customer, activities, chatter, search, webhooks
  └── Event Bus: teamEventEmitter / SSE real-time push
                    │
                    ▼  Parameterized SQL (pg)
PostgreSQL 16 + pgvector + Row Level Security (RLS)
```

---

## 2. Authentication & Session Flow
1. User visits `/login` and submits credentials (or OTP/2FA if enabled).
2. `POST /api/v1/auth/login` verifies credentials against PostgreSQL, checks account status, and issues a signed JWT containing `id`, `role`, and `tenantId`.
3. Frontend stores the session token and user context (`AuthContext`), then redirects to `/app/dashboard` (which `DashboardDispatcher` resolves to the user's role-specific dashboard) or `/app/apps` (`AppsLauncherPage`).
4. Every subsequent API request includes `Authorization: Bearer <token>` and `x-tenant-id`.

---

## 3. Request Lifecycle (Frontend → Backend → Database → UI)
1. **Frontend Action:** User interacts with a page (e.g., creates a lead, adjusts inventory `+10`, reassigns a prospect, exports CSV/PDF, views a document).
2. **API Call:** Frontend service (`teamApi`, `authApi`, `fetch`) sends a request to `/api/v1/...`.
3. **Backend Middleware:**
   - `requestIdMiddleware` & `ObservabilityService.telemetryMiddleware` tag and time the request.
   - Rate limiter (`auth`, `ai`, or `general_api`) enforces request quotas.
   - `authenticateToken` verifies the JWT.
   - `requireTenantIsolation` binds `tenantId` from the verified token.
   - `requireRoles(...)` enforces RBAC/PBAC for the endpoint.
4. **Database Execution:** Backend executes parameterized SQL via `pg` against PostgreSQL 16 with RLS enforcing `tenant_id` isolation.
5. **Real-Time Broadcast:** On mutation success, `teamEventEmitter` / SSE notifies subscribed clients (`LiveUpdateBadge` / `useCrmSync`).
6. **UI Update:** Frontend updates state from the verified backend response and displays toast/banner feedback.

---

## 4. End-to-End Business Workflows
- **Lead-to-Cash Flow:** `Lead Created` (`/app/leads`) → `AI Score & Qualification` (`LeadScoreModal`) → `Convert to Account & Opportunity` → `Pipeline Stage Movement` (`/app/pipeline`) → `Quotation` (`/app/quotations`) → `Order & Billing` (`/app/orders`, `/app/org/finance`).
- **Team Operations Flow:** `Team Lead` creates tasks (`/app/team/tasks`), reassigns leads (`/app/team/leads`), or escalates deals (`/app/team/overview`) → `Sales Manager` reviews escalations (`/app/sales/*`) → `Department Head` & `Org Admin` monitor rollups.
- **Document & Inventory Flow:** `Documents` (`/app/documents`) stores/retrieves tenant-scoped files (with base64 PDF decoding & MIME checks); `Inventory` (`/app/inventory`) adjusts stock levels with role-scoped `INVENTORY_STOCK_ROLES` protection.

---

## 5. Deployment & Infrastructure Flow
- **Docker Compose (`docker-compose.yml`):**
  - `database`: `pgvector/pgvector:pg16` with `database/init.sql`
  - `backend`: Multi-stage non-root `node:22-alpine` (`backend/Dockerfile`, port `5000`, `/health/live`)
  - `frontend`: Multi-stage non-root `nginxinc/nginx-unprivileged:1.27-alpine-slim` (`frontend/Dockerfile`, port `8080`, `/healthz`)
