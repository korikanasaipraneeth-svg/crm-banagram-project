# TENANTHRX CRM — DATABASE MIGRATION PLAN

**Current Engine:** PostgreSQL 16 + `pgvector`  
**Target Engine:** PostgreSQL 16 + `pgvector` (Zero Engine Rewrite Required)

---

## 1. Compatibility Assessment
Because the existing application already runs on **PostgreSQL 16 + `pgvector`** (`pg` `^8.13.3`, `database/init.sql`, `database/migrations/*.up.sql`, RLS `set_config`), **no SQL dialect or schema conversion is required**.

## 2. Migration Blocker Fixed
- **Issue:** `database/migrations/` contained two files with prefix `013_`: `013_email_otp_challenges.up.sql` and `013_event_outbox_and_performance_indexes.up.sql`.
- **Fix Applied:** Updated `CRM/backend/src/db/migrator.ts` to disambiguate duplicate numeric prefixes while keeping `'013'` for the first file (backward-compatible with existing DBs), and added production `DB_SSL` TLS support to the CLI runner.

## 3. Safe Execution Sequence
1. **Backup Source DB:** `pg_dump "$SOURCE_DB_URL" --format=custom --no-owner --no-privileges --file=pre_migration.dump`
2. **Provision Staging/Target PostgreSQL 16 + `pgvector` DB.**
3. **Restore (if migrating existing data):** `pg_restore --dbname="$TARGET_DB_URL" --no-owner --no-privileges pre_migration.dump`
4. **Run Pending Migrations:**
   ```bash
   DATABASE_URL="$TARGET_DB_URL" DB_SSL=true npm run migrate:up --workspace=backend
   npm run migrate:status --workspace=backend
   ```
5. **Reconcile:** Verify table counts, `schema_migrations` rows, RLS policies (`pg_tables.rowsecurity`), and `vector` extension (`\dx`).
