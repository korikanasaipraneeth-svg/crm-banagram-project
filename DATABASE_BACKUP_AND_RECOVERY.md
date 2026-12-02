# TENANTHRX CRM — DATABASE BACKUP & RECOVERY GUIDE

**Database Engine:** PostgreSQL 16 + `pgvector`  
**Schema & Migrations:** `CRM/database/init.sql` & `CRM/database/migrations/*.up.sql`

---

## 1. Pre-Deployment Backup Procedure (Mandatory)

Before running any migration or production cutover, create a verified logical backup using `pg_dump` in custom format (`-Fc`):

```bash
# Set target connection string in shell (never commit)
export DATABASE_URL="postgresql://user:password@host:5432/arsp_crm?sslmode=require"

# Create compressed custom-format backup with timestamp
pg_dump "$DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="tenanthrx_crm_backup_$(date -u +%Y%m%dT%H%M%SZ).dump"

# Generate SHA-256 checksum for integrity verification
sha256sum tenanthrx_crm_backup_*.dump > backup.sha256
```

---

## 2. Backup Restoration Verification (Isolated Staging Test)

Always verify backups against an isolated staging database before trusting them for production:

```bash
# Restore into an empty staging database
pg_restore \
  --dbname="$STAGING_DATABASE_URL" \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  tenanthrx_crm_backup_YYYYMMDDTHHMMSSZ.dump

# Verify row counts and RLS policies
psql "$STAGING_DATABASE_URL" -c "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
psql "$STAGING_DATABASE_URL" -c "SELECT version, name, applied_at FROM schema_migrations ORDER BY version;"
```

---

## 3. Production Migration Safety Rules

1. **Idempotent Execution:** Migrations are managed via `npm run migrate:up --workspace=backend` (`backend/dist/db/migrator.js`).
2. **Duplicate `013` Resolution:** `migrator.ts` now disambiguates duplicate numeric prefixes while preserving the original `'013'` version key for existing databases.
3. **Never Run Destructive Migrations:** Do NOT run `migrate:down`, `DROP TABLE`, or `TRUNCATE` on production.
4. **Verify Migration Status First:**
   ```bash
   npm run migrate:status --workspace=backend
   ```

---

## 4. Managed Database Backup Policy

- **Automated Daily Snapshots:** Enable automated daily backups on Render Managed PostgreSQL (or Neon/Supabase) with minimum 7–30 day retention.
- **Point-in-Time Recovery (PITR):** Recommended for production tier to recover to any second prior to an incident.
- **TLS & Network Security:** Enforce `DB_SSL=true` and `ipAllowList` / private internal networking so the database is never exposed to the public internet without TLS and strong credentials.
