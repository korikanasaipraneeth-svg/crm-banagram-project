# Phase 3C — Security Report

## 1. Tenant Isolation (`FORCE ROW LEVEL SECURITY`)

All 5 new Phase 3C tables (`saved_reports`, `sales_targets`, `automation_rules`, `automation_executions`, `automation_audit_history`) enforce both `ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`. Cross-tenant `SELECT` and `DELETE` under `arsp_user` were verified to return `0` rows.

## 2. SQL Injection & Export Hardening

- Pivot reporting rejects any non-allowlisted `groupBy` field with `400 INVALID_GROUP_BY` and uses parameterized queries for all filters.
- CSV exports escape leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) and set `X-Content-Type-Options: nosniff`.

## 3. RBAC & Automation Guardrails

- Customers are blocked (`403`) from reporting, forecasting, and automation endpoints.
- Sales Executives are blocked (`403`) from sharing reports tenant-wide, setting revenue targets, and creating/editing automation rules.
- Automation rules enforce loop prevention (`MAX_CORRELATION_DEPTH = 3`), idempotency keys, hourly rate caps, and optional HITL approval gates.
