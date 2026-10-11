# ARSP CRM — HTTP Status Codes & API Failure Audit Report
**Document ID**: `reports/arsp-audit/03-http-api-error-audit.md`  
**Date**: October 11, 2026  
**Auditor**: Principal Enterprise Reliability & Security Engineer  
**Scope**: All Backend API Endpoints, Frontend HTTP Calls, Status Code Contracts & Error Envelopes  

---

## 1. Executive Summary

This audit examined every HTTP status code, API route, and error condition in the ARSP CRM system. The backend was systematically audited to eliminate silent error swallows, raw unhandled exceptions, SQL error leakage, and contract inconsistencies across all 14 standard HTTP status codes.

All API responses are standardized under the unified `AppError` response envelope:
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "User-friendly, sanitized error message",
  "error": "User-friendly, sanitized error message",
  "errors": [],
  "requestId": "REQ-1791714287362-5X99PT",
  "timestamp": "2026-10-11T10:45:00.000Z"
}
```

---

## 2. Status Code Breakdown & Remediation Analysis

### 2.1. HTTP 400 — Bad Request
- **Pre-Audit Observations**: Unsanitized search inputs, unvalidated phone/email strings, and negative pagination numbers (`page=-1`, `limit=5000`) caused malformed SQL or memory exhaustion.
- **Root Cause**: Missing schema-level validation middleware on input boundaries.
- **Remediation**:
  - Implemented `parsePaginationAndSort()` (`backend/src/core/pagination.ts`) enforcing `page >= 1` and clamping `limit` to maximum 100 items.
  - Implemented `sanitizeString()`, `isValidEmail()`, and `isValidPhone()` (`backend/src/security/validation.ts`).
  - Returning standardized `{ code: 'VALIDATION_ERROR', errors: [...] }` without leaking stack traces.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase6_errors_forms_idempotency.cjs` & `test_phase12_search_filters_pagination.cjs`).

---

### 2.2. HTTP 401 — Unauthorized
- **Pre-Audit Observations**: Production endpoints accepted mock JWT tokens or unverified authentication headers; expired sessions caused unhandled crashes.
- **Root Cause**: Bypasses in auth middleware when `ENABLE_DEMO_AUTH` was loosely checked.
- **Remediation**:
  - `authenticateToken` strictly verifies JWT cryptographic signatures using `JWT_SECRET`.
  - Blocks server startup if `ENABLE_DEMO_AUTH=true` is set in production mode (`process.env.NODE_ENV === 'production'`).
  - Standardized `{ code: 'UNAUTHORIZED', message: 'Authentication required' }`.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase1_auth.cjs`).

---

### 2.3. HTTP 403 — Forbidden
- **Pre-Audit Observations**: Missing role boundaries allowed lower-tier sales executives to trigger executive discount approvals; cross-tenant query access wasn't strictly blocked.
- **Root Cause**: Relying on frontend button visibility rather than enforcing ABAC/RBAC policy in backend controllers.
- **Remediation**:
  - `requireRole()` and `AbacPolicyEngine.canApproveDiscount()` enforced across all 8 canonical roles.
  - Enforced tenant boundary checks (`getAuthorizedTenantId`) preventing cross-tenant access. Returns HTTP 403 with `CROSS_TENANT_VIOLATION`.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase1_auth.cjs` & `test_phase2_multitenant.cjs`).

---

### 2.4. HTTP 404 — Not Found
- **Pre-Audit Observations**: Direct browser reloads on nested routes (e.g. `/customer/workspace`, `/platform/application-health`) returned 404; missing fallback routes.
- **Root Cause**: Missing SPA rewrite fallback in server and mismatched dual-prefix routing (`/api` vs `/api/v1`).
- **Remediation**:
  - Normalized all backend route controllers to support both `/api/v1/*` and `/api/*` dual routing.
  - Configured standardized API 404 fallback handler returning `{ code: 'NOT_FOUND', message: 'API route not found' }`.
  - In Vite development and production, configured SPA index rewrite fallback for all deep routes.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase4_routing_dashboards.cjs`).

---

### 2.5. HTTP 405 — Method Not Allowed
- **Pre-Audit Observations**: Inconsistent HTTP method usage between frontend clients (`POST` vs `PATCH` for deal stage updates).
- **Root Cause**: Frontend client called `PUT` while backend only exposed `POST` and `PATCH`.
- **Remediation**:
  - Standardized state transitions on `PATCH /api/v1/deals/:id` and `PATCH /api/v1/tasks/:id/status`.
  - Frontend API clients updated to use matching HTTP verbs.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase8_opportunities_pipeline.cjs`).

---

### 2.6. HTTP 409 — Conflict & Idempotency
- **Pre-Audit Observations**: Rapid double-clicking on payment submission created duplicate invoice payments and conflicting records.
- **Root Cause**: Missing idempotency key tracking and distributed locking.
- **Remediation**:
  - Built `checkIdempotency()` middleware (`backend/src/security/idempotency.ts`) tracking `Idempotency-Key` headers.
  - Replays previous response on duplicate requests within a 120-second cache window.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase6_errors_forms_idempotency.cjs`).

---

### 2.7. HTTP 413 — Payload Too Large
- **Pre-Audit Observations**: Large base64 document uploads crashed Express with `PayloadTooLargeError`.
- **Remediation**:
  - Explicitly configured `express.json({ limit: process.env.JSON_PAYLOAD_LIMIT || '10mb' })` and `express.urlencoded({ limit: '10mb' })`.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase5_documents_and_alerts.cjs`).

---

### 2.8. HTTP 429 — Too Many Requests
- **Pre-Audit Observations**: Unlimited auth endpoint requests allowed brute-force password guessing.
- **Remediation**:
  - Configured `createRateLimiter` middleware (`backend/src/middleware/payloadMiddleware.ts`) on `/api/v1/auth` (100 reqs / 15 min in prod), `/api/v1/ai` (30 reqs / min), and `/api` (300 reqs / min).
  - Returns HTTP 429 with `RATE_LIMIT_EXCEEDED` and `Retry-After` header.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase6_errors_forms_idempotency.cjs`).

---

### 2.9. HTTP 500 — Internal Server Error
- **Pre-Audit Observations**: Raw PostgreSQL database errors and stack traces were sent to clients; unhandled promise rejections crashed the process.
- **Root Cause**: Generic `catch (err) { res.status(500).json(err) }` leaking database credentials and internal query strings.
- **Remediation**:
  - Integrated `redactSensitiveData` (`backend/src/security/redactor.ts`) and global error handler middleware.
  - Sanitizes internal SQL errors, masks credentials, and logs securely with trace IDs.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase6_errors_forms_idempotency.cjs` & `test_phase14_performance_security.cjs`).

---

### 2.10. HTTP 502, 503, 504 — Service Availability & Socket Resets
- **Pre-Audit Observations**: Aborted client SSE streams and browser page navigations produced `ECONNRESET` and `EPIPE` unhandled exceptions.
- **Remediation**:
  - Added process-level exception guards ignoring harmless socket aborts (`ECONNRESET`, `EPIPE`, `ECONNABORTED`).
  - Added graceful shutdown handler draining PostgreSQL connection pool on `SIGTERM` / `SIGINT`.
  - Configured Vite reverse proxy to return friendly 502 JSON on upstream restarts rather than raw proxy socket crashes.
- **Verified Status**: **FIXED & VERIFIED** (Tested in `test_phase11_realtime_notifications.cjs` & `test_phase15_final_regression_audit.cjs`).

---

## 3. HTTP Error Verification Matrix

| Status Code | Primary Cause | Remediation Mechanism | Test Suite | Result |
|:---:|:---|:---|:---|:---:|
| **400** | Malformed input / pagination bounds | Validation middleware & pagination caps | `test_phase12_search_filters_pagination.cjs` | **PASSED** |
| **401** | Missing / invalid JWT token | Strict cryptographic JWT verification | `test_phase1_auth.cjs` | **PASSED** |
| **403** | Unauthorized role / cross-tenant | RBAC policy engine & tenant guards | `test_phase2_multitenant.cjs` | **PASSED** |
| **404** | Missing API endpoint / deep route | Dual `/api` & `/api/v1` routes + SPA fallback | `test_phase4_routing_dashboards.cjs` | **PASSED** |
| **409** | Duplicate submission | Idempotency key cache with payload hash | `test_phase6_errors_forms_idempotency.cjs` | **PASSED** |
| **413** | Exceeded upload limit | 10MB payload limit configuration | `test_phase5_documents_and_alerts.cjs` | **PASSED** |
| **429** | Endpoint request flooding | Sliding window rate limiting middleware | `test_phase6_errors_forms_idempotency.cjs` | **PASSED** |
| **500** | Uncaught exceptions / query crash | Global error handler with data redaction | `test_phase14_performance_security.cjs` | **PASSED** |
| **503** | Server shutting down / DB offline | Graceful shutdown & health check probes | `test_phase15_final_regression_audit.cjs` | **PASSED** |
