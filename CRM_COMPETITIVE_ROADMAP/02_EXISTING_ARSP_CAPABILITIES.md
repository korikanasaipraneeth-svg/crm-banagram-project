# 02 — Existing ARSP-CRM Capabilities

## Verified Strengths to Preserve
1. **Multi-Tenant Architecture & Auth (`backend/src/auth/`):**
   - Scrypt password hashing, JWT issuance (`iss: arsp-crm-auth-server`, `aud: arsp-crm-api`), session revocation (`tokenRevocation.ts`), and 9 canonical enterprise roles.
2. **ABAC & Security Middleware (`backend/src/security/`, `backend/src/middleware/`):**
   - `authorizationPolicy.ts` role hierarchy and tiered discount approval thresholds.
   - `redactor.ts`, `idempotency.ts`, `rateLimiter.ts`, `validationMiddleware.ts` (Zod).
3. **Real-Time SSE Event Bus (`backend/src/core/crmEventBus.ts`):**
   - Monotonic event bus with pre-flight ticket architecture and outbox replay.
4. **Omnichannel & Email Providers (`backend/src/providers/`):**
   - `SmtpEmailProvider.ts`, `MetaWhatsAppProvider.ts`, `TwilioSmsProvider.ts`, `webhookRoutes.ts` (HMAC-SHA256 & Twilio signature verification).
5. **AI / RAG & Observability (`backend/src/ai/`, `backend/src/observability/`):**
   - `aiGateway.ts` + `ragEngine.ts` + `observabilityService.ts` (`/metrics`, `/health/live`, `/health/ready`).
6. **Frontend Monorepo (`frontend/`):**
   - React 19, Vite 8, Tailwind CSS v3, 142 page views across 9 role portals, `Customer360Page.tsx`, `PipelinePage.tsx`, `LeadsPage.tsx`, `QuotationsProposalsPage.tsx`.
