# ARSP CRM — Comprehensive Enterprise Repository Audit & Hardening Matrix

## Executive Summary
This document represents the authoritative Phase 0 architectural audit of ARSP CRM. The audit was conducted by inspecting the active codebase across `backend/src`, `frontend/src`, `src/`, `database/init.sql`, orchestration configurations, and existing automated test suites.

---

## 1. Authoritative Architecture & Technology Stack

| Tier | Documented Specification | Actual Runnable Implementation | Status / Note |
|---|---|---|---|
| **Backend Runtime** | Node.js 22 LTS / Express / TypeScript | Node.js 22 LTS, Express 4.21, TypeScript 5.7 | **Authoritative & Runnable** |
| **Frontend Runtime** | React 19, TypeScript, Vite 8, Tailwind CSS | React 19.3, Vite 8.3, Tailwind CSS 3.4.19, Lucide, Recharts | **Authoritative & Runnable** |
| **Database Tier** | PostgreSQL 16 + pgvector (`image: pgvector/pgvector:pg16`) | PostgreSQL 16 + pgvector (`init.sql`) with resilient `crmDataCore.ts` in-memory state fallback | **Authoritative & Runnable** |
| **Event / Real-Time** | Server-Sent Events (SSE) / EventBus | Central `crmEventBus` (EventEmitter) bridged to role-specific SSE channels (`/events`) | **Functional, Needs Event Sequencing & Replay** |
| **Authorization** | 9-Tier RBAC + ABAC + Multi-Tenant Isolation | Token-based role checks with ad-hoc route middleware | **Needs Centralized Policy Engine** |
| **AI / RAG Gateway** | Permission-Aware RAG + HITL Queue + Autonomous Agents | `/api/ai/*` endpoints with rule-based assistant & HITL queue | **Needs Permission-Aware Vector RAG & Agent ACLs** |

---

## 2. Complete Module Audit Matrix

| Module / Area | Current Implementation | Requirement | Actual Status | Risks & Gaps | Target Hardening Action | Validation Method |
|---|---|---|---|---|---|---|
| **1. Multi-Tenancy & Permissions** | Route-level inline token checks in 8 route files; dev token overrides (`demo-*`) | Centralized authorization layer (RBAC + ABAC + Scopes + Field Access) | `NEEDS HARDENING` | Security risk: inconsistent bypasses, scattered policy logic, lack of cross-tenant automated guards | Create `authorizationPolicy.ts` with centralized context decoding, field-level access filtering, and cross-tenant rejection | Cross-Tenant Security Suite (Tenant A vs Tenant B URL, ID, query, body tampering) |
| **2. AI / RAG Security & Governance** | `/api/ai/query`, `/api/ai/hitl`, `/api/ai/agents` in `index.ts` | Controlled AI Gateway, permission-aware RAG, least privilege agent registry, HITL approval | `NEEDS HARDENING` | No prompt injection validation; RAG retrieval does not verify user ACL metadata; random latency/scoring in mock endpoints | Implement `aiGateway.ts` with permission-filtered RAG, agent ACL registry, HITL approval for High/Critical actions, and immutable `ai_audit_logs` | Automated AI prompt injection & unauthorized cross-tenant document retrieval tests |
| **3. Workflow & Approval Center** | Scattered approval methods in `crmDataCore.ts`, `orgAdminService.ts`, `teamService.ts` | Centralized Workflow Engine + unified Approval Center (SLA, escalation, versioning) | `NEEDS HARDENING` | Approvals split across modules without unified status lifecycle; workflows are static boolean flags | Build `workflowEngine.ts` and `approvalService.ts` supporting triggers, conditions, actions, approval authority, and escalation | End-to-end multi-step approval workflow tests (Discount 18% vs 30% escalation) |
| **4. Customer 360 & Timeline** | Canonical customer records in `crmDataCore.ts` (orders, invoices, tickets, timeline) | Unified Customer 360 context layer with strict ABAC visibility masks | `IMPLEMENTED / NEEDS HARDENING` | Customer portal could receive internal notes without explicit field-level masking | Enforce `CustomerContextBuilder` with field-level visibility (`PUBLIC_CUSTOMER` vs `INTERNAL_TEAM`) | Customer Portal data exposure verification test |
| **5. Data Quality Center** | Deduplication metric and basic HITL task in `crmDataCore.ts` and `orgAdminService.ts` | Deterministic validation + Levenshtein similarity + human-in-the-loop merge + 5-dim quality score | `PARTIALLY IMPLEMENTED` | No multi-attribute matching engine (email domain, phone, company); merges lack history preservation | Create `dataQualityService.ts` with similarity scoring, conflict detection, controlled merge with audit, and explainable quality score | Automated duplicate detection & controlled merge test with activity history retention |
| **6. Real-Time Synchronization** | Central `crmEventBus` broadcasting to 8 role SSE streams | Reliable domain events, transactional outbox pattern, reconnect replay, idempotency | `IMPLEMENTED / NEEDS HARDENING` | Stream disconnects lose events; no event sequence IDs; no idempotency tokens on write operations | Add event sequencing (`sequence_id`), in-memory ring-buffer outbox with `Last-Event-ID` catchup, and idempotency cache | SSE disconnection, reconnect replay, and duplicate event rejection tests |
| **7. Testing & Production Validation** | 3 Node.js test scripts + 2 PowerShell test suites (68+ total assertions) | Complete lifecycle, security, performance, real-time, and role test automation | `PARTIALLY IMPLEMENTED` | Some test scripts contain fragile static assertions ($110.4k vs live dynamic totals); no load/stress suite | Build master test runner `run_enterprise_validation.cjs` with 10 comprehensive test suites | Automated test execution with 100% green exit code |
| **8. Observability & Scalability** | Basic request logging and `/health` uptime endpoint | Structured telemetry, P50/P95/P99 latency tracking, AI token/cost metrics, pagination | `NEEDS HARDENING` | Missing P95/P99 metrics; collection endpoints lack standardized pagination; team lead reassign bug | Create `observabilityService.ts` with OpenTelemetry-style metrics; add pagination (`page`, `pageSize`) to all collections | Automated latency and pagination verification tests |
| **9. Revenue & Lead Intelligence** | Live multi-period analytics engine in `orgAdminService.ts` and `analyticsService.ts` | Explainable scoring, deal risk models, revenue forecasting with strict data lineage | `IMPLEMENTED / NEEDS HARDENING` | Minor `Math.random()` fallbacks in `index.ts` endpoints (/api/leads/:id/score); deal risk partially hardcoded | Replace all `Math.random()` with deterministic BANT lead scoring and deal risk formula based on real timeline recency | Real-time lead score & deal risk recalculation tests |
| **10. Implementation Registry** | Ad-hoc documentation in `README.md` | Formal machine-readable implementation registry tracking requirement vs code vs tests | `NEEDS REGISTRY` | No single machine-readable source of truth for feature readiness and test verification | Create `backend/src/core/implementationRegistry.json` and registry manager service | Schema validation and automated registry status verification |

---

## 3. Master Architecture Target

```text
                               ┌─────────────────────────────────────────────────────────┐
                               │                    CLIENT TIERS                         │
                               │  Platform Admin • Org Admin • Dept Head • Regional Mgr  │
                               │  Sales Mgr • Team Lead • Sales Exec • BDE • Customer    │
                               └────────────────────────────┬────────────────────────────┘
                                                            │ HTTP / SSE (Bearer JWT)
                                                            ▼
                               ┌─────────────────────────────────────────────────────────┐
                               │               CENTRAL AUTHORIZATION GATEWAY             │
                               │  • Tenant Isolation Guard                               │
                               │  • RBAC & ABAC Policy Engine                            │
                               │  • Field-Level Data Classification & Masking            │
                               │  • Idempotency & Rate Limiting                          │
                               └────────────────────────────┬────────────────────────────┘
                                                            │ Authorized Context
                                                            ▼
                      ┌─────────────────────────────────────┴─────────────────────────────────────┐
                      │                                                                           │
                      ▼                                                                           ▼
┌───────────────────────────────────────────┐                           ┌───────────────────────────────────────────┐
│               CORE CRM DOMAIN             │                           │             INTELLIGENCE & AI             │
│  • Leads & Lead Qualification             │                           │  • AI Gateway & Prompt Firewall           │
│  • Accounts & Customer 360                │                           │  • Permission-Aware Vector RAG            │
│  • Opportunities & Deals Pipeline         │                           │  • Explainable BANT Lead Scoring          │
│  • Products, Quotes, Proposals            │                           │  • Deal Health & Pipeline Risk Model      │
│  • Orders, Invoices, Payments             │                           │  • AI Agent Least-Privilege Registry      │
│  • Customer Support & SLA Tracking        │                           │  • Human-In-The-Loop (HITL) Queue         │
└─────────────────────┬─────────────────────┘                           └─────────────────────┬─────────────────────┘
                      │                                                                       │
                      └─────────────────────────────┬─────────────────────────────────────────┘
                                                    │ Domain Events
                                                    ▼
                               ┌───────────────────────────────────────────┐
                               │       WORKFLOW & APPROVALS ENGINE         │
                               │  • Trigger -> Condition -> Action Rules   │
                               │  • Multi-Tier Approval Authority Routing  │
                               │  • Escalation & SLA Timers                │
                               └────────────────────┬──────────────────────┘
                                                    │ Emits Domain Event
                                                    ▼
                               ┌───────────────────────────────────────────┐
                               │         UNIFIED REAL-TIME EVENT BUS       │
                               │  • Sequenced Domain Events                │
                               │  • Outbox Log & Replay on Reconnect       │
                               │  • Role-Scoped SSE Event Streams          │
                               └────────────────────┬──────────────────────┘
                                                    │
                                                    ▼
                               ┌───────────────────────────────────────────┐
                               │       OBSERVABILITY & DATA QUALITY        │
                               │  • Structured Telemetry (P50/P95/P99)     │
                               │  • Data Quality & Deduplication Center    │
                               │  • Canonical Customer Timeline            │
                               │  • Tamper-Evident Immutable Audit Log     │
                               └───────────────────────────────────────────┘
```
