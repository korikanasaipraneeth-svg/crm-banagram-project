# API Inventory — TENANTHRX CRM

All endpoints are served by `CRM/backend/` (Node.js + Express + TypeScript) and consumed by `CRM/mobile/lib/core/network/api_client.dart`.

| Module | Method | Endpoint | Auth |
|---|---|---|---|
| Auth | `POST` | `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/logout` | Public / Bearer |
| Auth (2FA) | `POST` | `/api/v1/auth/otp/verify`, `/api/v1/auth/otp/resend` | Public |
| Auth (Profile) | `GET`, `PUT` | `/api/v1/auth/me`, `/api/v1/auth/profile` | Bearer |
| Auth (Reset) | `POST` | `/api/v1/auth/forgot-password`, `/api/v1/auth/reset-password` | Public |
| Analytics | `GET` | `/api/v1/analytics/summary` | Bearer |
| Leads | `GET`, `POST` | `/api/v1/leads` | Bearer |
| Customers | `GET` | `/api/v1/customers/accounts` | Bearer |
| Pipeline / Deals | `GET`, `PATCH` | `/api/v1/deals`, `/api/v1/pipeline/deals/:id/move` | Bearer |
| Tasks | `GET`, `POST`, `PATCH` | `/api/v1/tasks`, `/api/v1/tasks/:id` | Bearer |
| Tickets | `GET`, `POST` | `/api/v1/tickets` | Bearer |
| HR | `GET`, `POST` | `/api/v1/hr/timesheets`, `/api/v1/hr/time-off` | Bearer |
| Sales & Accounting | `GET`, `POST` | `/api/v1/products`, `/api/v1/quotations`, `/api/v1/orders`, `/api/v1/purchase/orders`, `/api/v1/operations/subscriptions` | Bearer |
| Documents & Ops | `GET` | `/api/v1/documents`, `/api/v1/operations/doc-signs`, `/api/v1/operations/planning` | Bearer |
| Marketing | `GET` | `/api/v1/marketing/whatsapp`, `/api/v1/marketing/campaigns` | Bearer |
| AI & Audit | `GET`, `POST` | `/api/v1/ai/copilot/query`, `/api/v1/ai/audit-logs`, `/api/v1/reports/saved` | Bearer |
| Admin & Workflows | `GET` | `/api/v1/automation/rules`, `/api/v1/org/workforce`, `/api/v1/platform-admin/organizations` | Bearer (Role-Gated) |
| Notifications | `GET` | `/api/v1/notifications` | Bearer |
