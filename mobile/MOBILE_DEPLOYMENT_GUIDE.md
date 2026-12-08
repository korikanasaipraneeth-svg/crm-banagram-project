# Mobile Build & Deployment Guide (`CRM/mobile`)

## 1. Prerequisites
- Flutter SDK `3.44.4` (Dart `3.12.2`)
- Android SDK / Gradle (included in `CRM/mobile/android`)
- Target backend running (`https://crm-banagram-backend.onrender.com` for production, or local `http://10.0.2.2:5000` for Android emulator via `npm run dev:backend`)

---

## 2. Environment Configuration
Do **not** commit real `.env` secrets. [`AppConfig`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/core/config/app_config.dart) resolves the API endpoint at compile time using `--dart-define`:

| Flag | Default | Purpose |
| --- | --- | --- |
| `APP_ENV` | `prod` | `prod` uses `https://crm-banagram-backend.onrender.com`; `dev` uses `http://10.0.2.2:5000` |
| `API_BASE_URL` | `""` | Overrides `APP_ENV` URL explicitly for staging or LAN testing |

See [`CRM/mobile/.env.example`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/.env.example).

---

## 3. Local Development & Testing Commands

In PowerShell (especially in corporate/proxied environments where localhost VM sockets or `pub.dev` TLS interception occur):

```powershell
cd C:\Users\korik\OneDrive\Desktop\love\CRM\mobile

# 1. Static analysis (offline/hermetic)
flutter analyze --no-pub

# 2. Full unit, RBAC security, API integration, and 7-width responsive widget tests
$env:HTTP_PROXY=""; $env:HTTPS_PROXY=""; $env:http_proxy=""; $env:https_proxy=""
$env:NO_PROXY="127.0.0.1,localhost"
flutter test --no-pub -r expanded

# 3. Run on attached device or emulator against production backend
flutter run --no-pub

# 4. Run against local Express backend on host machine (Android emulator)
flutter run --no-pub --dart-define=APP_ENV=dev
```

---

## 4. Building Android Artifacts

### Debug APK (QA & Sideloading)
```powershell
flutter build apk --debug --no-pub
# Output: build\app\outputs\flutter-apk\app-debug.apk
```

### Release APK / App Bundle (Production)
Because [`android/build.gradle.kts`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/android/build.gradle.kts) redirects Gradle's build directory to `%LOCALAPPDATA%\hrx_crm_flutter_build` (outside OneDrive sync locks), run Gradle or copy the release APK after building:

```powershell
# Compile release assets & APK cleanly
cd C:\Users\korik\OneDrive\Desktop\love\CRM\mobile\android
.\gradlew.bat assembleRelease

# Release APK output path:
# %LOCALAPPDATA%\hrx_crm_flutter_build\app\outputs\flutter-apk\app-release.apk
# Copy to workspace build directory if desired:
Copy-Item -Force "$env:LOCALAPPDATA\hrx_crm_flutter_build\app\outputs\flutter-apk\app-release.apk" "..\build\app\outputs\flutter-apk\app-release.apk"

# Clean install onto connected Android device (recommended on Android 17 / OneUI)
adb uninstall com.hrxtech.hrx_crm
adb install --no-streaming "..\build\app\outputs\flutter-apk\app-release.apk"
```

Configure `android/key.properties` and release signing in `android/app/build.gradle.kts` before publishing to Google Play Store.

---

## 5. Native Android Security Notes
[`MainActivity.kt`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/android/app/src/main/kotlin/com/hrxtech/hrx_crm/MainActivity.kt) stores session JWT tokens encrypted via Android Keystore (`AES/GCM/NoPadding`, 256-bit key alias `hrx_crm_session_aes_key`) inside `MODE_PRIVATE` `SharedPreferences`. [`AndroidManifest.xml`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/android/app/src/main/AndroidManifest.xml) explicitly declares `android.permission.INTERNET` and `android.permission.ACCESS_NETWORK_STATE`, sets `android:allowBackup="false"`, and [`android/app/build.gradle.kts`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/android/app/build.gradle.kts) enforces `minSdk >= 23`.
