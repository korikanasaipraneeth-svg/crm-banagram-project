# TENANTHRX CRM — Tenant Isolation Audit

- **Middleware**: `requireTenantIsolation` in `CRM/backend/src/security/authorizationPolicy.ts` validates `req.user.tenantId` against `x-tenant-id` / `x-organization-id` / `query.tenantId` / `body.tenantId` and rejects mismatches with `403`.
- **Fixes Applied**: Added `requireTenantIsolation` to `dynamicRouter`, `chatterRouter`, `activityRouter`, `pipelineRouter`, `leadLifecycleRouter`, `quotationRouter`, `salesTeamRouter`, `leadScoringRouter`, `reportingRouter`, `forecastingRouter`, `automationRouter` in `backend/src/index.ts`, and `inboundEmailRouter` in `backend/src/email/inboundEmailRoutes.ts`.
- **Verification**: 6/6 live cross-tenant probes (`x-tenant-id: tenant-evil-other`) against Pipeline, Activities, Automation, Chatter, Quotations, and Sales Teams returned `403 Forbidden`.
