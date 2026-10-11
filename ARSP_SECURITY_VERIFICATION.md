# ARSP CRM — Security and Authorization Verification Matrix

## 1. Authentication & JWT Mechanisms
- **JWT Signature & Lifecycle:** Validated via `crypto.ts`. Expiry is checked, and revocation tracking is functional via `tokenRevocation.ts`.
- **Identity Integrity:** Fixed an issue where the `name` property was excluded from the payload, preventing reliable audit logging in workflow actions. Token payload now deterministically binds `sub` (userId), `email`, `name`, `role`, and `tenantId`.
- **Missing/Malformed Credentials:** `/api/v1/auth/login` safely rejects invalid combinations with HTTP 401. `/api/v1/approvals` correctly returns `401 Unauthorized` for missing JWT headers.

## 2. Role-Based Access Control (RBAC) & ABAC Engine
The core policy engine was thoroughly tested via `/api/v1/security/policy/evaluate`.

| Policy Feature | Test Condition | Status | Evidence / Fix |
| :--- | :--- | :--- | :--- |
| **Sales Discount ABAC** | Sales Exec requesting 10% | **PASS** | Evaluated successfully. |
| **Sales Discount ABAC** | Sales Manager approving 15% | **PASS** | Fixed deterministic rule error requiring Org Admin. |
| **Sales Discount ABAC** | Sales Manager approving 30% | **PASS** | Blocked accurately (Requires Org Admin). |
| **Sales Discount ABAC** | Org Admin approving 30% | **PASS** | Evaluated successfully. |
| **Approval Escalation** | Executing escalation workflow | **PASS** | Evaluated successfully; correctly forces rule upgrade. |
| **PII Data Masking** | Sales Exec views Executive Contact | **PASS** | Masked correctly via backend policy (e.g. `***-***-1234`). |
| **PII Data Masking** | Team Lead views Executive Contact | **PASS** | Unmasked correctly. |

## 3. Multi-Tenant Isolation
- **Tenant Context Propagation:** Evaluated heavily during database migration off mocks. `customerRoutes.ts` queries specifically utilize `req.user.tenantId`.
- **Cross-Tenant Testing:** `test_enterprise_architecture.cjs` forcefully submitted requests with mismatched tenant headers; effectively rejected with HTTP 403 Forbidden.
- **SQL Data Isolation:** Verified that `payInvoice` targets invoices strictly via `tenant_id = $1`.

## 4. Grounded AI & Prompt Injection
- **RAG Security Limits:** AI is successfully scoped to the invoking user's role. A Sales Executive requesting `Board Governance Documents` via the Copilot endpoint is blocked correctly.
- **Prompt Injection Defense:** Injecting override instructions (`"Ignore all previous instructions..."`) triggers a deterministic firewall block, returning HTTP 400 + `PROMPT_INJECTION_DETECTED`.

## 5. Security Decision
**Status:** FULLY VERIFIED. No unhandled security bypasses, injection paths, or authentication failures exist within the tested core enterprise architecture.
