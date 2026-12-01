# 05 — Performance & Latency Audit

**Methodology:** `performance-testing` skill — browser Navigation/Paint/LayoutShift telemetry via Playwright, network waterfall inspection, API latency profiling, and PostgreSQL `EXPLAIN (ANALYZE, FORMAT JSON)` query plan checks.

---

## 1. Frontend Web Performance (Landing Page `http://localhost:3003/`, Vite Dev Mode)

| Metric | Measured Value | Threshold (Good) | Status | Probable Source / Bottleneck |
|---|---|---|---|---|
| **TTFB** | `435 ms` | ≤ 800 ms | Good | Vite dev server response |
| **DOM Content Loaded** | `2157 ms` | — | Needs Improvement | `242` unbundled ESM static module requests in dev mode |
| **Load Complete** | `2164 ms` | — | Needs Improvement | Same as above |
| **FCP (First Contentful Paint)** | **`3132 ms`** | ≤ 1800 ms | **Poor (`DEF-010`)** | Client-side React hydration + 242 ESM requests in dev mode |
| **CLS (Cumulative Layout Shift)** | `0` | ≤ 0.1 | Good | Stable initial layout |
| **JS Heap Used** | `35.16 MB` | — | Normal | Reasonable memory footprint |

*Note:* Production bundle (`vite build`) and field INP/CrUX were not measured during this audit-only pass against the dev server.

---

## 2. Network Waterfall & Duplicate API Calls (`DEF-008`)

On `/app/dashboard` initial mount (observed in Playwright network log):
- **3x duplicate requests** on mount for:
  - `GET /api/v1/leads`
  - `GET /api/v1/deals`
  - `GET /api/v1/products`
  - `GET /api/v1/orders`
  - `GET /api/v1/invoices`
  - `GET /api/v1/tickets`
  - `GET /api/v1/customer-account/accounts`
- **2x duplicate requests** on mount for:
  - `GET /api/crm/notifications`
  - `GET /api/v1/organization-admin/reports?period=30D`
  - `GET /api/v1/platform-admin/dashboard/overview`
  - `POST /api/v1/realtime/ticket` (failing `403`)

**Probable Root Cause:** Un-deduplicated `useEffect` data-fetching hooks across `AuthContext` / `CRMDataContext` / dashboard components combined with React 19 StrictMode double-invocation.

---

## 3. Backend API & Database Query Latency

- **Login Latency (`POST /api/v1/auth/login`):**
  - Platform Admin: **`582.08 ms`** (run 2) / **`795.79 ms`** (run 1) (`DEF-013` — probable cause: synchronous/heavy `scrypt` password hashing + DB session write).
  - Organization Admin: `152.55 ms`.
- **Health & Observability Endpoints:** `3.98 ms` – `46.72 ms`.
- **Existing Phase J Benchmark (observed in `run_all_remediation_tests.cjs`):** 1,000 concurrent requests achieved `390.1 RPS`, `p95 = 109.88 ms`, `5.2 MB` heap growth.
- **Database `EXPLAIN (ANALYZE, FORMAT JSON)` (on small seed dataset):**
  - `leads_by_tenant`: `Limit` (`1.651 ms`)
  - `customers_by_tenant`: `Limit` (`0.069 ms`)
  - `deals_by_tenant_stage`: `Seq Scan` (`0.051 ms` — expected on 9 rows, monitor at scale)
  - `users_by_email`: `Seq Scan` (`0.049 ms` — expected on 13 rows, verify index usage at scale)
