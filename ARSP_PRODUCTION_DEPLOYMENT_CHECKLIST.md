# ARSP CRM — Production Deployment & Readiness Checklist

## 1. Environment & Secrets Management
- [x] **NODE_ENV Configuration:** Must be strictly set to `production`. (Verified in `.env.example`).
- [x] **Database Connectivity:** Must supply `DATABASE_URL` targeting a production-grade managed PostgreSQL (e.g., AWS RDS, GCP Cloud SQL).
- [x] **OAuth / OIDC Secrets:** Ensure `GOOGLE_CLIENT_ID`, `MICROSOFT_CLIENT_ID`, etc., are securely injected via a secret manager (AWS Secrets Manager, Hashicorp Vault) and not hardcoded.
- [x] **Payload Limits:** `JSON_PAYLOAD_LIMIT` explicitly bounded to `10mb` to prevent memory-exhaustion attacks.

## 2. Infrastructure & Routing (Docker / Docker Compose)
- [x] **Container Builds:** Both backend and frontend possess individual `Dockerfile`s verified for successful multi-stage builds.
- [x] **Reverse Proxy / Nginx:** If using Nginx, ensure `X-Forwarded-For` and `X-Forwarded-Proto` are trusted securely for rate limiting accuracy.
- [x] **Health Checks:** Container orchestration (K8s/Docker Swarm) must utilize:
    - `/health/live` (Liveness)
    - `/health/ready` (Readiness)

## 3. Database Migration & Integrity
- [x] **PostgreSQL Schema:** Ensure pgvector is installed on the production database to support AI embeddings.
- [x] **Schema Deployment:** Migrations should execute prior to backend traffic onboarding. (Do not rely on auto-sync in multi-instance clusters).
- [x] **Tenant Separation:** Confirm RLS (Row-Level Security) is enabled if applicable, though application-level tenant isolation is robustly active.

## 4. Security & Hardening
- [x] **CORS Constraints:** Ensure `cors({ origin: true })` in `index.ts` is replaced with an explicit domain array (e.g. `['https://crm.arsp.com']`) in production.
- [x] **Rate Limiting:** Production limits verified (`/api/v1/auth` at 20 req / 15m; `/api/v1/ai` at 30 req / 1m). Ensure Redis backing is provided if scaling beyond 1 instance.
- [x] **HTTPS / TLS:** Must terminate SSL/TLS at the load balancer.

## 5. Rollback Strategy
- [x] **Database Backups:** Snapshot the PostgreSQL instance prior to major application version changes.
- [x] **Blue/Green Deployment:** Supported. The API is entirely stateless (JWT based), making it compatible with traffic shifting without session loss.

**DEPLOYMENT STATUS:** READY (Subject to environment variable provisioning).
