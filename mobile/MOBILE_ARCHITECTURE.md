# MOBILE ARCHITECTURE — TENANTHRX CRM

## 1. Isolation & Desktop Protection Guarantee

- **Physical Isolation**: All mobile source code, assets, tests, build files, and documentation reside exclusively inside `CRM/mobile/`.
- **Zero Desktop Impact**: `CRM/frontend/` (React + Vite desktop app), `CRM/backend/` (Express API), and `CRM/database/` (PostgreSQL + pgvector) remain completely untouched.
- **API & Auth Compatibility**: Mobile connects over HTTPS/JSON to the existing `/api/v1/*` backend endpoints using stateless Bearer JWTs (`Authorization: Bearer <token>`) issued by `/api/v1/auth/login` and `/api/v1/auth/otp/verify`, preserving all backend RBAC, PBAC, and RLS tenant isolation rules.

## 2. Directory Structure (`CRM/mobile/lib/`)

```text
lib/
  main.dart                         # App bootstrap
  app.dart                          # Root MaterialApp, ThemeMode controller, Auth gate
  core/
    config/app_config.dart          # Environment config (APP_ENV, API_BASE_URL, timeouts)
    network/api_client.dart         # Centralized HTTP client, auth header, 401 handler, error normalization
    security/rbac.dart              # 9 Canonical Roles, hierarchy ranks, route & module permission guards
    theme/app_theme.dart            # Exact Figma Light & Dark ThemeData + semantic color tokens
  data/
    models/
      user_model.dart               # Authenticated user & tenant context
      crm_models.dart               # Typed models for Leads, Customers, Deals, Tasks, Tickets, Invoices, etc.
  services/
    storage/secure_storage_service.dart # Android Keystore-backed MethodChannel storage + test memory fallback
    authentication/auth_service.dart    # Login, Signup, 2FA OTP, Forgot/Reset/Change Password, Profile, Logout
    api/crm_api_service.dart            # Centralized typed API service for all CRM modules & role workspaces
  navigation/
    role_nav_config.dart            # Per-role 5-tab bottom nav + categorized drawer sections for all 9 roles
    app_shell.dart                  # Figma Top Header (Logo, Live pill, Bell badge, Theme toggle, Avatar) + Drawer + BottomNav
  shared/
    widgets/
      hrx_brand_header.dart         # Brand logo + Live badge + header components
      kpi_card.dart                 # 2x2 Figma KPI card with delta/accent color
      figma_charts.dart             # CustomPainter bar charts, stage progress bars, donut/trend charts
      status_badge.dart             # Semantic pill badges (Live, Hot Lead, Urgent, Healthy, Paid)
      empty_error_view.dart         # Loading, empty, 403 unauthorized, and retry error states
      module_crud_screen.dart       # Full-featured search + filter + pagination + create/edit/delete + detail sheet
  features/
    public/                         # Landing, About, Careers, Privacy, Support Desk
    authentication/                 # Login, Signup, OTP Verification, Forgot/Reset Password
    dashboard/                      # Role-specific dashboard dispatcher + tailored views for all 9 roles
    apps/                           # App Catalog (29 modules) & Role Workspaces explorer
    leads/                          # Leads list, detail, BANT Qualification, AI scoring, forward, convert
    customers/                      # Customer Account list & Customer 360 (Overview, Quotes, Tickets, Chatter)
    pipeline/                       # Deal Pipeline (Weighted Forecast, Stage filter chips, Move stage, AI Rescue)
    tasks/                          # Tasks, Projects, To-Do checklist
    tickets/                        # Support Tickets list, details, create, update status, escalate
    hr/                             # Attendance Check-In/Out, Timesheets, Time Off (+ manager approve/refuse)
    commerce/                       # Products, Quotations, Orders, Invoices, Purchase, Subscriptions, E-Commerce
    operations/                     # Documents (upload/download), Doc Signs, Planning, Calendar, Discuss/Chatter
    marketing/                      # WhatsApp Messaging & Broadcasts, Email Marketing Campaigns
    ai/                             # AI Command Center, Autonomous AI Agents (HITL), RAG Knowledge Search
    admin/                          # Platform Admin (15 modules + Tenant Provisioning), Org Admin (15 modules + Employee Creation)
    role_workspaces/                # Dedicated screens for Regional Manager, Dept Head, Sales Manager, Team Lead, Sales Exec, BDE
    customer_portal/                # Customer Portal tabs, Invoice Details, SecurePay Checkout
    search/                         # Global Search (/api/v1/search)
    notifications/                  # Notifications list, unread badge, mark read, mark all read, delete
    profile/                        # Profile, Edit Profile, Settings (theme, password change, sessions, sign out)
```

## 3. Security & Tenant Isolation Principles

1. **No Frontend Trust**: Client-side RBAC mirrors `RoleSidebar.tsx` and `App.tsx` strictly to shape navigation and show `AccessRestrictedScreen` (HTTP 403 UI) on unauthorized deep links; backend RBAC & PostgreSQL RLS remain authoritative.
2. **Encrypted Token Persistence**: Uses native Android Keystore + AES-GCM encryption via `MethodChannel('com.hrxtech.hrx_crm/secure_storage')` in `MainActivity.kt` (no plaintext `Directory.systemTemp` token files), with an isolated in-memory store for headless widget tests.
3. **Zero Hardcoded Secrets**: All API URLs configured via `--dart-define=APP_ENV` / `--dart-define=API_BASE_URL` and documented in `CRM/mobile/.env.example`.
