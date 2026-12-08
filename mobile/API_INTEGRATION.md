# API Integration Reference

All mobile API calls go through `lib/core/network/api_client.dart` with `Authorization: Bearer <token>` and automatic `401` session clearing.

| Module | Method | Endpoint | Auth |
|---|---|---|---|
| Auth | `POST` | `/api/v1/auth/login` | Public |
| Auth (2FA) | `POST` | `/api/v1/auth/otp/verify`, `/api/v1/auth/otp/resend` | Public |
| Auth | `POST` | `/api/v1/auth/forgot-password` | Public |
| Auth | `GET`, `PUT` | `/api/v1/auth/me`, `/api/v1/auth/profile` | Bearer |
| Auth | `POST` | `/api/v1/auth/logout` | Bearer |
| Dashboard | `GET` | `/api/v1/analytics/summary` | Bearer |
| Leads | `GET`, `POST` | `/api/v1/leads` | Bearer |
| Customers | `GET` | `/api/v1/customers/accounts` | Bearer |
| Pipeline | `GET` | `/api/v1/deals` | Bearer |
| Pipeline | `PATCH` | `/api/v1/pipeline/deals/:id/move` | Bearer |
| Tasks | `GET`, `POST` | `/api/v1/tasks` | Bearer |
| Tasks | `PATCH` | `/api/v1/tasks/:id` | Bearer |
| Tickets | `GET`, `POST` | `/api/v1/tickets` | Bearer |
| HR | `GET`, `POST` | `/api/v1/hr/timesheets`, `/api/v1/hr/time-off` | Bearer |
| Notifications | `GET` | `/api/v1/notifications` | Bearer |
