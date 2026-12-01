# 03 — Architecture and Database Plan

## 1. Migration System Decision (Phase 1)
- **Selected Approach:** Lightweight, version-controlled SQL migrations (`database/migrations/NNN_*.sql` + `NNN_*.down.sql`) executed by a dedicated `backend/src/db/migrator.ts` CLI (`npm run migrate:up`, `npm run migrate:down`, `npm run migrate:status`) tracked in a `schema_migrations` table.
- **Rationale:** Matches the existing raw `pg` Pool + `database/init.sql` stack with zero unnecessary ORM/dependency bloat, supports explicit `up` and `down` SQL scripts, preserves PostgreSQL RLS policies and triggers directly, and cleanly removes runtime DDL from `dynamicService.ts`.

## 2. Planned Schema Additions (By Phase)
- **Phase 1:** `schema_migrations`, `approvals`, `approval_audit_history` (with `tenant_id` + `FORCE ROW LEVEL SECURITY`).
- **Phase 2:** `chatter_messages`, `record_followers`, `chatter_attachments`, `activity_types`, `crm_activities`, `activity_plans`, `activity_plan_steps`, `pipeline_stages`, `lost_reasons`, `inbound_email_aliases`, `inbound_email_logs`, `customer_addresses`.
- **Phase 3:** `sales_teams`, `sales_team_members`, `assignment_rules`, `lead_scoring_rules`, `quotation_line_items` (extending `quotations`).
- **Phase 4:** `automation_rules`, `automation_executions`, `custom_field_definitions`, `saved_reports`.
