# INFRASTRUCTURE LATENCY REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

## Deployment Topology (`render.yaml` & `frontend/vercel.json`)
- **Frontend:** Vercel (`frontend/vercel.json`)
- **Backend:** Render Web Service (`tenanthrx-crm-backend`, `plan: standard`, `region: oregon`, Node.js, `healthCheckPath: /health/ready`)
- **Database:** Render Managed PostgreSQL 16 (`tenanthrx-crm-db`, `plan: standard`, `oregon` private internal networking)

## Findings
- Backend and PostgreSQL are co-located in `oregon` with private internal networking, minimizing DB-to-backend RTT.
- Live DNS/TLS/TTFB timings from Vercel to Render are **NOT MEASURED** in this offline audit.
