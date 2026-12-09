# TENANTHRX CRM — Enterprise Multi-Tenant Platform

Multi-tenant AI-native Customer Relationship Management (CRM) platform built with a TypeScript/Express backend, React 19/Vite frontend, and PostgreSQL (`pgvector`) database.

## Architecture

- **Backend (`backend/`)**: Node.js 22 LTS, Express 4, TypeScript 5.9, PostgreSQL (`pg`), Zod validation, SSE real-time events, and AI intelligence modules.
- **Frontend (`frontend/`)**: React 19, TypeScript, Vite 8, Tailwind CSS, React Router 7, Recharts, and Lucide icons.
- **Database (`database/`)**: PostgreSQL 16 with `pgvector`, Row Level Security (RLS), `init.sql`, and versioned migrations (`database/migrations/`).
- **Docker (`backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`)**: Multi-stage non-root production builds (`node:22-alpine` for backend, `nginxinc/nginx-unprivileged:1.27-alpine-slim` for frontend) with healthchecks.

## Security Controls

- **PostgreSQL Row Level Security (RLS)**: Enabled and forced on tenant-scoped tables.
- **Authentication & Authorization**: Server-side JWT/session verification, RBAC/PBAC policies, and tenant isolation (`requireTenantIsolation`).
- **IDOR Prevention**: Server-side tenant and ownership checks on all resource endpoints.
- **Rate Limiting & CORS**: Endpoint-tiered rate limiting (`auth`, `ai`, `general_api`) and strict origin allowlist CORS.
- **Input & Query Safety**: Parameterized SQL queries, input sanitization, and MIME/magic-byte validation for private document uploads.
- **Public Form & Webhook Protection**: CAPTCHA verification, HMAC-SHA256 webhook signature verification, and admin action audit logging.

## Quick Start

### Local Development

```bash
# Install monorepo dependencies
npm install

# Run backend & frontend type-checks
npm run typecheck

# Build backend & frontend for production
npm run build

# Start both backend and frontend in development mode
npm run dev
```

### Docker Compose (Production Stack)

```bash
# Build and start PostgreSQL, Backend API (port 5000), and Frontend Nginx (port 8080)
docker compose up --build -d

# Check container health
docker compose ps
```

### Environment Variables

Configure `.env` in `backend/` (never commit `.env` files):
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Secret key for signing JWTs
- `ENCRYPTION_SALT` — Salt for encryption helpers
- `ALLOWED_ORIGINS` — Comma-separated CORS allowlist
- `PORT` — Backend API port (default `5000`)
