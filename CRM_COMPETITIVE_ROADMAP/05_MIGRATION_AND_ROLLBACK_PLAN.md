# 05 — Migration and Rollback Plan

## Principles
1. Every schema change is delivered as a paired `NNN_description.up.sql` and `NNN_description.down.sql` in `database/migrations/`.
2. `schema_migrations` records `version`, `name`, `checksum`, and `applied_at`.
3. Production deploys must back up the database (`scripts/backup_database.cjs`) prior to running `migrate:up`.
4. `down.sql` scripts must cleanly revert newly created tables/indexes/policies without touching pre-existing data.
5. No runtime DDL (`CREATE TABLE IF NOT EXISTS ...` inside request or startup paths like `DynamicService.initSchema()`).
