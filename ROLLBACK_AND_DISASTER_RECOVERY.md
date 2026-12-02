# TENANTHRX CRM — ROLLBACK & DISASTER RECOVERY

> [!CAUTION]
> **NEVER** roll back an application release using destructive database commands (`DROP TABLE`, `TRUNCATE`, or `migrate:down` on live data).

---

## 1. Application Rollback

### Backend (Render)
1. Open **Render Dashboard -> `tenanthrx-crm-backend` -> Events / Deploys**.
2. Locate the last known healthy deploy and click **Rollback to this deploy** (or redeploy the previous Git commit).
3. Verify `GET /health/ready` returns `200 OK`.

### Frontend (Vercel)
1. Open **Vercel Dashboard -> Project -> Deployments**.
2. Locate the previous production deployment, click `...` -> **Instant Rollback**.
3. Verify the custom domain serves the previous bundle and `/api/health` responds `200 OK`.

### Environment Configuration Rollback
- Restore previous environment variables in Render/Vercel dashboards and restart the service.

---

## 2. Database Disaster Recovery (PostgreSQL 16)

1. **Managed PITR (Preferred):** Use Render/Neon/Supabase Point-in-Time Recovery to restore a new database instance to the timestamp immediately prior to the incident.
2. **Logical Backup Restore:**
   ```bash
   pg_restore \
     --dbname="$RECOVERY_DATABASE_URL" \
     --no-owner \
     --no-privileges \
     --clean \
     --if-exists \
     tenanthrx_crm_backup_YYYYMMDDTHHMMSSZ.dump
   ```
3. Update `DATABASE_URL` in Render to point to the verified recovered database and restart the backend.

---

## 3. File Storage & DNS Rollback

- **Persistent Disk:** Render Persistent Disks support snapshots; restore snapshot to `/var/data/storage` if files were corrupted.
- **DNS:** Revert `CNAME`/`A` records at your DNS provider if rolling back a domain cutover.
- **Post-Rollback Verification:** Confirm login, database read/write, tenant isolation, and file downloads succeed.
