# TENANTHRX CRM — Role-to-Role Workflow Audit

- **Workflows Verified**:
  - `BDE -> Team Lead -> Sales Executive`: Lead qualification, forwarding (`lead_conversion_history`), and assignment via `/api/v1/leads` & `/api/v1/sales-teams`.
  - `Sales Executive -> Sales Manager -> Regional Manager -> Organization Admin -> Platform Admin`: Approval and escalation routing via `ApprovalCenter` (`backend/src/workflow/approvalCenter.ts`) with PostgreSQL persistence (`approvals`, `approval_audit_history`).
- **Role Portals & Routes**: Verified all 9 canonical routes in `frontend/src/App.tsx` (`/app/platform-admin`, `/app/org/dashboard`, `/app/regional/dashboard`, `/app/department/dashboard`, `/app/sales/dashboard`, `/app/team/dashboard`, `/app/executive/dashboard`, `/app/bde/dashboard`, `/app/customer/portal`).
