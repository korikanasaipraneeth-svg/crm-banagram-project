# TENANTHRX CRM — PRODUCTION DEPLOYMENT GUIDE

**Architecture:** Vercel (Frontend) + Render (Backend + Persistent Disk) + Managed PostgreSQL 16 (`pgvector`)

---

## Step 1: Provision Managed PostgreSQL 16 + `pgvector`

1. Create a **PostgreSQL 16** database on **Render** (via `render.yaml` Blueprint or Dashboard), **Neon**, or **Supabase**.
2. Ensure the `pgvector` extension is available (`CREATE EXTENSION IF NOT EXISTS vector;` is executed by `014_enable_pgvector.up.sql`).
3. If migrating existing data, restore your verified `pg_dump` backup into the new database.
4. Run migrations against the database:
   ```bash
   DATABASE_URL="postgresql://..." DB_SSL=true npm run migrate:up --workspace=backend
   npm run migrate:status --workspace=backend
   ```

---

## Step 2: Deploy Backend on Render

1. Connect your GitHub repository (`LokeshAshapu/CRM`) to **Render**.
2. Use the provided [`render.yaml`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/render.yaml) Blueprint (or create a Node Web Service manually):
   - **Root Directory:** *(Repository Root)*
   - **Build Command:** `npm ci --include=dev && npm run build --workspace=backend`
   - **Start Command:** `node backend/dist/index.js`
   - **Health Check Path:** `/health/ready`
   - **Persistent Disk:** Mount `tenanthrx-crm-storage` at `/var/data/storage` (10 GB+)
3. Configure all secret environment variables in **Render Dashboard -> Environment** (see [ENVIRONMENT_VARIABLES_GUIDE.md](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/ENVIRONMENT_VARIABLES_GUIDE.md)):
   - Set `ALLOWED_ORIGINS` to your Vercel URL(s) and custom domain(s).
   - Set your existing `SMTP_*` credentials and `EMAIL_OTP_2FA`.
   - Confirm `ENABLE_DEMO_AUTH=false` and `ENABLE_PERMISSIVE_CORS=false`.
4. Deploy and verify `https://<your-render-service>.onrender.com/health/ready` returns `200 OK`.

---

## Step 3: Deploy Frontend on Vercel

1. Update [`frontend/vercel.json`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/frontend/vercel.json) if your Render service URL differs from `https://tenanthrx-crm-backend.onrender.com`:
   - Replace `https://tenanthrx-crm-backend.onrender.com` in both `/api/:path*` and `/health/:path*` rewrites with your exact Render URL.
2. Import the GitHub repository into **Vercel**:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Install Command:** `cd .. && npm ci --include=dev`
   - **Build Command:** `cd .. && npm run build --workspace=frontend`
   - **Output Directory:** `dist`
3. Add frontend environment variables (`VITE_APP_NAME`, `VITE_APP_VERSION`, and OAuth client IDs if used) in **Vercel Dashboard -> Settings -> Environment Variables**.
4. Deploy to **Preview** first, run smoke tests, then promote to **Production**.

---

## Step 4: Custom Domain & HTTPS Configuration

1. **Vercel Custom Domain:** Add your primary domain (e.g., `crm.yourdomain.com`) in Vercel -> Domains and configure the `CNAME`/`A` DNS records. Vercel provisions automatic Let's Encrypt HTTPS.
2. **CORS Update:** Add `https://crm.yourdomain.com` to `ALLOWED_ORIGINS` in Render and redeploy/restart the backend service.
3. **Verify:** Confirm `https://crm.yourdomain.com/health/ready` and login flow work end-to-end over HTTPS.
