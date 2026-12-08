# MOBILE IMPLEMENTATION AUDIT — TENANTHRX / ARSP CRM

**Audit Date**: 2026-12-06  
**Repository**: `https://github.com/korikanasaipraneeth-svg/crm-banagram-project.git`  
**Baseline Commit**: `30ee3470e1f0a1ebe75de76c0df9e9382432f024` (`main`)  
**Implementation Branch**: `mobile-crm-implementation` (backup tag: `backup-pre-mobile-30ee347`)  
**Pre-Implementation Mobile Backup**: `CRM/backups/mobile_pre_implementation/`

---

## 1. Existing Architecture & Technology Stack (Verified from Repo)

- **Desktop Frontend (`CRM/frontend/`)**: React 19.3.0, Vite 8.3.1, TypeScript 7.0.2, React Router DOM 7.18.4, Tailwind CSS 3.4.19, Lucide React 1.48.0, Recharts 3.10.1. Baseline `npm run typecheck:frontend` passes (0 errors).
- **Backend API (`CRM/backend/`)**: Node.js 22+, Express 4.21.2, TypeScript 5.9.3, `pg` 8.13.3 (no ORM; `AsyncLocalStorage` tenant context + PostgreSQL RLS), Zod 4.6.5, Nodemailer 10.0.14, Twilio 6.1.2, Helmet 8.3.0, `express-rate-limit` 8.7.0, SSE real-time streams. Baseline `npm run typecheck:backend` passes (0 errors).
- **Database (`CRM/database/`)**: PostgreSQL 16 + `pgvector`, initialized via `init.sql` + 33 migration pairs (`001`..`032`, including dual `013_*` and `024_*`) + `dba/001_legacy_tables_force_rls.sql`.
- **Deployment**:
  - Desktop Frontend: Vercel (`CRM/frontend/vercel.json`) proxying `/api/*` and `/health*` to `https://crm-banagram-backend.onrender.com`.
  - Backend + DB: Render (`CRM/render.yaml`).
- **Existing Mobile (`CRM/mobile/`)**: Flutter 3.44.4 / Dart 3.12.2 (`hrx_crm`) skeleton previously generated against Stitch rather than the supplied Figma file. Contained only 10 basic feature screens, a generic `ModuleListScreen`, unencrypted temp-file session persistence (`Directory.systemTemp`), and a failing baseline `widget_test.dart` (`LandingScreen` vs `LoginScreen` assertion mismatch).

---

## 2. Complete Route Inventory (`CRM/frontend/src/App.tsx`)

Total `<Route path="...">` declarations: **348** (**272** unique path strings):
- **Public & Auth (8 routes)**: `/`, `/about`, `/careers`, `/privacy`, `/support-desk`, `/login`, `/signup`, `*`
- **Core App Shell (`/app/*`, 34 routes)**: `/app`, `/app/apps`, `/app/dashboard`, `/app/profile`, `/app/unauthorized`, `/app/leads`, `/app/customers`, `/app/customers/:accountId/:tab?`, `/app/customer-accounts`, `/app/customer-360`, `/app/pipeline`, `/app/products`, `/app/support`, `/app/projects`, `/app/calendar`, `/app/employees`, `/app/inventory`, `/app/purchase`, `/app/timesheets`, `/app/time-off`, `/app/todo`, `/app/whatsapp`, `/app/email-marketing`, `/app/subscriptions`, `/app/ecommerce`, `/app/doc-signs`, `/app/analytics`, `/app/planning`, `/app/documents`, `/app/communications`, `/app/quotations`, `/app/orders`, `/app/ai-command-center`, `/app/ai-agents`, `/app/rag-knowledge`, `/app/performance`, `/app/workflows`, `/app/audit-logs`, `/app/crm-configuration`
- **Platform Admin (`/app/platform/*` & `/platform-admin/*`, 35 routes)**: Overview, Organizations/Tenants, Application Functionality, Application Creator, System Config, Custom Fields, Tickets Raised, Permissions, Security & Auth, Backend Connection, AI Connection, Real-Time Monitoring, Application Health, Audit & Activity, Reports & Analytics
- **Organization Admin (`/app/org/*` & `/org/*`, 31 routes)**: Org Dashboard, Workforce, Roles & Permissions, CRM Configuration, Customer Dashboard, Leads & Sales, Tasks & Workflow, Products, Orders & Purchases, Billing & Finance, Profit & Commission, Support & Tickets, Reports & Analytics, Real-Time Activity, Data & Documents
- **Department Head (`/app/department/*` & `/department/*`, 32 routes)**: Dept Dashboard, Employees, Team Hierarchy, Attendance, Assignments, Tasks, Leads & Sales, Customers, Orders & Products, Performance, Support, Reports, Finance, Documents, Audit Logs
- **Regional Manager (`/app/regional/*` & `/regional/*`, 33 routes)**: Regional Overview, Sales & Customers, Customer Intelligence, Branches & Territories, Targets & Planning, Teams & Performance, Workforce, Tickets & Support, Approvals & Escalations, Operations, Reports, AI Insights, Notifications, Audit, Administration
- **Sales Manager (`/app/sales/*` & `/sales/*`, 44 routes)**: Sales Overview, Leads, Opportunities, Deals, Customers, Teams, Targets, Pipeline, Performance, Approvals, Quotations, Follow-ups, Reports, Forecasting, Escalations, Notifications, AI Insights, Permissions, Activities, Audit
- **Team Lead (`/app/team/*` & `/team/*`, 32 routes)**: Team Overview, Tasks, Leads & Opportunities, Customers & Follow-ups, Tickets, Performance, Reports, AI Insights, Notifications, Calendar, Work Assignment, Approvals, Communication Hub, Audit, Documents
- **Sales Executive & BDE (`/app/executive/*` & `/executive/*`, 42 routes)**: Sales Overview, Calendar, Pipeline, Contacts, Quotations, Activities, Communication, Documents, Performance, History, Profile, Permissions, Leads, Deals, Customers, Tasks, Tickets, Reports, AI Assistant, Notifications
- **Customer / Client Portal (`/app/dashboard?tab=...` & `/portal`)**: Overview, Products & Subscriptions, Negotiations & Contracts, Orders & Invoices (including Invoice Details & SecurePay Checkout), Support Tickets, Account Profile, Activities & Tasks
- **Shortcuts & Legacy Aliases (~57 routes)**: Direct `/dashboard`, `/leads`, `/customers`, `/pipeline`, `/super-admin/*`, `/agency-admin/*`, `/agent/*`, `/team-lead/*`, `/sales-manager/*`, `/dept/*`, etc.

---

## 3. Role & Permission Inventory (`CRM/backend/src/security/authorizationPolicy.ts`)

**9 Canonical Roles**:
1. `Platform Admin` (Rank 9) — All 54 granular permissions
2. `Organization Admin` (Rank 8) — Org-scoped full governance, workforce, finance, CRM, AI, RAG
3. `Regional Manager` (Rank 7) — Multi-branch/territory CRM, approvals, reports, AI insights
4. `Department Head` (Rank 6) — Department workforce, hierarchy, attendance, finance, audit
5. `Sales Manager` (Rank 5) — Pipeline, team targets, discount approvals, escalations, forecasting
6. `Team Lead` (Rank 4) — Squad task assignment, rebalancing, escalations, coaching
7. `Sales Executive` (Rank 3) — Personal pipeline, leads, deals, Customer 360, quotes, activities
8. `Business Development Executive` (Rank 2) — Inbound leads, BANT qualification, scoring, forwarding
9. `Customer` (Rank 1) — Strictly isolated client portal (own account, orders/invoices/pay, tickets, contracts, profile)

---

## 4. Backend API Inventory Summary

Total route declarations scanned across `CRM/backend/src/`: **726** (**675** handlers across `index.ts` and 32 modular routers):
- `/api/v1/auth/*` (14 endpoints: login, register, OTP verify/resend, Google/Microsoft OAuth, me/profile, forgot/reset/change password, logout)
- `/api/v1/leads*`, `/api/v1/lead-scoring/*`, `/api/v1/ai/lead-intelligence/*`
- `/api/v1/deals*`, `/api/v1/pipeline/*`, `/api/v1/ai/sales-intelligence/*`, `/api/v1/forecasting/*`
- `/api/v1/customers/*`, `/api/v1/customer/*`, `/api/v1/customer-account/*`, `/api/v1/customer-success/*`
- `/api/v1/products*`, `/api/v1/quotations*`, `/api/v1/orders*`, `/api/v1/invoices*`, `/api/v1/purchase/*`
- `/api/v1/tickets*`, `/api/v1/tasks*`, `/api/v1/activities*`, `/api/v1/documents*`, `/api/v1/chatter/*`
- `/api/v1/hr/*` (timesheets, attendance check-in/out, time-off + approve/refuse)
- `/api/v1/operations/*` (doc-signs, planning, analytics, subscriptions, org-rooms)
- `/api/v1/marketing/*` (WhatsApp config/messages/broadcast, email campaigns), `/api/v1/email/*`, `/api/v1/ai/communications/*`
- `/api/v1/automation/*`, `/api/v1/reports/*`, `/api/v1/analytics/*`, `/api/v1/search`, `/api/v1/approvals/*`, `/api/v1/notifications/*`, `/api/v1/custom-fields/*`, `/api/v1/saved-views/*`, `/api/v1/apps/*`
- Role-scoped workspaces: `/api/v1/platform-admin/*`, `/api/v1/org/*`, `/api/v1/department/*`, `/api/v1/regional/*`, `/api/v1/sales/*`, `/api/v1/team/*`, `/api/v1/executive/*`

---

## 5. Known Gaps in Existing Mobile Stub (`CRM/mobile/`)

1. **Visual mismatch with Figma**: Used generic Stitch blue (`#2563EB`) instead of Figma tokens (`#0B1F3A` Navy, `#006B5D`/`#65DAC4` Teal/Mint, `#D4A72C`/`#F0C044` Gold, `#F5F7FA`/`#07111F` backgrounds, `#C4C6CE`/`#364764` 1px borders, `Manrope` + `Instrument Sans` typography).
2. **Incomplete Screen & Role Coverage**: Missing dedicated role workspaces for all 9 roles, 29-app App Catalog, Customer 360, BANT Lead Qualification, SecurePay Checkout, Invoice Details, Global Search, 403 Unauthorized screen, Tenant Provisioning, Employee Creation, Settings, Edit Profile, Signup, Reset Password.
3. **Insecure Session Storage**: Used `Directory.systemTemp` file instead of app-private / hardware-backed storage.
4. **Failing Baseline Test**: `test/widget_test.dart` failed (`Sign in to your workspace` not found because `LandingScreen` rendered first).
5. **Minimal CRUD & Generic Fallback**: `ModuleListScreen` only supported read-only lists without create/edit/delete/detail/search/filter parity.

---

## 6. Desktop Protection & Mobile Strategy

- **Desktop Protection**: Zero edits to `CRM/frontend/`, `CRM/backend/`, `CRM/database/`, `CRM/render.yaml`, or `CRM/package.json`.
- **Mobile Strategy**: Continue and completely upgrade the isolated Flutter application in `CRM/mobile/` to avoid creating two competing mobile apps, rebuild its UI/theme/navigation/screens to match the Figma design system (`SHTiQOmP0gxxbCFtnFZgc6`), secure token storage via Android Keystore / app-private encrypted channel + memory fallback, and wire every role workspace and module directly to the live Express REST API.
