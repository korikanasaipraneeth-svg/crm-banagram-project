# Mobile Known Issues, Limitations & Operational Notes (`CRM/mobile`)

## 1. Environment & Tooling Constraints Observed
1. **TLS / Proxy Interception against `pub.dev`**:
   - Running `flutter pub get` / `flutter pub outdated` without resolving the workstation TLS proxy fails on `https://pub.dev`. Because `CRM/mobile` deliberately uses **zero third-party runtime packages** (only Flutter SDK + bundled `cupertino_icons`), always pass `--no-pub` to `flutter analyze`, `flutter test`, `flutter run`, and `flutter build`.
2. **Local Proxy Variables Blocking `flutter test` Observatory Socket**:
   - When `HTTP_PROXY` / `HTTPS_PROXY` are set in Windows PowerShell, Dart's test runner fails connecting to `127.0.0.1` (`HTTP 403`). Clear proxy environment variables and set `NO_PROXY="127.0.0.1,localhost"` before running `flutter test --no-pub`.
3. **OneDrive File Locks on `build\unit_test_assets`**:
   - Rapid consecutive `flutter test` runs inside a OneDrive-synced folder can occasionally hold a temporary lock on `build\unit_test_assets`. Removing `build\unit_test_assets` prior to running tests resolves the lock immediately.

---

## 2. Backend & Functional Notes
1. **Render Free-Tier Cold Starts**:
   - The production backend (`https://crm-banagram-backend.onrender.com`) may take 20–50 seconds on the first request after idle periods, exceeding `receiveTimeout` (`25s`) on the very first call. Pull-to-refresh or retrying the sign-in request succeeds once the Render dyno wakes.
2. **Realtime Telemetry & Socket.IO**:
   - Mobile screens currently fetch live state via pull-to-refresh and explicit REST polling/re-fetch rather than maintaining a persistent WebSocket / Socket.IO client (to minimize dependency bloat and battery drain without external pub packages). Notifications badge refreshes on screen resume and navigation events.
3. **Document Downloads & Storage Permissions**:
   - `CrmApiService.downloadDocument(id)` retrieves raw binary payloads (`Uint8List`) from `/api/v1/documents/:id/download`. Native OS share-sheet / Downloads-folder save integration via a platform channel or `path_provider`/`share_plus` can be added later once `pub.dev` network access is enabled.
4. **Live End-to-End Backend Smoke Test**:
   - Automated CI runs [`test/api_integration_test.dart`](file:///C:/Users/korik/OneDrive/Desktop/love/CRM/mobile/test/api_integration_test.dart) against an in-process `HttpServer` loopback stub matching backend JSON contracts rather than mutating the shared live production PostgreSQL database during automated runs.
5. **Untouched Legacy Documentation in `CRM/mobile`**:
   - Several older pre-implementation starter Markdown files from the initial skeleton (`API_INTEGRATION.md`, `API_INVENTORY.md`, `AUTHENTICATION_AUDIT.md`, `DATABASE_RELATIONSHIP_REFERENCE.md`, `IMPLEMENTATION_STATUS.md`, `MOBILE_FINAL_REPORT.md`, `PROJECT_AUDIT.md`, `README.md`, `ROLE_PERMISSION_MATRIX.md`) exist alongside the authoritative `MOBILE_*.md` and `DESKTOP_REGRESSION_REPORT.md` deliverables produced in this implementation pass; treat the updated `MOBILE_IMPLEMENTATION_AUDIT.md`, `MOBILE_FIGMA_DESIGN_MAPPING.md`, `MOBILE_ARCHITECTURE.md`, `MOBILE_API_INTEGRATION.md`, `MOBILE_SECURITY_REPORT.md`, `MOBILE_TEST_REPORT.md`, `DESKTOP_REGRESSION_REPORT.md`, `MOBILE_DEPLOYMENT_GUIDE.md`, and `MOBILE_KNOWN_ISSUES.md` as the current source of truth.
