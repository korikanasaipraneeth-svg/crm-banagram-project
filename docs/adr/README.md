# Architecture Decision Records (ADRs)

This directory documents the key architectural decisions made in the development and enterprise hardening of the **ARSP CRM** platform.

Each record follows the standard lightweight Architecture Decision Record format:
- **Title**: Sequenced decision title.
- **Status**: [Accepted | Deprecated | Superseded]
- **Context & Problem Statement**: The engineering, security, or business problem requiring architectural alignment.
- **Decision Drivers**: Core technical and regulatory requirements.
- **Considered Options**: Evaluated alternatives.
- **Decision Outcome**: Chosen architecture, design rationale, and implementation details.
- **Consequences**: Positive effects, trade-offs, and compliance considerations.

---

## Index of Decisions

| ADR | Title | Status | Date |
| :--- | :--- | :--- | :--- |
| [ADR-0001](0001-multi-tenant-row-level-security-and-tenant-isolation.md) | Multi-Tenant Row-Level Security (RLS) & Physical-Logical Data Isolation | Accepted | 2026-10-14 |
| [ADR-0002](0002-9-tier-hierarchical-rbac-abac-authorization-engine.md) | 9-Tier Hierarchical RBAC, ABAC Policy Engine & Dynamic PII Masking | Accepted | 2026-10-14 |
| [ADR-0003](0003-server-sent-events-sse-over-websockets-for-realtime-sync.md) | Server-Sent Events (SSE) with Outbox Replay for Real-Time Notification Stream | Accepted | 2026-10-14 |
| [ADR-0004](0004-grounded-rag-ai-security-gateway-and-hitl-guardrails.md) | Grounded RAG AI Security Gateway, Prompt Injection Firewall & HITL Interception | Accepted | 2026-10-14 |
| [ADR-0005](0005-fail-fast-zod-environment-validation-and-graceful-drain.md) | Fail-Fast Declarative Zod Environment Schema & Zero-Downtime Connection Draining | Accepted | 2026-10-14 |
