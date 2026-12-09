# TENANTHRX CRM — COMPLETE DASHBOARD-TO-DASHBOARD DATA FLOW

**Generated:** 2026-12-09  
**Format:** Downloadable Markdown Document (`DASHBOARD_TO_DASHBOARD_DATA_FLOW.md`)

---

## 1. Architecture Overview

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

### Core Guarantees
1. **Single Source of Truth:** All dashboards read from and write to the same PostgreSQL database via `/api/v1/*`.
2. **Multi-Tenant Isolation:** `authenticateToken` + `requireTenantIsolation` + PostgreSQL Row Level Security (RLS) ensure strict `tenant_id` / `organization_id` separation.
3. **RBAC / PBAC Enforcement:** `RoleGuardLayout` (frontend) and `requireRoles` (backend) restrict each role to its authorized data slice.

---

## 2. Upward Data Flow (Execution → Rollup)

| Source Dashboard | Action Taken | Target Dashboards Updated |
|---|---|---|
| **Sales Exec / BDE** (`/app/executive/*`, `/app/leads`, `/app/pipeline`) | Creates/qualifies leads, converts leads to accounts, moves deals, logs activities, creates quotations | **Team Lead**, **Sales Manager**, **Regional Manager**, **Department Head**, **Organization Admin** |
| **Team Lead** (`/app/team/*`) | Reassigns leads, assigns squad tasks, routes escalations | **Sales Manager** (escalation queue), **Sales Exec / BDE** (assigned tasks/leads) |
| **Sales Manager** (`/app/sales/*`) | Approves/rejects escalations, updates team targets | **Regional Manager**, **Department Head**, **Team Lead** |
| **Regional Manager** (`/app/regional/*`) | Updates branch/territory performance & targets | **Department Head**, **Organization Admin** |
| **Department Head** (`/app/department/*`) | Manages department finance, workforce, hierarchy | **Organization Admin** |
| **Organization Admin** (`/app/org/*`) | Manages tenant-wide users, billing, RBAC, products | **Platform Admin** (tenant metrics & audit logs) |

---

## 3. Downward Data Flow (Management → Execution)

- **Platform Admin → Organization Admin:** Tenant provisioning, feature flags, platform health, and security policies.
- **Organization Admin → Department Head / All Roles:** User provisioning, RBAC role assignments, product catalog pricing, and inventory stock levels.
- **Department Head / Regional Manager → Sales Manager / Team Lead:** Department budgets, territory quotas, and workforce hierarchy.
- **Sales Manager → Team Lead → Sales Exec / BDE:** Quota targets, escalation decisions, task assignments, and lead reassignments.

---

## 4. Real-Time Synchronization (SSE / Event Bus)

1. A dashboard performs a mutation (e.g., `POST /api/v1/team/leads/:id/reassign`, `PATCH /api/v1/products/:id`).
2. The backend persists the change in PostgreSQL and emits an event on the **SSE / Event Bus** (`teamEventEmitter`).
3. Subscribed dashboards listening via `useCrmSync` / `LiveUpdateBadge` receive the event and refresh their authorized data automatically without a full page reload.
4. Users can also click **Updated just now** (`LiveUpdateBadge`) on any supported page to trigger an immediate manual refresh.
