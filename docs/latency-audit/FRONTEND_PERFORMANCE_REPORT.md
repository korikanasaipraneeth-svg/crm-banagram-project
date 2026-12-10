# FRONTEND PERFORMANCE REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

## Measured Bundle Sizes (`frontend/dist/assets/*.js`)
- `vendor-react`: `431.0 KB`
- `Customer360WorkspacePage`: `147.9 KB`
- `index` (entry): `147.8 KB`
- `CustomerPortal`: `144.4 KB`
- `OrgAdminDashboard`: `113.4 KB`
- `PlatformAdminDashboard`: `102.2 KB`
- `LandingPage`: `91.9 KB`
- `LeadsPage`: `86.8 KB`
- `crmStorage`: `85.1 KB`
- `vendor-icons`: `74.1 KB`

## Key Findings
- `crmStorage` (`85.1 KB`) is a large shared client-side storage/seed module loaded by multiple dashboards.
- Route-level code splitting is active via Vite chunks, but monolithic workspace pages (`Customer360WorkspacePage`, `CustomerPortal`, `OrgAdminDashboard`) exceed 100 KB each.
