# TENANTHRX CRM — PRODUCTION MONITORING GUIDE

---

## 1. Built-In Health & Observability Endpoints

The backend exposes production-ready health and readiness endpoints (`CRM/backend/src/index.ts`):
- **Liveness:** `GET /health/live` (process alive)
- **Readiness:** `GET /health/ready` (verifies PostgreSQL connectivity, pool gauges, and latency; configured as Render `healthCheckPath`)
- **General Health:** `GET /health` and `GET /api/v1/health`

---

## 2. Key Metrics to Monitor

| Metric | Target / Threshold | Where to Monitor |
| :--- | :--- | :--- |
| **HTTP 5xx Error Rate** | `< 0.1%` | Render Metrics & Logs / Vercel Analytics |
| **API P95 Latency** | `< 300ms` | Render Metrics / `ObservabilityService` |
| **DB Query Latency** | `< 250ms` (`getDbStatus` marks `degraded` > 250ms) | Managed PostgreSQL Dashboard / `/health/ready` |
| **DB Connection Pool** | `waitingCount == 0`, `totalCount <= 20` | `/health/ready` pool gauges (`totalCount`, `idleCount`, `waitingCount`) |
| **CPU & Memory** | `< 80%` sustained | Render Service Metrics |
| **Disk Usage** | `< 80%` of Persistent Disk (`/var/data/storage`) | Render Disk Metrics |
| **Uptime** | `99.9%+` | External uptime monitor polling `/health/ready` every 60s |

---

## 3. Maintenance & Alerting

1. **Uptime Alerts:** Configure an external uptime monitor (e.g., Better Stack, UptimeRobot, or Pingdom) on `https://<your-domain>/health/ready`.
2. **Database Maintenance:** Monitor PostgreSQL table bloat, `crm_event_outbox` growth, and expired `email_otp_challenges` rows.
3. **Log Retention:** Ensure Render log streams are monitored for `[DB POOL ERROR]`, `[UNCAUGHT EXCEPTION]`, `CSRF_BLOCKED`, and `5xx` responses without exposing PII or credentials.
