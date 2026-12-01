# 03 — API QA Audit

**Methodology:** `api-testing` skill — live HTTP requests against `http://localhost:5000` (`QA_AUDIT_REPORT/scripts/audit_api_security.cjs`), validating status codes, response shapes, headers, auth/RBAC, malformed payloads, and latency.

---

## 1. Authentication, Contract & Error Handling

| Check | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|
| Valid Login (all 9 roles) | `POST /api/v1/auth/login` | `200` + JWT, no `passwordHash` | `200`, JWT issued, no hash exposed | **PASS** |
| Invalid Password | `POST /api/v1/auth/login` | `401` | `401` | **PASS** |
| Malformed JSON Body | `POST /api/v1/auth/login` | `400`, no stack trace | `400`, no stack trace leaked | **PASS** |
| Logout Token Revocation | `POST /api/v1/auth/logout` → `GET /api/v1/auth/me` | `200` then `401` | `200` then `401` | **PASS** |
| Leads CRUD Lifecycle | `/api/v1/leads` (`POST`→`GET`→`PATCH`→`DELETE`→`GET`) | `201`, `200`, `200`, `200/204`, `404` | `201`, `200`, `200`, `200`, `404` | **PASS** |
| Platform Admin Tenants | `GET /api/v1/platform-admin/tenants` | `200` for Platform Admin | **`404 Not Found`** | **FAIL (`DEF-005`)** |

---

## 2. Unauthenticated Endpoint Exposure Check

| Endpoint | Unauthenticated Status | Content-Type | Latency (ms) | Assessment |
|---|---|---|---|---|
| `GET /health` | `200` | `application/json` | `46.72` | Expected (health probe) |
| `GET /health/live` | `200` | `application/json` | `8.15` | Expected (liveness probe) |
| `GET /health/ready` | `200` | `application/json` | `5.37` | Expected (readiness probe) |
| `GET /metrics` | **`200`** | `text/plain` | `6.68` | **FAIL (`DEF-004`)** — Prometheus metrics exposed publicly |
| `GET /api/docs` | **`200`** | `text/html` | `4.87` | **FAIL (`DEF-004`)** — API docs exposed without auth |
| `GET /api/docs/openapi.json` | **`200`** | `application/json` | `18.77` | **FAIL (`DEF-004`)** — Full OpenAPI schema exposed without auth |
| `GET /api/v1/observability/alerts` | **`200`** | `application/json` | `5.94` | **FAIL (`DEF-004`)** — Alert rules exposed without auth |
| `GET /api/v1/observability/cache` | **`200`** | `application/json` | `3.98` | **FAIL (`DEF-004`)** — Cache telemetry exposed without auth |
| `GET /api/v1/core/sync-status` | `401` | `application/json` | `2.38` | Protected |
| `GET /api/v1/leads` | `401` | `application/json` | `2.97` | Protected |
| `GET /api/v1/customers` | `401` | `application/json` | `4.06` | Protected |
| `GET /api/v1/platform-admin/tenants` | `401` | `application/json` | `3.76` | Protected |
| `GET /api/v1/organization-admin/users` | `401` | `application/json` | `4.08` | Protected |

---

## 3. Response Headers & CORS Validation
- `x-content-type-options`: `nosniff`
- `x-frame-options`: `DENY`
- `strict-transport-security`: `max-age=31536000; includeSubDomains; preload`
- `x-powered-by`: `null` (stripped by Helmet)
- `content-security-policy`: `default-src 'self'; ... style-src 'self' 'unsafe-inline'; ...`
- `cache-control`: `null` (not explicitly set to `no-store` on `/health/live` or API JSON responses)
- CORS test (`Origin: https://evil.example.com` on `GET /api/v1/leads`): returned `401` with `access-control-allow-origin: null` (rejected).

Evidence: `QA_AUDIT_REPORT/evidence/api_security_audit.json`.
