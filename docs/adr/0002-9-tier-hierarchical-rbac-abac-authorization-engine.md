# ADR 0002: 9-Tier Hierarchical RBAC, ABAC Policy Engine & Dynamic PII Masking

## Status
**Accepted** (2026-10-14)

## Context & Problem Statement
Enterprise sales organizations possess deeply stratified authority: Platform Admins oversee multi-tenant global infrastructure, Organization Admins control company settings, Regional Managers govern territories, Sales Managers approve quotas and deal discounts, Team Leads assign tasks, and Sales Executives work individual pipelines. 

A flat role check (e.g., `user.role === 'admin'`) cannot enforce fine-grained operational guardrails (such as: only Sales Managers can approve discounts up to 20%, but discounts over 20% mandate Org Admin sign-off). Furthermore, lower-tier roles (like Sales Executives) must not have unmasked visibility into sensitive PII (Social Security Numbers, Tax IDs, full unmasked customer telephone numbers).

## Decision Drivers
1. **Granular Separation of Duties (SoD)**: Enforce distinct authority tiers across commercial, executive, and administrative functions.
2. **Context-Aware Policy Decisions (ABAC)**: Access evaluation must consider environmental parameters (e.g. requested discount percentage, record ownership, customer tier).
3. **Data Minimization & Dynamic PII Masking**: Prevent PII overexposure by dynamically redacting fields based on role clearance.
4. **Audit Trail Completeness**: Every access denial and evaluation decision must be captured for SOC2 / ISO 27001 auditability.

## Considered Options
- **Option 1: Hardcoded Controller Checks**: Check `if (user.role === 'Sales Manager')` inside individual route handlers. Disorganized, prone to omissions, impossible to audit centrally.
- **Option 2: Pure RBAC (Role-Based Access Control)**: Roles map strictly to static permissions. Incapable of evaluating dynamic attributes like numerical discount thresholds or record ownership.
- **Option 3: Hybrid Hierarchical RBAC + Attribute-Based Access Control (ABAC) + Output Masking Filter (Chosen)**: Numeric role ranking combined with an ABAC policy evaluator and JSON response redaction pipeline.

## Decision Outcome
We implemented a **Unified 9-Tier Hierarchical RBAC and ABAC Policy Engine** in `backend/src/security/authorizationPolicy.ts`.

### 1. 9-Tier Role Hierarchy
```typescript
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.PLATFORM_ADMIN]: 100,
  [UserRole.ORG_ADMIN]: 90,
  [UserRole.REGIONAL_MANAGER]: 80,
  [UserRole.DEPARTMENT_HEAD]: 70,
  [UserRole.SALES_MANAGER]: 60,
  [UserRole.TEAM_LEAD]: 50,
  [UserRole.SALES_EXECUTIVE]: 40,
  [UserRole.BDE]: 30,
  [UserRole.CUSTOMER]: 10,
};
```

### 2. Context-Aware ABAC Policy Evaluator (`AbacPolicyEngine.evaluatePolicy`)
Evaluates subject, action, resource, and contextual environment attributes:
- **Discounts**:
  - <= 10%: Auto-approvable by Sales Executive.
  - 11% - 20%: Requires minimum `Sales Manager` role clearance.
  - > 20%: Mandates `Organization Admin` approval.
- **Bulk Data Exports**: Requires `Sales Manager` or higher clearance; logs immutable audit record.
- **Cross-Tenant Guardrail**: Rejects access if `subject.tenantId !== resource.tenantId` regardless of role rank (except global Platform Admins).

### 3. Dynamic Field PII Masking (`maskPII` / `maskSensitiveFields`)
Responses returned to users below `Team Lead` have sensitive fields masked via `maskPII()`:
- `phone`: Replaced with `+1 (555) ***-8901`
- `taxId` / `ssn`: Replaced with `***-**-1234`
- `annualRevenue`: Redacted or bucketed for unauthorized external roles.

## Consequences
### Positive:
- Centralized policy logic prevents security fragmentation across endpoints.
- Compliance with GDPR Article 5(1)(c) (Data Minimization) and SOC2 CC6.3 (Least Privilege Access).
- Clear audit trails with deterministic authorization codes (`FORBIDDEN_INSUFFICIENT_ROLE`, `FORBIDDEN_CROSS_TENANT`).

### Trade-offs:
- Adding new roles requires defining both the hierarchy rank and default permission sets in `ROLE_PERMISSIONS`.
