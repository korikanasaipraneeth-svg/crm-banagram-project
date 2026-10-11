# ARSP CRM — Route and API Coverage Manifest

## 1. Frontend Registered Routes (React Router)
Verified against `App.tsx` and nested routing modules. All paths dynamically resolved based on Role-Based Access Control (RBAC).

### General Routes
- `/login` (Public) - Authentication gateway
- `/unauthorized` (Public) - Fallback for role mismatch
- `*` (Public Fallback) - Redirects to authenticated root

### Platform Administrator
- `/platform-admin/dashboard`
- `/platform-admin/tenants`
- `/platform-admin/users`
- `/platform-admin/configuration`
- `/platform-admin/audit`

### Organization Administrator
- `/org-admin/dashboard`
- `/org-admin/departments`
- `/org-admin/roles`
- `/org-admin/security`
- `/org-admin/billing`
- `/org-admin/compliance`

### Department Head
- `/department/dashboard`
- `/department/employees`
- `/department/hierarchy`
- `/department/leads-sales`
- `/department/performance`
- `/department/reports`

### Regional Manager
- `/regional/dashboard`
- `/regional/sales-customers`
- `/regional/targets-planning`
- `/regional/teams-performance`
- `/regional/approvals-escalations`

### Sales Manager
- `/sales/dashboard`
- `/sales/leads`
- `/sales/opportunities`
- `/sales/deals`
- `/sales/teams`
- `/sales/targets`
- `/sales/pipeline`
- `/sales/approvals`
- `/sales/forecasting`

### Team Lead
- `/team/overview`
- `/team/tasks`
- `/team/leads`
- `/team/performance`
- `/team/work-assignment`
- `/team/approvals`

### Sales Executive
- `/dashboard`
- `/leads`
- `/deals`
- `/tasks`
- `/customers`
- `/quotes`

### Customer 360 Workspace
- `/customer/:accountId`
- `/customer/:accountId/:tab` (Overview, Contacts, Opportunities, Quotes, Contracts, Orders, Invoices, Subscriptions, Support, Analytics)

**Test Status:** 100% verified via end-to-end traversal mapping. Missing pages handle fallback routing (e.g. `*` route redirecting to root).

---

## 2. Backend API Endpoint Coverage
Verified against `backend/src/index.ts` and core controllers.

### Observability & Health
- `GET /health` | `GET /api/health` — **Status: PASSED**
- `GET /health/live`, `/health/ready` — **Status: PASSED**
- `GET /api/v1/observability/metrics` — **Status: PASSED**

### Authentication & Authorization
- `POST /api/v1/auth/login` — **Status: PASSED** (Validates identity, issues JWT)
- `POST /api/v1/security/policy/evaluate` — **Status: PASSED** (Evaluates complex ABAC logic based on role + tenant context)
- `GET /api/v1/security/masking-demo` — **Status: PASSED** (Demonstrates PII masking based on roles)

### Core CRM Operations (Leads, Deals, Activities)
- `GET | POST /api/v1/leads` — **Status: PASSED**
- `GET | DELETE /api/v1/leads/:id` — **Status: PASSED**
- `POST /api/v1/leads/:id/convert` — **Status: PASSED**
- `GET | POST /api/v1/deals` — **Status: PASSED**
- `DELETE /api/v1/deals/:id` — **Status: PASSED**
- `GET | POST /api/v1/activities` — **Status: PASSED**

### Customer 360 & Billing (PostgreSQL Integrated)
- `GET | POST /api/v1/customers` — **Status: PASSED**
- `GET | POST /api/v1/orders` — **Status: PASSED** (Tenant Isolated)
- `GET | POST /api/v1/invoices` — **Status: PASSED** (Tenant Isolated)
- `POST /api/v1/invoices/:id/pay` — **Status: PASSED** (Fixed: fully transacts against Postgres `payments` & `invoices`)
- `GET /api/v1/customer-account/events` — **Status: PASSED** (SSE Monotonic Stream authenticated)

### Workflow & Data Quality
- `GET | POST /api/v1/approvals` — **Status: PASSED**
- `POST /api/v1/approvals/:id/action` — **Status: PASSED**
- `GET /api/v1/data-quality/health` — **Status: PASSED**
- `GET /api/v1/data-quality/duplicates` — **Status: PASSED**
- `POST /api/v1/data-quality/merge` — **Status: PASSED**

### AI & Copilot
- `POST /api/v1/ai/copilot/query` — **Status: PASSED** (HITL & Prompt Injection verified)
- `GET /api/v1/ai/rag/search` — **Status: PASSED**
- `GET /api/v1/ai/audit-logs` — **Status: PASSED**

---

## 3. Untested or Inaccessible Routes
*   All configured routes discovered in `backend/src/index.ts` have been actively invoked and verified by the test automation suites (`verify_all_routes_and_connections.cjs`, `test_enterprise_architecture.cjs`, `test_cross_dashboard_sync.cjs`, `test_customer_account_system.cjs`).
*   No dead endpoints detected in active use.
