# iOS Build, Simulator Testing & App Store / TestFlight Guide (`CRM/mobile`)

## 1. Platform Architecture Summary
- **Framework**: Flutter `3.44.4` / Dart `3.12.2` (shared UI, RBAC, models, and REST API services in `lib/`, completely unchanged from the verified Android build).
- **iOS Native Layer (`CRM/mobile/ios/`)**:
  - **Bundle Identifier**: `com.hrxtech.hrxCrm` (`RunnerTests`: `com.hrxtech.hrxCrm.RunnerTests`)
  - **Display Name**: `HRX CRM` (`Info.plist` `CFBundleDisplayName`)
  - **Minimum Deployment Target**: iOS `13.0` (`IPHONEOS_DEPLOYMENT_TARGET = 13.0`, Swift `5.0`, UIScene lifecycle via `SceneDelegate.swift` + `FlutterImplicitEngineDelegate` in `AppDelegate.swift`)
  - **Encrypted Session Storage**: `AppDelegate.swift` implements `MethodChannel('com.hrxtech.hrx_crm/secure_storage')` backed by Apple `Security` framework Keychain (`KeychainStore`, `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`, fresh-install cleanup flag).
  - **Branded Assets**: Opaque RGB HRX CRM app icons (`AppIcon.appiconset`) and branded `LaunchScreen.storyboard` + `LaunchImage.imageset`.
  - **Export & Encryption Compliance**: `ITSAppUsesNonExemptEncryption = false` in `Info.plist`; `ExportOptions.plist` configured for `app-store-connect` automatic signing.

---

## 2. Backend Environment Configuration for iOS
[`AppConfig`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/lib/core/config/app_config.dart) defaults `APP_ENV` to `prod` (`https://crm-banagram-backend.onrender.com`).

- **Production / TestFlight / App Store**:
  ```bash
  flutter build ios --release --no-pub
  ```
- **Local Express Backend on iOS Simulator** (`lib/` intentionally unchanged, so pass `API_BASE_URL` explicitly instead of `APP_ENV=dev` because `APP_ENV=dev` defaults to Android's `10.0.2.2`):
  ```bash
  flutter run --dart-define=API_BASE_URL=http://127.0.0.1:5000
  ```
  (`Info.plist` sets `NSAppTransportSecurity` -> `NSAllowsLocalNetworking = true` so local `127.0.0.1` / `localhost` development traffic works while strict HTTPS ATS stays enforced for remote hosts.)

---

## 3. Running iOS Builds & Simulator Tests (macOS + Xcode Required)

> **Important**: Apple Xcode and the iOS Simulator run only on macOS. Automated GitHub Actions verification is configured in [`.github/workflows/ios-build.yml`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/.github/workflows/ios-build.yml) (`runs-on: macos-latest`).

```bash
cd CRM/mobile

# 1. Static analysis & Flutter unit / RBAC / API / iOS layout tests
flutter pub get
flutter analyze --no-pub
flutter test --no-pub -r expanded

# 2. Build for iOS Simulator (unsigned)
flutter build ios --simulator --no-pub --no-codesign

# 3. Boot simulator and run the app
open -a Simulator
flutter run --no-pub

# 4. Run native iOS XCTests (KeychainStore & AppDelegate)
xcodebuild test \
  -workspace ios/Runner.xcworkspace \
  -scheme Runner \
  -configuration Debug \
  -destination 'platform=iOS Simulator,name=iPhone 16'

# 5. Build Release & Export IPA for TestFlight / App Store Connect (requires Apple Developer Team)
flutter build ipa --release --export-options-plist=ios/ExportOptions.plist
# Output: build/ios/ipa/hrx_crm.ipa
```

---

## 4. TestFlight & App Store Submission Checklist
1. Open `CRM/mobile/ios/Runner.xcworkspace` in Xcode on macOS.
2. Under **Runner -> Signing & Capabilities**, select your Apple Developer **Team** (`Automatically manage signing` enabled; Bundle ID `com.hrxtech.hrxCrm`).
3. Verify `version` in `pubspec.yaml` (`1.0.0+1`) increments `--build-number` for each TestFlight upload.
4. Run `flutter build ipa --release --export-options-plist=ios/ExportOptions.plist` (or `Product -> Archive -> Distribute App -> App Store Connect` in Xcode).
5. Upload the signed `.ipa` via **Xcode Organizer** or `xcrun altool` / `xcrun notarytool` / App Store Connect API key (`Transporter`).
