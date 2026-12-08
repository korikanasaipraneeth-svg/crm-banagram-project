# Flutter API Integration Matrix

All endpoints use `ApiClient` (`lib/core/network/api_client.dart`) with `Authorization: Bearer <token>`.

- **Auth**: `POST /api/v1/auth/login`, `POST /api/v1/auth/otp/verify`, `POST /api/v1/auth/otp/resend`, `POST /api/v1/auth/forgot-password`, `GET /api/v1/auth/me`, `PUT /api/v1/auth/profile`, `POST /api/v1/auth/logout`
- **CRM**: `GET/POST /api/v1/leads`, `GET /api/v1/customers/accounts`, `GET /api/v1/deals`, `PATCH /api/v1/pipeline/deals/:id/move`, `GET/POST /api/v1/tasks`, `GET/POST /api/v1/tickets`
- **Sales & Accounting**: `GET /api/v1/products`, `GET/POST /api/v1/quotations`, `GET /api/v1/orders`, `GET /api/v1/invoices`, `POST /api/v1/invoices/:id/pay`
- **HR & Ops**: `GET/POST /api/v1/hr/timesheets`, `GET/POST /api/v1/hr/time-off`, `GET /api/v1/documents`, `GET /api/v1/approvals`, `POST /api/v1/approvals/:id/action`
- **Marketing & AI**: `GET /api/v1/marketing/whatsapp`, `GET /api/v1/marketing/campaigns`, `POST /api/v1/ai/copilot/query`
- **Admin & Analytics**: `GET /api/v1/analytics/summary`, `GET /api/v1/org/workforce`, `GET /api/v1/platform-admin/organizations`, `GET /api/v1/platform-admin/health`, `GET /api/v1/notifications`
