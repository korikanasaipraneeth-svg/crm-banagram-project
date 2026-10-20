# ADR 0005: Fail-Fast Zod Environment Validation, Health Probes & Graceful Connection Draining

## Status
**Accepted** (2026-10-14)

## Context & Problem Statement
Enterprise web platforms deployed across containerized orchestration (Kubernetes, AWS ECS, Docker Compose) encounter severe operational risks during deployment and lifecycle management:
1. **Configuration Drift & Delayed Failures**: When configuration is validated lazily, a typo in `DATABASE_URL` or a missing `JWT_SECRET` only surfaces during user requests, causing cascading downtime.
2. **Insecure Production Defaults**: Developers may accidentally promote development flags (`ENABLE_DEMO_AUTH=true`, weak default salts) to production environments.
3. **Abrupt Process Termination**: Unhandled `SIGTERM` signals drop in-flight HTTP requests and database transactions abruptly, triggering client HTTP 502/504 Bad Gateway errors during rolling updates.

## Decision Drivers
- **Deterministic Startup (Fail-Fast)**: The application must validate all mandatory configuration variables at process initialization and exit immediately with clear diagnostic logs if validation fails.
- **Strict Environment Separation**: Insecure bypasses must be physically impossible when `NODE_ENV=production`.
- **Zero-Downtime Deployment (Clean Draining)**: Active client requests must finish gracefully before the process exits.
- **Orchestration Observability**: Provide dual-stage Kubernetes health probes (`/health/live` vs. `/health/ready`).

## Considered Options
- **Option 1: Ad-hoc Inline Defaults (`process.env.VAR || 'fallback'`)**: High risk of silent failures, missing validation, and duplicated parsing logic across multiple files.
- **Option 2: Unchecked Environment File Loading**: Loading `.env` with no runtime assertions. Fails to verify URL structures, cryptographic entropy, or numeric bounds.
- **Option 3: Strict Zod Schema Parsing & Structured Graceful Drain Controller (Chosen)**: Parse and freeze environment variables via Zod at the application entrypoint, paired with a coordinated SIGTERM/SIGINT shutdown sequence.

## Decision Outcome
We adopted **Option 3: Strict Zod Schema Validation with Orchestrated Draining**.

### Technical Implementation:
1. **Centralized Zod Validation (`backend/src/config/env.ts`)**:
   - Validates `PORT` (positive integer), `DATABASE_URL` (well-formed PostgreSQL connection URI), `JWT_SECRET` (minimum 16 characters), and `ENCRYPTION_SALT` (minimum 8 characters).
   - Enforces a critical safety invariant:
     ```typescript
     .refine((data) => !(data.NODE_ENV === 'production' && data.ENABLE_DEMO_AUTH), {
       message: 'ENABLE_DEMO_AUTH cannot be true when NODE_ENV is production',
       path: ['ENABLE_DEMO_AUTH'],
     })
     ```
   - Freezes the resulting configuration object to prevent runtime tampering.

2. **Dual-Stage Health Probes**:
   - `/health/live`: Verifies Node.js event loop health and reports uptime. Used by container orchestrators to restart frozen containers.
   - `/health/ready`: Verifies database connectivity and readiness. When a shutdown signal is received, this endpoint immediately returns HTTP 503 `unready`, signaling ingress routers (ALB, Nginx, Envoy) to divert traffic.

3. **Graceful Drain Controller (`backend/src/index.ts`)**:
   - Ingress fast-fail: Incoming non-health requests receive immediate HTTP 503 with header `Connection: close`.
   - Server stop: `server.close()` stops listening for new connections while existing sockets finish.
   - Resource cleanup: Outbox events flush and database pool connections drain cleanly via `pool.end()`.
   - Safety failsafe: An unreferenced 10-second timeout guarantees process termination if an external dependency hangs.

## Consequences
### Positive:
- **Zero Misconfiguration In Production**: Impossible to boot a production container with broken database credentials or insecure authentication backdoors.
- **Zero-Downtime Deployments**: Continuous integration rolling updates execute without dropping transactions or returning 502s.
- **Clear Orchestrator Integration**: Kubernetes and cloud ingress routers accurately route traffic based on real backend readiness.

### Trade-offs:
- Stricter environment configuration requires developers and CI pipelines to provide all mandatory environment variables upfront.
