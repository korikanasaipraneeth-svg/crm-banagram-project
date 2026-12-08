# HRX Tech Solutions CRM — Flutter Mobile App

Production-ready Flutter mobile client for **HRX Tech Solutions CRM (TENANTHRX CRM)** integrated with the existing Node.js + Express + PostgreSQL 16 backend.

## Environment & Setup
- **Flutter**: `3.44.4` (stable)
- **Dart**: `3.12.2`
- **Dependencies**: Zero external runtime packages (uses Flutter Material 3 + `dart:io` `HttpClient`).

## API Configuration
Configured via `--dart-define` in `lib/core/config/app_config.dart`:
- **Production (default)**: `https://crm-banagram-backend.onrender.com`
- **Development (Android Emulator)**: `--dart-define=APP_ENV=dev` (`http://10.0.2.2:5000`)
- **Custom**: `--dart-define=API_BASE_URL=https://your-backend-url`

## Commands
```bash
# Static analysis
dart analyze

# Unit & widget tests
flutter test --no-pub

# Debug Android APK
flutter build apk --debug --no-pub

# Release Android APK
flutter build apk --release --no-pub --dart-define=APP_ENV=prod
```
