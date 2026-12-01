# Phase 2A — Backend API Contracts, Database Relationships & Migration Records

## 1. Migration & Rollback Records
Executed via `node --env-file=backend/.env backend/dist/db/migrator.js`:
- `001_approvals_and_rls` (`.up.sql` / `.down.sql`): `approvals`, `approval_audit_history` (with `FORCE ROW LEVEL SECURITY`)
- `002_system_actions` (`.up.sql` / `.down.sql`): `system_actions`
- `003_chatter_system` (`.up.sql` / `.down.sql`): `chatter_messages`, `record_followers`, `chatter_attachments` (with `FORCE ROW LEVEL SECURITY`)
- `004_activities_and_plans` (`.up.sql` / `.down.sql`): `activity_types`, `activity_plans`, `activity_plan_steps`, `crm_activities` (with `FORCE ROW LEVEL SECURITY`)
- `005_pipeline_and_lead_lifecycle` (`.up.sql` / `.down.sql`): `pipeline_stages`, `lost_reasons`, `deal_pipeline_metadata`, `lead_conversion_history`, `lead_merge_history` (with `FORCE ROW LEVEL SECURITY`)

*Rollback Safety:* All `.down.sql` scripts only drop newly introduced tables/policies and preserve all pre-existing CRM business tables (`leads`, `customers`, `contacts`, `deals`, `orders`, `invoices`, `tickets`).

---

## 2. Backend API Contracts (For Phase 2B Frontend Integration)

### A. Record Chatter (`/api/v1/chatter`)
| Method | Endpoint | Purpose | Auth / RBAC |
|---|---|---|---|
| `GET` | `/api/v1/chatter/:entityType/:entityId/messages?limit=25&offset=0&messageType=` | Paginated chatter messages + attachments | Authenticated; Customers limited to `public` on `customer`/`ticket`/`quotation` |
| `POST` | `/api/v1/chatter/:entityType/:entityId/messages` | Create note/email/comment + attachments + auto-follow + SSE `CHATTER_MESSAGE_CREATED` | Authenticated; MIME allowlist & `<= 10MB` |
| `PATCH` | `/api/v1/chatter/messages/:messageId` | Edit message & append `editHistory` + SSE `CHATTER_MESSAGE_EDITED` | Author or Org Admin+ |
| `GET` | `/api/v1/chatter/:entityType/:entityId/followers` | List record followers | Authenticated |
| `POST` | `/api/v1/chatter/:entityType/:entityId/follow` | Follow record | Authenticated |
| `DELETE` | `/api/v1/chatter/:entityType/:entityId/follow` | Unfollow record | Authenticated |

### B. Activities & Activity Plans (`/api/v1/activities`)
| Method | Endpoint | Purpose | Auth / RBAC |
|---|---|---|---|
| `GET` | `/api/v1/activities/dashboard` | Daily dashboard (`overdue`, `today`, `planned`, `completed`, `counts`) | Internal CRM users |
| `GET` | `/api/v1/activities?entityType=&entityId=&assignedToId=&status=&bucket=` | List activities with `isOverdue` & `dueBucket` | Internal CRM users |
| `POST` | `/api/v1/activities` | Schedule activity + log to Chatter + SSE `ACTIVITY_CREATED` | Internal CRM users |
| `POST` | `/api/v1/activities/:id/complete` | Complete activity, log to Chatter, auto-trigger next plan step + SSE `ACTIVITY_COMPLETED` | Internal CRM users |
| `PATCH` | `/api/v1/activities/:id/reschedule` | Reschedule planned activity + SSE `ACTIVITY_RESCHEDULED` | Internal CRM users |
| `GET` | `/api/v1/activities/plans` | List activity plans + steps | Internal CRM users |
| `POST` | `/api/v1/activities/plans` | Create multi-step activity plan | Team Lead+ |
| `POST` | `/api/v1/activities/plans/:planId/apply` | Schedule Step 1 of plan on record | Internal CRM users |

### C. Pipeline Kanban & Forecast (`/api/v1/pipeline`)
| Method | Endpoint | Purpose | Auth / RBAC |
|---|---|---|---|
| `GET` | `/api/v1/pipeline/stages` | List (or auto-seed) configurable stages | Internal CRM users |
| `PUT` | `/api/v1/pipeline/stages` | Create/update stage & default probability | Sales Manager+ |
| `GET` | `/api/v1/pipeline/lost-reasons` | List (or auto-seed) lost reasons | Internal CRM users |
| `GET` | `/api/v1/pipeline/kanban?ownerId=&priority=&search=` | Kanban columns with `weightedRevenue = value * prob / 100`, `activityIndicators`, `summary` | Internal CRM users |
| `PATCH` | `/api/v1/pipeline/deals/:id/move` | Move deal stage with optimistic locking (`expectedVersion` -> `409` on conflict) + SSE `DEAL_STAGE_UPDATED` | Internal CRM users |

### D. Lead Conversion & Duplicate Merge (`/api/v1/leads`)
| Method | Endpoint | Purpose | Auth / RBAC |
|---|---|---|---|
| `GET` | `/api/v1/leads/duplicates?email=&phone=&company=&excludeLeadId=` | Detect duplicate leads in tenant | Internal CRM users |
| `POST` | `/api/v1/leads/merge` | Transactionally merge `duplicateLeadIds` into `primaryLeadId`, preserving chatter/activities/followers + SSE `LEAD_MERGED` | Internal CRM users |
| `POST` | `/api/v1/leads/:id/convert-transactional` | Transactionally convert Lead -> Customer + Contact + Deal, preserving chatter/attachments/followers/planned activities (`409` on duplicate) + SSE `LEAD_CONVERTED` | Internal CRM users |

---

## 3. Remaining Phase 2A Scope Note
- **Inbound Email Integration (Webhook/IMAP):** Deferred to the next backend batch (Phase 2A-2) or Phase 3 so that Chatter, Activities, Pipeline, and Lead Conversion are cleanly verified first without mixing unrelated email-parser complexity.
