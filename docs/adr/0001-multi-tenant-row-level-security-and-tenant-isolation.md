# ADR 0001: Multi-Tenant Row-Level Security (RLS) & Physical-Logical Data Isolation

## Status
**Accepted** (2026-10-14)

## Context & Problem Statement
ARSP CRM is an enterprise-grade multi-tenant platform designed to serve diverse organizations, enterprises, and regional divisions on shared physical infrastructure. Cross-tenant data leakage (CWE-200 / CWE-284) represents a fatal security vulnerability that would immediately breach SOC2 Type II, ISO 27001, and GDPR compliance. Relying solely on application-level filtering (`WHERE tenant_id = $1`) in application code is prone to human error, regression leaks, and ORM bypasses.

## Decision Drivers
1. **Zero Data Leakage Tolerance**: Absolute logical isolation across tenants.
2. **Fail-Closed Architecture**: If an application query omits tenant scope, the persistence layer must return 0 records rather than all records.
3. **Database-Level Defense in Depth**: Enforce isolation inside the PostgreSQL database engine.
4. **Performance & Operational Efficiency**: Support pooled connections without requiring individual database instances per tenant.

## Considered Options
- **Option 1: Database-per-tenant**: Separate physical database per client. High isolation, but excessive operational overhead, high idle connection costs, and difficult global schema migrations.
- **Option 2: Schema-per-tenant**: One schema per tenant within a single database. High complexity in connection routing and cross-schema migration scripts.
- **Option 3: Shared Database + Application-level WHERE filter only**: Low complexity, but high vulnerability to developer mistakes and IDOR flaws.
- **Option 4: Shared Database + PostgreSQL Row-Level Security (RLS) + Session Variable Binding (Chosen)**: Tables share schemas with a mandatory `tenant_id` column; queries set session settings `app.tenant_id` and RLS policies fail closed.

## Decision Outcome
We adopted **Option 4: Shared Database with PostgreSQL Row-Level Security (RLS)** combined with application-level security policies.

### Technical Implementation:
1. **Schema Trigger Synchronization**:
   A PostgreSQL trigger (`sync_tenant_and_org_id()`) runs on all core tables to enforce consistency between `organization_id` and `tenant_id`.
2. **Transaction-Scoped Tenant Context**:
   The backend repository client binds tenant context:
   ```sql
   SET LOCAL app.tenant_id = $1;
   ```
3. **PostgreSQL Security Policies**:
   ```sql
   ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation_customers ON customers
     USING (tenant_id = current_setting('app.tenant_id', true));
   ```
4. **Multi-Tenant Authorization Middleware**:
   The Express gateway enforces `requireTenantIsolation` on all `/api/v1/*` routes, validating that the caller's JWT `tenantId` matches requested URL parameters. Cross-tenant access attempts immediately fail with HTTP 403 `TENANT_ACCESS_FORBIDDEN`.

## Consequences
### Positive:
- **Provable Isolation**: The database engine physically rejects queries trying to read cross-tenant records.
- **Compliance Guarantee**: Complies with SOC2 CC6.1 and CC6.3 logical access controls.
- **Efficient Resource Utilization**: Connection pool resources (`pg.Pool`) are shared across all tenants without idle database instance costs.

### Trade-offs:
- Repository connection handlers must execute inside transactions or wrap queries to establish `set_config('app.tenant_id', ...)` consistently.
- Platform Administrator cross-tenant reporting requires elevated query contexts explicitly passing authorized tenant arrays.
