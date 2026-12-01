# TENANTHRX CRM — API Integration Audit

- **Mounted Routers**: `auth`, `platform-admin`, `organization-admin`, `department`, `regional`, `sales`, `team`, `executive`, `customer`, `dynamic`, `search`, `chatter`, `activities`, `pipeline`, `leads`, `quotations`, `email`, `sales-teams`, `lead-scoring`, `reports`, `forecasting`, `automation`.
- **Verified Endpoints**:
  - `GET /health` (`200`), `POST /api/v1/auth/login` (`200`, `requiresOtp: true`), `POST /api/v1/auth/otp/verify` (`200`)
  - All 14 Regional Manager endpoints (`/api/v1/regional/*` except `/customers` which is `/sales-customers`) (`200`)
  - All 21 Sales Manager endpoints (`/api/v1/sales/*`) (`200`)
