# TENANTHRX CRM — Complete Role-to-Role Data Transfer, Routes, Workflows & Dataflow

> **Application:** TENANTHRX CRM (`arsp_crm` PostgreSQL 16 + Express/TypeScript Backend + React 19/Vite/Tailwind Frontend)
> **Purpose:** Complete engineering reference of the 9-tier role hierarchy, role-to-role data transfers, end-to-end operational workflows, real-time SSE event bus, frontend routes, and backend API routes.

---

## 1. Full-Stack Application & Dataflow Architecture

```mermaid
flowchart TB
    User["Browser / Client"] -->|"HTTPS / HTTP :3001"| FE["Frontend SPA (React 19 + Vite + Tailwind)"]
    FE -->|"REST /api/v1/* + Gzip"| Proxy["Vite Proxy / Reverse Proxy"]
    FE -->|"SSE Real-Time Stream"| Proxy
    Proxy -->|"HTTP :5000"| MW["Express Security & Telemetry Pipeline"]

    subgraph MW["Backend Middleware Pipeline (backend/src/index.ts)"]
        M1["Helmet + CORS + CSRF Origin Check"]
        M2["Rate Limiter (Auth / AI / General) + Idempotency + 2MB Limit"]
        M3["JWT Auth + Token Revocation Check (authenticateToken)"]
        M4["Tenant Isolation (requireTenantIsolation) + 9-Tier RBAC/ABAC"]
        M1 --> M2 --> M3 --> M4
    end

    M4 --> Auth["Auth & 2FA OTP Service (/api/v1/auth)"]
    M4 --> RoleAPIs["Role APIs (platform-admin, orgadmin, regional, department, sales, team, executive, customer)"]
    M4 --> CoreAPIs["Core CRM APIs (leads, pipeline, quotations, activities, chatter, search, reports, forecasting, automation)"]
    M4 --> AI["AI Gateway & Grounded RAG Engine"]
    M4 --> EventBus["crmEventBus (8 Role SSE Emitters + Outbox Ring Buffer)"]

    Auth -->|"scrypt + HMAC-SHA256"| DB[("PostgreSQL 16 (arsp_crm)")]
    Auth -->|"Nodemailer Pooled TLS"| SMTP["Gmail SMTP (smtp.gmail.com:587)"]
    RoleAPIs --> DB
    CoreAPIs --> DB
    AI --> DB
    IMAP["Inbound Email Service (/api/v1/email)"] --> DB
    EventBus -->|"Push Real-Time Events"| FE
```

---

## 2. 9-Tier Role Hierarchy & Authorization Model

Defined in `CRM/backend/src/security/authorizationPolicy.ts` (`UserRole` & `ROLE_HIERARCHY`):

| Rank | Canonical Role | Aliases Handled | Scope & Isolation Boundary |
| :---: | :--- | :--- | :--- |
| **9** | **Platform Admin** | `Platform Admin` | Global multi-tenant platform governance, cluster health, RBAC policy, AI/DB connections |
| **8** | **Organization Admin** | `Organization Admin` | Single-tenant (`organization_id`) full workforce, products, finance, billing, approvals |
| **7** | **Regional Manager** | `Regional Manager` | Assigned region/branches/territories within `organization_id` |
| **6** | **Department Head** | `Department Head` | Assigned department hierarchy, attendance, budgets, tasks within `organization_id` |
| **5** | **Sales Manager** | `Sales Manager` | Sales teams, pipeline governance, quotas, forecasting, discount approvals |
| **4** | **Team Lead** | `Team Lead`, `Team Manager` | Assigned team workload, lead/deal routing, team calendar, tier-1 approvals |
| **3** | **Sales Executive** | `Sales Executive`, `Sales Representative` | Owned leads, deals, Customer 360 accounts, quotations, client communications |
| **2** | **Business Development Executive** | `Business Development Executive`, `BDE` | Inbound/outbound lead prospecting, BANT qualification, lead forwarding to Sales Exec |
| **1** | **Customer** | `Customer`, `Customer / Client`, `Customer Account` | Self-service portal only (`disallowCustomer` blocks internal CRM workspaces) |

---

## 3. Complete Role-to-Role Data Transfer Flow

```mermaid
flowchart TD
    PA["1. Platform Admin (Rank 9)"] -->|"Provisions Tenant, Org Config, RBAC Matrix, Global Limits"| OA["2. Organization Admin (Rank 8)"]
    OA -->|"Creates Users, Products/SKUs, Org Targets, Finance Rules"| RM["3. Regional Manager (Rank 7)"]
    RM -->|"Assigns Branches, Territories, Regional Targets"| DH["4. Department Head (Rank 6)"]
    DH -->|"Assigns Dept Hierarchy, Budgets, Tasks, Attendance"| SM["5. Sales Manager (Rank 5)"]
    SM -->|"Sets Quotas, Pipeline Rules, Forecasting Targets"| TL["6. Team Lead (Rank 4)"]

    TL -->|"Routes Prospecting Tasks & Raw Leads"| BDE["7. Business Development Exec (Rank 2)"]
    TL -->|"Assigns Qualified Deals, Accounts & Follow-ups"| SE["8. Sales Executive (Rank 3)"]

    BDE -->|"Qualifies (BANT) & Forwards Hot Leads"| SE
    SE -->|"Sends Quotations, Proposals, Contracts, Invoices"| CUST["9. Customer / Client (Rank 1)"]

    CUST -->|"Submits Orders, SecurePay Payments, Support Tickets"| SE
    SE -.->|"Escalates Discounts / Deal Blockers"| SM
    SM -.->|"Escalates Territory Capacity / Operational Jam"| RM
    RM -.->|"Escalates Cross-Dept Approvals & Policy Exceptions"| OA
    OA -.->|"Reports Platform Incidents, Audit Logs & Health Telemetry"| PA
```

### Role-to-Role Data Transfer Matrix

| Source Role | Target Role | Data Transferred | Trigger / Mechanism | SSE Event(s) Emitted |
| :--- | :--- | :--- | :--- | :--- |
| **Platform Admin** | **Organization Admin** | Tenant provisioning, feature flags, global RBAC permissions, platform announcements | `/api/v1/platform-admin/*` | `NOTIFICATION`, `AUDIT_LOG` |
| **Organization Admin** | **Regional Manager / Dept Head / All Staff** | Provisioned user accounts, roles, product catalog/SKUs, org-wide workflows & finance rules | `/api/v1/orgadmin/*` | `NOTIFICATION`, `AUDIT_LOG` |
| **Regional Manager** | **Department Head / Sales Manager** | Regional revenue targets, branch/territory assignments, operational delay resolutions | `/api/v1/regional/*` | `APPROVAL_ACTIONED`, `TASK_CREATED` |
| **Department Head** | **Sales Manager / Team Lead** | Department tasks, staff assignments, attendance/shift records, department budgets | `/api/v1/department/*` | `TASK_CREATED`, `TASK_UPDATED` |
| **Sales Manager** | **Team Lead / Sales Executive** | Sales quotas, pipeline stage rules, approved quotations/discounts, forecast targets | `/api/v1/sales/*`, `/api/v1/sales-teams/*` | `APPROVAL_ACTIONED`, `DEAL_UPDATED` |
| **Team Lead** | **BDE / Sales Executive** | Assigned leads, balanced workload tasks, customer follow-ups, tier-1 approvals | `/api/v1/team/*` | `LEAD_UPDATED`, `TASK_CREATED` |
| **BDE** | **Sales Executive** | BANT-qualified leads (`LEAD_CONVERTED`), prospect notes, lead scores | `/api/v1/leads/*`, `/api/v1/lead-scoring/*` | `LEAD_CREATED`, `LEAD_CONVERTED` |
| **Sales Executive** | **Customer** | Quotations, proposals, contracts, Customer 360 orders, invoices, ticket replies | `/api/v1/executive/*`, `/api/v1/quotations/*` | `ORDER_CREATED`, `INVOICE_CREATED`, `TICKET_UPDATED` |
| **Customer** | **Sales Executive / Support / Finance** | Purchase orders, SecurePay invoice payments, support tickets, portal messages | `/api/v1/customer/*` | `TICKET_CREATED`, `INVOICE_PAID`, `PAYMENT_RECEIVED` |
| **Sales Executive** | **Sales Manager** | Discount approval requests, deal risk escalations, stage progression updates | `/api/v1/quotations/*`, `/api/v1/pipeline/*` | `APPROVAL_REQUESTED`, `DEAL_STAGE_CHANGED` |
| **Sales Manager** | **Regional Manager** | Escalated tickets, territory capacity jams, regional approval requests | `/api/v1/sales/*`, `/api/v1/regional/*` | `TICKET_ESCALATED`, `APPROVAL_SUBMITTED` |
| **Regional Manager / Org Admin** | **Platform Admin** | Raised platform tickets, security audit trails, system error/telemetry alerts | `/api/v1/platform-admin/*`, `/api/v1/reports/*` | `TICKET_CREATED`, `AUDIT_LOG` |

---

## 4. Core End-to-End Workflows & Dataflows

### A. Authentication & Email 2FA OTP Workflow
```mermaid
sequenceDiagram
    actor U as User
    participant FE as LoginPage.tsx
    participant API as /api/v1/auth
    participant DB as PostgreSQL (arsp_crm)
    participant SMTP as Gmail SMTP

    U->>FE: Submit Email + Password
    FE->>API: POST /api/v1/auth/login
    API->>DB: Lookup user & verify scrypt password_hash
    API->>DB: Supersede old PENDING challenges + store hashed 6-digit OTP (5m TTL)
    API->>SMTP: Send 6-digit OTP email
    SMTP-->>U: Deliver OTP to inbox
    API-->>FE: 200 OK { requiresOtp: true, challengeId, maskedEmail }

    U->>FE: Submit 6-digit OTP
    FE->>API: POST /api/v1/auth/otp/verify { challengeId, otp }
    API->>DB: BEGIN -> SELECT FOR UPDATE -> constant-time HMAC check -> mark CONSUMED
    API->>DB: INSERT sessions (token_hash) + UPDATE last_login_at + Audit Log
    API-->>FE: 200 OK { token (JWT), user }
    FE->>FE: DashboardDispatcher routes to role dashboard
```

### B. Lead-to-Cash & Fulfillment Dataflow
1. **Lead Capture & Scoring (BDE / Inbound Email / Webhook)**:
   - Leads enter via `/api/v1/leads`, `/api/v1/webhooks/omnichannel`, or `/api/v1/email` (IMAP sync).
   - `leadScoringService` scores leads (`LEAD_CREATED`) and routes them to BDE or Team Lead.
2. **Qualification & Handoff (BDE -> Team Lead -> Sales Executive)**:
   - BDE qualifies lead (BANT) and forwards/converts (`LEAD_CONVERTED`) to a Sales Executive or Team Lead assigns via `/api/v1/team`.
3. **Opportunity, Pipeline & Quotation (Sales Executive -> Sales Manager)**:
   - Sales Executive moves deal across pipeline stages (`/api/v1/pipeline`, `DEAL_STAGE_CHANGED`) and generates a quotation (`/api/v1/quotations`).
   - High-discount quotes trigger `APPROVAL_REQUESTED` to Sales Manager / Regional Manager (`/api/v1/sales`, `/api/v1/regional`).
4. **Deal Won -> Order & Invoice Generation (Sales Executive -> Customer -> Org Finance)**:
   - Closing a deal emits `DEAL_WON`, automatically generating an order (`ORDER_CREATED`) and invoice (`INVOICE_CREATED`).
   - Customer views and pays invoice in `/app/dashboard` (Customer Portal) via `/api/v1/customer/*`, emitting `INVOICE_PAID` and `PAYMENT_RECEIVED`, updating Org Admin Finance (`/org/finance`).

### C. Support Ticket & Escalation Dataflow
1. **Customer** creates ticket (`/api/v1/customer/*`) -> emits `TICKET_CREATED`.
2. **Sales Executive / Team Lead** triages in `/executive/tickets` or `/team/tickets`.
3. **Escalation**: Unresolved or SLA-breached tickets escalate (`TICKET_ESCALATED`) to **Sales Manager** (`/sales/escalations`) -> **Regional Manager** (`/regional/tickets-support`) -> **Department Head** (`/department/support`) -> **Organization Admin** (`/org/support`) -> **Platform Admin** (`/platform-admin/tickets`).
4. **Resolution**: Updating status emits `TICKET_UPDATED` / `TICKET_RESOLVED` back to the Customer Portal in real time.

### D. Real-Time SSE Synchronization (`crmEventBus`)
- Every domain mutation calls `publishCrmEvent(type, data, organizationId)`.
- `crmEventBus` assigns a monotonic `seq`, stores the event in `EVENT_OUTBOX_BUFFER` (max 1000 events, supports `Last-Event-ID` recovery via `getEventsSince`), invalidates matching `crmCache` analytics keys, and fans out to the 8 registered role SSE emitters:
  - `executive`, `sales`, `team`, `customer`, `department`, `regional`, `orgadmin`, `platform`.

---

## 5. Complete Frontend Routes (`CRM/frontend/src/App.tsx`)

### Public & Redirect Routes
- `/` — `LandingPage`
- `/about`, `/careers`, `/privacy`, `/support-desk` — Public informational & support pages
- `/dashboard`, `/profile`, `/leads`, `/customers`, `/customers/:accountId`, `/customers/:accountId/:tab`, `/pipeline`, `/products`, `/orders`, `/quotations`, `/support`, `/documents`, `/communications`, `/performance`, `/workflows`, `/audit-logs`, `/ai-command-center`, `/ai-agents`, `/rag-knowledge` — Redirect to `/app/*`
- `/portal`, `/client-portal`, `/customer-portal` -> `/app/dashboard`
- `/super-admin/*` -> `/platform-admin`
- `/agency-admin/*` -> `/org`
- `/agent/*` -> `/executive`
- `/team-lead/*` -> `/team`
- `/sales-manager/*` -> `/sales`
- `/dept/*`, `/department-head/*` -> `/department`

### Shared Authenticated Workspace Routes (`/app/*`)
- `/app/dashboard` (`DashboardDispatcher` — auto-routes by normalized role)
- `/app/profile`, `/app/unauthorized`
- `/app/leads`, `/app/pipeline`, `/app/products`, `/app/quotations`, `/app/orders`, `/app/support`, `/app/documents`, `/app/communications`, `/app/performance`, `/app/workflows`, `/app/audit-logs`
- `/app/customers`, `/app/customers/:accountId`, `/app/customers/:accountId/:tab`
- `/app/customer-accounts`, `/app/customer-accounts/:accountId`, `/app/customer-accounts/:accountId/:tab`
- `/app/customer-360`, `/app/customer-360/:accountId`, `/app/customer-360/:accountId/:tab`
- `/app/ai-command-center`, `/app/ai-agents`, `/app/rag-knowledge`

### Role-Specific Routes (available both under `/app/<prefix>/*` and direct `/<prefix>/*`)
1. **Platform Admin (`/platform-admin/*` & `/app/platform/*`)**:
   - `dashboard`, `application-functionality`, `application-creator`, `settings` / `configuration`, `organizations`, `tickets`, `permissions`, `security`, `backend`, `ai`, `realtime`, `health`, `reports`, `users`, `monitoring`, `audit`
2. **Organization Admin (`/org/*` & `/app/org/*`)**:
   - `dashboard`, `workforce`, `permissions`, `customers`, `leads-sales`, `tasks-workflows`, `products`, `orders`, `finance`, `profit-commission`, `support`, `reports`, `realtime`, `documents`
3. **Department Head (`/department/*` & `/app/department/*`)**:
   - `dashboard`, `employees`, `hierarchy`, `attendance`, `assignments`, `tasks`, `leads-sales`, `customers`, `orders-products`, `performance`, `support`, `reports`, `finance`, `documents`, `audit`
4. **Regional Manager (`/regional/*` & `/app/regional/*`)**:
   - `dashboard`, `overview`, `sales-customers`, `customer-intelligence`, `branches-territories`, `targets-planning`, `teams-performance`, `workforce`, `tickets-support`, `approvals-escalations`, `operations`, `reports`, `ai-insights`, `notifications`, `audit`, `administration`
5. **Sales Manager (`/sales/*` & `/app/sales/*`)**:
   - `dashboard`, `overview`, `leads`, `opportunities`, `deals`, `customers`, `teams`, `targets`, `pipeline`, `performance`, `approvals`, `quotations`, `followups`, `reports`, `forecasting`, `escalations`, `notifications`, `ai-insights`, `permissions`, `activities`, `audit`
6. **Team Lead (`/team/*` & `/app/team/*`)**:
   - `overview`, `tasks`, `leads`, `customers`, `tickets`, `performance`, `reports`, `ai-insights`, `notifications`, `calendar`, `work-assignment`, `approvals`, `communication`, `audit`, `documents`
7. **Sales Executive (`/executive/*` & `/app/executive/*`)**:
   - `overview`, `calendar`, `pipeline`, `contacts`, `quotations`, `activities`, `communication`, `documents`, `performance`, `history`, `profile`, `permissions`, `leads`, `deals`, `customers`, `tasks`, `tickets`, `reports`, `ai-assistant`, `notifications`
8. **Customer / Client**:
   - `/app/dashboard` -> `CustomerPortal` (catalog, orders, invoices, SecurePay checkout, support tickets)
9. **Business Development Executive (BDE)**:
   - `/app/dashboard` -> `BDEDashboard`, `/app/leads`, `/app/pipeline`, `/app/customer-360`, `/executive/*`

---

## 6. Complete Backend API Mounts (`CRM/backend/src/index.ts`)

All `/api/*` endpoints (except public auth & webhooks) pass through `authenticateToken` and `requireTenantIsolation`:

| Category | API Prefix (also mounted without `/v1`) | Router Module |
| :--- | :--- | :--- |
| **Authentication & 2FA** | `/api/v1/auth` | `authRouter` (`auth/authRoutes.ts`) |
| **Omnichannel Webhooks** | `/api/v1/webhooks/omnichannel` | `webhookRouter` |
| **Platform Admin** | `/api/v1/platform-admin`, `/api/v1/platform` | `platformRouter` (`platform/platformRoutes.ts`) |
| **Organization Admin** | `/api/v1/organization-admin`, `/api/v1/orgadmin`, `/api/v1/org` | `orgAdminRouter` (`orgadmin/orgAdminRoutes.ts`) |
| **Department Head** | `/api/v1/department` | `departmentRouter` (`department/departmentRoutes.ts`) |
| **Regional Manager** | `/api/v1/regional` | `regionalRouter` (`regional/regionalRoutes.ts`) |
| **Sales Manager** | `/api/v1/sales` | `salesRouter` (`sales/salesRoutes.ts`) |
| **Team Lead** | `/api/v1/team` | `teamRouter` (`team/teamRoutes.ts`) |
| **Sales Executive** | `/api/v1/executive` | `executiveRouter` (`executive/executiveRoutes.ts`) |
| **Customer Portal** | `/api/v1/customer`, `/api/v1/customer-account`, `/api/v1/customers` | `customerRouter` (`customer/customerRoutes.ts`) |
| **Dynamic Modules** | `/api/v1/dynamic` | `dynamicRouter` (`dynamic/dynamicRoutes.ts`) |
| **Global Search** | `/api/v1/search` | `searchRouter` (`search/searchRoutes.ts`) |
| **Chatter & Notes** | `/api/v1/chatter` | `chatterRouter` (`chatter/chatterRoutes.ts`) |
| **Activities & Tasks** | `/api/v1/activities` | `activityRouter` (`activities/activityRoutes.ts`) |
| **Pipeline & Deals** | `/api/v1/pipeline` | `pipelineRouter` (`pipeline/pipelineRoutes.ts`) |
| **Leads & Lifecycle** | `/api/v1/leads` | `leadLifecycleRouter` (`leads/leadLifecycleRoutes.ts`) |
| **Lead Scoring** | `/api/v1/lead-scoring` | `leadScoringRouter` (`leads/leadScoringRoutes.ts`) |
| **Quotations** | `/api/v1/quotations` | `quotationRouter` (`quotations/quotationRoutes.ts`) |
| **Inbound Email (IMAP)** | `/api/v1/email` | `inboundEmailRouter` (`email/inboundEmailRoutes.ts`) |
| **Sales Teams** | `/api/v1/sales-teams` | `salesTeamRouter` (`teams/salesTeamRoutes.ts`) |
| **Reporting** | `/api/v1/reports` | `reportingRouter` (`reporting/reportingRoutes.ts`) |
| **Forecasting** | `/api/v1/forecasting` | `forecastingRouter` (`forecasting/forecastingRoutes.ts`) |
| **Workflow Automation** | `/api/v1/automation` | `automationRouter` (`automation/automationRoutes.ts`) |
