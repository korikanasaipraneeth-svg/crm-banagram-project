# Phase 3B — Deterministic Lead Scoring & Prioritization

## 1. Architecture & Database (`database/migrations/009_lead_scoring.up.sql`)

Three tenant-isolated tables with `ENABLE` and `FORCE ROW LEVEL SECURITY`:
- `lead_scoring_configs` — Tenant-specific `high_threshold` (default `70`), `medium_threshold` (default `40`), and `max_score` (`100`).
- `lead_scoring_rules` — Configurable deterministic rules (`equals`, `contains`, `gte`, `not_empty`) across `source`, `company`, `email_engagement`, `activity`, `chatter`, and `qualification` signals.
- `lead_score_history` — Stores `previous_score`, `new_score`, `priority` (`HIGH` / `MEDIUM` / `LOW`), `calculation_mode` (`auto_rules` / `manual_override`), explainable `breakdown` JSON, and `override_reason`.

## 2. Backend & Frontend

- **Explainable Scoring (`backend/src/leads/leadScoringService.ts`):** Evaluates active tenant rules deterministically, counts linked `inbound_emails`, `crm_activities`, and `chatter_messages`, updates `leads.score`, writes `lead_score_history`, and publishes `LEAD_SCORE_UPDATED` SSE events.
- **Manual Override:** Restricted to `Team Lead+` (`403 FORBIDDEN` for `Sales Executive`/`Customer`) and requires a non-empty audit reason (`400 VALIDATION_ERROR`).
- **Frontend (`frontend/src/components/leads/LeadScoringModal.tsx`):** Integrated into the Lead Detail Drawer in [LeadsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/modules/LeadsPage.tsx) (**Score Breakdown** button).
