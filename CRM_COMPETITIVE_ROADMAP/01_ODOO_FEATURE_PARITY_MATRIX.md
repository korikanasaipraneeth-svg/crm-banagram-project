# 01 — Odoo CRM Competitive Feature Parity Matrix

**Baseline Date:** 2026-12-01  
**Classification Legend:**
- `Implemented & Working` — Verified in codebase and backed by DB/API
- `Implemented but Defective` — Exists in codebase but has critical/high bugs or in-memory state
- `Partially Implemented` — Basic or fragmented support exists; missing key Odoo parity workflows
- `Missing` — Not present in codebase
- `Requires Architectural Changes` — Structural/DB/runtime changes required before feature work

| # | Odoo CRM Capability | Current Classification | ARSP-CRM Existing State | Target Phase |
|---|---|---|---|---|
| 1 | **Persistent Approvals & Governance** | `Implemented but Defective` | `backend/src/workflow/approvalCenter.ts` uses `memoryApprovals[]` (lost on restart, no RLS, no multi-instance safety). | Phase 1 |
| 2 | **Fail-Closed DB & Persistence** | `Requires Architectural Changes` | `client.ts` & `crmDataCore.ts` silently fall back to in-memory arrays when DB is offline in non-prod; several services (`executiveService`, `salesService`) mix `memory*` arrays. | Phase 1 |
| 3 | **Controlled DB Migrations** | `Requires Architectural Changes` | `dynamicService.ts` & `authService.ts` run DDL/seed at app startup/runtime; no versioned up/down migration runner. | Phase 1 |
| 4 | **Script & Test Hygiene** | `Implemented but Defective` | 27 `patch_*.cjs`/`fix_*.cjs`/`apply_*.cjs` scripts mixed with tests in `scripts/`; 16/28 remediation suites fail. | Phase 1 |
| 5 | **Record Chatter (Unified Timeline, Notes, Attachments, Followers)** | `Partially Implemented` | `timeline_events` & `activities` tables exist, but no unified `chatter_messages`, `record_followers`, `chatter_attachments`, or reusable `RecordChatter` UI component. | Phase 2 |
| 6 | **Activities & Activity Plans** | `Partially Implemented` | `tasks`, `department_tasks`, `calendar_events` exist, but no centralized activity types, sequences/plans, or next-activity triggers. | Phase 2 |
| 7 | **Pipeline Kanban (Weighted Revenue, Drag-Drop, Indicators)** | `Partially Implemented` | `PipelinePage.tsx` & `salesService.ts` support stages and overrides, but lack configurable stages, weighted revenue formula (`Expected * Prob / 100`), activity indicators, and saved views. | Phase 2 |
| 8 | **Lead & Opportunity Lifecycle (Transactional Conversion, Merge, Lost Reasons)** | `Partially Implemented` | Leads CRUD and `/leads/:id/convert` exist, but lack duplicate detection/merge, campaign attribution, lost reason catalog, and transactional preservation of chatter/activities/followers. | Phase 2 |
| 9 | **Inbound Email Integration (Aliases, Thread Matching)** | `Missing` | Only outbound SMTP (`SmtpEmailProvider.ts`) and WhatsApp/SMS webhooks (`webhookRoutes.ts`) exist; no inbound email webhook/IMAP ingestion or `Message-ID`/`In-Reply-To` threading. | Phase 2 |
| 10 | **Customer & Contact 360 (Multi-contact, Multi-address, Merge)** | `Partially Implemented` | `Customer360Page.tsx`, `customers`, and `contacts` tables exist, but lack multi-address, contact roles, and duplicate merge. | Phase 2 |
| 11 | **Sales Teams & Assignment Rules** | `Partially Implemented` | `teamService.ts` has basic squad views; lacks configurable multi-team membership, territory/workload assignment rules, and assignment history. | Phase 3 |
| 12 | **Configurable Rule-Based Lead Scoring** | `Partially Implemented` | `aiScore`/`leadScore` fields exist, but scoring is hardcoded rather than tenant-configurable rules. | Phase 3 |
| 13 | **Pipeline Forecasting & Pivot Reporting (CSV/XLSX)** | `Partially Implemented` | Basic overview/reports exist; lacks group-by pivot, win/loss, lost-reason, salesperson/team, and XLSX export. | Phase 3 |
| 14 | **Quotations & Sales Integration** | `Implemented but Defective` | `quotations` table has 0 rows; `executiveService.ts` uses `memoryExecQuotations[]` instead of PostgreSQL; lacks line items, taxes, and PDF/email workflow. | Phase 3 |
| 15 | **Automation Rules (`crmEventBus`)** | `Missing` | `crmEventBus.ts` exists, but no tenant-configurable `automation_rules` engine with loop/retry guards. | Phase 4 |
| 16 | **Tenant-Specific Custom Fields** | `Missing` | No custom field definition registry or typed validation/JSONB storage. | Phase 4 |
| 17 | **PostgreSQL RLS & RBAC/ABAC Hardening** | `Implemented but Defective` | 12/36 tables have RLS (`rls_forced: false`), 24 lack RLS; `ALLOWED_ORIGINS` mismatches Vite port `3000`. | Phase 1 & 5 |
