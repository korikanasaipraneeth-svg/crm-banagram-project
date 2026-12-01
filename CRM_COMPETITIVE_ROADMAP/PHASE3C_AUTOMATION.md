# Phase 3C — Automation Rule Engine

## 1. Architecture & Database (`database/migrations/012_automation_rules.up.sql`)

Three tenant-isolated tables with `ENABLE` and `FORCE ROW LEVEL SECURITY`:
- `automation_rules` — Trigger, conditions, actions, `is_active`, `max_executions_per_hour`, `requires_human_approval`.
- `automation_executions` — Idempotent execution log (`UNIQUE (tenant_id, idempotency_key)`) tracking `SUCCESS`, `FAILED`, `SKIPPED_LOOP`, `DRY_RUN`, and `PENDING_APPROVAL`, plus `retry_count` and `correlation_depth`.
- `automation_audit_history` — Audit log of rule creation, updates, and toggles.

## 2. Async Execution & Safety (`backend/src/automation/automationService.ts`)

- **Non-Blocking Event Worker:** Subscribes to `crmEventBus` (`LEAD_CREATED`, `LEAD_UPDATED`, `LEAD_ASSIGNED`, `DEAL_STAGE_CHANGED`, `ACTIVITY_CREATED`, `ACTIVITY_OVERDUE`, `QUOTATION_CREATED`, `QUOTATION_STATUS_CHANGED`, `INBOUND_EMAIL_PROCESSED`) via `setImmediate`.
- **Loop Prevention & Limits:** Enforces `MAX_CORRELATION_DEPTH = 3`, blocks self-retriggering (`originRuleId === rule.id`), and enforces hourly `max_executions_per_hour`.
- **Sensitive Action Guard:** Disallows unapproved financial/permission changes; `update_field` uses strict field allowlists; `requires_human_approval` halts execution in `PENDING_APPROVAL`.
- **Dry-Run & Retry:** `POST /api/v1/automation/rules/:id/dry-run` and `POST /api/v1/automation/executions/:id/retry`.

## 3. Frontend (`frontend/src/pages/modules/WorkflowsPage.tsx`)

Upgraded [WorkflowsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/modules/WorkflowsPage.tsx) with live rule creation, enable/disable toggle, dry-run preview, failed execution retry, and audit history.
