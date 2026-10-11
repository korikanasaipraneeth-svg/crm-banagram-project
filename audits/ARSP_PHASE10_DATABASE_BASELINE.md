# ARSP CRM - DATABASE SCHEMA BASELINE

## Current PostgreSQL Schema
The `arsp_crm` database is initialized with the following core tables:
- `organizations`
- `tenants`
- `users`
- `customers`
- `leads` (MIGRATED TO PG)
- `opportunities`
- `timeline_events`
- `tickets`

## RLS Status
- `FORCE ROW LEVEL SECURITY` applied to `leads`, `customers`, `opportunities`, `tickets`, `timeline_events`.
- Policy defined: `USING (tenant_id = current_setting('app.tenant_id', true))`.
