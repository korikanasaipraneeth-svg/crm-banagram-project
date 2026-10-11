# PRODUCTION FALLBACK AUDIT
## 1. Leads
- **Previous:** `crmDataCore.leads` array. Data lost on restart.
- **Migration:** Replaced with `LeadRepository.ts`.
- **New Behavior:** Writes strictly to PostgreSQL.
- **Status:** PASS

## 2. Quotations, Deals, Customers
- **Previous:** `memoryExecQuotations`, `crmDataCore`
- **Migration:** Not started.
- **Status:** FAIL
