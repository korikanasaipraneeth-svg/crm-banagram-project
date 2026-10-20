# ==============================================================================
# Backend API — Monorepo Dockerfile
# Base Image: node:22-alpine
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

# Copy backend source
COPY backend/ ./backend/

# Build backend
RUN npm run build --workspace=backend

# ==============================================================================
# Stage 2: Production Non-Root Runtime
# ==============================================================================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Copy root configurations for production install
COPY package.json package-lock.json ./
COPY frontend/package.json ./frontend/package.json
COPY backend/package.json ./backend/package.json

# Install production-only dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy compiled JavaScript from builder
COPY --from=builder /app/backend/dist ./backend/dist

# Use non-root user
USER node

EXPOSE 5000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/health/live || exit 1

# Start the Express server
CMD ["node", "backend/dist/index.js"]
