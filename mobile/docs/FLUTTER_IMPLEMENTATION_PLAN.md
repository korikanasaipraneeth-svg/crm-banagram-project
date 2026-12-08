# Flutter Implementation Plan

1. **Phase 1**: Complete CRM audit & parity matrices (`docs/FLUTTER_*.md`).
2. **Phase 2**: Expand `CrmApiService` with Products, Quotations, Orders/Invoices, Documents, Workflows/Approvals, Employees, Marketing, AI Copilot, Reports, and Platform Admin endpoints.
3. **Phase 3**: Implement all remaining module screens under `lib/features/`.
4. **Phase 4**: Update `AppShell` (`lib/navigation/app_shell.dart`) with role-gated drawer sections matching `RoleSidebar.tsx`.
5. **Phase 5**: Run `dart analyze`, `flutter build apk --debug --no-pub`, `flutter build apk --release --no-pub`, and `flutter build appbundle --release --no-pub`.
6. **Phase 6**: Write final parity, test, and release reports.
