# ARSP CRM Enterprise SOC2 Type II Compliance & Audit Readiness Guide

## 1. Compliance Framework & Executive Overview

This document provides external auditors and enterprise compliance teams with direct evidence mapping between the **AICPA SOC 2 Type II Trust Services Criteria (Security, Availability, Processing Integrity, Confidentiality, Privacy)** and the technical controls implemented within the **ARSP CRM** monorepo.

---

## 2. Trust Services Criteria (TSC) Control Mapping

### Category 1: Security (Common Criteria 6.x – Logical and Physical Access Controls)

| TSC Identifier | AICPA Requirement | ARSP CRM Technical Implementation | Evidence Source / Verification |
| :--- | :--- | :--- | :--- |
| **CC6.1** | Restrict logical access to authorized users based on least privilege. | **9-Tier Hierarchical RBAC & ABAC Engine**: Permissions evaluated at gateway level. Users restricted to designated roles (Platform Admin down to Customer). | `backend/src/auth/authorizationEngine.ts`, `docs/adr/0002-*.md` |
| **CC6.2** | User authentication, identity verification & credentials management. | **Argon2id/Bcrypt Password Hashing & Signed JWTs**: Tokens contain cryptographically verified `userId`, `tenantId`, and `role`. | `backend/src/auth/authRouter.ts`, `backend/src/config/env.ts` |
| **CC6.3** | Access rights revoked/modified upon role change; multi-tenant isolation. | **PostgreSQL Row-Level Security (RLS) & Tenant Isolation**: Physical and logical database isolation enforcing `tenant_id` session setting. Cross-tenant access triggers 403 `TENANT_ACCESS_FORBIDDEN`. | `database/init.sql`, `backend/src/db.ts`, `docs/adr/0001-*.md` |
| **CC6.6** | Perimeter defense and network boundary protection. | **Helmet HTTP Security Headers & Origin Whitelisting**: Disables `x-powered-by`, enforces strict Content-Security-Policy (CSP), and restricts CORS to authorized domains. | `backend/src/index.ts` lines 80–140 |
| **CC6.7** | Secure transmission of data across public networks. | **TLS 1.3 Encryption & HSTS**: Enforced HTTPS redirection, secure cookies (`SameSite=Strict`, `Secure=true`), and non-buffering SSE streaming. | `docker/nginx.conf`, `docs/DEPLOYMENT_RUNBOOK.md` |
| **CC6.8** | Prevention of injection attacks and unauthorized code execution. | **Parameterized SQL Queries & Grounded RAG Gateway**: 100% of SQL statements utilize parameter placeholders (`$1, $2`). AI prompts undergo adversarial regex sanitization. | `backend/src/ai/ragEngine.ts`, `docs/adr/0004-*.md` |

---

### Category 2: Availability (A1.x – System Operations and Resilience)

| TSC Identifier | AICPA Requirement | ARSP CRM Technical Implementation | Evidence Source / Verification |
| :--- | :--- | :--- | :--- |
| **A1.1** | Environmental controls, capacity planning, and redundant components. | **Multi-AZ Infrastructure with Automated Failover**: Stateless Node.js compute replicas behind load balancers with active-standby PostgreSQL replication. | `docs/DISASTER_RECOVERY_AND_HA.md` |
| **A1.2** | Data backup, recovery, and point-in-time restoration. | **Continuous WAL Archiving & Automated Daily Snapshots**: RPO < 5 minutes, RTO < 15 minutes. Daily automated SHA256 backup verification. | `docs/DATABASE_OPERATIONS_AND_BACKUP.md`, `scripts/backup_database.cjs` |
| **A1.3** | Graceful shutdown and zero-downtime maintenance. | **Graceful Drain Controller with Dual Health Probes**: `/health/live` vs `/health/ready` probe separation, fast-fail 503 during drain, and database pool draining. | `backend/src/index.ts`, `docs/adr/0005-*.md` |

---

### Category 3: Processing Integrity (PI1.x – System Operations and Input/Output Accuracy)

| TSC Identifier | AICPA Requirement | ARSP CRM Technical Implementation | Evidence Source / Verification |
| :--- | :--- | :--- | :--- |
| **PI1.1** | Data input accuracy, completeness, and schema validation. | **Strict Zod Environment & Payload Validation**: All inbound payloads, environment variables, and schema models validated with fail-fast Zod contracts. | `backend/src/config/env.ts` |
| **PI1.2** | Automated error detection and Human-In-The-Loop guardrails. | **Two-Phase HITL Protocol for AI Actions**: High-risk mutations (discounts, deal status, lead deletion) generate approval tickets requiring human digital sign-off. | `backend/src/ai/ragEngine.ts`, `docs/adr/0004-*.md` |
| **PI1.4** | Idempotent transaction execution and outbox replay. | **Transactional Outbox & Idempotent Database Schema**: Real-time events stored in `events_outbox` table with monotonic sequence IDs and outbox replay. | `backend/src/realtime/realtimeManager.ts`, `docs/adr/0003-*.md` |

---

### Category 4: Confidentiality & Privacy (C1.x / P1.x – Sensitive Data Protection)

| TSC Identifier | AICPA Requirement | ARSP CRM Technical Implementation | Evidence Source / Verification |
| :--- | :--- | :--- | :--- |
| **C1.1** | Confidential data identified and protected against unauthorized disclosure. | **Dynamic PII Masking Engine**: Automatically redacts phone numbers, email addresses, and identification numbers based on user role authorization tier. | `backend/src/utils/masking.ts`, `docs/adr/0002-*.md` |
| **C1.2** | Cryptographic protection of sensitive records at rest and in transit. | **AES-256 Symmetric Encryption**: Tenant integration tokens, webhook secrets, and database backups encrypted with AES-256-CBC and PBKDF2 key derivation. | `backend/src/utils/crypto.ts`, `scripts/backup_database.cjs` |
| **P1.1** | Privacy notice and consent tracking. | **Comprehensive Audit Trail**: Every data access, modification, export, or deletion event immutably recorded in `audit_logs` with trace ID correlation. | `backend/src/audit/auditLogger.ts` |

---

## 3. Auditor Evidence Gathering Runbook

When an auditor requests empirical evidence of control operation, execute the following commands:

### Evidence 1: Audit Log Integrity Verification
```sql
-- Query immutable audit trail for cross-tenant access attempts
SELECT id, action, user_id, tenant_id, ip_address, created_at
FROM audit_logs
WHERE action LIKE '%ACCESS%' OR action LIKE '%AUTH%'
ORDER BY created_at DESC
LIMIT 50;
```

### Evidence 2: Backup & Checksum Verification
```bash
# Execute automated backup verification script to generate fresh integrity manifest
node scripts/backup_database.cjs
# Inspect backups/arsp_crm_manifest_*.json and corresponding .sha256 file
```

### Evidence 3: Strict Static Type & Regression Test Evidence
```bash
# Verify zero compilation or type safety violations
npm run typecheck

# Verify zero regression test failures across all 25 suites
npm run test:remediation
```

### Evidence 4: Live API Contract & Security Header Inspection
```bash
# Verify live OpenAPI contract is operational
curl -I http://localhost:5000/api/docs/openapi.json
# Verify Helmet security headers (CSP, X-Content-Type-Options, etc.)
curl -I http://localhost:5000/health/live
```
