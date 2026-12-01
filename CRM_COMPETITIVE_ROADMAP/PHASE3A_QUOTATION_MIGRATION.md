# Phase 3A — Quotation & Proposal PostgreSQL Migration

## 1. Database Schema (`database/migrations/006_quotations_proposals.up.sql`)

Replaced `crmStorage` list-data persistence for quotations and proposals with 4 PostgreSQL tables, each protected by `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` (`tenant_id = current_setting('app.current_tenant_id', true)`):

1. `crm_quotations` — Header record (`id`, `tenant_id`, `quote_number`, `opportunity_id`, `deal_id`, `customer_id`, `customer_name`, `contact_id`, `subtotal`, `discount_pct`, `discount_amount`, `tax_pct`, `tax_amount`, `final_amount`, `validity_date`, `status`, `terms`, `owner_id`, `owner_name`).
2. `crm_quotation_items` — Line items (`quotation_id` FK `ON DELETE CASCADE`, `product_name`, `quantity CHECK (quantity > 0)`, `unit_price CHECK (unit_price >= 0)`, `discount_pct`, `tax_pct`, `line_total`).
3. `crm_proposals` — Formal proposals (`id`, `tenant_id`, `proposal_number`, `quotation_id` FK `ON DELETE SET NULL`, `customer_id`, `customer_name`, `proposed_solution`, `delivery_timeline`, `pricing_total`, `status`, `owner_id`).
4. `crm_quotation_audit_history` — Immutable audit log (`quotation_id` FK `ON DELETE CASCADE`, `action`, `actor_id`, `actor_name`, `actor_role`, `old_values`, `new_values`).

Rollback script: `database/migrations/006_quotations_proposals.down.sql`.

## 2. Backend Service & APIs (`backend/src/quotations/`)

- **Server-Side Calculation** (`calculateQuoteTotals` in `quotationService.ts`):
  - Computes `subtotal`, `discountAmount`, `taxAmount`, and `finalAmount` authoritatively on the backend inside `withTransaction`.
  - Rejects invalid line items (`quantity <= 0` or `unitPrice < 0`) with HTTP `400 VALIDATION_ERROR` and rolls back the entire transaction cleanly.
- **ABAC Discount Limits** (`getMaxDiscountPctForRole`):
  - `Platform Admin`: 100%, `Org Admin`: 30%, `Sales Manager`+: 15%, `Team Lead`: 10%, `BDE`/`Sales Executive`: 5%, `Customer`: 0% (`403 ABAC_DISCOUNT_LIMIT_EXCEEDED`).
- **Endpoints** (`backend/src/quotations/quotationRoutes.ts`, mounted at `/api/v1/quotations` and `/api/quotations`):
  - `GET /api/v1/quotations` & `POST /api/v1/quotations`
  - `PATCH /api/v1/quotations/:id` & `DELETE /api/v1/quotations/:id`
  - `GET /api/v1/quotations/:id/history`
  - `GET /api/v1/quotations/proposals` & `POST /api/v1/quotations/proposals`
  - `POST /api/v1/quotations/import-legacy` (explicit migration path for existing browser `crmStorage` quotes)

## 3. Frontend Integration (`frontend/src/pages/modules/QuotationsProposalsPage.tsx`)

- Replaced `crmStorage` quotation/proposal arrays with `quotationsApi` calls (`list`, `create`, `update`, `listProposals`, `createProposal`, `importLegacy`).
- Added loading/error states, SSE real-time refresh listeners, and an explicit **Import Local Quotes** action when legacy browser storage contains unmigrated quotations.
- Preserved the existing **Chatter & Tasks** drawer (`RecordChatter` + `RecordActivities`).
