# Phase 3A — Security Report

## 1. Tenant Isolation (`FORCE ROW LEVEL SECURITY`)

All 4 new PostgreSQL tables (`crm_quotations`, `crm_quotation_items`, `crm_proposals`, `crm_quotation_audit_history`) enforce both `ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` in `006_quotations_proposals.up.sql`.
Verified under the non-superuser application role `arsp_user`:
- Cross-tenant `SELECT` returns `0` rows.
- Cross-tenant `INSERT` fails with PostgreSQL `42501` (`WITH CHECK` violation).
- Cross-tenant `UPDATE` and `DELETE` affect `0` rows.
- Cross-tenant `SELECT` on `chatter_attachments` returns `0` rows under `arsp_user`.

## 2. File Upload & Download Hardening

- **Content Inspection (Magic Bytes):** Uploads are validated by inspecting file header bytes (`%PDF`, PNG/JPEG/GIF/WEBP signatures, ZIP/OOXML `PK\x03\x04`, or clean UTF-8 text without binary NUL / PE `MZ` / ELF headers) rather than trusting client-supplied `Content-Type` or filename extensions.
- **Path Traversal Prevention:** Filenames are stripped via `path.basename` and sanitized, and `LocalDiskStorageProvider` verifies `path.resolve(...)` stays inside `backend/storage/chatter`.
- **Size Bounding:** `parseMultipartFormData` enforces `CHATTER_MAX_FILE_BYTES` (default 10 MB) on both `Content-Length` and streamed chunks, returning `413 FILE_TOO_LARGE`.
- **Authenticated & Role-Scoped Download:** `GET /api/v1/chatter/attachments/:attachmentId/download` blocks unauthenticated requests (`401`), blocks Customer access to internal lead attachments (`403`), and sets `X-Content-Type-Options: nosniff` + `Content-Disposition: attachment` to prevent inline script execution.

## 3. Commercial Integrity & ABAC

- **Server-Side Totals:** Clients cannot forge quotation totals; `subtotal`, `discount_amount`, `tax_amount`, and `final_amount` are recomputed server-side inside `withTransaction`.
- **ABAC Discount Caps:** Discount percentages above a role's threshold (e.g., `Sales Executive` > 5%, `Sales Manager` > 15%) are rejected with `403 ABAC_DISCOUNT_LIMIT_EXCEEDED`.
- **Atomic Transactions:** Multi-table quotation + line-item + audit-history writes roll back completely on validation or DB errors.
