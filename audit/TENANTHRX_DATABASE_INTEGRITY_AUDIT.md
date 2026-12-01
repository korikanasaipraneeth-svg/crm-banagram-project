# TENANTHRX CRM — Database Integrity Audit

- **Database**: PostgreSQL (`arsp_crm` on `localhost:5432`), 55+ public tables including `users`, `organizations`, `tenants`, `roles`, `permissions`, `role_permissions`, `sessions`, `email_otp_challenges`, `leads`, `deals`, `customers`, `approvals`, `platform_audit_logs`.
- **Migrations**: Reversible `010_email_otp_challenges.up.sql` / `.down.sql` applied cleanly; all 9 canonical role accounts verified `Active`.
- **Indexes Added**: `idx_customers_tenant_created_at`, `idx_leads_tenant_created_at`, `idx_deals_tenant_created_at`, plus `uq_email_otp_active_user_purpose`, `idx_email_otp_user_created`, `idx_email_otp_email_created`, `idx_email_otp_expires_at`.
- **Pool**: Wired `max: poolMax` in `backend/src/db/client.ts`.
