# ARSP CRM Enterprise Production Deployment Runbook & Environment Promotion Guide

## 1. Overview & Architecture

ARSP CRM is an enterprise-grade Customer Relationship Management system designed for multi-tenant, high-concurrency environments.

### Component Topography:
- **Application Backend**: Node.js 20+ LTS with Express and TypeScript, running in clustered or containerized mode (`PORT=5000`).
- **Application Frontend**: React 19 Single Page Application built with Vite, served as static assets through high-performance Nginx.
- **Primary Database**: PostgreSQL 16 with Row-Level Security (RLS), connection pooling, and continuous WAL archiving.
- **Ingress & Reverse Proxy**: Nginx 1.25+ handling TLS termination, rate limiting, and HTTP/SSE/WebSocket streaming.

```
                    ┌─────────────────────────────────┐
                    │  Internet / Corporate VPN       │
                    └───────────────┬─────────────────┘
                                    │ HTTPS (443)
                    ┌───────────────▼─────────────────┐
                    │     Nginx Ingress / TLS Term    │
                    │   (/healthz, Rate Limiting)     │
                    └───────┬─────────────────┬───────┘
                            │                 │
              HTTP /assets  │                 │ Proxy Pass /api/v1/*
                            │                 │ Realtime /api/v1/realtime/*
        ┌───────────────────▼───┐         ┌───▼─────────────────────┐
        │ Frontend Static Assets│         │ Node.js Backend Cluster │
        │ (React 19 Vite Dist)  │         │  (Port 5000, Non-Root)  │
        └───────────────────────┘         └───┬─────────────────────┘
                                              │ pg.Pool (5432)
                                          ┌───▼─────────────────────┐
                                          │ PostgreSQL 16 (Primary) │
                                          │ Multi-Tenant RLS & WAL  │
                                          └─────────────────────────┘
```

---

## 2. Environment Promotion Lifecycle

The promotion pipeline enforces strict validation at each tier:

| Stage | Environment | Purpose | Validation Gates |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Local Dev** | Feature development | TypeScript strict compile (`tsc --noEmit`), unit tests. |
| **Tier 2** | **CI / Test** | Automated verification | Workspace linting, 25/25 automated regression test suites, container image security scan. |
| **Tier 3** | **Staging / QA** | Pre-production validation | Database migration idempotency check, load test benchmark, UAT sign-off. |
| **Tier 4** | **Production** | Live enterprise service | Zero-downtime blue/green deployment, health probe validation, canary traffic shift. |

---

## 3. Configuration & Secrets Management

Configuration is enforced at process initialization via strict Zod validation (`backend/src/config/env.ts`). If any mandatory variable is missing or malformed, the application will terminate immediately with exit code 1.

### Mandatory Environment Variables

| Variable | Type | Production Requirement | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | `string` | Must be `"production"` | Activates production error sanitization and disables demo bypasses. |
| `PORT` | `number` | Default: `5000` | Local port the HTTP server binds to. |
| `DATABASE_URL` | `string` | Valid PostgreSQL URI | Primary PostgreSQL connection string with SSL enabled (`sslmode=require`). |
| `JWT_SECRET` | `string` | Min 16 chars (Recommend 64 hex) | Cryptographic secret for signing and verifying JSON Web Tokens. |
| `ENCRYPTION_SALT`| `string` | Min 8 chars (Recommend 32 chars)| Salt used for tenant credential hashing and dynamic action encryption. |
| `ENABLE_DEMO_AUTH`| `boolean`| **MUST BE `false`** | Invariant: Zod aborts startup if `true` when `NODE_ENV=production`. |
| `ALLOWED_ORIGINS`| `string` | Comma-separated domains | Whitelist of trusted frontend domains (e.g. `https://crm.company.com`). |
| `GEMINI_API_KEY` | `string` | Valid Google AI Studio / Vertex key | API key for Grounded RAG Copilot services. |

> [!CAUTION]
> Never store plain-text secrets in git repositories or Dockerfiles. In production, inject secrets via AWS Secrets Manager, HashiCorp Vault, or Kubernetes Secrets.

---

## 4. Multi-Stage Containerization

The production Docker image uses non-root execution users (`USER node`) and multi-stage minimization.

### Building Backend Image:
```bash
docker build \
  --target runner \
  -t arsp-crm-backend:latest \
  -f backend/Dockerfile .
```

### Building Frontend Nginx Image:
```bash
docker build \
  -t arsp-crm-frontend:latest \
  -f frontend/Dockerfile .
```

### Verifying Image Security:
```bash
# Scan image for known CVEs
docker scan arsp-crm-backend:latest
```

---

## 5. Ingress & TLS Configuration

Nginx acts as the front-line reverse proxy. Crucial configurations include:

### 1. Ingress Health Endpoint:
The `/healthz` endpoint allows load balancers to probe proxy health without generating backend logs:
```nginx
location /healthz {
    access_log off;
    return 200 "healthy\n";
    add_header Content-Type text/plain;
}
```

### 2. Real-Time Streaming (SSE & WebSocket) Directives:
To prevent buffering or timeouts on Server-Sent Events (`/api/v1/realtime/*`), disable proxy buffering:
```nginx
location /api/v1/realtime/ {
    proxy_pass http://backend:5000;
    proxy_http_version 1.1;
    proxy_set_header Connection '';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    
    # Critical SSE directives:
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
```

---

## 6. Zero-Downtime Deployment & Graceful Drain

ARSP CRM supports zero-downtime rolling updates using dual Kubernetes/Docker health probes and connection draining:

### Dual Health Check Contract:
1. **Liveness Probe (`GET /health/live`)**:
   - Returns HTTP 200 with `{ status: "alive", uptimeSeconds: N }`.
   - Indicates process event loop is active.
2. **Readiness Probe (`GET /health/ready`)**:
   - Returns HTTP 200 with `{ status: "ready", databaseConnected: true }`.
   - Returns HTTP 503 with `{ status: "unready" }` if the database is disconnected or if the server is in the middle of a shutdown drain.

### Graceful Draining Sequence:
When `SIGTERM` or `SIGINT` is received by the Node.js process:
1. `setSystemShuttingDown(true)` is triggered immediately.
2. The readiness probe (`/health/ready`) instantly flips to HTTP 503, instructing Kubernetes Service / AWS ALB to withdraw this replica from active load balancing.
3. Ingress middleware immediately rejects incoming non-health requests with HTTP 503 `SERVICE_UNAVAILABLE` and header `Connection: close`.
4. `server.close()` stops accepting new TCP connections.
5. In-flight requests are granted up to 10 seconds to complete naturally.
6. Realtime event emitters and outbox buffers are flushed.
7. `pool.end()` drains PostgreSQL pooled database connections.
8. Process exits cleanly with code 0.

---

## 7. Post-Deployment Verification Checklist

Execute immediately following any deployment to production or staging:

- [ ] **Liveness & Readiness**:
  ```bash
  curl -I https://crm.company.com/health/live   # Expect 200 OK
  curl -I https://crm.company.com/health/ready  # Expect 200 OK
  ```
- [ ] **Database Connection & RLS**:
  Verify PostgreSQL connection pool active count is within healthy threshold (`< 80%`).
- [ ] **API Documentation Verification**:
  ```bash
  curl -s https://crm.company.com/api/docs/openapi.json | jq .info.title
  # Expect "ARSP CRM Enterprise REST API"
  ```
- [ ] **Authentication Smoke Test**:
  Execute test login using synthetic non-privileged account and assert JWT issuance with valid `tenantId`.
- [ ] **Realtime Stream Connection**:
  Verify SSE ticket issuance (`POST /api/v1/realtime/ticket`) and event reception.

---

## 8. Rollback Procedures

If any post-deployment check fails or error budgets exceed 0.1% within the first 15 minutes:

1. **Traffic Diversion**: Re-route load balancer target group to the previous Blue replica cluster.
2. **Container Rollback**:
   ```bash
   # Kubernetes rollback
   kubectl rollout undo deployment/arsp-crm-backend -n production
   
   # Docker Compose rollback
   docker-compose -f docker-compose.prod.yml down
   docker-compose -f docker-compose.prod.yml up -d --scale backend=3
   ```
3. **Database Migration Reversion**:
   If a migration was applied, execute corresponding down-migration script verified in staging.
4. **Post-Mortem**: Document root cause in incident log following `docs/INCIDENT_RESPONSE_AND_SECURITY_POLICY.md`.

---

## 9. Secret Rotation & Artifact Hygiene Runbook (L-04)

### 9.1 Zero-Downtime Secret Rotation Procedure

#### A. JWT Secret (`JWT_SECRET`) Rotation:
1. **Preparation**: Generate a cryptographically secure 64-character hexadecimal key:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. **Graceful Transition**:
   - The auth layer validates token signatures against active secret configuration.
   - Deploy new key during scheduled maintenance window or rolling deployment.
   - When key rotation takes place, users with legacy signed tokens will receive HTTP 401 and automatically re-authenticate via OAuth or refresh tokens.
3. **Emergency Revocation**:
   - To revoke all active sessions immediately in case of compromise, execute:
     ```sql
     UPDATE sessions SET is_revoked = TRUE WHERE expires_at > NOW();
     ```
   - All server replicas immediately refuse revoked tokens via in-memory and database session checks.

#### B. Encryption Salt (`ENCRYPTION_SALT`) Rotation:
1. Re-encrypt all stored encrypted fields in the database prior to changing `ENCRYPTION_SALT`.
2. Update the environment configuration in your secret manager (e.g. AWS Secrets Manager).
3. Trigger rolling restart of backend container replicas.

#### C. Database TLS Configuration (`DB_SSL`):
- For production databases, set `DB_SSL=true` and `DB_SSL_REJECT_UNAUTHORIZED=true`.
- Mount certificate authority bundle and specify path in `DB_CA_CERT` if utilizing private CA.
- In production, server terminates immediately (`process.exit(1)`) on database connection failure; in-memory fallback is strictly blocked.

### 9.2 Build & Packaging Artifact Hygiene (L-01, L-02)

- **Backups (`backups/`)**: Database manifests, SHA256 checksums, and dump archives must never be committed to Git or bundled into Docker container images. Strictly governed by `.gitignore` and `.dockerignore`.
- **Scratch & Diagnostics (`scratch/`)**: Scratch scripts and developer testing utilities are strictly excluded from Docker production images via multi-stage builds and ignore files.
- **Static Assets**: Express static file serving is strictly restricted to `frontend/dist/`. Root directories, manifests, or diagnostic files are never exposed over HTTP.
