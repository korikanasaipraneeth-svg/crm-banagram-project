# Flutter Role & Permission Matrix

| Role | Rank | Scope | Employees | Workflows | Platform Admin | Customer Portal |
|---|---|---|---|---|---|---|
| `Platform Admin` | 9 | ALL | Yes | Yes | Yes | No |
| `Organization Admin` | 8 | ORGANIZATION | Yes | Yes | No | No |
| `Regional Manager` | 7 | REGION | No | No | No | No |
| `Department Head` | 6 | DEPARTMENT | No | Yes | No | No |
| `Sales Manager` | 5 | DEPARTMENT | No | Yes | No | No |
| `Team Lead` | 4 | TEAM | No | No | No | No |
| `Sales Executive` | 3 | OWN | No | No | No | No |
| `Business Development Executive` | 2 | OWN | No | No | No | No |
| `Customer` | 1 | OWN | No | No | No | Yes |

Backend `authorizationPolicy.ts` (`requireRoles`, `requirePermission`, `requirePolicy`, `requireTenantIsolation`) remains the final authority.
