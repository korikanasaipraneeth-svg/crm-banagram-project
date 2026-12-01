# Phase 3B — Sales Teams & Intelligent Lead Assignment

## 1. Architecture & Database (`database/migrations/008_sales_teams_assignment.up.sql`)

Five tenant-isolated tables with `ENABLE` and `FORCE ROW LEVEL SECURITY`:
- `sales_teams` — Team definitions, `assignment_mode` (`manual`, `round_robin`, `workload`), and `round_robin_cursor`.
- `sales_team_members` — Member capacity (`max_active_leads`), `is_available`, `team_role`, and `last_assigned_at`.
- `lead_assignment_rules` — Priority-ordered routing rules matching `match_source`, `match_company_contains`, and `match_min_score`.
- `lead_assignment_history` — Immutable audit trail (`previous_owner_id`, `new_owner_id`, `assignment_method`, `assigned_by`, `reason`).
- `lead_team_assignments` — Tracks lead-to-team association without altering legacy `leads` DDL.

## 2. Backend & Concurrency (`backend/src/teams/`)

- **Transactional Concurrency Safety:** `SalesTeamService.assignLead` acquires `FOR UPDATE OF l` on the `leads` row and `FOR UPDATE` on the `sales_teams` row inside `withTransaction`, preventing double-assignment (`409 ALREADY_ASSIGNED` when `onlyIfUnassigned: true`) and ensuring concurrent round-robin calls advance `round_robin_cursor` atomically across distinct reps.
- **RBAC:** Only `Team Lead`, `Sales Manager`, and Admins can create teams/rules or reassign leads owned by other reps (`403 FORBIDDEN` for `Sales Executive`, `BDE`, and `Customer`).
- **SSE:** Publishes `LEAD_ASSIGNED` via `publishCrmEvent`.

## 3. Frontend (`frontend/src/components/teams/SalesTeamsManagementPanel.tsx`)

Integrated into [SalesTeamsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/sales/SalesTeamsPage.tsx) under **Teams, Rules & Unassigned**, plus **Auto-Assign** in [LeadsPage.tsx](file:///d:/Customer-Relationship-Management/frontend/src/pages/modules/LeadsPage.tsx).
