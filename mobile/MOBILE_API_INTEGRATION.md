# Mobile API Integration Guide (`CRM/mobile`)

## 1. Base URL & Environment Configuration

Configured in [`lib/core/config/app_config.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/core/config/app_config.dart):

- **Production default (`APP_ENV=prod`)**: `https://crm-banagram-backend.onrender.com`
- **Local Android Emulator (`APP_ENV=dev`)**: `http://10.0.2.2:5000`
- **Explicit Override**: `--dart-define=API_BASE_URL=https://...`
- **Timeouts**: `connectTimeout = 15s`, `receiveTimeout = 25s`

`CRM/mobile` uses the existing Express backend (`CRM/backend`) with zero backend modifications.

---

## 2. HTTP Transport & Error Handling

Implemented in [`lib/core/network/api_client.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/core/network/api_client.dart):

- Supports `get`, `post`, `put`, `patch`, `delete`, and `getBytes` (for binary document downloads).
- Injects `Authorization: Bearer <jwt>` and `Content-Type: application/json` headers on authenticated requests.
- Parses backend JSON responses and normalizes errors into `ApiException(statusCode, message, code, fieldErrors)`.
- Triggers `onUnauthorized` callback automatically when HTTP `401` is returned, clearing persisted credentials and returning to the login flow.
- Surfaces HTTP `403` responses distinctly (`isForbidden`) for tenant/RBAC denials.

---

## 3. Authentication & Session Lifecycle

Implemented in [`lib/services/authentication/auth_service.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/services/authentication/auth_service.dart):

| Flow | Method | Endpoint |
| --- | --- | --- |
| Login (password or 2FA challenge) | `POST` | `/api/v1/auth/login` |
| Verify 2FA OTP | `POST` | `/api/v1/auth/otp/verify` |
| Resend OTP | `POST` | `/api/v1/auth/otp/resend` |
| Self-service Registration | `POST` | `/api/v1/auth/register` |
| Fetch Active Profile (`/me`) | `GET` | `/api/v1/auth/me` |
| Update Profile | `PUT` | `/api/v1/auth/profile` |
| Change Password | `POST` | `/api/v1/auth/change-password` |
| Forgot Password | `POST` | `/api/v1/auth/forgot-password` |
| Reset Password | `POST` | `/api/v1/auth/reset-password` |
| Logout | `POST` | `/api/v1/auth/logout` |

Note: If `/api/v1/auth/login` returns `requiresOtp: true` with a `challengeId`, `AuthService` pauses session commit and pushes `OtpVerificationScreen` until `/api/v1/auth/otp/verify` issues a valid JWT + normalized `UserModel`.

---

## 4. CRM, Role Workspace & App Module Endpoints

Implemented across [`lib/services/api/crm_api_service.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/services/api/crm_api_service.dart), [`lib/features/apps/app_catalog_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/apps/app_catalog_screen.dart), [`lib/navigation/role_nav_config.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/navigation/role_nav_config.dart), and role feature screens (**132** normalized `/api/v1/...` patterns referenced across `lib/`):

### Core Sales & Operations
- **Leads & BANT**: `GET/POST /api/v1/leads`, `PATCH/DELETE /api/v1/leads/:id`, `POST /api/v1/leads/:id/score`, `POST /api/v1/leads/:id/convert`, `POST /api/v1/leads/:id/forward`, `POST /api/v1/ai/lead-intelligence/leads/:leadId/qualification`
- **Customers & Customer 360**: `GET/POST /api/v1/customers/accounts`, `PUT/DELETE /api/v1/customers/accounts/:id`, `GET /api/v1/customers/accounts/:id/{overview,contacts,quotes,tickets,activities}`
- **Deals & Pipeline**: `GET/POST /api/v1/deals`, `PATCH/DELETE /api/v1/deals/:id`, `PATCH /api/v1/deals/:id/stage`, `PATCH /api/v1/pipeline/deals/:id/move`, `POST /api/v1/deals/:id/ai-rescue`
- **Tasks & Tickets**: `GET/POST /api/v1/tasks`, `PATCH/DELETE /api/v1/tasks/:id`, `GET/POST /api/v1/tickets`, `PATCH/DELETE /api/v1/tickets/:id`
- **HRMS**: `GET /api/v1/hr/attendance`, `POST /api/v1/hr/attendance/{check-in,check-out}`, `GET/POST /api/v1/hr/time-off`, `POST /api/v1/hr/time-off/:id/{approve,refuse}`, `GET/POST /api/v1/hr/timesheets`, `DELETE /api/v1/hr/timesheets/:id`
- **Analytics, Notifications & Search**: `GET /api/v1/analytics/{summary,kpis,lead-funnel,sales-growth}`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`, `DELETE /api/v1/notifications/:id`, `GET /api/v1/search`
- **AI & Chatter**: `POST /api/v1/ai/copilot/query`, `GET /api/v1/ai/hitl`, `POST /api/v1/ai/hitl/:id/action`, `GET /api/v1/ai/rag/search`, `GET /api/v1/ai/audit-logs`, `GET/POST /api/v1/chatter/:entityType/:entityId/messages`

### Customer Portal (Rank 1)
- `GET /api/v1/customer/{overview,products,quotations,orders,invoices,tickets}`
- `POST /api/v1/invoices/:id/pay` (SecurePay card / ACH / UPI checkout)

### 29 App Catalog Modules (`AppCatalogScreen` + `ModuleCrudScreen`)
- Products (`/api/v1/products`), Quotations (`/api/v1/quotations`), Orders (`/api/v1/orders`), Invoices (`/api/v1/invoices`), Subscriptions (`/api/v1/operations/subscriptions`), Purchase Orders (`/api/v1/purchase/orders`), Doc Sign (`/api/v1/operations/doc-signs`), Documents (`/api/v1/documents`, `downloadDocument`), Planning (`/api/v1/operations/planning`), Org Rooms (`/api/v1/operations/org-rooms`), Marketing (`/api/v1/marketing/campaigns`), WhatsApp (`/api/v1/marketing/whatsapp`), Activities (`/api/v1/activities`), Approvals (`/api/v1/approvals`), Reports (`/api/v1/reports/saved`), Automation (`/api/v1/automation/rules`), Custom Fields (`/api/v1/custom-fields/definitions`), plus links into Leads, Customers, Pipeline, Tasks, Tickets, HRMS, Customer Portal, AI Copilot, HITL Queue, Global Search, and Role Workspaces.

### Role-Specific Admin & Management Namespaces
- **Platform Admin (Rank 9)**: `/api/v1/platform-admin/{overview,health,backend/health,organizations,organizations/:id/status,permissions,security,tickets,application-creator,application-functionality,audit,configuration,realtime,reports}`
- **Organization Admin (Rank 8)**: `/api/v1/org/{overview,workforce,users,users/:id/lock,users/:id/unlock,roles,finance,profit-commission,products,orders,documents}`
- **Regional Manager (Rank 7)**: `/api/v1/regional/{overview,branches,workforce,targets,approvals,approvals/:id/action,reports}`
- **Department Head (Rank 6)**: `/api/v1/department/{overview,hierarchy,employees,assignments,finance,audit}`
- **Sales Manager (Rank 5)**: `/api/v1/sales/{overview,opportunities,targets,forecasting,approvals,approvals/:id/action}`
- **Team Lead (Rank 4)**: `/api/v1/team/{overview,work-distribution,approvals,approvals/:id/action}`
- **Executive / BDE (Ranks 2–3)**: `/api/v1/executive/{overview,permissions}`

---

## 5. Verification Status
- Verified HTTP round-trips against a live local loopback server in [`test/api_integration_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/api_integration_test.dart) covering `POST /api/v1/auth/login`, `POST /api/v1/auth/otp/verify`, `GET /api/v1/auth/me`, `GET/POST /api/v1/leads`, `PATCH /api/v1/pipeline/deals/:id/move`, `POST /api/v1/invoices/:id/pay`, and `401` token invalidation.
