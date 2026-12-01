# 06 — Database QA Audit

**Methodology:** `database-testing` skill — read-only inspection of PostgreSQL 18.6 (`arsp_crm`) via `QA_AUDIT_REPORT/scripts/audit_database.cjs` (`QA_AUDIT_REPORT/evidence/database_audit.json`).

---

## 1. Environment & Extensions
- **Engine:** PostgreSQL 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)
- **Connected Role:** `arsp_user` (`rolsuper: false`, `rolbypassrls: false`)
- **Installed Extensions:** `plpgsql@1.0`, `uuid-ossp@1.1`
- **Missing Extension (`DEF-007`):** `pgvector` (`vector`) is **NOT installed**; `database/init.sql` logged `NOTICE: Vector extension not installed, skipping pgvector initialization.` Any RAG/vector search feature relying on `pgvector` is degraded or non-functional in this environment.

---

## 2. Schema, Row Counts & Seed Completeness (`DEF-014`)
- **Total Tables:** `36` base tables (`54` indexes).
- **Populated Tables:** `platform_audit_logs (86)`, `sessions (71)`, `users (13)`, `deals (9)`, `roles (9)`, `leads (8)`, `tasks (7)`, `customers (5)`, `tickets (5)`, `team_notifications (4)`, `contacts (3)`, `documents (3)`, `calendar_events (2)`, `department_tasks (2)`, `invoices (2)`, `opportunities (2)`, `orders (2)`, `organizations (2)`, `tenants (2)`, `password_resets (1)`.
- **Empty Tables (`0` rows):** `activities`, `ai_audit_logs`, `communications`, `department_attendance`, `department_documents`, `department_orders`, `forwarding_records`, `hitl_tasks`, `permissions`, `platform_configurations`, `platform_security_events`, `products`, `quotations`, `role_permissions`, `system_actions`, `timeline_events`.

---

## 3. Row-Level Security (RLS) Audit (`DEF-002`)
- **RLS Enabled (`12` tables):** `contacts`, `customers`, `deals`, `invoices`, `leads`, `opportunities`, `orders`, `products`, `quotations`, `tasks`, `tickets`, `timeline_events`.
- **Critical Gap 1 — `relforcerowsecurity = false`:** All 12 tables are owned by `postgres` with `rls_forced = false`. Connecting as `postgres` (the default in `.env.example` and `docker-compose.yml`) **bypasses all RLS policies**.
- **Critical Gap 2 — `24` tables lack RLS:** `users`, `sessions`, `password_resets`, `documents`, `calendar_events`, `department_tasks`, `platform_audit_logs`, `team_notifications`, `forwarding_records`, `hitl_tasks`, `ai_audit_logs`, etc. rely solely on application-layer `WHERE tenant_id = ...` filtering.

---

## 4. Referential Integrity & Duplicate Checks
- **Orphan Checks:** `0` orphans found on `leads_without_valid_tenant`, `customers_without_valid_tenant`, `deals_without_valid_customer`, `orders_without_valid_customer`, `invoices_without_valid_customer`, `tickets_without_valid_customer`, `users_without_valid_org`.
- **Schema Observation:** `tasks` table does not have column `assigned_to` (`column tk.assigned_to does not exist` — uses a different assignee column naming convention).
- **Duplicate Checks:** `0` duplicate emails found across `users`, `customers`, and `leads`.
