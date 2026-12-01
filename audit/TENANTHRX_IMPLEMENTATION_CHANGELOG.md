# TENANTHRX CRM — Implementation Changelog

- `backend/src/index.ts`: Added `requireTenantIsolation` to 11 secondary routers, added `isCustomerUser` SSE event filter in `/api/v1/realtime/stream`, added `node:zlib` gzip compression, parallelized `COUNT(*)` + `SELECT` on `/api/v1/leads` & `/api/v1/deals`, updated TENANTHRX branding.
- `backend/src/email/inboundEmailRoutes.ts`: Added `requireTenantIsolation` middleware.
- `backend/src/db/client.ts`: Wired `max: poolMax`.
- `backend/src/auth/emailOtpService.ts`, `authService.ts`, `authRoutes.ts`: Implemented 6-digit Email 2FA OTP with atomic PostgreSQL transactions.
- `backend/src/providers/email/SmtpEmailProvider.ts`, `EmailService.ts`: Added Nodemailer connection pooling & timeouts.
- `database/migrations/010_email_otp_challenges.{up,down}.sql`: Added `email_otp_challenges` schema.
- `frontend/src/App.tsx`: Converted 90+ pages to `React.lazy` with `<React.Suspense>`.
- `frontend/src/pages/sales/SalesDashboardPage.tsx`: Fixed hook ordering (`useMemo` moved above early returns) and button contrast.
- `frontend/src/pages/regional/*.tsx`, `department/*.tsx`, `team/*.tsx`, `orgadmin/*.tsx`, `modules/*.tsx`: Added null-safe `.toLowerCase()` guards.
- `frontend/src/pages/auth/LoginPage.tsx`, `SignupPage.tsx`, `components/auth/EmailOtpVerification.tsx`, `AuthHeroPanel.tsx`: Integrated 2FA OTP UI, HRX logo, and removed Google sign-in.
- `frontend/src/components/navigation/RoleSidebar.tsx`: Updated sidebar logo across all dashboards.
