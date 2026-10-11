# ==============================================================================
# Frontend SPA — Monorepo Dockerfile
# Context: Monorepo Root (.)
# ==============================================================================

FROM node:22-alpine AS builder

WORKDIR /app

# Copy root monorepo package configurations
COPY package.json package-lock.json ./
# Copy workspace package definitions
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json

# Install dependencies (respecting workspaces)
RUN npm ci --ignore-scripts

# Copy frontend source
COPY frontend/ ./frontend/

# Build frontend
RUN npm run build --workspace=frontend

# ==============================================================================
# Stage 2: Production Non-Root Runtime with Nginx
# ==============================================================================
FROM nginxinc/nginx-unprivileged:1.27-alpine-slim AS runner

WORKDIR /usr/share/nginx/html

# Copy custom Nginx configuration
COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled static assets from builder stage
COPY --chown=nginx:nginx --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 8080

USER nginx

HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
