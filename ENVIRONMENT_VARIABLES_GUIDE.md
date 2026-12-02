# TENANTHRX CRM — ENVIRONMENT VARIABLES GUIDE

> [!CAUTION]
> **Secret Management Rules:**
> - **NEVER** commit `.env` files or print production secrets in source code or logs.
> - Configure all secrets directly in the **Render Dashboard** and **Vercel Dashboard**.
> - Separate **Staging** and **Production** environment values.

---

## 1. Backend Environment Variables (Render Web Service)

| Variable | Required | Production Value / Example | Purpose |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Yes | `production` | Enforces strict security guards, TLS, and disables dev fallbacks |
| `PORT` | Yes | `5000` (or Render-injected) | HTTP server listening port (`0.0.0.0:$PORT`) |
| `TRUST_PROXY` | Yes | `true` | Enables `X-Forwarded-For` client IP extraction behind Render proxy |
| `GLOBAL_BODY_LIMIT` | No | `2mb` | Express JSON/URL-encoded body size limit |
| `DATABASE_URL` | Yes | `postgresql://user:pass@host:5432/arsp_crm` | Managed PostgreSQL 16 + `pgvector` connection URI |
| `DB_SSL` | Yes | `true` | Enables TLS for PostgreSQL connections |
| `DB_SSL_REJECT_UNAUTHORIZED` | Yes | `true` | Verifies database server TLS certificate |
| `DB_CA_CERT` | No | *(PEM string if custom CA)* | Optional custom CA certificate for PostgreSQL TLS |
| `DB_POOL_MAX` | No | `20` | Maximum `pg.Pool` connections |
| `DB_POOL_MIN` | No | `4` | Minimum `pg.Pool` connections |
| `JWT_SECRET` | Yes | *(Generate 32+ random bytes)* | HMAC-SHA256 JWT signing key (must NOT be sample value) |
| `ENCRYPTION_SALT` | Yes | *(Generate 16+ random bytes)* | `scrypt` key derivation salt for AES-256-GCM field encryption |
| `ENABLE_DEMO_AUTH` | Yes | `false` | **MUST be `false`** in production (server exits if `true`) |
| `ENABLE_PERMISSIVE_CORS` | Yes | `false` | **MUST be `false`** in production |
| `ALLOWED_ORIGINS` | Yes | `https://your-app.vercel.app,https://crm.yourdomain.com` | Comma-separated CORS & CSRF origin allowlist |
| `STORAGE_ROOT` | Yes | `/var/data/storage/chatter` | Persistent disk path for uploaded files |
| `CHATTER_MAX_FILE_BYTES` | No | `10485760` (10 MB) | Max attachment upload size |
| `CAPTCHA_BYPASS` | Conditional | `false` (or `true` if no captcha widget on `/register`) | Controls `verifyPublicCaptcha` on public registration |
| `EMAIL_OTP_2FA` | No | `true` / `false` | Enables 6-digit email OTP two-factor authentication |
| `SMTP_HOST` | Conditional | `smtp.yourprovider.com` | Existing SMTP server hostname |
| `SMTP_PORT` | Conditional | `587` (or `465`) | Existing SMTP port |
| `SMTP_SECURE` | Conditional | `false` (STARTTLS on 587) / `true` (465) | SMTP TLS mode |
| `SMTP_USER` | Conditional | *(Configure in Render)* | SMTP username |
| `SMTP_PASSWORD` | Conditional | *(Configure in Render)* | SMTP password / app password |
| `SMTP_FROM_EMAIL` | Conditional | `noreply@yourdomain.com` | Outbound sender address |
| `SMTP_FROM_NAME` | No | `TENANTHRX CRM` | Outbound sender display name |
| `GOOGLE_CLIENT_ID` | No | *(Configure if OAuth enabled)* | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | No | *(Configure if OAuth enabled)* | Google OAuth 2.0 Client Secret |
| `GOOGLE_API_KEY` | No | *(Configure if Gemini/Google APIs used)* | Google API Key |
| `MICROSOFT_CLIENT_ID` | No | *(Configure if OAuth enabled)* | Microsoft Entra ID Client ID |
| `MICROSOFT_TENANT_ID` | No | `common` | Microsoft Tenant ID |
| `MICROSOFT_CLIENT_SECRET` | No | *(Configure if OAuth enabled)* | Microsoft Client Secret |
| `TWILIO_ACCOUNT_SID` | No | *(Configure if SMS enabled)* | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | No | *(Configure if SMS enabled)* | Twilio Auth Token |
| `TWILIO_PHONE_NUMBER` | No | *(Configure if SMS enabled)* | Twilio Sender Number |

---

## 2. Frontend Environment Variables (Vercel)

| Variable | Required | Value | Purpose |
| :--- | :---: | :--- | :--- |
| `VITE_APP_NAME` | No | `TENANTHRX CRM` | Application display title |
| `VITE_APP_VERSION` | No | `1.0.0` | Build version metadata |
| `VITE_GOOGLE_CLIENT_ID` | Conditional | *(Same as backend `GOOGLE_CLIENT_ID`)* | Google Sign-In client ID |
| `VITE_MICROSOFT_CLIENT_ID` | Conditional | *(Same as backend `MICROSOFT_CLIENT_ID`)* | Microsoft Sign-In client ID |
