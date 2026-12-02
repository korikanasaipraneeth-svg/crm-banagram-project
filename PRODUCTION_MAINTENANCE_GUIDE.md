# TENANTHRX CRM — PRODUCTION MAINTENANCE GUIDE

---

## 1. Health & Uptime Monitoring
- **Readiness Endpoint:** `GET /health/ready` (checks PostgreSQL connectivity, latency, and `pg.Pool` gauges).
- **Liveness Endpoint:** `GET /health/live`.
- **Alerting:** Configure an external uptime monitor polling `https://<your-domain>/health/ready` every 60s.

## 2. Routine Maintenance
- **Database Pool & Latency:** Monitor `totalCount`, `idleCount`, `waitingCount`, and query latency (`> 250ms` flags `degraded`).
- **Disk Capacity:** Monitor `/var/data/storage` usage on Render Persistent Disk; expand disk before reaching 85% capacity.
- **Security & Dependencies:** Review GitHub Actions `npm audit` output and rotate `JWT_SECRET` / `ENCRYPTION_SALT` only with planned session invalidation.
- **Controlled Releases:** Push to `main` -> `validate-and-build` CI job -> `deploy-staging` -> manual approval gate -> `deploy-production`.
