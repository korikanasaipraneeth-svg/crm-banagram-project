# Authentication Audit

- **Mechanism**: Stateless 7-day HMAC-SHA256 Bearer JWT (`iss: arsp-crm-auth-server`, `aud: arsp-crm-api`) tracked in PostgreSQL `sessions` table (`token_hash`).
- **2FA**: Optional Email OTP (`EMAIL_OTP_2FA=true`), 6-digit code with 5-minute TTL and 60s resend cooldown.
- **Mobile Implementation**: `CRM/mobile/lib/services/authentication/auth_service.dart` + `CRM/mobile/lib/services/storage/secure_storage_service.dart`.
- **Security**: Zero hardcoded credentials; `401` responses trigger automatic session cleanup and redirect to `LandingScreen` / `LoginScreen`.
