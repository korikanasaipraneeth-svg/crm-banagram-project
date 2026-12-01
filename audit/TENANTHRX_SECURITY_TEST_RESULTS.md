# TENANTHRX CRM — Security Test Results

## 1. Cross-Role & Cross-Tenant Negative Probes (13/13 PASS)
- `Customer -> Platform Admin / Org Admin / Sales Dashboard / Automation / Sales Teams`: **403 Forbidden** (5/5)
- `Sales Executive -> Platform Admin / Org Admin`: **403 Forbidden** (2/2)
- `Cross-Tenant (x-tenant-id: tenant-evil-other) -> Pipeline / Activities / Automation / Chatter / Quotations / Sales Teams`: **403 Forbidden** (6/6)

## 2. Email 2FA OTP Security Suite (`scripts/test_email_2fa_suite.mjs`)
- **12/12 PASS** against PostgreSQL (`arsp_crm`) with test capture transport (no OTP in API response, HMAC-SHA256 hashed storage, 5-way concurrent verification single-use, replay rejection, 5-attempt lockout, 60s resend cooldown, superseding, expiration, challenge manipulation, forgot-password compatibility).
- Live Gmail SMTP (`smtp.gmail.com:587`) verified `HEALTHY` and delivered OTP to `korikanasaipraneeth@gmail.com`.
