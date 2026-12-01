# Phase 2B — UI Route Coverage

| Route | Component | Integrated Phase 2B Capabilities | Verification Status |
|---|---|---|---|
| `/login` | `LoginPage.tsx` | `AuthBackground`, `AuthHeroPanel`, live form login | Verified in Playwright (Desktop + Mobile) |
| `/signup` | `SignupPage.tsx` | `AuthBackground`, `AuthHeroPanel` | Verified in Playwright (Desktop + Mobile) |
| `/app/pipeline` | `PipelinePage.tsx` | Kanban board, drag-drop stage move, weighted revenue, activity indicators, Lost Reason modal, HTTP 409 handling, Deal Chatter & Activities drawer | Verified in Playwright (`1280x720`) + `tsc` + `vite build` |
| `/app/leads` | `LeadsPage.tsx` | Duplicate Detection & Merge modal, Transactional Conversion modal, Lead Chatter & Activities drawer | Verified in Playwright (`1280x720` + `375x667`) + `tsc` + `vite build` |
| `/app/customers/:id` | `Customer360Page.tsx` | `RecordChatter` (`customer`) + `ActivityPanel` (`customer`) | Verified via `tsc` + `vite build` |
| `/app/support` | `SupportPage.tsx` | `RecordChatter` (`ticket`) + `ActivityPanel` (`ticket`) drawer | Verified in Playwright (`5` ticket triggers, `overflowX: false`) |
| `/app/quotations` | `QuotationsProposalsPage.tsx` | `RecordChatter` (`quotation`) + `ActivityPanel` (`quotation`) drawer (note: list still uses `crmStorage` until Phase 3) | Verified in Playwright (`overflowX: false`, `0` console errors) |
