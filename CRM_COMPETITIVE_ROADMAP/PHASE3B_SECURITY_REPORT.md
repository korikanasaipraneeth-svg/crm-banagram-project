# Phase 3B — Security Report

## 1. Tenant Isolation (`FORCE ROW LEVEL SECURITY`)

All 11 new Phase 3B tables enforce both `ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` (`tenant_id = current_setting('app.current_tenant_id', true)`):
- Inbound Email: `inbound_email_accounts`, `inbound_emails`, `inbound_email_failures`
- Sales Teams & Assignment: `sales_teams`, `sales_team_members`, `lead_assignment_rules`, `lead_assignment_history`, `lead_team_assignments`
- Lead Scoring: `lead_scoring_configs`, `lead_scoring_rules`, `lead_score_history`

Verified under the non-superuser application role `arsp_user`: cross-tenant `SELECT`, `UPDATE`, and `DELETE` return `0` rows.

## 2. Webhook & Secret Protection

- `inbound_email_accounts.webhook_secret` is stored server-side only and masked on all `GET /api/v1/email/accounts` responses.
- `POST /api/v1/email/inbound/webhook/:tenantId/:accountId` requires a valid HMAC-SHA256 signature (`crypto.timingSafeEqual`) over the raw request body (`401 INVALID_WEBHOOK_SIGNATURE` on mismatch).
- Email attachments undergo `validateMagicBytes` and `getMaxAttachmentBytes()` checks before disk storage.

## 3. RBAC & Concurrency Controls

- Mailbox management, ingestion failure retry/ignore, sales team/rule creation, lead reassignment, and manual score overrides are restricted to authorized manager/lead roles (`403 FORBIDDEN` for `Sales Executive` and `Customer`).
- Concurrent lead assignments use PostgreSQL `FOR UPDATE` row locks on both `leads` and `sales_teams` to prevent double-assignment or round-robin cursor race conditions.
