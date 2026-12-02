# TENANTHRX CRM — PRODUCTION DEPLOYMENT ARCHITECTURE

**Recommended Cloud Topology:** Vercel (Frontend) + Render (Backend & Persistent Disk) + Managed PostgreSQL 16 (`pgvector`)

---

## 1. Component Mapping

| Tier | Service | Configuration File | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend CDN** | Vercel | [`frontend/vercel.json`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/frontend/vercel.json) | Serves `frontend/dist/`, SPA fallback, security headers, `/api/*` & `/health/*` proxy to Render |
| **Backend API** | Render Web Service | [`render.yaml`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/render.yaml) | Runs `node backend/dist/index.js` on Node 22 LTS, `/health/ready` health check |
| **Persistent Files** | Render Persistent Disk | [`render.yaml`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/render.yaml) | 10 GB+ disk mounted at `/var/data/storage` (`STORAGE_ROOT=/var/data/storage/chatter`) |
| **Database** | Managed PostgreSQL 16 (`pgvector`) | [`render.yaml`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/render.yaml) | Primary relational + vector DB with TLS, RLS, and automated backups |
| **CI/CD Gate** | GitHub Actions | [`.github/workflows/ci-cd.yml`](file:///c:/Users/korik/OneDrive/Desktop/love/CRM/.github/workflows/ci-cd.yml) | Typecheck, build, security audit, gated staging/production deploy hooks |

---

## 2. Estimated Monthly Hosting Costs (Verifiable Baseline Tiers)
- **Vercel:** Hobby (\$0/mo for personal/eval) or Pro (\$20/member/mo for commercial production).
- **Render Web Service (`standard`):** ~\$25/mo (2 GB RAM, 1 CPU, zero-downtime deploys, persistent disk support).
- **Render Persistent Disk (10 GB):** ~\$2.50/mo (\$0.25/GB/mo).
- **Render Managed PostgreSQL 16 (`standard`):** ~\$20–\$50/mo depending on RAM/storage tier (or Neon/Supabase free/pro tiers starting at \$0–\$25/mo with `pgvector` support).

*(Exact pricing depends on your chosen plan tiers and traffic volume; confirm in Render/Vercel pricing pages before provisioning.)*
