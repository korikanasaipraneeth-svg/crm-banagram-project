# ARSP CRM — PostgreSQL Database Tier

This directory contains the database initialization schema, extensions, and seed data for the ARSP CRM enterprise platform.

## Architecture

- **Engine**: PostgreSQL 16 (or `pgvector/pgvector:pg16` for vector RAG embeddings)
- **Multi-Tenant Isolation**: Tenant scoping enforced via `organization_id` foreign keys and Row-Level Security (RLS) policies.
- **Port**: 5432 (internal Docker network)
- **Volume**: `postgres_data` persistent named volume
- **Init Script**: `init.sql` automatically executed by PostgreSQL upon first container creation.

## Schema Overview

- `organizations`: Multi-tenant companies and plan limits
- `users`: User directory spanning all 9 organizational roles
- `leads`: Lead records with explainable AI scores (budget, need, timeline, engagement, authority)
- `forwarding_records`: Immutable BDE-to-Executive forwarding ledger
- `deals`: Pipeline deals with stage tracking and risk scoring
- `hitl_tasks`: Autonomous agent recommendations requiring human approval
- `ai_audit_logs`: Cryptographic audit trail for AI actions, token usage, and latency

## Manual Connection (via Docker)

```bash
docker exec -it arsp-crm-database psql -U postgres -d arsp_crm
```
