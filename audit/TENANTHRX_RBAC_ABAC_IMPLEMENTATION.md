# TENANTHRX CRM — RBAC & ABAC Implementation Audit

- **Central Policy Engine**: `CRM/backend/src/security/authorizationPolicy.ts`
- **Role Normalization**: `CRM/frontend/src/utils/roleUtils.ts` (`normalizeRole`) and `UserRole` enum in `authorizationPolicy.ts`.
- **RBAC Enforcement**: `requireRoles(...)` applied on Platform Admin, Org Admin, Department, Regional, Sales, Team, Executive, and Customer routers, plus service-level rank/role guards on secondary routers.
- **ABAC Enforcement**: `AbacPolicyEngine` evaluates ownership (`assignedToId`), discount approval thresholds (`<15%` Sales Manager, `15-24.99%` Org Admin, `25%+` Platform Admin), and `maskSensitiveFields` redacts PII for lower ranks.
- **Verification**: Cross-role negative probes (`Customer -> Platform Admin / Org Admin / Sales / Automation / Sales Teams`, `SalesExec -> Platform Admin / Org Admin`) all returned `403 Forbidden`.
