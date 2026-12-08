# Mobile Security & RBAC Audit Report (`CRM/mobile`)

## 1. Executive Summary
The `CRM/mobile` Flutter client eliminates plaintext credential persistence from the legacy starter skeleton, enforces strict 9-tier Role-Based Access Control (RBAC) aligned with `CRM/backend/src/security/authorizationPolicy.ts`, isolates Customer (Rank 1) users to portal-only routes, and handles HTTP `401`/`403` responses consistently without weakening desktop or backend security guarantees.

---

## 2. Token & Session Storage Hardening

| Control | Legacy Stub Behavior | Current Implementation |
| --- | --- | --- |
| Session persistence | Wrote plaintext JSON file `.hrx_crm_session.dat` into `Directory.systemTemp` | Replaced with Android Keystore **AES-256/GCM** encryption via [`MainActivity.kt`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/android/app/src/main/kotlin/com/hrxtech/hrx_crm/MainActivity.kt) (`MethodChannel('com.hrxtech.hrx_crm/secure_storage')`) and `Context.MODE_PRIVATE` `SharedPreferences` (`hrx_crm_secure_prefs`) |
| Key management | None | Hardware/OS-backed `KeyGenParameterSpec` (`hrx_crm_session_aes_key`, `BLOCK_MODE_GCM`, `ENCRYPTION_PADDING_NONE`, 256-bit AES) |
| Headless test / non-Android fallback | Wrote temp file on disk during tests | Strictly in-memory (`_memoryToken`, `_memoryUserJson`) in [`SecureStorageService`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/services/storage/secure_storage_service.dart) on `MissingPluginException` |
| Logout & 401 expiry | Deleted temp file | Clears in-memory session and invokes native `delete` on `_channel`, forcing return to public auth flow |
| Corrupt ciphertext handling | Crash or stale state | Caught cleanly in `readSession()`; treated as signed out |

---

## 3. Canonical 9-Role RBAC & Tenant Isolation

Implemented in [`lib/core/security/rbac.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/core/security/rbac.dart) (`CanonicalRoles`):

| Rank | Canonical Role | Mobile Shell Scope | Blocked Namespaces (HTTP 403 UI + Nav Hide) |
| --- | --- | --- | --- |
| 9 | Platform Admin | Platform overview, Orgs, Health, App Catalog, All Admin routes | None |
| 8 | Organization Admin | Org overview, Workforce, Finance, CRM, All Org routes | Platform Admin tenant/creator/security routes |
| 7 | Regional Manager | Overview, Regional branches/targets/approvals/reports | Platform Admin, Org Admin, Employee Create, Automation Rules |
| 6 | Department Head | Overview, Department hierarchy/employees/finance/audit | Platform Admin, Org Admin |
| 5 | Sales Manager | Overview, Sales forecasting/targets/approvals/opportunities | Platform Admin, Org Admin, Dept/Regional Admin |
| 4 | Team Lead | Overview, Team work-distribution & approvals, HR approvals | Platform/Org/Dept/Regional/Sales Manager workspaces |
| 3 | Sales Executive | Overview, Pipeline, Customers, Tasks, HRMS, Executive view | Platform/Org/Mgr admin workspaces, Time-off approve |
| 2 | Business Development Executive | Overview, Leads, BANT Qualification, Forward to SE, Tasks | Platform/Org/Mgr workspaces, Automation Rules (`403`) |
| 1 | Customer | Dashboard, Products, Portal (Invoices/SecurePay), Tickets | All internal CRM modules (`disallowCustomer: true`) |

### Alias Normalization
`CanonicalRoles.normalize` maps backend/legacy variations (`platformadmin`, `org_admin`, `regional admin`, `depthead`, `salesmanager`, `team manager`, `sales rep`, `bde`, `client`, etc.) identically to the backend policy.

### Unauthorized Access UX
- Navigation tabs, Drawer sections (`buildRoleDrawerSections`), and dashboard shortcuts filter restricted routes proactively.
- Accessing restricted tiles (such as `Automation` as a BDE or `Platform Admin` in `RoleWorkspacesScreen` as a Customer) renders [`AccessRestrictedScreen`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/shared/widgets/empty_error_view.dart) displaying `HTTP 403`, `Access Restricted by Role`, current role/rank badge, and safe navigation back.
- Backend API `403` errors are surfaced as structured `ApiException(isForbidden: true)` without bypassing tenant checks.

---

## 4. Environment & Secrets Hygiene
- Zero API keys, DB credentials, JWT secrets, or `.env` files committed under `CRM/mobile`.
- Template configuration provided at [`CRM/mobile/.env.example`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/.env.example).
- Pre-existing root user `.env.example` modifications in the workspace were left untouched and unstaged.

---

## 5. Automated Security Verification
Verified by [`test/security_rbac_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/security_rbac_test.dart) (`6/6` tests passing):
- Alias normalization across all 9 canonical roles.
- Hierarchy rank (`1..9`) and method-level permission checks (`canAccessPlatformAdmin`, `canAccessOrgAdmin`, `canAccessEmployees`, `canAccessWorkflows`, `canApproveTimeOff`).
- Customer portal isolation (`disallowCustomer: true`, finance/quotes blocked).
- Verification that `SecureStorageService.saveSession` never creates legacy plaintext `.hrx_crm_session.dat` in `Directory.systemTemp`.
- Live widget verification of HTTP `403` `AccessRestrictedScreen` rendering for unauthorized workspace & App Catalog taps.
