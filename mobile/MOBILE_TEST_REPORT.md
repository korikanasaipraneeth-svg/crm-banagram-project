# Mobile Test & Verification Report (`CRM/mobile`)

## 1. Environment & Toolchain Summary
- **Framework / Runtime**: Flutter `3.44.4` / Dart `3.12.2`
- **Source Footprint**: `40` Dart library files under `CRM/mobile/lib/`, `3` test suites under `CRM/mobile/test/`, native Android Keystore implementation in `MainActivity.kt`
- **Static Analysis Command**: `flutter analyze --no-pub`
- **Test Execution Command**: `flutter test --no-pub -r expanded` (executed with local proxy variables cleared and `NO_PROXY="127.0.0.1,localhost"` for local Flutter test VM connectivity)
- **APK Build Commands**: `flutter build apk --debug --no-pub` and Gradle `assembleRelease` (`app-release.apk`)
- **Physical Android Hardware Tested**: Samsung Galaxy A35 (`SM-A356E` / `RZCY80AM88X`, `android-arm64`, Android 17 / API 37, `1080x2340`)

---

## 2. Static Analysis & Build Verification

| Check | Result | Exit Code | Notes |
| --- | --- | --- | --- |
| `flutter analyze --no-pub` | **No issues found** (`2.3s`) | `0` | Zero errors, zero warnings, zero analyzer lints across all 40 `lib/` + 3 `test/` files |
| `flutter build apk --debug --no-pub` | **Built `build\app\outputs\flutter-apk\app-debug.apk`** (`44.6s`) | `0` | Verified Kotlin `MainActivity.kt` AES-GCM Keystore compilation and asset bundling (`hrx-logo.png`, `executive-partnership.png`) |
| `.\gradlew.bat assembleRelease` | **Built `app-release.apk` (54,546,401 bytes)** (`2m 16s`) | `0` | R8 minified, font tree-shaken (`99.0%` MaterialIcons reduction), verified SHA-256 (`737bda05...`) installed cleanly on `SM-A356E` |

---

## 3. Automated Test Suite Results (`25 / 25 Passed`)

| Suite | Tests | Passed | Failed | Scope Covered |
| --- | --- | --- | --- | --- |
| [`test/api_integration_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/api_integration_test.dart) | 1 | 1 | 0 | Real local loopback `HttpServer`: `POST /api/v1/auth/login` (2FA challenge) -> `POST /api/v1/auth/otp/verify` -> Bearer header verification -> `GET/POST /api/v1/leads` -> `PATCH /api/v1/pipeline/deals/:id/move` -> `POST /api/v1/invoices/:id/pay` -> HTTP `401` forced session expiry |
| [`test/security_rbac_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/security_rbac_test.dart) | 6 | 6 | 0 | 9-role alias normalization, ranks `1..9` & permission matrix, Customer isolation (`disallowCustomer`), absence of legacy `Directory.systemTemp/.hrx_crm_session.dat`, and HTTP `403` `AccessRestrictedScreen` in `RoleWorkspacesScreen` and `AppCatalogScreen` |
| [`test/widget_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/widget_test.dart) | 18 | 18 | 0 | Public `LandingScreen` -> `LoginScreen` validation, `SignupScreen` validation, all **9 Canonical Role** `AppShell` builds, and responsive **0-overflow** layout matrix across 7 viewport sizes |
| **Total** | **25** | **25** | **0** | **100% Pass (`TEST_EXIT=0`)** |

---

## 4. Responsive Width & Multi-Viewport Verification
Every viewport in [`test/widget_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/widget_test.dart) pumps **6 core screens** (`LoginScreen` light, `AppShell` dark, `AppCatalogScreen` 29-module dark grid, `Customer360Screen` light, `BantQualificationScreen` dark, `SecurePayScreen` dark) and asserts `tester.takeException() == null`:

| Viewport (`width x height`) | Device Profile | Outcome |
| --- | --- | --- |
| `320 x 568` | Compact Smartphone (SE / legacy narrow) | Pass — 0 overflows |
| `360 x 800` | Standard Android Smartphone | Pass — 0 overflows |
| `375 x 812` | iPhone Mini / 13 mini | Pass — 0 overflows |
| `390 x 884` | Primary Figma Artboard (`390x884`) | Pass — 0 overflows |
| `412 x 915` | Pixel / Large Android | Pass — 0 overflows |
| `430 x 932` | Pro Max / Ultra Smartphone | Pass — 0 overflows |
| `768 x 1024` | Tablet Portrait | Pass — 0 overflows |

### Issues Found & Resolved During Responsive Testing
1. [`login_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/authentication/login_screen.dart): Replaced fixed horizontal `Row` controls (`Remember me` / `Forgot password?` and `Don't have an account? Signup`) with `Wrap` to prevent horizontal overflow at `320px`–`430px`.
2. [`app_shell.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/navigation/app_shell.dart) & [`status_badge.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/shared/widgets/status_badge.dart): Made top bar icon actions compact, placed `Flexible` + `ConstrainedBox` around the brand logo image, and wrapped `StatusBadge` text in `Flexible`.
3. [`role_dashboard_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/dashboard/role_dashboard_screen.dart): Wrapped `'Pipeline by Stage'` header text in `Expanded`.
4. [`app_catalog_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/apps/app_catalog_screen.dart): Tuned 3-column grid `childAspectRatio` (`1.08`) and wrapped card titles in `Flexible` to eliminate `0.75px` bottom overflow at `320x568`.
5. [`bant_qualification_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/leads/bant_qualification_screen.dart): Wrapped `_BantSectionCard` title in `Expanded` and added `TextOverflow.ellipsis` on dropdown items.
6. [`customer_portal_screen.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/features/customer_portal/customer_portal_screen.dart): Wrapped `SecurePayScreen` invoice header column in `Expanded` and compacted Card/ACH/UPI segmented buttons for `320px`.

---

## 5. Physical Device Live Testing (`SM-A356E` / `RZCY80AM88X`)
- **Installation**: Uninstalled prior package and installed verified `app-release.apk` (`SHA-256: 737bda05850ddb7ef021b845480f6591abd125f090ffdc8234aa34076542ef4a`) via `adb install --no-streaming`. Verified `android.permission.INTERNET: granted=true` and `minSdk=24 / targetSdk=36`.
- **Cold Launch**: `am start -W -n com.hrxtech.hrx_crm/.MainActivity` -> `Status: ok`, `LaunchState: COLD`, `TotalTime: 542ms`, Impeller Vulkan backend active, `0` crashes in `adb logcat`.
- **On-Device Flow & Visual Verification**:
  - Verified `LandingScreen` (`1080x2340`) renders brand logo, hero partnership art, capability cards, and Enterprise footer cleanly.
  - Verified `LoginScreen` empty form validation (`Work email is required`, `Password is required`).
  - Submitted live HTTPS `POST https://crm-banagram-backend.onrender.com/api/v1/auth/login` from the phone and verified real backend error response (`"Invalid email or password."`) rendered cleanly in the alert container with zero crashes (`PID 12106` stable).
  - Verified live navigation into `ForgotPasswordScreen` (`Password Recovery`) and `SignupScreen` (`Create Account`) on hardware.
