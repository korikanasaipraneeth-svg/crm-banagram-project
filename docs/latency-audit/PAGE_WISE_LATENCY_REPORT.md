# PAGE-WISE LATENCY REPORT

**Mode:** STRICT READ-ONLY AUDIT  
**Date:** 2026-12-09  

> **Note:** Live browser DevTools / Lighthouse timings (LCP, FCP, CLS) against production URLs are **NOT MEASURED** in this offline workspace audit. Below are the exact measured Vite production bundle sizes (`frontend/dist/assets/*.js`) and structural rendering findings.

## Top 10 Largest Page Bundles (Measured from `vite build`)

| Rank | Page / Chunk | Bundle Size (KB) | Findings |
|---|---|---|---|
| 1 | `Customer360WorkspacePage` | 147.9 KB | Monolithic workspace component; heavy initial parse/compile |
| 2 | `index` (main entry) | 147.8 KB | Core app shell, router, and auth context |
| 3 | `CustomerPortal` | 144.4 KB | Large customer-facing portal bundle |
| 4 | `OrgAdminDashboard` | 113.4 KB | Heavy admin dashboard with multiple sub-panels |
| 5 | `PlatformAdminDashboard` | 102.2 KB | Platform-wide metrics and management tables |
| 6 | `LandingPage` | 91.9 KB | Public landing page bundle |
| 7 | `LeadsPage` | 86.8 KB | Large lead management table + modals |
| 8 | `SalesExecutiveDashboard` | 70.0 KB | Sales executive dashboard + charts |
| 9 | `DeptHierarchyPage` | 65.8 KB | Department hierarchy tree |
| 10 | `CommunicationsPage` | 64.1 KB | Omnichannel communications UI |
