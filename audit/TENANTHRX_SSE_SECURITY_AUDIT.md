# TENANTHRX CRM — SSE & Real-Time Event Security Audit

- **Endpoint**: `/api/v1/realtime/ticket` (single-use ticket) and `/api/v1/realtime/stream` (`backend/src/index.ts`).
- **Tenant Isolation**: Cross-tenant `x-tenant-id` / `query.tenantId` rejected with `403 CROSS_TENANT_VIOLATION`; `getEventsSince(lastSeq, user.tenantId)` and `onLiveEvent` filter by `user.tenantId`.
- **Role Isolation Hardening**: Added `isCustomerUser` guard in `onLiveEvent` (`backend/src/index.ts`) so `Customer / Client` connections only receive customer-scoped events (`CUSTOMER_*`, `TICKET_*`, `ORDER_*`, `INVOICE_*`, `PAYMENT_*`, `QUOTATION_*`, or matching `customerId`/`userId`), preventing internal `LEAD_*`/`AUDIT_*` event leakage.
