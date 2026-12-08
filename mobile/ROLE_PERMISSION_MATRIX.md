# Role & Permission Matrix

9 canonical roles from `CRM/backend/src/security/authorizationPolicy.ts` mirrored in `CRM/mobile/lib/core/security/rbac.dart`:
`Platform Admin` (9), `Organization Admin` (8), `Regional Manager` (7), `Department Head` (6), `Sales Manager` (5), `Team Lead` (4), `Sales Executive` (3), `Business Development Executive` (2), `Customer` (1).
Backend `requireRoles`, `requirePermission`, `requirePolicy`, and `requireTenantIsolation` remain the final authority.
