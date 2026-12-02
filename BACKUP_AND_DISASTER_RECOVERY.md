# TENANTHRX CRM — BACKUP & DISASTER RECOVERY

*(Consolidated operational reference for PostgreSQL 16, Render Persistent Disk, Vercel, and DNS)*

---

## 1. Automated & Manual Database Backups
- **Managed Backups:** Enable daily automated snapshots + Point-in-Time Recovery (PITR) on Render Managed PostgreSQL 16 (or Neon/Supabase).
- **Pre-Release Logical Dump:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --no-privileges --file="tenanthrx_crm_$(date -u +%Y%m%dT%H%M%SZ).dump"
  ```
- **Staging Restore Verification:** Always test `pg_restore` into an isolated staging DB before trusting a backup.

## 2. Persistent File Storage Backups
- Enable Render Persistent Disk snapshots on `tenanthrx-crm-storage` (`/var/data/storage`).

## 3. Rollback Procedure (Zero Destructive DB Actions)
1. **Backend:** Render Dashboard -> `tenanthrx-crm-backend` -> Rollback to previous healthy deploy.
2. **Frontend:** Vercel Dashboard -> Deployments -> Instant Rollback.
3. **Database:** Never run `migrate:down` or `DROP TABLE` on production. Use PITR or `pg_restore` into a new instance and repoint `DATABASE_URL`.
4. **Verify:** Confirm `GET /health/ready` returns `200 OK`, login works, and tenant isolation holds.
