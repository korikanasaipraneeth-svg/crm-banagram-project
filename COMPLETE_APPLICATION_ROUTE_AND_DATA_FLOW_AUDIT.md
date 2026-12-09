# TENANTHRX CRM — COMPLETE APPLICATION ROUTE & DATA FLOW AUDIT

**Generated:** 2026-12-09  
**Format:** Downloadable Markdown Audit Report (`COMPLETE_APPLICATION_ROUTE_AND_DATA_FLOW_AUDIT.md`)

---

## 1. Frontend Route & RBAC Audit (`frontend/src/App.tsx`)

### 1.1 Public Routes
| Route | Component | Access |
|---|---|---|
| `/` | `LandingPage` | Public |
| `/about` | `AboutPage` | Public |
| `/careers` | `CareersPage` | Public |
| `/privacy` | `PrivacyPage` | Public |
| `/support-desk` | `SupportDeskPage` | Public |
| `/login` | `LoginPage` | Public |

### 1.2 Authenticated Shell (`/app/*`)
| Route | Component | Allowed Roles (`RoleGuardLayout`) |
|---|---|---|
| `/app/apps` | `AppsLauncherPage` | All authenticated roles |
| `/app/dashboard` | `DashboardDispatcher` | All authenticated roles (dispatches to role-specific dashboard) |
| `/app/profile` | `ProfilePage` | All authenticated roles |
| `/app/unauthorized` | `AccessRestricted` | All authenticated roles |
| `/app/leads` | `LeadsPage` | Platform Admin, Org Admin, Dept Head, Regional Mgr, Sales Mgr, Team Lead, Sales Exec, BDE |
| `/app/customers`, `/app/customers/:accountId/:tab?`, `/app/customer-360/*`, `/app/pipeline`, `/app/products`, `/app/support`, `/app/projects`, `/app/calendar`, `/app/inventory`, `/app/purchase`, `/app/timesheets`, `/app/time-off`, `/app/todo`, `/app/whatsapp`, `/app/email-marketing`, `/app/subscriptions`, `/app/ecommerce`, `/app/doc-signs`, `/app/analytics`, `/app/planning`, `/app/documents`, `/app/communications` | Shared CRM Module Pages | Platform Admin, Org Admin, Dept Head, Regional Mgr, Sales Mgr, Team Lead, Sales Exec, BDE |
| `/app/employees` | `EmployeesPage` | Platform Admin, Org Admin, Dept Head, Regional Mgr, Sales Mgr, Team Lead |
| `/app/quotations`, `/app/orders` | `QuotationsProposalsPage`, `OrdersBillingPage` | Platform Admin, Org Admin, Dept Head, Sales Mgr, Sales Exec, BDE |
| `/app/ai-command-center`, `/app/ai-agents`, `/app/rag-knowledge`, `/app/performance` | AI & Performance Pages | Platform Admin, Org Admin, Dept Head, Regional Mgr, Sales Mgr, Team Lead, Sales Exec, BDE |
| `/app/workflows` | `WorkflowsPage` | Platform Admin, Org Admin, Dept Head, Sales Mgr |
| `/app/audit-logs` | `AuditLogsPage` | Platform Admin, Org Admin, Dept Head |

### 1.3 Role-Specific Dashboard Routes
- **Platform Admin (`/app/platform/*`, `/app/platform-admin/*`, `/app/organizations`):** `PlatformAdmin` only.
- **Organization Admin (`/app/org/*`, `/app/crm-configuration`):** `Platform Admin`, `Organization Admin`.
- **Department Head (`/app/department/*`):** `Platform Admin`, `Organization Admin`, `Department Head`.
- **Regional Manager (`/app/regional/*`):** `Platform Admin`, `Organization Admin`, `Department Head`, `Regional Manager`.
- **Sales Manager (`/app/sales/*`):** `Platform Admin`, `Organization Admin`, `Department Head`, `Regional Manager`, `Sales Manager`.
- **Team Lead (`/app/team/*`):** `Platform Admin`, `Organization Admin`, `Department Head`, `Regional Manager`, `Sales Manager`, `Team Lead`, `Team Manager`.
- **Sales Executive / BDE (`/app/executive/*`):** `Platform Admin`, `Organization Admin`, `Department Head`, `Regional Manager`, `Sales Manager`, `Team Lead`, `Sales Executive`, `Business Development Executive`.
- **Customer Portal (`/app/customer-portal/*`):** `Customer` / `Customer / Client`.

---

## 2. Backend API Mounts & Middleware (`backend/src/index.ts`)

### 2.1 Security & Rate-Limiting Pipeline
1. `requestIdMiddleware` + `ObservabilityService.telemetryMiddleware` + `idempotencyMiddleware`
2. Tiered Rate Limiters:
   - `/api/v1/auth`: 100 req / 15 min (prod)
   - `/api/v1/ai`: 100 req / 1 min (prod)
   - `/api`: 300 req / 1 min (prod)
3. `authenticateToken` + `requireTenantIsolation` + `requireRoles(...)`

### 2.2 API Routers
- `/api/v1/auth` -> `authRouter`
- `/api/v1/platform-admin`, `/api/v1/platform` -> `platformRouter`
- `/api/v1/organization-admin`, `/api/v1/orgadmin`, `/api/v1/org` -> `orgAdminRouter`
- `/api/v1/department` -> `departmentRouter`
- `/api/v1/regional` -> `regionalRouter`
- `/api/v1/sales` -> `salesRouter`
- `/api/v1/team` -> `teamRouter`
- `/api/v1/executive` -> `executiveRouter`
- `/api/v1/customer`, `/api/v1/customers`, `/api/v1/customer-account` -> `customerRouter`
- `/api/v1/activities`, `/api/v1/chatter`, `/api/v1/search`, `/api/v1/dynamic`, `/api/v1/webhooks/omnichannel`

---

## 3. Dashboard-to-Dashboard Data Flow Architecture

```
[Sales Exec / BDE] ──(Leads, Deals, Activities, Quotations)──┐
                                                             ▼
[Team Lead] ──(Task Assignment, Lead Reassignment, Escalations)──► [PostgreSQL + RLS (tenant_id)]
                                                             ▲       │
[Sales Manager] ──(Quota Targets, Escalation Approvals)──────┤       │ SSE / Event Bus
                                                             │       ▼
[Regional Manager] ──(Branch/Territory Rollups)──────────────┤  [LiveUpdateBadge / useCrmSync]
                                                             │       │
[Department Head] ──(Dept Finance, Workforce, Hierarchy)─────┤       ▼
                                                             │  [Real-Time UI Refresh]
[Organization Admin] ──(Tenant-wide Users, Billing, RBAC)────┤
                                                             │
[Platform Admin] ──(Multi-Tenant Orgs, Health, Audit Logs)───┘
```

### Key Data Flow Guarantees
1. **Single Source of Truth:** All dashboards read/write through `crmDataCore` and PostgreSQL tables scoped by `tenant_id` / `organization_id` with Row Level Security (RLS).
2. **Upward Rollup:** Actions taken by Sales Executives/BDEs (e.g., lead qualification, deal stage movement, activity completion) immediately reflect in Team Lead, Sales Manager, Regional Manager, Department Head, and Organization Admin dashboards.
3. **Downward Delegation:** Task creation, lead reassignment, and target setting by Team Leads/Managers propagate down to Executive queues and `TeamTasksPage` / `ExecutiveTasksPage`.
4. **Real-Time Sync:** `teamEventEmitter` and SSE streams notify subscribed dashboards (`LiveUpdateBadge` / `useCrmSync`) to refresh authorized data without page reloads.
