# Enterprise CRM Platform

Multi-tenant CRM application built with a TypeScript/Express backend, React/Vite frontend, and PostgreSQL database.

## Architecture

- **Backend** (`backend/`): Node.js 22, Express, TypeScript, PostgreSQL (`pg`), Redis/in-memory caching, SSE real-time events, and AI intelligence modules.
- **Frontend** (`frontend/`): React, TypeScript, Vite, Tailwind CSS.
- **Database** (`database/`): PostgreSQL schema (`init.sql`) and versioned migrations (`database/migrations/`).
- **Docker**: Multi-stage non-root `backend/Dockerfile` and `frontend/Dockerfile`, orchestrated via `docker-compose.yml`.

## Security Controls

- **PostgreSQL Row Level Security (RLS)**: Enabled and forced on tenant tables.
- **Authentication & Authorization**: Server-side JWT/session verification, RBAC/ABAC policies, and tenant isolation (`requireTenantIsolation`).
- **IDOR Prevention**: Server-side tenant and ownership checks on all resource endpoints.
- **Rate Limiting & CORS**: Endpoint-tiered rate limiting (`auth`, `ai`, `general_api`) and strict origin allowlist CORS.
- **Input & Query Safety**: Parameterized SQL queries, input sanitization, and magic-byte + MIME validation for private file uploads.
- **Public Form & Webhook Protection**: CAPTCHA verification (`verifyPublicCaptcha`), HMAC-SHA256 webhook signature verification (`x-hub-signature-256` / `x-arsp-signature`), and admin action audit logging (`platform_audit_logs`).

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Run backend & frontend type-checks
npx tsc --noEmit --project backend/tsconfig.json
npx tsc --noEmit --project frontend/tsconfig.json

# Start backend and frontend
npm run dev --workspace=backend
npm run dev --workspace=frontend
```

### Docker

```bash
docker compose up --build -d
```
